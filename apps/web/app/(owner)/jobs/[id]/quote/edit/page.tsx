import { redirect } from "next/navigation";

import { QuoteForm } from "@/components/owner/quote-form";
import { addDays, todayIn } from "@/lib/owner/dates";
import { requireJob, requirePart } from "@/lib/owner/server";

export default async function EditQuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requirePart("papers");
  const job = await requireJob((await params).id);
  if (job.invoice) redirect(`/jobs/${job.id}/invoice`);
  return (
    <QuoteForm
      job={job}
      profile={profile}
      validUntil={addDays(todayIn(profile.timeZone), 14)}
    />
  );
}
