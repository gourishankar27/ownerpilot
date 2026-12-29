import Link from "next/link";

import { ChevronRight } from "lucide-react";
import {
  hourlyAt,
  sumCents,
  timeCents,
  type Job,
  type JobResult as JobResultData,
} from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { Checklist } from "@/components/owner/checklist";
import { DeleteButton } from "@/components/owner/delete-button";
import { OwnerNav } from "@/components/owner/nav";
import { NextStep } from "@/components/owner/next-step";
import { PhotosCard } from "@/components/owner/photos";
import { MoneyRows, ResultCard } from "@/components/owner/result-card";
import { ReviewCard } from "@/components/owner/reviews";
import { Screen, Tip } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { SampleTag } from "@/components/owner/work-list";
import { shortDate } from "@/lib/owner/dates";
import { milesText, sumTrips } from "@/lib/owner/miles";
import { money, shareOf } from "@/lib/owner/money";
import {
  loadJobReview,
  loadJobTrips,
  requireJob,
  requireProfile,
} from "@/lib/owner/server";

function JobResult({
  job,
  result,
  taxPercent,
}: {
  job: Job;
  result: JobResultData;
  taxPercent: number;
}) {
  const { profit } = result;
  const forTax = job.isSample ? 0 : shareOf(profit.profitCents, taxPercent);
  const goalPrice =
    profit.costCents + timeCents(result.minutes, job.hourlyCents);
  const short =
    profit.hourlyCents !== null && profit.hourlyCents < job.hourlyCents;
  return (
    <>
      <ResultCard
        goalCents={job.hourlyCents}
        profit={profit}
        title="You really made"
      />
      {forTax ? (
        <Link className="op-card op-row min-h-[58px] py-2" href="/tax">
          <span>
            Keep about <b>{money(forTax)}</b> of it for tax
          </span>
          <ChevronRight aria-hidden="true" className="flex-none" size={20} />
        </Link>
      ) : null}
      <section className="op-card flex flex-col gap-2">
        <MoneyRows
          rows={[
            ["You charged", money(profit.incomeCents - result.extraCents)],
            ...(result.extraCents
              ? ([["Tip or extra", money(result.extraCents)]] as [
                  string,
                  string,
                ][])
              : []),
            ...result.costs
              .filter((cost) => cost.cents > 0)
              .map((cost): [string, string] => [
                cost.label,
                money(-cost.cents),
              ]),
            ["Your time", `${+(result.minutes / 60).toFixed(2)} h`],
          ]}
        />
        <p className="op-quiet text-[15px]">
          Finished {shortDate(result.doneOn)}. Before taxes.
        </p>
        <span className="flex flex-wrap gap-x-6">
          <Link className="op-link" href={`/jobs/${job.id}/finish`}>
            Change these numbers
          </Link>
          <ActionButton
            look="link"
            method="DELETE"
            path={`/jobs/${job.id}/finish`}
          >
            Not finished yet
          </ActionButton>
        </span>
      </section>
      {short ? (
        <Tip>
          <b className="block">For next time</b>A job like this needs{" "}
          {money(Math.ceil(goalPrice / 500) * 500)} to reach your goal of{" "}
          {money(job.hourlyCents)} an hour.
        </Tip>
      ) : null}
    </>
  );
}

export default async function JobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const trips = await loadJobTrips(job.id);
  const driven = sumTrips(trips);
  const { result } = job;
  const review = result ? await loadJobReview(job.id) : undefined;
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
      {result ? (
        <JobResult job={job} result={result} taxPercent={profile.taxPercent} />
      ) : null}
      <NextStep job={job} />
      {result && !job.isSample ? (
        <ReviewCard jobId={job.id} review={review} />
      ) : null}
      {job.stage === "working" && (job.owed || !job.invoice) ? (
        <section className="op-card flex flex-col gap-1">
          <h2 className="op-num text-xl">Is the work done?</h2>
          <p>Put in what you spent and see what you really made.</p>
          <Link className="op-link self-start" href={`/jobs/${job.id}/finish`}>
            Finish this job
          </Link>
        </section>
      ) : null}
      {job.tasks.length ? (
        <Checklist jobId={job.id} tasks={job.tasks} />
      ) : job.stage === "done" || job.stage === "lost" ? null : (
        <section className="op-card flex flex-col gap-1">
          <h2 className="op-num text-xl">Checklist</h2>
          <p>What to bring, do and not forget, all in one list.</p>
          <Link
            className="op-link self-start"
            href={`/jobs/${job.id}/checklist`}
          >
            Add a checklist
          </Link>
        </section>
      )}
      <PhotosCard job={job} />
      <section aria-label="Driving" className="op-card flex flex-col gap-1">
        <h2 className="op-num text-xl">Driving</h2>
        {trips.length ? (
          <p className="op-row">
            {milesText(driven.tenths)}
            <span>
              worth about <b>{money(driven.cents)}</b>
            </span>
          </p>
        ) : (
          <p>Miles you drive for a job can lower your taxes.</p>
        )}
        <span className="flex flex-wrap gap-x-6">
          <Link className="op-link" href={`/miles/new?job=${job.id}`}>
            Add a drive
          </Link>
          {trips.length ? (
            <Link className="op-link" href="/miles">
              See all miles
            </Link>
          ) : null}
        </span>
      </section>
      <section className="op-card flex flex-col gap-2">
        <div className="op-row">
          <h2 className="font-semibold">
            {result ? "Your price and guesses" : "Your price"}
          </h2>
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
            {result ? "You planned on" : "You should earn"} about{" "}
            <b>{money(Math.round(hourly / 100) * 100)}</b> an hour.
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
      {job.customerId ? (
        <Link
          className="op-card op-row min-h-[58px] py-2 font-bold"
          href={`/customers/${job.customerId}`}
        >
          <span className="min-w-0 break-words">
            {job.customerName}: contact and notes
          </span>
          <ChevronRight aria-hidden="true" className="flex-none" size={20} />
        </Link>
      ) : null}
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
      <section className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Use it again</h2>
        <p>
          Start a new job with these costs, hours and the checklist filled in.
        </p>
        <Link
          className="op-button op-button-plain"
          href={`/jobs/new?from=${job.id}`}
        >
          Do this job again
        </Link>
        <Link
          className="op-link self-start"
          href={`/templates/new?job=${job.id}`}
        >
          Save as a ready-made job
        </Link>
      </section>
      <DeleteButton
        next="/jobs"
        path={`/jobs/${job.id}`}
        question={
          review?.stars
            ? "Delete this job, its review and everything else in it? This cannot be undone."
            : undefined
        }
        what="job"
      />
    </Screen>
  );
}
