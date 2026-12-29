import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

/** Creates a new account and leaves the page signed in to it. */
export async function signUp(page: Page) {
  const account = {
    name: "Test Owner",
    email: `owner-${randomUUID()}@example.test`,
    password: `Pw-${randomUUID()}`,
  };
  const options = {
    data: account,
    headers: {
      origin: `http://localhost:${process.env.APP_TEST_WEB_PORT ?? "3100"}`,
    },
  };
  let response = await page.request.post("/api/auth/sign-up/email", options);
  if (response.status() === 429) {
    // Respect the real sign-up limit instead of switching it off for tests.
    const seconds = Number(response.headers()["x-retry-after"] ?? 10);
    await new Promise((done) => setTimeout(done, (seconds + 1) * 1000));
    response = await page.request.post("/api/auth/sign-up/email", options);
  }
  expect(response.ok(), await response.text()).toBeTruthy();
  return account;
}
