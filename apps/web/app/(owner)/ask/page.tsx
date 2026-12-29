import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";

import type { Helper, Job, Numbers, Totals } from "@ownerpilot/contracts";

import { AskForm } from "@/components/owner/ask-form";
import { OwnerNav } from "@/components/owner/nav";
import { owedTotals } from "@/components/owner/owed";
import { MoneyRows } from "@/components/owner/result-card";
import { Screen } from "@/components/owner/screen";
import { owedText } from "@/lib/owner/items";
import { monthName } from "@/lib/owner/dates";
import { hoursText, money, wholeDollars } from "@/lib/owner/money";
import { loadList, loadWork, requireProfile } from "@/lib/owner/server";

function Question({
  title,
  open,
  children,
}: {
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="op-line group last:border-0" open={open}>
      <summary className="op-row min-h-[62px] cursor-pointer list-none font-bold">
        {title}
        <span className="grid size-8 flex-none place-items-center rounded-full bg-[var(--op-tint)] group-open:rotate-45 group-open:bg-[var(--op-accent)]">
          <Plus aria-hidden="true" size={18} strokeWidth={3} />
        </span>
      </summary>
      <div className="flex flex-col gap-2 pb-4">{children}</div>
    </details>
  );
}

const Big = ({ children }: { children: React.ReactNode }) => (
  <p className="op-num text-[44px] leading-none text-[var(--op-dark)]">
    {children}
  </p>
);

function Made({
  totals,
  selling,
  href,
}: {
  totals: Totals;
  selling: boolean;
  href?: string;
}) {
  const { profit, jobs, sold } = totals;
  if (!jobs && !sold)
    return (
      <p>
        Nothing yet.{" "}
        {selling
          ? "Add a sale to a product and it is counted here."
          : "Finish a job and it is counted here."}
      </p>
    );
  return (
    <>
      <Big>{money(profit.profitCents)}</Big>
      <MoneyRows
        rows={[
          ...(jobs ? ([["Jobs finished", String(jobs)]] as const) : []),
          ...(sold ? ([["Products sold", String(sold)]] as const) : []),
          ["Money in", money(profit.incomeCents)] as const,
          ...(profit.feeCents
            ? ([["Marketplace fees", money(-profit.feeCents)]] as const)
            : []),
          ["Costs", money(-profit.costCents)] as const,
          ["Your time", hoursText(profit.minutes)] as const,
          ...(profit.hourlyCents === null
            ? []
            : ([
                ["Each hour made", wholeDollars(profit.hourlyCents)],
              ] as const)),
        ].map(([label, value]): [string, string] => [label, value])}
      />
      {href ? (
        <Link className="op-link self-start" href={href}>
          See more about it
        </Link>
      ) : null}
    </>
  );
}

/** Common questions are answered without AI. Anything else goes to the helper. */
export default async function AskPage() {
  const profile = await requireProfile();
  const selling = profile.sells === "products";
  const [numbers, jobs, helper] = await Promise.all([
    loadWork<Numbers>("/numbers"),
    loadList<Job>("/jobs"),
    loadWork<Helper>("/helper"),
  ]);
  if (!numbers || !helper) throw new Error("The numbers did not load.");
  const { thisMonth, lastMonth, thisYear, best } = numbers;
  const owing = jobs.filter((job) => job.owed && !job.isSample);
  const owed = owedTotals(jobs);
  const names = owing
    .sort((a, b) => (b.owed?.daysLate ?? 0) - (a.owed?.daysLate ?? 0))
    .slice(0, 3);
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="Answers from your own numbers."
      title="Ask about your business"
      trade={profile.trade}
    >
      {helper.on ? <AskForm helper={helper} selling={selling} /> : null}
      <section aria-label="Quick answers" className="op-card py-1">
        {helper.on ? (
          <div className="op-line pt-3 pb-2">
            <h2 className="op-num text-xl">Quick answers</h2>
            <p className="op-quiet text-[15px]">
              These never use up a question.
            </p>
          </div>
        ) : null}
        <Question open={!helper.on} title="What did I make this month?">
          <Made href="/summary/month" selling={selling} totals={thisMonth} />
        </Question>
        <Question
          title={`What did I make in ${monthName(lastMonth.startsOn)}?`}
        >
          <Made
            href={`/summary/month/${lastMonth.startsOn}`}
            selling={selling}
            totals={lastMonth}
          />
        </Question>
        <Question title="What did I make this year?">
          <Made href="/summary/year" selling={selling} totals={thisYear} />
        </Question>
        {selling && !jobs.length ? null : (
          <Question title="Who owes me?">
            {owing.length ? (
              <>
                <Big>{money(owed.cents)}</Big>
                <ul className="flex flex-col gap-2">
                  {names.map((job) => (
                    <li key={job.id} className="op-row">
                      <span className="min-w-0 break-words">
                        <b>{job.customerName || job.title}</b>. {owedText(job)}
                      </span>
                      <b>{money(job.owed?.cents ?? 0)}</b>
                    </li>
                  ))}
                </ul>
                <Link className="op-link self-start" href="/owed">
                  See everyone who owes you
                </Link>
              </>
            ) : (
              <p>Nobody owes you right now.</p>
            )}
          </Question>
        )}
        <Question title="What pays me best?">
          {best.length ? (
            <ul>
              {best.map(({ kind, id, title, profit }) => (
                <li key={id}>
                  <Link className="op-row min-h-12" href={`/${kind}s/${id}`}>
                    <span className="min-w-0 break-words font-semibold">
                      {title}
                    </span>
                    <span className="flex flex-none items-center gap-1">
                      <b>{wholeDollars(profit.hourlyCents ?? 0)}</b> an hour
                      <ChevronRight aria-hidden="true" size={18} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {selling
                ? "Add a sale with your time, and your best products show here."
                : "Finish a job with your time, and your best ones show here."}
            </p>
          )}
        </Question>
      </section>
      <p className="op-quiet px-1 text-[15px]">
        {selling
          ? "Counts the sales you added."
          : "Counts the jobs you finished, paid or not."}{" "}
        Before taxes. Samples are not counted.
      </p>
    </Screen>
  );
}
