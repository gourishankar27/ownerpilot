import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";

import { appEnv } from "@/lib/env";

export function apiSecret() {
  const secret = process.env.RFQ_AUTH_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error(
      "Set the same RFQ_AUTH_SECRET on the web server and API (at least 32 random characters).",
    );
  }
  return secret;
}

/** Short-lived token the API accepts for exactly one method and path. */
export function signApiToken(claims: {
  sub: string;
  workspace?: string;
  method: string;
  path: string;
}) {
  const issued = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ ...claims, iat: issued, exp: issued + 60 }),
  ).toString("base64url");
  const signature = createHmac("sha256", apiSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${signature}`;
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return (
    origin === new URL(request.url).origin ||
    origin === new URL(appEnv.appUrl).origin
  );
}

/** Stream a browser request to the API and its answer back. */
export async function forwardToApi(
  request: Request,
  apiPath: string,
  token: string,
  more: Record<string, string> = {},
) {
  const headers = new Headers({
    ...more,
    Authorization: `Bearer ${token}`,
  });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  // Streaming avoids buffering multipart uploads a second time in the web process.
  const options: RequestInit & { duplex?: string } = {
    method: request.method,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  };
  if (request.method !== "GET") {
    options.body = request.body;
    options.duplex = "half";
  }
  const upstream = await fetch(
    `${appEnv.apiBaseUrl}${apiPath}${new URL(request.url).search}`,
    options,
  );
  const responseHeaders = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  for (const key of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(key);
    if (value) responseHeaders.set(key, value);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export function refuse(status: number, detail: string) {
  return NextResponse.json({ detail }, { status });
}
