import Link from "next/link";

import { hourlyAt, sumCents } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { DeleteButton } from "@/components/owner/delete-button";
import { OwnerNav } from "@/components/owner/nav";
import { NextStep } from "@/components/owner/next-step";
import { Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { SampleTag } from "@/components/owner/work-list";
import { shortDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const costs = sumCents(job.costs);
  const hourly = hourlyAt(job.priceCents, { costs, minutes: job.minutes });
  return (
    <Screen
      back="/jobs"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text={job.customerName ? `For ${job.customerName}` : undefined}
      title={job.title}
      trade={profile.trade}
    >
      <StepTracker
        at={
          job.stage === "done"
            ? "profit"
            : job.stage === "working"
              ? "work"
              : "quote"
        }
        sells="jobs"
      />
      <NextStep job={job} />
      <section className="op-card flex flex-col gap-2">
        <div className="op-row">
          <h2 className="font-semibold">Your price</h2>
          {job.isSample ? <SampleTag /> : null}
        </div>
        <p className="op-num text-[56px] leading-none">
          {money(job.priceCents)}
        </p>
        <dl className="flex flex-col gap-2 pt-2">
          {job.costs
            .filter((cost) => cost.cents > 0)
            .map((cost, index) => (
              <div key={index} className="op-row">
                <dt>{cost.label}</dt>
                <dd className="font-bold">{money(cost.cents)}</dd>
              </div>
            ))}
          <div className="op-row">
            <dt>Your time</dt>
            <dd className="font-bold">{+(job.minutes / 60).toFixed(2)} h</dd>
          </div>
        </dl>
        {hourly === null ? null : (
          <p>
            You should earn about <b>{money(Math.round(hourly / 100) * 100)}</b>{" "}
            an hour.
          </p>
        )}
        <div className="flex flex-wrap gap-x-6">
          {job.invoice ? null : (
            <Link className="op-link" href={`/jobs/${job.id}/price`}>
              Change the price
            </Link>
          )}
          {job.quote ? (
            <Link className="op-link" href={`/jobs/${job.id}/quote`}>
              See the quote
            </Link>
          ) : null}
          {job.invoice ? (
            <Link className="op-link" href={`/jobs/${job.id}/invoice`}>
              See the invoice
            </Link>
          ) : null}
        </div>
      </section>
      {job.payments.length ? (
        <section className="op-card flex flex-col gap-1">
          <h2 className="font-semibold">Money received</h2>
          <ul>
            {job.payments.map((payment) => (
              <li key={payment.id} className="op-row op-line">
                <span>
                  <b>{money(payment.cents)}</b> on {shortDate(payment.paidOn)}
                </span>
                <ActionButton
                  label={`Remove the ${money(payment.cents)} payment`}
                  look="link"
                  method="DELETE"
                  path={`/jobs/${job.id}/payments/${payment.id}`}
                >
                  Remove
                </ActionButton>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <DeleteButton next="/jobs" path={`/jobs/${job.id}`} what="job" />
    </Screen>
  );
}
