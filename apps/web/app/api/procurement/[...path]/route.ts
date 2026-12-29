import { NextResponse } from "next/server";
import { forwardToApi, isSameOrigin, signApiToken } from "@/lib/api-gateway";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

async function proxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const session = await getSession();
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return NextResponse.json(
      { detail: "Same-origin request required." },
      { status: 403 },
    );
  }
  if (!session?.user)
    return NextResponse.json(
      { detail: "Sign in to use Procurement." },
      { status: 401 },
    );
  const { path } = await context.params;
  if (
    !/^(rfqs|rfq-jobs|rfq-health|catalogs|catalog-health|catalog-import-jobs|catalog-match-runs|agent-health|agent-runs|supplier-offers|quotes)$/.test(
      path[0] ?? "",
    ) ||
    path.some((p) => !/^[a-zA-Z0-9-]+$/.test(p))
  ) {
    return NextResponse.json(
      { detail: "Unknown procurement route." },
      { status: 404 },
    );
  }
  const secret = process.env.RFQ_AUTH_SECRET ?? "";
  if (secret.length < 32)
    return NextResponse.json(
      {
        detail:
          "Set the same RFQ_AUTH_SECRET on the web server and API (at least 32 random characters).",
      },
      { status: 503 },
    );
  try {
    const requested = request.headers.get("x-workspace-id");
    const membership = await pool.query<{ workspace_id: string }>(
      "select workspace_id from workspace_members where user_id=$1 and ($2::text is null or workspace_id::text=$2) order by created_at limit 1",
      [session.user.id, requested],
    );
    const workspace = membership.rows[0]?.workspace_id;
    if (!workspace)
      return NextResponse.json(
        {
          detail:
            "Create or select a workspace you belong to before using Procurement.",
        },
        { status: 403 },
      );
    const apiPath = `/api/${path.join("/")}`;
    const token = signApiToken({
      sub: session.user.id,
      workspace,
      method: request.method,
      path: apiPath,
    });
    return await forwardToApi(request, apiPath, token);
  } catch {
    return NextResponse.json(
      {
        detail:
          "Procurement service unavailable. Check the API and database, then retry.",
      },
      { status: 503 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
