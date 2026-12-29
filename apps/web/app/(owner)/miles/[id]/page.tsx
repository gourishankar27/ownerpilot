import type { Job } from "@ownerpilot/contracts";

import { DeleteButton } from "@/components/owner/delete-button";
import { TripForm } from "@/components/owner/trip-form";
import { todayIn } from "@/lib/owner/dates";
import { loadList, requireProfile, requireTrip } from "@/lib/owner/server";

export default async function TripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const trip = await requireTrip((await params).id);
  const jobs = await loadList<Job>("/jobs");
  return (
    <TripForm
      back="/miles"
      jobs={jobs.map(({ id, title }) => ({ id, title }))}
      profile={profile}
      today={todayIn(profile.timeZone)}
      trip={trip}
    >
      <DeleteButton
        next="/miles"
        path={`/trips/${trip.id}`}
        question="Delete this drive? This cannot be undone."
        what="drive"
      />
    </TripForm>
  );
}
