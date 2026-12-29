import { redirect } from "next/navigation";

import { FinishForm } from "@/components/owner/finish-form";
import { todayIn } from "@/lib/owner/dates";
import { sumTrips } from "@/lib/owner/miles";
import { loadJobTrips, requireJob, requireProfile } from "@/lib/owner/server";

export default async function FinishPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  if (job.stage === "lost") redirect(`/jobs/${job.id}`);
  return (
    <FinishForm
      driven={sumTrips(await loadJobTrips(job.id))}
      job={job}
      profile={profile}
      today={todayIn(profile.timeZone)}
    />
  );
}
