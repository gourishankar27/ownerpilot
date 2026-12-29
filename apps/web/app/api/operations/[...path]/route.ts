import {
  forwardToApi,
  isSameOrigin,
  refuse,
  signApiToken,
} from "@/lib/api-gateway";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

const sections = new Set([
  "actions",
  "briefings",
  "dashboard",
  "documents",
  "forecasts",
  "import-jobs",
  "import-records",
  "investigations",
  "quick-add",
  "recurring-obligations",
  "reorder-plan",
  "scenarios",
  "scheduler",
  "settings",
  "work",
]);

/** The browser reaches business data only through here, with a signed-in session. */
async function proxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  if (request.method !== "GET" && !isSameOrigin(request))
    return refuse(403, "Same-origin request required.");
  const session = await getSession();
  if (!session?.user) return refuse(401, "Sign in to continue.");
  const { path } = await context.params;
  if (
    !sections.has(path[0] ?? "") ||
    path.some((part) => !/^[a-zA-Z0-9_-]+$/.test(part))
  )
    return refuse(404, "Unknown route.");
  const apiPath = `/api/${path.join("/")}`;
  try {
    const token = signApiToken({
      sub: session.user.id,
      method: request.method,
      path: apiPath,
    });
    return await forwardToApi(request, apiPath, token);
  } catch (error) {
    console.error("Business data service unavailable:", error);
    return refuse(503, "Service unavailable. Please try again.");
  }
}

export const GET = proxy;
export const POST = proxy;
export const DELETE = proxy;
