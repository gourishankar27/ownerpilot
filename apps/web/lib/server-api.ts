import type { ApiSend } from "@/lib/api";
import { apiSecret, signApiToken } from "@/lib/api-gateway";
import { appEnv } from "@/lib/env";

/** Lets a page read business data on behalf of the user from requireUser(). */
export function serverApi(user: { id: string }): ApiSend {
  apiSecret(); // A missing secret must fail loudly, not show sample data.
  return (path, init) =>
    fetch(`${appEnv.apiBaseUrl}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        ...init?.headers,
        Authorization: `Bearer ${signApiToken({
          sub: user.id,
          method: init?.method ?? "GET",
          path: path.split("?")[0],
        })}`,
      },
    });
}
