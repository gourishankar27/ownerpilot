import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { Earner, Span, Summary, Totals } from "@ownerpilot/contracts";

import { addDays, monthName } from "@/lib/owner/dates";
import { money, wholeDollars } from "@/lib/owner/money";
import { spanDates, spans } from "@/lib/owner/spans";

/** This week on the home screen. Hidden until there is something to show. */
export function WeekCard({ week }: { week: Summary }) {
  const { totals, before } = week;
  const any = totals.jobs + totals.sold;
  const last = before.jobs + before.sold;
  if (!any && !last) return null;
  return (
    <Link className="op-card op-row" href="/summary/week">
      <span>
        <span className="block font-semibold">Your week</span>
        <span className="op-num block text-[34px] leading-tight">
          {money(totals.profit.profitCents)}
        </span>
        {last ? (
          <span className="op-quiet block text-[15px]">
            Last week {money(before.profit.profitCents)}
          </span>
        ) : null}
      </span>
      <span className="flex items-center gap-1 font-bold">
        {any ? "See how it went" : "Nothing finished yet"}
        <ChevronRight aria-hidden="true" className="flex-none" size={20} />
      </span>
    </Link>
  );
}

const arrow =
  "grid size-11 flex-none place-items-center rounded-full bg-[var(--op-tint)] text-[var(--op-dark)]";

/** Week, month or year, and the arrows to the one before and after. */
export function SpanPicker({
  summary,
  today,
}: {
  summary: Summary;
  today: string;
}) {
  const { span, startsOn, endsOn, isNow, firstOn } = summary;
  const to = (to: Span, day: string) =>
    `/summary/${to}${day >= today ? "" : `/${day}`}`;
  return (
    <nav
      aria-label="Which days"
      className="op-card flex flex-col gap-2 px-3 py-3"
    >
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-[var(--op-tint)] p-1">
        {spans.map((item) => (
          <Link
            key={item.span}
            aria-current={item.span === span ? "page" : undefined}
            className={`grid min-h-11 place-items-center rounded-xl font-bold ${
              item.span === span
                ? "bg-[var(--op-main)] text-white"
                : "text-[var(--op-dark)]"
            }`}
            href={to(item.span, endsOn)}
          >
            {item.label}
          </Link>
        ))}
      </div>
      <div className="op-row min-h-11">
        {firstOn && firstOn < startsOn ? (
          <Link
            aria-label={`The ${span} before`}
            className={arrow}
            href={to(span, addDays(startsOn, -1))}
          >
            <ChevronLeft aria-hidden="true" size={22} strokeWidth={3} />
          </Link>
        ) : (
          <span className="size-11" />
        )}
        <h2 className="text-center font-bold">{spanDates(summary, today)}</h2>
        {isNow ? (
          <span className="size-11" />
        ) : (
          <Link
            aria-label={`The ${span} after`}
            className={arrow}
            href={to(span, addDays(endsOn, 1))}
          >
            <ChevronRight aria-hidden="true" size={22} strokeWidth={3} />
          </Link>
        )}
      </div>
    </nav>
  );
}

const MOST_BARS = 8;

/** One bar for each job or product, against the hourly goal. */
export function HourlyBars({
  earners,
  goalCents,
}: {
  earners: Earner[];
  goalCents: number;
}) {
  const shown = earners.filter((earner) => earner.profit.hourlyCents !== null);
  if (!shown.length) return null;
  const end = Math.max(
    goalCents * 1.25,
    ...shown.map((earner) => earner.profit.hourlyCents ?? 0),
  );
  const place = (cents: number) =>
    `${Math.min(100, Math.max(0, (cents / end) * 100))}%`;
  return (
    <section
      aria-label="What each hour earned"
      className="op-card flex flex-col gap-3"
    >
      <div className="op-row">
        <h2 className="font-bold">What each hour earned</h2>
        <span className="flex-none text-[15px]">Goal {money(goalCents)}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {shown.slice(0, MOST_BARS).map(({ kind, id, title, profit }) => {
          const hourly = profit.hourlyCents ?? 0;
          return (
            <li key={id}>
              <Link
                className="flex min-h-11 flex-col gap-1.5"
                href={`/${kind}s/${id}`}
              >
                <span className="op-row">
                  <span className="min-w-0 break-words">{title}</span>
                  <span className="op-num flex-none text-xl">
                    {wholeDollars(hourly)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="relative block h-6 rounded-lg bg-[var(--op-tint)]"
                >
                  <span
                    className={`block h-full rounded-lg ${hourly >= goalCents ? "bg-[var(--op-main)]" : "bg-[#17181c]"}`}
                    style={{ width: place(hourly) }}
                  />
                  <span
                    className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded bg-[#17181c] ring-2 ring-white"
                    style={{ left: place(goalCents) }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown.length > MOST_BARS ? (
        <p className="op-quiet text-[15px]">
          And {shown.length - MOST_BARS} more that earned less.
        </p>
      ) : null}
    </section>
  );
}

/** What was made in each month of a year. */
export function MonthBars({ months }: { months: Totals[] }) {
  const most = Math.max(...months.map((month) => month.profit.profitCents), 1);
  return (
    <section
      aria-label="Month by month"
      className="op-card flex flex-col gap-2"
    >
      <h2 className="font-bold">Month by month</h2>
      <ul>
        {months.map(({ startsOn, profit }) => (
          <li key={startsOn}>
            <Link
              className="grid min-h-11 grid-cols-[44px_1fr_auto] items-center gap-2.5"
              href={`/summary/month/${startsOn}`}
            >
              <span>
                <span aria-hidden="true">
                  {monthName(startsOn).slice(0, 3)}
                </span>
                <span className="sr-only">{monthName(startsOn)}</span>
              </span>
              <span
                aria-hidden="true"
                className="h-5 rounded-md bg-[var(--op-tint)]"
              >
                <span
                  className="block h-full rounded-md bg-[var(--op-main)]"
                  style={{
                    width: `${(Math.max(0, profit.profitCents) / most) * 100}%`,
                  }}
                />
              </span>
              <b className="min-w-14 text-right">
                {wholeDollars(profit.profitCents)}
              </b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
