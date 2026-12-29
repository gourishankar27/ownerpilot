import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a finished year becomes a picture, without earnings until asked", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, {
    trade: "photo",
    hourlyCents: 5000,
    businessName: "Lens 📷 & Light",
  });
  const year = new Date().getFullYear() - 1;
  await page.goto(`/year/${year}`);
  await expect(page.getByText(`Nothing in ${year} yet`)).toBeVisible();
  await callWork(page, "/jobs/past", {
    title: "Wedding",
    customerName: "Ana",
    doneOn: `${year}-06-10`,
    priceCents: 200000,
    costCents: 0,
    minutes: 600,
    paid: true,
  });
  await page.goto(`/summary/year/${year}-06-10`);
  const asked = page.waitForRequest(/year-card/);
  await page.getByRole("link", { name: /as a picture to share/ }).click();
  expect((await asked).url()).not.toContain("made");
  const picture = page.getByRole("img", { name: `Your ${year} as a picture` });
  await expect(picture).toHaveJSProperty("naturalWidth", 1080);
  await expect(page.getByLabel("Also show what I made")).not.toBeChecked();

  const withMoney = page.waitForRequest(/year-card.*made=1/);
  await page.getByLabel("Also show what I made").check();
  await withMoney;
  await expect(picture).toHaveJSProperty("naturalWidth", 1080);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Share this picture" }).click();
  expect((await download).suggestedFilename()).toBe(`My-${year}.png`);
});

test("only the signed-in person can open the picture", async ({ page }) => {
  const response = await page.request.get("/api/operations/year-card/2025");
  expect(response.status()).toBe(401);
});
