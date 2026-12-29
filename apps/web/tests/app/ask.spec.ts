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
};

test("common questions are answered from the saved numbers", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/home");
  await page.getByRole("link", { name: "Ask", exact: true }).click();
  const answers = page.getByRole("region", { name: "Quick answers" });
  const month = answers.getByRole("group").first();
  await month.getByText("What did I make this month?").click();
  await expect(month.getByText("Finish a job and it is")).toBeVisible();

  const { id } = await callWork(page, "/jobs", job);
  await callWork(page, `/jobs/${id}/finish`, {
    costs: [{ label: "Ingredients", cents: 35000 }],
    minutes: 600,
  });
  await page.reload();
  await month.getByText("What did I make this month?").click();
  // $900 less $350 over 10 hours.
  await expect(month.getByText("$550")).toBeVisible();
  await expect(month.getByText("10 hours")).toBeVisible();
  await answers.getByText("Who owes me?").click();
  await expect(answers.getByText("Finished, no invoice yet")).toBeVisible();
  await answers.getByText("What pays me best?").click();
  await answers.getByRole("link", { name: /Birthday dinner \$55/ }).click();
  await expect(page.getByText("Goal reached")).toBeVisible();
});

test("someone who sells online asks about products", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "sell", hourlyCents: 3000 });
  await page.goto("/ask");
  const month = page
    .getByRole("region", { name: "Quick answers" })
    .getByRole("group")
    .first();
  await month.getByText("What did I make this month?").click();
  await expect(month.getByText("Add a sale to a product")).toBeVisible();
  await expect(page.getByText("Who owes me?")).toHaveCount(0);
});
