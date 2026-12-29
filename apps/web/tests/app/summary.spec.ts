import { expect, type Page } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

async function finished(
  page: Page,
  title: string,
  priceCents: number,
  doneOn: string,
) {
  const { id } = await callWork(page, "/jobs", {
    title,
    customerName: "Ana",
    costs: [],
    minutes: 120,
    hourlyCents: 5000,
    priceCents,
    isSample: false,
  });
  await callWork(page, `/jobs/${id}/finish`, {
    costs: [{ label: "Flowers", cents: 2000 }],
    minutes: 120,
    doneOn,
  });
  return id as string;
}

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(
    new Date(),
  );

test("home shows the week, and it opens into the whole story", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "photo", hourlyCents: 5000 });
  await page.goto("/home");
  await expect(page.getByRole("link", { name: /Your week/ })).toHaveCount(0);

  const day = today();
  await finished(page, "Portraits", 32000, day);
  await finished(page, "Pet photos", 8000, day);
  const next = await callWork(page, "/jobs", {
    title: "Wedding",
    customerName: "Kim",
    costs: [],
    minutes: 480,
    hourlyCents: 5000,
    priceCents: 90000,
    isSample: false,
    workDate: day,
  });
  await callWork(page, `/jobs/${next.id}/stage`, { stage: "working" });
  await page.goto("/home");
  // $320 + $80 - $40 = $360.
  await expect(page.getByRole("link", { name: /Your week/ })).toContainText(
    "$360",
  );
  await page.getByRole("link", { name: /Your week/ }).click();
  await expect(
    page.getByRole("heading", { name: "You made $360 this week" }),
  ).toBeVisible();
  const bars = page.getByRole("region", { name: "What each hour earned" });
  await expect(bars.getByRole("link")).toHaveText([
    "Portraits$150",
    "Pet photos$30",
  ]);
  await expect(page.getByText("Ask more for Pet photos")).toBeVisible();
  const spent = page.getByRole("region", { name: "What you spent" });
  await expect(spent.getByText("$40")).toBeVisible();
  const coming = page.getByRole("region", { name: /Coming up/ });
  await expect(coming.getByText("Today, Kim")).toBeVisible();

  await page.getByRole("link", { name: "Month", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "You made $360 this month" }),
  ).toBeVisible();
});

test("the arrows look back, but not before the first day", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "photo", hourlyCents: 5000 });
  await finished(page, "Portraits", 32000, "2026-02-10");
  await page.goto("/summary/month/2026-03-15");
  await expect(
    page.getByRole("heading", { name: "Nothing in March" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "The month before" }).click();
  await expect(
    page.getByRole("heading", { name: "You made $300 in February" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "The month before" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "The month after" }).click();
  await expect(
    page.getByRole("heading", { name: "Nothing in March" }),
  ).toBeVisible();
  for (const wrong of ["day", "week/2026-02-31", "week/2199-01-01"]) {
    await page.goto(`/summary/${wrong}`);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(
      "You made",
    );
    await expect(
      page.getByRole("navigation", { name: "Which days" }),
    ).toHaveCount(0);
  }
});

test("a year has its months and a PDF to share", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "photo", hourlyCents: 5000 });
  await finished(page, "Portraits", 32000, "2025-02-10");
  await page.goto("/summary/year/2025-06-01");
  await expect(
    page.getByRole("heading", { name: "You made $300 in 2025" }),
  ).toBeVisible();
  const months = page.getByRole("region", { name: "Month by month" });
  await expect(months.getByRole("link")).toHaveCount(12);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Share the PDF" }).click();
  expect((await download).suggestedFilename()).toBe("Year-2025.pdf");
  await expect(page.getByText("The PDF is in your downloads.")).toBeVisible();
  await months.getByRole("link", { name: /February/ }).click();
  await expect(
    page.getByRole("heading", { name: "You made $300 in February" }),
  ).toBeVisible();
});
