import { redirect } from "next/navigation";

import { PaymentForm } from "@/components/owner/payment-form";
import { todayIn } from "@/lib/owner/dates";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const left = (job.invoice?.totalCents ?? job.priceCents) - job.paidCents;
  if (left <= 0) redirect(`/jobs/${job.id}`);
  return (
    <PaymentForm
      job={job}
      left={left}
      profile={profile}
      today={todayIn(profile.timeZone)}
    />
  );
}
