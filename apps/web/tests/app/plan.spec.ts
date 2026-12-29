import { expect } from "@playwright/test";

import { setUp, signUp, test } from "./account";
import { openStripe, sendNews } from "./stripe";

test("a plan is bought, renews by itself and is canceled", async ({ page }) => {
  const stripe = await openStripe();
  try {
    await signUp(page);
    await setUp(page, { trade: "chef", hourlyCents: 5000 });
    await page.goto("/more");
    await page.getByRole("link", { name: "Your plan" }).click();
    await expect(page.getByText("You are on the free plan")).toBeVisible();
    await expect(page.getByText("A year at once saves you $18.")).toBeVisible();
    await page.getByRole("button", { name: "$9 a month" }).click();
    await expect(page).toHaveURL(/\/pay\/cus_/);
    const customer = page.url().split("/").pop()!;
    const id = `sub_${customer}`;
    const until = Date.UTC(2030, 0, 15, 17) / 1000;
    const subscription = {
      id,
      object: "subscription",
      customer,
      status: "active",
      cancel_at_period_end: false,
      cancel_at: null,
      items: {
        object: "list",
        data: [{ current_period_end: until, price: { id: "price_month" } }],
      },
    };

    // Back in the app before Stripe has told us.
    await page.goto("/plan?paid=1");
    await expect(page.getByText("Checking your payment...")).toBeVisible();
    stripe.subscriptions.set(id, subscription);
    expect((await sendNews(page, id, "whsec_wrong")).status()).toBe(400);
    expect((await sendNews(page, id)).status()).toBe(200);
    await expect(page.getByText("You have everything")).toBeVisible();
    await expect(
      page.getByText("It renews on January 15, 2030."),
    ).toBeVisible();

    await page.getByRole("button", { name: "Change or cancel" }).click();
    await expect(page).toHaveURL(/\/portal\/cus_/);
    stripe.subscriptions.set(id, {
      ...subscription,
      cancel_at_period_end: true,
    });
    await sendNews(page, id);
    await page.goto("/plan");
    await expect(
      page.getByText("Everything works until January 15, 2030."),
    ).toBeVisible();
    stripe.subscriptions.set(id, { ...subscription, status: "canceled" });
    await sendNews(page, id);
    await page.reload();
    await expect(page.getByText("You are on the free plan")).toBeVisible();
  } finally {
    stripe.close();
  }
});

test("the Android app shows the plan, but sells nothing", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.context().addCookies([
    {
      name: "op_shell",
      value: "android",
      url: `http://localhost:${process.env.APP_TEST_WEB_PORT ?? "3100"}`,
    },
  ]);
  await page.goto("/plan");
  await expect(page.getByText("You are on the free plan")).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
  await expect(page.getByText("Stripe")).toHaveCount(0);
});
