import { expect, test as base, type Page } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";

const appOrigin = `http://localhost:${process.env.APP_TEST_WEB_PORT ?? "3100"}`;

/**
 * Each test comes from its own address, like separate people, so the real
 * sign-up limit stays on without slowing the tests down.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

/** Creates a new account and leaves the page signed in to it. */
export async function signUp(page: Page) {
  const account = {
    name: "Test Owner",
    email: `owner-${randomUUID()}@example.test`,
    password: `Pw-${randomUUID()}`,
  };
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: account,
    headers: { origin: appOrigin },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return account;
}

/** Answers the setup questions without going through the screens. */
export async function setUp(
  page: Page,
  answers: { trade: string; hourlyCents: number; businessName?: string },
) {
  await callWork(page, "/profile", {
    tradeLabel: "",
    businessName: "Test Business",
    email: "",
    phone: "",
    timeZone: "America/New_York",
    ...answers,
  });
}

/** Calls the work API as the signed-in person and returns its answer. */
export async function callWork(page: Page, path: string, data: unknown) {
  const response = await page.request.post(`/api/operations/work${path}`, {
    data,
    headers: { origin: appOrigin },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}
