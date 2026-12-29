import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";

import type { Job, Summary } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { MoneyRows } from "@/components/owner/result-card";
import { Screen, Tip } from "@/components/owner/screen";
import { HourlyBars, MonthBars, SpanPicker } from "@/components/owner/summary";
import { ShareYear } from "@/components/owner/share-paper";
import { WorkList } from "@/components/owner/work-list";
import { addDays, monthName, shortDate, todayIn } from "@/lib/owner/dates";
import { milesText } from "@/lib/owner/miles";
import { hoursText, money, shareOf, wholeDollars } from "@/lib/owner/money";
import { loadList, loadSummary, requireProfile } from "@/lib/owner/server";
import { spans, spanWords, toDay } from "@/lib/owner/spans";

function heading(summary: Summary) {
  const { totals } = summary;
  const made = totals.profit.profitCents;
  const when = spanWords(summary);
  if (!totals.jobs && !totals.sold)
    return summary.isNow ? `Nothing finished ${when} yet` : `Nothing ${when}`;
  return `You ${made < 0 ? "lost" : "made"} ${money(Math.abs(made))} ${when}`;
}

const rows = (...list: (false | [string, string])[]) =>
  list.filter((row): row is [string, string] => row !== false);

function TotalsCard({
  summary,
  taxPercent,
}: {
  summary: Summary;
  taxPercent: number;
}) {
  const { span, totals, before, isNow } = summary;
  const { profit } = totals;
  const forTax = shareOf(profit.profitCents, taxPercent);
  const compared =
    span === "week"
      ? isNow
        ? "Last week"
        : "The week before"
      : `In ${span === "month" ? monthName(before.startsOn) : before.startsOn.slice(0, 4)}`;
  return (
    <section aria-label="Totals" className="op-card flex flex-col gap-3">
      <MoneyRows
        rows={rows(
          totals.jobs > 0 && ["Jobs finished", String(totals.jobs)],
          totals.sold > 0 && [
            "Products sold",
            totals.sold.toLocaleString("en-US"),
          ],
          ["You charged", money(profit.incomeCents)],
          profit.feeCents > 0 && ["Marketplace fees", money(-profit.feeCents)],
          ["Costs", money(-profit.costCents)],
          ["You made", money(profit.profitCents)],
          ["Your time", hoursText(profit.minutes)],
          profit.hourlyCents !== null && [
            "Each hour made",
            wholeDollars(profit.hourlyCents),
          ],
        )}
      />
      {before.jobs || before.sold ? (
        <p>
          {compared} you made <b>{money(before.profit.profitCents)}</b>.
        </p>
      ) : null}
      {forTax ? (
        <Link className="op-link self-start" href="/tax">
          Keep about {money(forTax)} of it for tax
        </Link>
      ) : null}
    </section>
  );
}

function CameIn({ summary }: { summary: Summary }) {
  const { receivedCents, tenths, milesCents } = summary;
  if (!receivedCents && !tenths) return null;
  return (
    <section aria-label="Also" className="op-card">
      <MoneyRows
        rows={rows(
          receivedCents > 0 && ["Money that came in", money(receivedCents)],
          tenths > 0 && [
            "You drove",
            `${milesText(tenths)}, worth ${money(milesCents)}`,
          ],
        )}
      />
      {receivedCents ? (
        <p className="op-quiet pt-2 text-[15px]">
          The money counts what customers paid on these days, also for older
          jobs.
        </p>
      ) : null}
    </section>
  );
}

/** Work with a day in the coming week that the customer said yes to. */
function ComingUp({ jobs, today }: { jobs: Job[]; today: string }) {
  const last = addDays(today, 6);
  const soon = jobs
    .filter(
      (job) =>
        job.stage === "working" &&
        job.workDate &&
        job.workDate >= today &&
        job.workDate <= last,
    )
    .sort((a, b) => a.workDate!.localeCompare(b.workDate!));
  if (!soon.length) return null;
  return (
    <section
      aria-label="Coming up in the next 7 days"
      className="flex flex-col gap-2"
    >
      <h2 className="op-num px-1 text-xl">Coming up in the next 7 days</h2>
      <WorkList
        items={soon.map((job) => ({
          href: `/jobs/${job.id}`,
          title: job.title,
          detail: [
            job.workDate === today ? "Today" : shortDate(job.workDate!),
            job.customerName,
          ]
            .filter(Boolean)
            .join(", "),
          amount: money(job.priceCents),
          sample: job.isSample,
        }))}
      />
    </section>
  );
}

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ span: string; day?: string[] }>;
}) {
  const profile = await requireProfile();
  const { span: asked, day: days = [] } = await params;
  const span = spans.find((item) => item.span === asked)?.span;
  const today = todayIn(profile.timeZone);
  const day = days.length ? toDay(days[0], today) : today;
  if (!span || !day || days.length > 1) notFound();
  const selling = profile.sells === "products";
  const summary = await loadSummary(span, day);
  const thisWeek = span === "week" && summary.isNow;
  const jobs = thisWeek ? await loadList<Job>("/jobs") : [];
  const { totals, costs, earners } = summary;
  const any = totals.jobs > 0 || totals.sold > 0;
  const goal = profile.hourlyCents;
  const lowest = earners.findLast(
    (earner) => earner.profit.hourlyCents !== null,
  );
  const low = lowest?.profit.hourlyCents ?? goal;
  return (
    <Screen
      back="/home"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title={heading(summary)}
      trade={profile.trade}
    >
      <SpanPicker summary={summary} today={today} />
      {any ? (
        <TotalsCard summary={summary} taxPercent={profile.taxPercent} />
      ) : summary.isNow ? (
        <Tip>
          {selling
            ? "Add a sale to a product and it is counted here."
            : "Finish a job and it is counted here."}
        </Tip>
      ) : null}
      {summary.months.length && any ? (
        <MonthBars months={summary.months} />
      ) : null}
      <HourlyBars earners={earners} goalCents={goal} />
      {lowest && low < goal ? (
        <Link
          className="flex flex-col gap-1 rounded-[22px] bg-[var(--op-accent)] p-[18px]"
          href={`/${lowest.kind}s/${lowest.id}`}
        >
          <span className="op-num text-xl break-words">
            Ask more for {lowest.title}
          </span>
          <span className="op-row">
            It earned {wholeDollars(low)} an hour, below your {money(goal)}{" "}
            goal.
            <ChevronRight aria-hidden="true" className="flex-none" size={20} />
          </span>
        </Link>
      ) : null}
      {costs.length ? (
        <section
          aria-label="What you spent"
          className="op-card flex flex-col gap-3"
        >
          <h2 className="op-num text-xl">What you spent</h2>
          <MoneyRows
            rows={costs.map(({ label, cents }) => [label, money(cents)])}
          />
        </section>
      ) : null}
      <CameIn summary={summary} />
      {span === "year" && (any || summary.receivedCents || summary.tenths) ? (
        <section
          aria-label="For your tax pro"
          className="op-card flex flex-col gap-3"
        >
          <h2 className="op-num text-xl">For your tax pro</h2>
          <p>
            A PDF of the year{summary.isNow ? " so far" : ""}: the money that
            came in, what you spent and your miles. Send it, or keep it.
          </p>
          <ShareYear year={summary.startsOn.slice(0, 4)} />
        </section>
      ) : null}
      {span === "year" && any ? (
        <Link
          className="op-card op-row min-h-[58px] py-2 font-bold"
          href={`/year/${summary.startsOn.slice(0, 4)}`}
        >
          Your year as a picture to share
          <ChevronRight aria-hidden="true" className="flex-none" size={20} />
        </Link>
      ) : null}
      {thisWeek ? <ComingUp jobs={jobs} today={today} /> : null}
      <p className="op-quiet px-1 text-[15px]">
        {selling
          ? "Counts the sales you added."
          : "Counts the jobs you finished, paid or not."}{" "}
        Before taxes. Samples are not counted.
      </p>
    </Screen>
  );
}
