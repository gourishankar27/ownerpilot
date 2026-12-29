import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export const getSession = cache(async () => {
  const requestHeaders = await headers();
  try {
    return await auth.api.getSession({ headers: requestHeaders });
  } catch {
    return null;
  }
});

/**
 * Send signed-out visitors to the sign-in page. Call this in every page that
 * shows business data: a layout alone is not re-checked on navigation.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in");
  return session.user;
}
