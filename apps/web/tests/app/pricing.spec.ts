import { expect } from "@playwright/test";

import { setUp, signUp, test } from "./account";

test("a first job is priced, explained, changed and kept", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 4500 });
  await page.goto("/home");
  await page.getByRole("link", { name: "Price a new job" }).click();

  await page.getByRole("button", { name: "Use $400" }).click();
  await expect(page.getByText("Name the job first.")).toBeVisible();

  await page.getByLabel("What is the job?").fill("Birthday dinner");
  await page.getByLabel("Who is it for?").fill("Maria");
  await page.getByLabel("Amount for Ingredients").fill("310");
  await page.getByLabel("Amount for Helper").fill("120");
  await page.getByLabel("Amount for Travel").fill("25");
  // Costs $455 and 8 hours at $45: $815, plus 10% is $896.50, up to $900.
  const suggested = page.getByLabel("Suggested price");
  await expect(suggested.getByText("$900", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Why this price?" }).click();
  await expect(suggested.getByText("$455", { exact: true })).toBeVisible();
  await expect(suggested.getByText("$360", { exact: true })).toBeVisible();
  await expect(suggested.getByText("$85", { exact: true })).toBeVisible();

  await page.getByLabel("Amount for Travel").fill("ten");
  await page.getByRole("button", { name: /^Use \$/ }).click();
  await expect(page.getByText(/is not a number/)).toBeVisible();
  await page.getByLabel("Amount for Travel").fill("25");
  await page.getByRole("button", { name: "Use $900" }).click();

  await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]{36}$/);
  await expect(page.getByText("$900")).toBeVisible();
  await page.getByRole("link", { name: "Change the price" }).click();
  await page.getByRole("button", { name: "Use my own price" }).click();
  await page.getByLabel("Your price", { exact: true }).fill("855");
  // $855 less $455 of costs over 8 hours.
  await expect(page.getByText("You would earn $50 an hour.")).toBeVisible();
  await page.getByRole("button", { name: "Use $855" }).click();
  await expect(page.getByText("$855")).toBeVisible();
  await page.reload();
  await expect(page.getByText("$855")).toBeVisible();

  await page.getByRole("button", { name: "Delete this job" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(
    page.getByText("Every job you price is kept here."),
  ).toBeVisible();
});

test("a product price covers the marketplace fee", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "sell", hourlyCents: 3000 });
  await page.goto("/products/new");
  await page.getByLabel("Product", { exact: true }).fill("Soy candle");
  await page.getByLabel("Amount for Making or buying one").fill("5.50");
  await page.getByLabel("Amount for Box and label").fill("1.25");
  await page.getByLabel("Amount for Shipping").fill("5.75");
  await page.getByLabel("Amount for Ads for each sale").fill("1.50");
  await page.getByLabel("Your time for each, in minutes").fill("12");
  await page.getByLabel("Where do you sell it?").selectOption("Amazon");
  // $14 + $6 of time + 10% is $22. Keeping $22 after 15% needs $25.89.
  await page.getByRole("button", { name: "Use $25.99" }).click();
  await expect(page.getByText("You keep from each sale")).toBeVisible();
  await expect(page.getByText("$8.09")).toBeVisible();
});

test("the sample job opens ready to look around", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "mech", hourlyCents: 6000 });
  await page.goto("/home");
  await page.getByRole("button", { name: "Try a sample job" }).click();
  await expect(
    page.getByRole("heading", { name: "Front brake replacement" }),
  ).toBeVisible();
  await expect(page.getByText("Sample", { exact: true })).toBeVisible();
});
