import { redirect } from "next/navigation";

import { requireUser } from "@/lib/session";

/** The AI helper is not ready yet, so old links go home. */
export default async function AskPage() {
  await requireUser();
  redirect("/home");
}
