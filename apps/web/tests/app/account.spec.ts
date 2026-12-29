import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";
import { openMailbox } from "./mailbox";

/** The link in an email, put back together from its short lines. */
const linkIn = (letter: string) =>
  letter
    .replace(/=\r\n/g, "")
    .replace(/=3D/g, "=")
    .match(/http:\S+/)![0];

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
  expect(mailbox.letters[0]).toContain(`To: ${account.email}`);
  const link = linkIn(mailbox.letters[0]);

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

test("a new person confirms their email before the first sign-in", async ({
  page,
  browser,
}) => {
  const site = `http://localhost:${process.env.APP_TEST_CONFIRM_PORT ?? "3101"}`;
  const email = `new-${randomUUID()}@example.test`;
  const mailbox = await openMailbox();
  try {
    await page.goto(`${site}/auth/sign-up`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("a-long-password");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Check your email")).toBeVisible();
    await page.goto(`${site}/home`);
    await expect(page).toHaveURL(/\/auth\/sign-in/);

    // Signing in before that sends the link once more.
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("a-long-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Check your email")).toBeVisible();
    await expect.poll(() => mailbox.letters.length).toBe(2);
  } finally {
    mailbox.close();
  }
  const link = linkIn(mailbox.letters[0]);
  const other = await browser.newPage();
  await other.goto(link.replace(/token=[^&]+/, "token=wrong"));
  await expect(other.getByText("This link is too old")).toBeVisible();
  await other.goto(link);
  await expect(other).toHaveURL(/\/start/);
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
