import { defineConfig, devices } from "@playwright/test";

/**
 * Phone-size tests of the app itself. They start their own API and web server,
 * and need DATABASE_URL, AUTH_SECRET and RFQ_AUTH_SECRET. Run `next build` first.
 */
const webPort = process.env.APP_TEST_WEB_PORT ?? "3100";
const apiPort = process.env.APP_TEST_API_PORT ?? "8100";
const webUrl = `http://localhost:${webPort}`;
const confirmPort = process.env.APP_TEST_CONFIRM_PORT ?? "3101";
const mailPort = process.env.APP_TEST_MAIL_PORT ?? "2526";
const stripePort = process.env.APP_TEST_STRIPE_PORT ?? "2529";
const aiPort = process.env.APP_TEST_AI_PORT ?? "2527";
const env = {
  ...(process.env as Record<string, string>),
  NEXT_PUBLIC_APP_URL: webUrl,
  INTERNAL_API_BASE_URL: `http://127.0.0.1:${apiPort}`,
  // The tests listen here themselves, so no real email is sent.
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: mailPort,
  MAIL_FROM: "OwnerPilot <hello@example.test>",
  // A stand-in for the AI service, also in the tests.
  ANTHROPIC_API_KEY: "test-key",
  ANTHROPIC_BASE_URL: `http://127.0.0.1:${aiPort}`,
  // And one for Stripe. No limits here: the API tests cover them.
  APP_URL: webUrl,
  ANDROID_CERTIFICATES: "AA:BB, CC:DD",
  STRIPE_SECRET_KEY: "sk_test_only",
  STRIPE_WEBHOOK_SECRET: "whsec_test",
  STRIPE_PRICE_MONTH: "price_month",
  STRIPE_PRICE_YEAR: "price_year",
  STRIPE_ADDRESS: `http://127.0.0.1:${stripePort}`,
};

export default defineConfig({
  testDir: "./tests/app",
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices["Pixel 7"],
    baseURL: webUrl,
    screenshot: "only-on-failure",
    // Set this to use an installed Chromium instead of Playwright's own download.
    launchOptions: { executablePath: process.env.APP_TEST_CHROMIUM },
  },
  webServer: [
    {
      command: `uv run --project ../api uvicorn api.main:app --port ${apiPort}`,
      url: `http://127.0.0.1:${apiPort}/health`,
      env,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm exec next start --port ${webPort}`,
      url: webUrl,
      env,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // The same app, but new people must confirm their email first.
      command: `pnpm exec next start --port ${confirmPort}`,
      url: `http://localhost:${confirmPort}`,
      env: {
        ...env,
        NEXT_PUBLIC_APP_URL: `http://localhost:${confirmPort}`,
        CONFIRM_EMAIL: "true",
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
  reporter: [["list"]],
});
