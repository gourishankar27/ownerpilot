import { createHmac } from "node:crypto";
import { createServer } from "node:http";

import type { Page } from "@playwright/test";

const port = Number(process.env.APP_TEST_STRIPE_PORT ?? 2529);

/** Stands in for Stripe: two prices, its pages, and one subscription for each customer. */
export async function openStripe() {
  const stripe = {
    subscriptions: new Map<string, object>(),
    close: () => server.close(),
  };
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const path = request.url!.split("?")[0].replace("/v1/", "");
      const [kind, id] = path.split("/");
      const params = new URLSearchParams(body);
      const page = (name: string) => ({
        id: "page",
        object: "page",
        url: `http://127.0.0.1:${port}/${name}/${params.get("customer")}`,
      });
      const answer =
        kind === "prices"
          ? {
              id,
              object: "price",
              unit_amount: id === "price_year" ? 9000 : 900,
            }
          : kind === "customers"
            ? {
                id: `cus_${params.get("metadata[workspace]")}`,
                object: "customer",
              }
            : kind === "checkout"
              ? page("pay")
              : kind === "billing_portal"
                ? page("portal")
                : kind === "subscriptions"
                  ? stripe.subscriptions.get(id)
                  : null;
      if (!answer && request.method === "GET") {
        // Stripe's own page, as far as a person sees it here.
        response.setHeader("content-type", "text/html");
        response.end(`<h1>Stripe ${kind}</h1>`);
        return;
      }
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(answer));
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(port, "127.0.0.1", resolve),
  );
  return stripe;
}

/** What Stripe sends when a subscription changed, signed with the test secret. */
export async function sendNews(page: Page, id: string, secret = "whsec_test") {
  const body = JSON.stringify({
    id: "evt_test",
    object: "event",
    type: "customer.subscription.updated",
    data: { object: { id, object: "subscription" } },
  });
  const stamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", secret)
    .update(`${stamp}.${body}`)
    .digest("hex");
  return page.request.post("/api/stripe", {
    data: Buffer.from(body),
    headers: {
      "content-type": "application/json",
      "stripe-signature": `t=${stamp},v1=${signature}`,
    },
  });
}
