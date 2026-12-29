import type { Profit } from "@ownerpilot/contracts";

import { money } from "@/lib/owner/money";

const wholeDollars = (cents: number) => money(Math.round(cents / 100) * 100);

/** What was really made, and how each hour compares with the goal. */
export function ResultCard({
  title,
  profit,
  goalCents,
}: {
  title: string;
  profit: Profit;
  goalCents: number;
}) {
  const { profitCents, hourlyCents } = profit;
  const reached = hourlyCents !== null && hourlyCents >= goalCents;
  // The bar has room for a result up to a quarter above the goal, or more.
  const end = Math.max(goalCents * 1.25, hourlyCents ?? 0, 1);
  const place = (cents: number) =>
    `${Math.min(100, Math.max(0, (cents / end) * 100))}%`;
  return (
    <section
      aria-label={title}
      className="op-card flex flex-col items-center gap-2 text-center"
    >
      <span
        className={`rounded-full px-4 py-1.5 font-bold ${
          reached ? "bg-[var(--op-accent)]" : "bg-[var(--op-tint)]"
        }`}
      >
        {reached ? "Goal reached" : title}
      </span>
      <p className="op-num text-[64px] leading-none text-[var(--op-dark)]">
        {money(profitCents)}
      </p>
      {hourlyCents === null ? (
        <p>Add your time to see what each hour earned.</p>
      ) : (
        <>
          <p>
            {profitCents < 0 ? "You lost money on this one. " : ""}
            That’s <b>{wholeDollars(hourlyCents)}</b> an hour. Your goal is{" "}
            {money(goalCents)}.
          </p>
          <div aria-hidden="true" className="relative mt-1 w-full pb-7">
            <div className="h-5 overflow-hidden rounded-full bg-[var(--op-tint)]">
              <div
                className={`h-full rounded-full ${reached ? "bg-[var(--op-main)]" : "bg-[#17181c]"}`}
                style={{ width: place(hourlyCents) }}
              />
            </div>
            <span
              className="absolute -top-1 flex -translate-x-1/2 flex-col items-center text-sm font-bold"
              style={{ left: place(goalCents) }}
            >
              <span className="h-7 w-1 rounded bg-[#17181c]" />
              Goal
            </span>
          </div>
        </>
      )}
    </section>
  );
}

export function MoneyRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="flex flex-col gap-2">
      {rows.map(([label, value], index) => (
        <div key={index} className="op-row">
          <dt>{label}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
