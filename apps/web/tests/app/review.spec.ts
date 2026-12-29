import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a customer writes a review, and the owner decides if it shows", async ({
  page,
  browser,
}) => {
  await signUp(page);
  await setUp(page, {
    trade: "chef",
    hourlyCents: 4500,
    businessName: "Harvest Table",
  });
  const { id } = await callWork(page, "/jobs", {
    title: "Dinner for eight",
    customerName: "Maria Lopez",
    costs: [],
    minutes: 240,
    hourlyCents: 4500,
    priceCents: 60000,
    isSample: false,
  });
  await callWork(page, `/jobs/${id}/finish`, { costs: [], minutes: 240 });
  const { slug } = await callWork(page, "/card", {
    name: "Harvest Table",
    services: [],
  });
  await callWork(page, "/card/share", { shared: true });

  await page.goto(`/jobs/${id}`);
  await page.getByRole("button", { name: "Ask for a review" }).click();
  const message = await page.getByLabel("Your message").inputValue();
  const link = /https?:\S+\/r\/\S+/.exec(message)![0];

  // The owner can look at the link, but not write.
  const own = await page.context().newPage();
  await own.goto(link);
  await expect(own.getByText(/Only they can write the review/)).toBeVisible();
  await expect(own.getByRole("button")).toHaveCount(0);

  const customer = await (await browser.newContext()).newPage();
  await customer.goto(link);
  await customer.getByRole("button", { name: "Send my review" }).click();
  await expect(customer.getByText("Tap the stars first.")).toBeVisible();
  await customer.getByLabel("4 stars").check({ force: true });
  await customer.getByLabel(/What was it like/).fill("The soup was perfect.");
  await customer.getByLabel(/Your name/).fill("Maria L.");
  await customer.getByRole("button", { name: "Send my review" }).click();
  await expect(customer.getByText("Thank you!")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/c/${slug}`);
  await expect(visitor.getByText("Harvest Table").first()).toBeVisible();
  await expect(visitor.getByText("The soup was perfect.")).toHaveCount(0);

  await page.goto("/home");
  await page.getByRole("link", { name: /You got a new review/ }).click();
  await page.getByRole("button", { name: "Show it on my page" }).click();
  await expect(page.getByText("This is on your page.")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText("The soup was perfect.")).toBeVisible();
  await expect(visitor.getByLabel("4 out of 5 stars")).toBeVisible();
  // Not the job, and not the full name from the customer list.
  const sent = await visitor.content();
  for (const secret of ["Dinner for eight", "Lopez"])
    expect(sent).not.toContain(secret);

  await customer.getByRole("button", { name: "Take my review back" }).click();
  await expect(customer.getByText("Your review is gone")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText("The soup was perfect.")).toHaveCount(0);
});
