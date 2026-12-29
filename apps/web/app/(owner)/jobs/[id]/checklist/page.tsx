import { ChecklistForm } from "@/components/owner/checklist-form";
import { requireJob, requireProfile } from "@/lib/owner/server";
import { starters } from "@/lib/owner/starters";

export default async function ChecklistPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  return (
    <ChecklistForm
      job={job}
      profile={profile}
      usual={starters[profile.trade].checklist}
    />
  );
}
