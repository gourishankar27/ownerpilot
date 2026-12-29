import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a deposit and the rest are tracked until nothing is owed", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 4500 });
  const job = await callWork(page, "/jobs", {
    title: "Birthday dinner",
    customerName: "Maria",
    costs: [],
    minutes: 480,
    hourlyCents: 4500,
    priceCents: 90000,
    isSample: false,
  });
  await callWork(page, `/jobs/${job.id}/quote`, {
    customerName: "Maria",
    customerEmail: "maria@example.test",
    customerPhone: "(555) 010-0100",
    workDate: null,
    includes: [],
    depositCents: 22500,
    validUntil: "2030-01-31",
  });
  await callWork(page, `/jobs/${job.id}/stage`, { stage: "working" });

  await page.goto("/home");
  await page.getByRole("link", { name: "Owed", exact: true }).click();
  await expect(page.getByText("Deposits to collect")).toBeVisible();
  await page.getByRole("link", { name: /Maria/ }).click();
  await page.getByRole("button", { name: "They paid $225" }).click();
  await expect(page.getByText("Money received")).toBeVisible();

  await page.getByRole("button", { name: "Turn into an invoice" }).click();
  const invoice = page.getByRole("region", { name: "Invoice" });
  await expect(invoice.getByText("$675")).toBeVisible();
  await page.getByRole("button", { name: "Turn reminders on" }).click();
  await expect(page.getByText("Reminders are on")).toBeVisible();
  await expect(page.getByText("maria@example.test")).toBeVisible();
  await callWork(page, `/jobs/${job.id}/invoice/sent`, {});

  await page.goto(`/jobs/${job.id}/remind`);
  await expect(page.getByLabel("Your message")).toHaveValue(
    /Hi Maria!.*\$675 for Birthday dinner is due on/,
  );
  await expect(page.getByRole("link", { name: "Text it" })).toHaveAttribute(
    "href",
    /^sms:5550100100\?&body=Hi%20Maria/,
  );

  await page.goto(`/jobs/${job.id}/payment`);
  await page.getByLabel("Amount, $").fill("700");
  await page.getByRole("button", { name: "Save the payment" }).click();
  await expect(page.getByText("Type an amount up to $675.")).toBeVisible();
  await page.getByLabel("Amount, $").fill("175.50");
  await page.getByRole("button", { name: "Save the payment" }).click();
  await page.getByRole("button", { name: "They paid $499.50" }).click();
  await expect(page.getByText("Paid in full")).toBeVisible();

  await page.getByRole("button", { name: "Remove the $225 payment" }).click();
  await expect(page.getByText("$225 due")).toBeVisible();
  await page.getByRole("button", { name: "They paid $225" }).click();
  await expect(page.getByText("Paid in full")).toBeVisible();
  await page.getByRole("link", { name: "Owed", exact: true }).click();
  await expect(page.getByText("Nobody owes you right now.")).toBeVisible();
});
