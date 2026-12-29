import type { Job } from "@ownerpilot/contracts";

import { TripForm } from "@/components/owner/trip-form";
import { todayIn } from "@/lib/owner/dates";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function NewTripPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const profile = await requireProfile();
  const jobs = await loadList<Job>("/jobs");
  const { job: id } = await searchParams;
  const job = jobs.find((item) => item.id === id);
  return (
    <TripForm
      back={job ? `/jobs/${job.id}` : "/miles"}
      jobId={job?.id}
      jobs={jobs.map(({ id, title }) => ({ id, title }))}
      profile={profile}
      today={todayIn(profile.timeZone)}
    />
  );
}
