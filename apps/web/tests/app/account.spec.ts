import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";
import { openMailbox } from "./mailbox";

test("a forgotten password is replaced with a link from an email", async ({
  page,
  browser,
}) => {
  const account = await signUp(page);
  const mailbox = await openMailbox();
  const visitor = await browser.newPage();
  try {
    await visitor.goto("/auth/sign-in");
    await visitor.getByRole("link", { name: "Forgot your password?" }).click();
    await visitor.getByLabel("Your email").fill(account.email);
    await visitor.getByRole("button", { name: "Send me a link" }).click();
    await expect(visitor.getByText("Check your email")).toBeVisible();
    await expect.poll(() => mailbox.letters.length).toBe(1);
  } finally {
    mailbox.close();
  }
  const letter = mailbox.letters[0].replace(/=\r\n/g, "").replace(/=3D/g, "=");
  expect(letter).toContain(`To: ${account.email}`);
  const link = letter.match(/http:\S+/)![0];

  await visitor.goto(link);
  const password = "a-brand-new-password";
  await visitor.getByLabel("New password").fill(password);
  await visitor.getByRole("button", { name: "Save my new password" }).click();
  await expect(visitor.getByText("Your new password is saved")).toBeVisible();

  // The old sign-in stops working everywhere, and the link works only once.
  await page.goto("/home");
  await expect(page).toHaveURL(/\/auth\/sign-in/);
  await visitor.goto(link);
  await expect(visitor.getByText(/too old or was already used/)).toBeVisible();

  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/start/);
});

test("an account is deleted only with the right password", async ({ page }) => {
  const account = await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 4500 });
  await callWork(page, "/jobs", {
    title: "Birthday dinner",
    customerName: "Maria",
    costs: [],
    minutes: 60,
    hourlyCents: 4500,
    priceCents: 10000,
    isSample: false,
  });
  await page.goto("/more");
  await page.getByRole("link", { name: "Delete my account" }).click();
  const password = page.getByLabel(/Type your password/);
  await password.fill("not-my-password");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByRole("alert").first()).toContainText(/password/i);
  await password.fill(account.password);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});

test("the privacy page opens without an account", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByText("What we never ask for")).toBeVisible();
});
