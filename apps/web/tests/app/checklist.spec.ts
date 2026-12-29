import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

test("a checklist starts filled in, is ticked off and comes along next time", async ({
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
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Add a checklist" }).click();
  await page.getByLabel("Checklist, line 1").fill("Order the pads");
  await page.getByRole("button", { name: "Remove line 2" }).click();
  await page.getByRole("button", { name: "Save the list" }).click();

  const list = page.getByRole("region", { name: "Checklist" });
  await expect(list.getByText("0 of 5 done")).toBeVisible();
  await list.getByText("Order the pads").click();
  await expect(list.getByText("1 of 5 done")).toBeVisible();
  await list.getByText("Test drive").click();
  await expect(list.getByText("2 of 5 done")).toBeVisible();

  // Taking a line out keeps the other ticks where they belong.
  await list.getByRole("link", { name: "Change the list" }).click();
  await page.getByRole("button", { name: "Remove line 1" }).click();
  await page.getByRole("button", { name: "Save the list" }).click();
  await expect(list.getByText("1 of 4 done")).toBeVisible();
  await page.reload();
  await expect(list.getByLabel("Test drive")).toBeChecked();
  await expect(list.getByLabel("Do the repair")).not.toBeChecked();

  // A tick that cannot be saved is taken back.
  await page.route("**/checklist/*", (route) => route.abort());
  await list.getByText("Do the repair").click();
  await expect(page.getByText(/Not saved/)).toBeVisible();
  await expect(list.getByLabel("Do the repair")).not.toBeChecked();

  await page.getByRole("link", { name: "Do this job again" }).click();
  await page.getByRole("button", { name: "Use $100" }).click();
  await expect(list.getByText("0 of 4 done")).toBeVisible();
});
