import Link from "next/link";
import { redirect } from "next/navigation";

import { ActionButton } from "@/components/owner/action-button";
import { AutoRemind } from "@/components/owner/auto-remind";
import { DueDate } from "@/components/owner/due-date";
import { PaperCard } from "@/components/owner/paper";
import { ActionBar, Screen } from "@/components/owner/screen";
import { SharePaper } from "@/components/owner/share-paper";
import { StepTracker } from "@/components/owner/step-tracker";
import { longDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  if (!job.invoice) redirect(`/jobs/${job.id}`);
  const { invoice, owed } = job;
  return (
    <Screen
      back={`/jobs/${job.id}`}
      footer={
        <ActionBar>
          <SharePaper
            // A new due date or payment needs a new PDF.
            key={`${invoice.dueOn} ${job.paidCents}`}
            fileName={`Invoice-${invoice.number}.pdf`}
            jobId={job.id}
            kind="invoice"
            message={`Hi${job.customerName ? ` ${job.customerName}` : ""}, here is your invoice for ${job.title}. Thank you! ${profile.businessName}`}
            sent={invoice.sentAt !== null}
          />
        </ActionBar>
      }
      label={profile.businessName}
      text="Share it when the work is done, or before."
      title="Your invoice is ready"
      trade={profile.trade}
    >
      <StepTracker at="work" sells="jobs" />
      <PaperCard
        facts={[
          ["Invoice date", longDate(invoice.issuedOn)],
          ["Pay by", longDate(invoice.dueOn)],
          ...(job.paidCents
            ? ([
                ["Total", money(invoice.totalCents)],
                ["Paid so far", money(job.paidCents)],
              ] as [string, string][])
            : []),
        ]}
        job={job}
        kind="Invoice"
        number={invoice.number}
        profile={profile}
        total={money(owed?.cents ?? 0)}
        totalLabel={owed ? "Amount due" : "Paid in full"}
      />
      {owed ? (
        <>
          <DueDate invoice={invoice} jobId={job.id} />
          {profile.canEmail && !job.isSample ? (
            <AutoRemind
              email={job.customerEmail}
              invoice={invoice}
              jobId={job.id}
            />
          ) : null}
          <Link className="op-link self-start" href={`/jobs/${job.id}/payment`}>
            They paid
          </Link>
        </>
      ) : null}
      <ActionButton
        look="link"
        method="DELETE"
        next={`/jobs/${job.id}`}
        path={`/jobs/${job.id}/invoice`}
      >
        Cancel this invoice
      </ActionButton>
    </Screen>
  );
}
