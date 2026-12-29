import { readFile } from "node:fs/promises";

import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

const job = {
  title: "Birthday dinner",
  customerName: "Maria",
  costs: [{ label: "Ingredients", cents: 31000 }],
  minutes: 480,
  hourlyCents: 4500,
  priceCents: 90000,
  isSample: false,
};

test("a quote is made, shared and turned into an invoice in one tap", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, {
    trade: "chef",
    hourlyCents: 4500,
    businessName: "Harvest Table",
  });
  const { id } = await callWork(page, "/jobs", job);
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Make the quote" }).click();

  await page.getByRole("button", { name: "Add a line" }).click();
  await page.getByLabel("Included, line 3").fill("Birthday cake");
  await page.getByRole("button", { name: "25%" }).click();
  await expect(page.getByLabel(/Deposit to book/)).toHaveValue("225");
  await page.getByRole("button", { name: "See the quote" }).click();

  const quote = page.getByRole("region", { name: "Quote" });
  await expect(quote.getByText("Birthday cake")).toBeVisible();
  await expect(quote.getByText("$900")).toBeVisible();
  await expect(quote.getByText("$310")).toHaveCount(0);

  // This browser has no share sheet, so the PDF is downloaded instead.
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Share the quote" }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toBe("Quote-Q-1001.pdf");
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  await page.getByRole("button", { name: "I sent it" }).click();

  await page.getByRole("button", { name: "They said yes" }).click();
  await page.getByRole("button", { name: "Turn into an invoice" }).click();
  const invoice = page.getByRole("region", { name: "Invoice" });
  await expect(invoice.getByText("INV-1001")).toBeVisible();
  await expect(invoice.getByText("$900")).toBeVisible();
  await page.getByLabel("Pay by").fill("2030-01-31");
  await expect(invoice.getByText("January 31, 2030")).toBeVisible();
});

test("a phone's share sheet gets the PDF, and closing it sends nothing", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 4500 });
  const { id } = await callWork(page, "/jobs", job);
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared, closeSheet: true });
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      if ((window as unknown as { closeSheet: boolean }).closeSheet) {
        throw new DOMException("closed", "AbortError");
      }
      shared.push(data?.files?.[0].name ?? "");
    };
  });
  await page.goto(`/jobs/${id}/quote`);
  await page.getByRole("button", { name: "See the quote" }).click();
  await page.getByRole("button", { name: "Share the quote" }).click();
  await page.goto(`/jobs/${id}`);
  await expect(page.getByText("Send a quote")).toBeVisible();

  await page.getByRole("link", { name: "Open the quote" }).click();
  await page.evaluate(() => Object.assign(window, { closeSheet: false }));
  await page.getByRole("button", { name: "Share the quote" }).click();
  await expect(page.getByText("Did they say yes?")).toBeVisible();
  await page.getByRole("button", { name: "They said no" }).click();
  await expect(page.getByText("Not going ahead")).toBeVisible();
});
