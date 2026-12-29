import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a page is made, checked, shared with strangers and turned off", async ({
  page,
  browser,
}) => {
  await signUp(page);
  await setUp(page, {
    trade: "bar",
    hourlyCents: 4500,
    businessName: "Kim's Bar Service",
  });
  await callWork(page, "/profile", {
    trade: "bar",
    tradeLabel: "",
    hourlyCents: 4500,
    businessName: "Kim's Bar Service",
    email: "private@example.test",
    phone: "555-0142",
    timeZone: "America/New_York",
  });
  await callWork(page, "/templates", {
    title: "Wedding bar",
    costs: [{ label: "Secret cost", cents: 12345 }],
    minutes: 360,
    priceCents: 80000,
    includes: [],
    checklist: [],
  });
  await page.goto("/more");
  await page.getByRole("link", { name: "Your page to share" }).click();
  await page.getByRole("link", { name: "Make my page" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Kim's Bar Service");
  await page.getByLabel(/Where you work/).fill("Denver, CO");
  await page.getByLabel("What you offer, line 1").fill("Small party");
  await page.getByRole("button", { name: "Save and look at it" }).click();
  await expect(page.getByText(/Add a price for Small party/)).toBeVisible();
  await page.getByLabel("Price, line 1", { exact: true }).fill("250");
  await page.getByRole("button", { name: "Wedding bar" }).click();
  await page.getByRole("button", { name: "Show 555-0142" }).click();
  await page.getByRole("button", { name: "Save and look at it" }).click();
  await expect(page.getByText("Only you can see it")).toBeVisible();
  await page.getByRole("button", { name: "Share my page" }).click();
  await expect(page.getByText("Your page is on")).toBeVisible();
  const link = await page.getByText(/\/c\/kims-bar-service-/).innerText();

  // Someone else, without an account.
  const stranger = await (await browser.newContext()).newPage();
  const answer = await stranger.goto(link);
  await expect(
    stranger.getByRole("heading", { name: "Kim's Bar Service" }),
  ).toBeVisible();
  await expect(stranger.getByText("From $250")).toBeVisible();
  await expect(stranger.getByText("$800")).toBeVisible();
  await expect(stranger.getByRole("link", { name: "Call" })).toHaveAttribute(
    "href",
    "tel:5550142",
  );
  await expect(stranger.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  const sent = (await answer!.text()) + (await stranger.content());
  for (const secret of ["private@example.test", "Secret cost", "12345"])
    expect(sent).not.toContain(secret);

  await page.getByRole("button", { name: "Turn it off" }).click();
  await expect(page.getByText("Only you can see it")).toBeVisible();
  expect((await stranger.goto(link))?.status()).toBe(404);
  await expect(
    stranger.getByRole("heading", { name: "This page is not shared" }),
  ).toBeVisible();
  // Business data stays closed to someone who is signed out.
  const closed = await stranger.request.get("/api/operations/work/card");
  expect(closed.status()).toBe(401);
});
