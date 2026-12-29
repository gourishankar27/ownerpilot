import { cookies } from "next/headers";

/** Set by the Android app when it opens, so screens can follow Google Play's rules. */
export const shellCookie = "op_shell";

/**
 * Whether this phone has opened the app from Google Play, which may not sell plans.
 * Chrome on the same phone shares the cookie, so hide things with "op-only-browser":
 * that looks at how the page is shown.
 */
export async function inAndroidApp() {
  return (await cookies()).get(shellCookie)?.value === "android";
}
