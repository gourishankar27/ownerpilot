import { NextResponse } from "next/server";

import { shellCookie } from "@/lib/owner/shell";

/** Where the Android app starts, so screens can know they are shown inside it. */
export function GET() {
  // A path, not a full address: behind a proxy the server does not know its own.
  const response = new NextResponse(null, {
    status: 307,
    headers: { Location: "/home" },
  });
  response.cookies.set(shellCookie, "android", {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
  });
  return response;
}
