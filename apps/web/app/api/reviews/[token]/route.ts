import {
  forwardToApi,
  isSameOrigin,
  refuse,
  signApiToken,
} from "@/lib/api-gateway";
import { isToken, visitorId } from "@/lib/owner/public";

export const runtime = "nodejs";

/**
 * The only way in for people without an account: writing or taking back the one
 * review their private link is for.
 */
async function send(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  if (!isSameOrigin(request))
    return refuse(403, "Same-origin request required.");
  const { token } = await context.params;
  if (!isToken(token)) return refuse(404, "This link does not work anymore.");
  const path = `/api/work/public/reviews/${token}`;
  try {
    return await forwardToApi(
      request,
      path,
      signApiToken({ sub: await visitorId(), method: request.method, path }),
    );
  } catch (error) {
    console.error("A review was not saved:", error);
    return refuse(503, "Service unavailable. Please try again.");
  }
}

export const POST = send;
export const DELETE = send;
