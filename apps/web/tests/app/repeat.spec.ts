import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

const job = {
  title: "Birthday dinner",
  customerName: "Maria",
  costs: [{ label: "Ingredients", cents: 31000 }],
  minutes: 480,
  hourlyCents: 5000,
  priceCents: 90000,
  isSample: false,
  includes: ["Three courses"],
};

test("a past job is repeated in two taps, with what it really took", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", job);
  await callWork(page, `/jobs/${id}/finish`, {
    costs: [{ label: "Ingredients", cents: 35000 }],
    minutes: 540,
  });
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Do this job again" }).click();
  await expect(page.getByLabel("Who is it for?")).toHaveValue("Maria");
  await expect(page.getByLabel("Amount for Ingredients")).toHaveValue("350");
  await expect(page.getByLabel("Your time, in hours")).toHaveValue("9");
  // The last price is kept: $900 less $350 over 9 hours.
  await expect(page.getByText("You would earn $61 an hour.")).toBeVisible();
  await page.getByRole("button", { name: "Use $900" }).click();

  await expect(page).not.toHaveURL(new RegExp(id));
  await page.getByRole("link", { name: "Make the quote" }).click();
  await expect(page.getByLabel("Included, line 1")).toHaveValue(
    "Three courses",
  );
});

test("a ready-made job is saved, changed, used and deleted", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", job);
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Save as a ready-made job" }).click();
  await page.getByLabel("What do you call it?").fill("Dinner for 25");
  await page.getByRole("button", { name: "Save" }).click();

  await page.getByRole("link", { name: "Change Dinner for 25" }).click();
  await page.getByLabel("Your usual price").fill("950");
  await page.getByRole("button", { name: "Save" }).click();

  const card = page.getByRole("region", { name: "Dinner for 25" });
  await expect(card.getByText("$950")).toBeVisible();
  await page.goto("/jobs/new");
  await page.getByRole("link", { name: "Dinner for 25" }).click();
  await expect(page.getByLabel("What is the job?")).toHaveValue(
    "Dinner for 25",
  );
  await expect(page.getByLabel("Who is it for?")).toHaveValue("");
  await page.getByRole("button", { name: "Use $950" }).click();
  await expect(page.getByText("Send a quote")).toBeVisible();

  await page.goto("/templates");
  await page.getByRole("link", { name: "Change Dinner for 25" }).click();
  await page
    .getByRole("button", { name: "Delete this ready-made job" })
    .click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByText(/Open any job and tap/)).toBeVisible();
});
