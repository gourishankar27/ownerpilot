import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

import { signUp } from "./account";

test("a new person signs up, answers three questions and reaches home", async ({
  page,
}) => {
  const email = `new-${randomUUID()}@example.test`;
  await page.goto("/");
  await page.getByRole("link", { name: "Create your account" }).click();
  await page.getByLabel("Name").fill("Rosa Diaz");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(
    page.getByRole("heading", { name: "What do you do for work?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mechanic" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Raise hourly pay" }).click();
  await expect(page.getByText("$50")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Save and start" }).click();
  await expect(page.getByText("Type a name first.")).toBeVisible();
  await page.getByLabel("Business name").fill("Rosa's Garage");
  await page.getByRole("button", { name: "Save and start" }).click();

  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText("Rosa's Garage")).toBeVisible();
  await expect(page.getByText("$50")).toBeVisible();

  await page.getByRole("link", { name: "More" }).click();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
});

test("nothing is lost when setup cannot save", async ({ page }) => {
  await signUp(page);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/start$/);
  await page.getByRole("button", { name: "Something else" }).click();
  await page.getByLabel("What do you call your work?").fill("Dog walker");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Business name").fill("Good Walks");
  await page.route("**/api/operations/work/profile", (route) => route.abort());
  await page.getByRole("button", { name: "Save and start" }).click();
  await expect(page.getByText(/Not saved/)).toBeVisible();
  await page.unroute("**/api/operations/work/profile");
  await page.getByRole("button", { name: "Save and start" }).click();
  await expect(page.getByText("Good Walks")).toBeVisible();
});
