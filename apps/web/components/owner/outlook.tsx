import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { MonthAhead, Outlook } from "@ownerpilot/contracts";

import { monthName } from "@/lib/owner/dates";
import { hoursText, money, wholeDollars } from "@/lib/owner/money";

const jobsText = (jobs: number) => `${jobs} ${jobs === 1 ? "job" : "jobs"}`;

/** What to say about a slow month, or nothing. */
export function slowNews({ thisMonth, nextIsSlow, ahead }: Outlook) {
  if (thisMonth.slow) {
    const sure = thisMonth.madeCents + thisMonth.bookedCents;
    return {
      title: "This month looks slow",
      text: `${wholeDollars(sure)} made or booked. By this day you usually have ${wholeDollars(thisMonth.usualCents)}.`,
    };
  }
  if (nextIsSlow) {
    const [next] = ahead;
    const month = monthName(next.startsOn);
    return {
      title: `${month} is often slow`,
      text: `Last year you made ${wholeDollars(next.lastYear.profit.profitCents)} in ${month}. ${
        next.bookedJobs
          ? `You have ${jobsText(next.bookedJobs)} booked so far.`
          : "Now is a good time to fill it."
      }`,
    };
  }
  return null;
}

/** On Home, only when a month looks slow. */
export function SlowCard({ outlook }: { outlook: Outlook }) {
  const news = slowNews(outlook);
  if (!news) return null;
  return (
    <Link
      className="op-row rounded-[22px] bg-[var(--op-accent)] p-[18px]"
      href="/months"
    >
      <span className="min-w-0">
        <span className="op-num block text-xl">{news.title}</span>
        <span className="block">{news.text}</span>
      </span>
      <ChevronRight aria-hidden="true" className="flex-none" size={20} />
    </Link>
  );
}

/** The best month of the coming year, and what it took. */
export function BusiestMonth({
  ahead,
  selling,
}: {
  ahead: MonthAhead[];
  selling: boolean;
}) {
  const best = ahead.reduce((a, b) =>
    b.lastYear.profit.profitCents > a.lastYear.profit.profitCents ? b : a,
  );
  const { profit, jobs, sold } = best.lastYear;
  const month = monthName(best.startsOn);
  const before = monthName(
    `${best.startsOn.slice(0, 4)}-${String(((Number(best.startsOn.slice(5, 7)) + 10) % 12) + 1).padStart(2, "0")}-01`,
  );
  // Jobs from before the app have their costs in one sum, without a name.
  const spent = best.spent.filter(({ label }) => label !== "Costs");
  const took = [
    jobs ? jobsText(jobs) : "",
    sold ? `${sold.toLocaleString("en-US")} sold` : "",
    profit.minutes ? hoursText(profit.minutes) : "",
  ].filter(Boolean);
  return (
    <section
      aria-label="Your busiest month"
      className="op-card flex flex-col gap-2"
    >
      <h2 className="font-bold text-[var(--op-dark)]">Your busiest month</h2>
      <p className="op-num text-[40px] leading-none">{month}</p>
      <p>
        In {best.lastYear.startsOn.slice(0, 4)} you made{" "}
        <b>{wholeDollars(profit.profitCents)}</b>
        {took.length ? ` with ${took.join(" and ")}` : ""}.
      </p>
      {spent.length ? (
        <p>
          You spent the most on{" "}
          {spent
            .map(({ label, cents }) => `${label} (${money(cents)})`)
            .join(", ")}
          .
        </p>
      ) : null}
      <p>
        <b>Get ready in {before}:</b>{" "}
        {selling
          ? "make or order extra stock, and check that your price still covers the costs."
          : "write to people who booked then, keep days free, and check that your price still pays you well."}
      </p>
    </section>
  );
}

const levels = { busy: "Busy", usual: "", slow: "Slow" };

/** The next twelve months as they went last time. */
export function MonthsAhead({ ahead }: { ahead: MonthAhead[] }) {
  const most = Math.max(
    ...ahead.map((month) => month.lastYear.profit.profitCents),
    1,
  );
  return (
    <section
      aria-label="The months ahead"
      className="op-card flex flex-col gap-3"
    >
      <h2 className="font-bold">What you made last time</h2>
      <ul className="flex flex-col gap-3">
        {ahead.map(({ startsOn, lastYear, level, bookedJobs, bookedCents }) => {
          const made = lastYear.profit.profitCents;
          return (
            <li key={startsOn} className="flex flex-col gap-1">
              <span className="op-row">
                <span className="flex items-center gap-2 font-semibold">
                  {monthName(startsOn)}
                  {levels[level] ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                        level === "busy"
                          ? "bg-[var(--op-accent)]"
                          : "bg-[var(--op-tint)]"
                      }`}
                    >
                      {levels[level]}
                    </span>
                  ) : null}
                </span>
                <b>{wholeDollars(made)}</b>
              </span>
              <span
                aria-hidden="true"
                className="h-4 rounded-md bg-[var(--op-tint)]"
              >
                <span
                  className="block h-full rounded-md bg-[var(--op-main)]"
                  style={{ width: `${(Math.max(0, made) / most) * 100}%` }}
                />
              </span>
              {bookedJobs ? (
                <span className="text-[15px]">
                  Booked now: {jobsText(bookedJobs)}, about{" "}
                  {wholeDollars(bookedCents)}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
