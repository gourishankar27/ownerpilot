import { cookies } from "next/headers";

/** Set by the Android app when it opens, so screens can follow Google Play's rules. */
export const shellCookie = "op_shell";

/** Whether this is the app from Google Play. It may not sell or point to plans. */
export async function inAndroidApp() {
  return (await cookies()).get(shellCookie)?.value === "android";
}
