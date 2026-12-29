import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

/**
 * Null when signed out. A failure to look it up is thrown, not treated as
 * signed out, so people see "could not load" and not a sign-in page.
 */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/**
 * Send signed-out visitors to the sign-in page. Call this in every page that
 * shows business data: a layout alone is not re-checked on navigation.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in");
  return session.user;
}
