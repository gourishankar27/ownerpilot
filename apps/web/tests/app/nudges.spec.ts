import { expect } from "@playwright/test";

import { setUp, signUp, test } from "./account";

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });

test("jobs from before the app show who could book again", async ({ page }) => {
  await signUp(page);
  await setUp(page, {
    trade: "chef",
    hourlyCents: 5000,
    businessName: "Harvest Table",
  });
  await page.goto("/nudges");
  await expect(page.getByText("Nobody to write to right now")).toBeVisible();
  await page.getByRole("link", { name: "Add a job you did before" }).click();

  await page.getByRole("button", { name: "Add this job" }).click();
  await expect(page.getByText("Say what the job was first.")).toBeVisible();
  await page.getByLabel("What was the job?").fill("Birthday dinner");
  await page.getByLabel("Who was it for?").fill("Ana Diaz");
  await page.getByLabel("Day you did it").fill(daysAgo(340));
  await page.getByLabel("What you charged").fill("900");
  await page.getByLabel("What you spent").fill("300");
  await page.getByRole("button", { name: "Add this job" }).click();
  const added = page.getByRole("status", { name: "Added" });
  await expect(added).toContainText("Added 1 job");
  await expect(added).toContainText("you made $600");

  // The rest stays filled in for the next one.
  await page.getByLabel("Who was it for?").fill("Bo");
  await page.getByLabel("Day you did it").fill(daysAgo(70));
  await page.getByRole("button", { name: "Add this job" }).click();
  await expect(added).toContainText("Added 2 jobs");

  await page.goto("/home");
  await page.getByRole("link", { name: /Ana Diaz could book again/ }).click();
  await expect(page.getByText(/since Birthday dinner/)).toBeVisible();
  await page.getByRole("link", { name: /Ana Diaz/ }).click();
  const message = page.getByLabel("Your message");
  await expect(message).toHaveValue(/^Hi Ana![\s\S]*Harvest Table$/);
  await message.fill("Hello & welcome back");
  await expect(page.getByRole("link", { name: "Text it" })).toHaveAttribute(
    "href",
    "sms:?&body=Hello%20%26%20welcome%20back",
  );
  await page.getByRole("button", { name: "Take them off the list" }).click();
  await expect(page).toHaveURL(/\/nudges$/);
  await expect(page.getByRole("link", { name: /Bo/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ana Diaz/ })).toHaveCount(0);
});
