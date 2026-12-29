import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("someone named on a job is kept, with notes, for the next job", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/jobs/new");
  await page.getByLabel("What is the job?").fill("Birthday dinner");
  await page.getByLabel("Who is it for?").fill("Maria");
  await page.getByRole("button", { name: /^Use \$/ }).click();

  await page.getByRole("link", { name: "Maria: contact and notes" }).click();
  await page.getByRole("link", { name: "Change details or notes" }).click();
  await page.getByLabel("Name").fill("Maria Lopez");
  await page.getByLabel("Phone").fill("(555) 010-0111");
  await page.getByLabel("Notes").fill("Gate code 1234.\nNo nuts.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Gate code 1234.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Call" })).toHaveAttribute(
    "href",
    "tel:5550100111",
  );

  // Pick them with a tap on a new job.
  await page.goto("/jobs/new");
  await page.getByLabel("What is the job?").fill("Brunch");
  await page.getByLabel("Who is it for?").fill("lop");
  await page.getByRole("button", { name: "Maria Lopez" }).click();
  await page.getByRole("button", { name: /^Use \$/ }).click();
  await expect(page.getByText("For Maria Lopez")).toBeVisible();

  await page.goto("/jobs");
  await page.getByRole("link", { name: "Customers" }).click();
  await page.getByRole("link", { name: /Maria Lopez.*2 jobs/ }).click();
  await expect(page.getByText("Birthday dinner")).toBeVisible();
  await page.getByRole("link", { name: "Price a job for them" }).click();
  await expect(page.getByLabel("Who is it for?")).toHaveValue("Maria Lopez");
});

test("two customers cannot share a name, and deleting one keeps the job", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "mech", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Brakes",
    customerName: "Sam",
    costs: [],
    minutes: 60,
    hourlyCents: 5000,
    priceCents: 10000,
    isSample: false,
  });
  await page.goto("/customers");
  await page.getByRole("link", { name: "Add a customer" }).click();
  await page.getByLabel("Name").fill("sam");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/already have a customer/)).toBeVisible();

  await page.goto("/customers");
  await page.getByRole("link", { name: /Sam/ }).click();
  await page.getByRole("button", { name: "Delete this customer" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page).toHaveURL(/\/customers$/);
  await page.goto(`/jobs/${id}`);
  await expect(page.getByText("For Sam")).toBeVisible();
});
