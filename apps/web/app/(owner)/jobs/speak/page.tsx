import { redirect } from "next/navigation";

import type { Customer, Helper } from "@ownerpilot/contracts";

import { SpeakForm } from "@/components/owner/speak-form";
import { loadList, loadWork, requireProfile } from "@/lib/owner/server";

/** Say a job out loud, then check it. Needs the AI helper. */
export default async function SpeakPage() {
  const profile = await requireProfile();
  const [customers, helper] = await Promise.all([
    loadList<Customer>("/customers"),
    loadWork<Helper>("/helper"),
  ]);
  if (!helper?.on) redirect("/jobs/new");
  return (
    <SpeakForm
      customers={customers.map(({ name }) => name)}
      helper={helper}
      profile={{ ...profile, sells: "jobs" }}
    />
  );
}
