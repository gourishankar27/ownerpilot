import { expect } from "@playwright/test";

import { setUp, signUp, test } from "./account";

test("the Android app starts at home and sells nothing", async ({ page }) => {
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/open-app");
  await expect(page).toHaveURL(/\/home$/);

  // Chrome on the same phone still offers the plan.
  await page.goto("/plan");
  await expect(page.getByText("You are on the free plan")).toBeVisible();
  await expect(page.getByText(/Stripe/)).toBeVisible();

  // Tests cannot take the address bar away, so the rule for that is made to count.
  const rules = await page.evaluate(() => {
    const found = [...document.styleSheets]
      .flatMap((sheet) => [...sheet.cssRules])
      .flatMap((rule) =>
        rule instanceof CSSLayerBlockRule ? [...rule.cssRules] : [rule],
      )
      .filter(
        (rule): rule is CSSMediaRule =>
          rule instanceof CSSMediaRule &&
          rule.media.mediaText.includes("display-mode"),
      );
    for (const rule of found) rule.media.mediaText = "all";
    return found.length;
  });
  expect(rules).toBeGreaterThan(0);
  await expect(page.getByText(/Stripe/)).toBeHidden();
});

test("without a connection the app says so, and comes back", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => null));
  await context.setOffline(true);
  await page.goto("/privacy");
  await expect(page.getByText("No connection")).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("What we never ask for")).toBeVisible();
});

test("Android can check which app belongs to the site", async ({ page }) => {
  const answer = await page.request.get("/.well-known/assetlinks.json");
  expect(await answer.json()).toEqual([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "app.ownerpilot",
        sha256_cert_fingerprints: ["AA:BB", "CC:DD"],
      },
    },
  ]);
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  for (const icon of manifest.icons) {
    expect((await page.request.get(icon.src)).ok()).toBe(true);
  }
});
