import { expect, type Page } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(
    new Date(),
  );

/** The first day of a month some months before this one. */
function monthsAgo(months: number) {
  const [year, month] = today().split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 - months, 1))
    .toISOString()
    .slice(0, 10);
}

const past = (page: Page, doneOn: string, dollars: number) =>
  callWork(page, "/jobs/past", {
    title: "Party",
    customerName: "Ana",
    doneOn,
    priceCents: dollars * 100,
    costCents: 0,
    minutes: 120,
    paid: true,
  });

test("the planner says what it is waiting for, then shows the busy month", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/more");
  await page.getByRole("link", { name: "Your months ahead" }).click();
  await expect(page.getByText("0 of 12 months so far.")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Add a job you did before" }),
  ).toBeVisible();

  for (let ago = 12; ago > 0; ago--)
    await past(page, monthsAgo(ago), ago === 10 ? 4000 : 1000);
  await page.reload();
  const busy = new Date(`${monthsAgo(10)}T12:00:00Z`).toLocaleDateString(
    "en-US",
    { month: "long", timeZone: "UTC" },
  );
  const best = page.getByRole("region", { name: "Your busiest month" });
  await expect(best).toContainText(busy);
  await expect(best).toContainText("$4,000");
  const months = page.getByRole("region", { name: "The months ahead" });
  await expect(months.getByRole("listitem")).toHaveCount(12);
  await expect(months.getByText("Busy")).toHaveCount(1);
});

test("home warns when the month looks slow", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  for (let ago = 4; ago > 0; ago--) await past(page, monthsAgo(ago), 1000);
  await page.goto("/home");
  const card = page.getByRole("link", { name: /This month looks slow/ });
  // The first days of a month are too early to tell.
  if (Number(today().slice(8)) < 10) {
    await expect(card).toHaveCount(0);
    return;
  }
  await card.click();
  await expect(page.getByText("you usually have $1,000")).toBeVisible();
  await page.getByRole("link", { name: "Send out my page" }).click();
  await expect(page).toHaveURL(/\/card$/);
});
