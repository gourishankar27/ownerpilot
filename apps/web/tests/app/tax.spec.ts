import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a finished job says what to keep for tax, and it is kept count of", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "clean", hourlyCents: 4000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Move-out clean",
    customerName: "Lee",
    costs: [],
    minutes: 300,
    hourlyCents: 4000,
    priceCents: 40000,
    isSample: false,
  });
  await callWork(page, `/jobs/${id}/finish`, {
    costs: [{ label: "Supplies", cents: 4000 }],
    minutes: 300,
  });
  await page.goto(`/jobs/${id}`);
  // $400 - $40 = $360, and a quarter of that is $90.
  await page
    .getByRole("link", { name: "Keep about $90 of it for tax" })
    .click();
  const year = page.getByRole("region", { name: /^Tax for/ });
  await expect(year.getByText("Can wait until customers pay")).toBeVisible();
  await callWork(page, `/jobs/${id}/payments`, { cents: 40000 });
  await page.reload();
  await expect(page.getByLabel(/move to savings/)).toHaveValue("90");

  await page.getByRole("button", { name: "Keep more" }).click();
  await expect(page.getByText("30%", { exact: true })).toBeVisible();
  await expect(page.getByLabel(/move to savings/)).toHaveValue("108");
  await page.getByLabel(/move to savings/).fill("no");
  await page.getByRole("button", { name: "I put this aside" }).click();
  await expect(page.getByText(/Type how much you put aside/)).toBeVisible();
  await page.getByLabel(/move to savings/).fill("108");
  await page.getByRole("button", { name: "I put this aside" }).click();
  await expect(year.getByText(/You kept enough/)).toBeVisible();
  await page.getByRole("button", { name: "Remove the $108" }).click();
  await expect(year.getByText(/^Put aside for/)).toBeVisible();
});
