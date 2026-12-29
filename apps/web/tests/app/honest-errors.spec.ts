import { expect, test } from "@playwright/test";

import { signUp } from "./account";

test("a failed save says so, and a working save is kept", async ({ page }) => {
  await signUp(page);
  await page.goto("/dashboard");
  await page.getByLabel("Label").fill("Van insurance");
  await page.getByLabel("Amount (USD)").fill("120");

  await page.route("**/api/operations/recurring-obligations", (route) =>
    route.abort(),
  );
  await page.getByRole("button", { name: "Save recurring bill" }).click();
  await expect(page.getByText("That bill was not saved.")).toBeVisible();

  await page.unroute("**/api/operations/recurring-obligations");
  await page.getByRole("button", { name: "Save recurring bill" }).click();
  await expect(page.getByText("Recurring obligation saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Van insurance").first()).toBeVisible();
});

test("Ask is hidden until the helper is ready", async ({ page }) => {
  await signUp(page);
  await page.goto("/ask");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("link", { name: /ask/i })).toHaveCount(0);
});
