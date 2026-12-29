import { expect, type Page } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";

/** A made-up photo, drawn in the page. */
async function photo(page: Page, color: string) {
  const data = await page.evaluate((fill) => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1800;
    const paper = canvas.getContext("2d")!;
    paper.fillStyle = fill;
    paper.fillRect(0, 0, 2400, 1800);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  }, color);
  return {
    name: `${color}.jpg`,
    mimeType: "image/jpeg",
    buffer: Buffer.from(data, "base64"),
  };
}

const loaded = (page: Page, name: string) =>
  expect
    .poll(() =>
      page
        .getByRole("img", { name })
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

test("a receipt's amount is filled in when the job is finished", async ({
  page,
  browser,
}) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Birthday dinner",
    customerName: "Maria",
    costs: [
      { label: "Ingredients", cents: 31000 },
      { label: "Helper", cents: 12000 },
    ],
    minutes: 480,
    hourlyCents: 5000,
    priceCents: 94500,
    isSample: false,
  });
  await page.goto(`/jobs/${id}`);
  await page.getByRole("link", { name: "Add photos" }).click();
  await page
    .getByLabel("Take a photo: receipt")
    .setInputFiles(await photo(page, "teal"));
  await page.getByLabel(/How much was it/).fill("342.50");
  await page.getByRole("button", { name: "Ingredients" }).click();
  await loaded(page, "Receipt photo for Birthday dinner");
  const address = await page
    .getByRole("img", { name: "Receipt photo for Birthday dinner" })
    .getAttribute("src");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("link", { name: /Ingredients.*\$342\.50/ }),
  ).toBeVisible();

  await page.goto(`/jobs/${id}/finish`);
  await expect(page.getByLabel("Amount for Ingredients")).toHaveValue("342.50");
  await expect(page.getByText("$32.50 over your guess")).toBeVisible();
  await expect(page.getByLabel("Amount for Helper")).toHaveValue("120");

  // The address alone opens nothing for anyone else.
  expect((await page.request.get(address!)).status()).toBe(200);
  const other = await browser.newPage();
  const url = new URL(address!, page.url()).href;
  expect((await other.request.get(url)).status()).toBe(401);
  await other.close();
});

test("before-and-after photos are added, shown side by side and deleted", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "clean", hourlyCents: 4000 });
  const { id } = await callWork(page, "/jobs", {
    title: "Move-out clean",
    customerName: "",
    costs: [],
    minutes: 60,
    hourlyCents: 4000,
    priceCents: 10000,
    isSample: false,
  });
  await page.goto(`/jobs/${id}/photos`);
  await page
    .getByLabel("Choose photos: before the work")
    .setInputFiles([await photo(page, "brown"), await photo(page, "gray")]);
  await expect(page.getByAltText("Before, photo 2")).toBeVisible();
  await page
    .getByLabel("Take a photo: after the work")
    .setInputFiles(await photo(page, "white"));
  await loaded(page, "After, photo 1");

  await page.getByLabel("Take a photo: after the work").setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a photo"),
  });
  await expect(page.getByText(/not a photo we can read/)).toBeVisible();

  await page.getByRole("link", { name: "Back" }).click();
  await loaded(page, "The job, before");
  await loaded(page, "The job, after");
  await page.getByRole("link", { name: "See all or add more" }).click();
  await page.getByAltText("Before, photo 1").click();
  await page.getByRole("button", { name: "Delete this photo" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByAltText("Before, photo 2")).toHaveCount(0);
  await expect(page.getByAltText("Before, photo 1")).toBeVisible();
});
