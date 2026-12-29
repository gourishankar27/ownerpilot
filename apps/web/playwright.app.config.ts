import { defineConfig, devices } from "@playwright/test";

/**
 * Phone-size tests of the app itself. They start their own API and web server,
 * and need DATABASE_URL, AUTH_SECRET and RFQ_AUTH_SECRET. Run `next build` first.
 */
const webPort = process.env.APP_TEST_WEB_PORT ?? "3100";
const apiPort = process.env.APP_TEST_API_PORT ?? "8100";
const webUrl = `http://localhost:${webPort}`;
const env = {
  ...(process.env as Record<string, string>),
  NEXT_PUBLIC_APP_URL: webUrl,
  INTERNAL_API_BASE_URL: `http://127.0.0.1:${apiPort}`,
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
  ],
  reporter: [["list"]],
});
