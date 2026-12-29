import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a finished job shows what it really made", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Birthday dinner",
    customerName: "Maria",
    costs: [
      { label: "Ingredients", cents: 31000 },
      { label: "Helper", cents: 12000 },
    ],
    minutes: 480,
    hourlyCents: 5000,
    priceCents: 94500,
    isSample: false,
  });
  await callWork(page, `/jobs/${id}/stage`, { stage: "working" });
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Finish this job" }).click();

  await page.getByLabel("Amount for Ingredients").fill("342");
  await expect(page.getByText("$32 over your guess")).toBeVisible();
  await expect(page.getByText("Matches your guess")).toBeVisible();
  await page.getByRole("button", { name: "Add another cost" }).click();
  await page.getByLabel("Name of cost 3").fill("Travel");
  await page.getByLabel("Amount for Travel").fill("25");
  await page.getByLabel("Hours you worked, in hours").fill("9");
  await page.getByRole("button", { name: "See what I made" }).click();

  // $945 - $342 - $120 - $25 = $458, over 9 hours is $50.89.
  const result = page.getByRole("region", { name: "You really made" });
  await expect(result.getByText("$458")).toBeVisible();
  await expect(result.getByText("Goal reached")).toBeVisible();
  await expect(result.getByText(/\$51 an hour/)).toBeVisible();
  await expect(page.getByText("You are owed $945")).toBeVisible();

  await page.getByRole("link", { name: "Change these numbers" }).click();
  await page.getByLabel("Hours you worked, in hours").fill("12");
  await page.getByRole("button", { name: "See what I made" }).click();
  // $458 over 12 hours is $38. The goal needs $487 + 12 x $50 = $1,087.
  await expect(result.getByText(/\$38 an hour/)).toBeVisible();
  await expect(page.getByText(/needs \$1,090 to reach/)).toBeVisible();
});

test("sales show what a product makes after fees, shipping and ads", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "sell", hourlyCents: 3000 });
  const { id } = await callWork(page, "/products", {
    name: "Soy candle",
    costs: [
      { label: "Making one", cents: 550 },
      { label: "Shipping", cents: 575 },
    ],
    minutes: 12,
    hourlyCents: 3000,
    marketplace: "etsy",
    feeBps: 950,
    feeFixedCents: 45,
    priceCents: 2799,
    isSample: false,
  });
  await page.goto(`/products/${id}`);
  await page.getByRole("link", { name: "Add a sale" }).click();
  await page.getByLabel("How many?").fill("10");
  await expect(page.getByLabel(/Customers paid/)).toHaveValue("279.90");
  await expect(page.getByLabel(/Marketplace fees/)).toHaveValue("31.10");
  await expect(page.getByLabel("Your time, in minutes")).toHaveValue("120");
  await page.getByRole("button", { name: "Add another cost" }).click();
  await page.getByLabel("Name of cost 3").fill("Ads");
  await page.getByLabel("Amount for Ads").fill("15");
  await page.getByRole("button", { name: "See what I made" }).click();

  // $279.90 - $31.10 - $55 - $57.50 - $15 = $121.30, over 2 hours is $60.65.
  const result = page.getByRole("region", { name: "You really made" });
  await expect(result.getByText("$121.30")).toBeVisible();
  await expect(result.getByText(/\$61 an hour/)).toBeVisible();
  await page.getByRole("button", { name: /Remove the sale of 10/ }).click();
  await expect(page.getByText("Did you sell some?")).toBeVisible();
});
