import Link from "next/link";
import { redirect } from "next/navigation";

import { PaperCard } from "@/components/owner/paper";
import { ActionBar, Screen } from "@/components/owner/screen";
import { SharePaper } from "@/components/owner/share-paper";
import { StepTracker } from "@/components/owner/step-tracker";
import { longDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function QuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  if (!job.quote) redirect(`/jobs/${job.id}/quote/edit`);
  const { quote } = job;
  return (
    <Screen
      back={`/jobs/${job.id}`}
      footer={
        <ActionBar>
          <SharePaper
            fileName={`Quote-${quote.number}.pdf`}
            jobId={job.id}
            kind="quote"
            message={`Hi${job.customerName ? ` ${job.customerName}` : ""}, here is your quote for ${job.title}. Thank you! ${profile.businessName}`}
            sent={quote.sentAt !== null}
          />
        </ActionBar>
      }
      label={profile.businessName}
      text={`This is what ${job.customerName || "your customer"} sees. Your costs stay private.`}
      title="Check your quote"
      trade={profile.trade}
    >
      <StepTracker at="quote" sells="jobs" />
      <PaperCard
        after={
          quote.depositCents
            ? [["Deposit to book", money(quote.depositCents)]]
            : []
        }
        facts={[
          ...(job.workDate
            ? ([["Day of the work", longDate(job.workDate)]] as [
                string,
                string,
              ][])
            : []),
          ["Good until", longDate(quote.validUntil)],
        ]}
        job={job}
        kind="Quote"
        number={quote.number}
        profile={profile}
        total={money(job.priceCents)}
        totalLabel="Total"
      />
      {job.invoice ? null : (
        <Link
          className="op-link self-start"
          href={`/jobs/${job.id}/quote/edit`}
        >
          Change the quote
        </Link>
      )}
    </Screen>
  );
}
