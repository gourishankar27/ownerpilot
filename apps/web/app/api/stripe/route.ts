import { forwardToApi, refuse, signApiToken } from "@/lib/api-gateway";

export const runtime = "nodejs";

/**
 * Stripe reports payments here. It has no session, so this only passes the message
 * on: the API checks Stripe's signature before it believes a word of it.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || Number(request.headers.get("content-length")) > 500_000)
    return refuse(400, "This did not come from Stripe.");
  const path = "/api/work/public/stripe";
  try {
    return await forwardToApi(
      request,
      path,
      signApiToken({ sub: "visitor", method: "POST", path }),
      { "Stripe-Signature": signature },
    );
  } catch (error) {
    console.error("A message from Stripe was not passed on:", error);
    return refuse(503, "Please send this again.");
  }
}
