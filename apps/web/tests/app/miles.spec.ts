import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a drive for a job is kept, added up and counted as a cost", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "mech", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Brakes",
    customerName: "Sam",
    costs: [{ label: "Parts", cents: 10000 }],
    minutes: 120,
    hourlyCents: 5000,
    priceCents: 30000,
    isSample: false,
  });
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Add a drive" }).click();
  await page.getByLabel("Miles", { exact: true }).fill("ten");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Type how many miles/)).toBeVisible();
  await page.getByLabel("Miles", { exact: true }).fill("20");
  await page.getByLabel("Count the same miles back").check();
  await page.getByLabel("Where to, and why?").fill("Sam's place");
  // A day with a known rate: 40 miles at 72.5 cents is $29.
  await page.getByLabel("Day").fill("2026-02-10");
  await page.getByRole("button", { name: "Save 40 miles" }).click();

  const driving = page.getByRole("region", { name: "Driving" });
  await expect(driving.getByText("$29")).toBeVisible();
  await driving.getByRole("link", { name: "See all miles" }).click();
  const year = page.getByRole("region", { name: "2026" });
  await expect(year.getByText("40 miles")).toBeVisible();
  await expect(year.getByRole("link", { name: /Sam's place/ })).toBeVisible();

  await page.goto(`/jobs/${id}/finish`);
  await page.getByRole("button", { name: "Add it to what you spent" }).click();
  await expect(page.getByLabel("Amount for Driving, 40 miles")).toHaveValue(
    "29",
  );
  await page.getByRole("button", { name: "See what I made" }).click();
  // $300 - $100 - $29 = $171.
  const result = page.getByRole("region", { name: "You really made" });
  await expect(result.getByText("$171")).toBeVisible();
});

test("someone who sells online keeps miles too, from More", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "sell", hourlyCents: 3000 });
  await page.goto("/more");
  await page.getByRole("link", { name: "Miles you drove" }).click();
  await page.getByRole("link", { name: "Add a drive" }).click();
  await expect(page.getByLabel("Which job?")).toHaveCount(0);
  await page.getByLabel("Miles", { exact: true }).fill("7.5");
  await page.getByLabel("Where to, and why?").fill("Post office");
  await page.getByRole("button", { name: "Save 7.5 miles" }).click();
  await page.getByRole("link", { name: /Post office/ }).click();
  await page.getByRole("button", { name: "Delete this drive" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByText("0 miles")).toBeVisible();
});
