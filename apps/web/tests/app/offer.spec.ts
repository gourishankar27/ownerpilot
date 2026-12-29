import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("an offer is checked against the hourly goal, then kept", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/home");
  await page.getByRole("link", { name: /Check if it is worth it/ }).click();

  const answer = page.getByRole("region", { name: "The answer" });
  await expect(answer).toContainText("Put in the offer");
  await page.getByLabel("What do they offer to pay, $").fill("400");
  await page.getByLabel("Amount for Ingredients").fill("200");
  await page.getByLabel("Your time, in hours").fill("6");
  // $400 less $200 over 6 hours is $33. $200 + 6 x $50 needs $500.
  await expect(answer).toContainText("Not at this price");
  await expect(answer).toContainText("ask for at least $500");
  await expect(answer).toContainText("$100 more");
  await expect(page.getByText("That’s $33 an hour.")).toBeVisible();

  await page.getByLabel("What do they offer to pay, $").fill("150");
  await expect(answer).toContainText("you would lose money");
  await page.getByRole("button", { name: "See it at $500" }).click();
  await expect(answer).toContainText("Yes, but it is tight");
  await page.getByLabel("What do they offer to pay, $").fill("550");
  await expect(answer).toContainText("Yes, it is worth it");

  await page.getByRole("button", { name: "Save the job at $550" }).click();
  await expect(page.getByText("Name the job first.")).toBeVisible();
  await page.getByLabel("What is the job?").fill("Office lunch");
  await page.getByRole("button", { name: "Save the job at $550" }).click();
  await expect(
    page.getByRole("heading", { name: "Office lunch" }),
  ).toBeVisible();
  await expect(page.getByText("$550")).toBeVisible();
});

test("an offer is compared with what finished jobs really made", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  for (const [title, minutes] of [
    ["One", 300],
    ["Two", 600],
  ] as const) {
    const { id } = await callWork(page, "/jobs", {
      title,
      customerName: "",
      costs: [],
      minutes,
      hourlyCents: 5000,
      priceCents: 45000,
      isSample: false,
    });
    await callWork(page, `/jobs/${id}/finish`, { costs: [], minutes });
  }
  await page.goto("/jobs");
  await page.getByRole("link", { name: "Should I take this job?" }).click();
  await page.getByLabel("What do they offer to pay, $").fill("800");
  // $900 over 15 hours.
  await expect(page.getByText(/really made you \$60 an hour/)).toBeVisible();
});
