import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { Job } from "@ownerpilot/contracts";

import { money } from "@/lib/owner/money";

/** What everyone owes together. Samples are not real money. */
export function owedTotals(jobs: Job[]) {
  const real = jobs.filter((job) => job.owed && !job.isSample);
  const sum = (list: Job[]) =>
    list.reduce((total, job) => total + (job.owed?.cents ?? 0), 0);
  const late = real.filter((job) => job.owed?.daysLate);
  return { cents: sum(real), late: late.length, lateCents: sum(late) };
}

export function OwedCard({ jobs }: { jobs: Job[] }) {
  const { cents, late } = owedTotals(jobs);
  if (!cents) return null;
  return (
    <Link className="op-card op-row" href="/owed">
      <span>
        <span className="block font-semibold">You are owed</span>
        <span className="op-num text-[34px] leading-tight">{money(cents)}</span>
      </span>
      <span className="flex items-center gap-1 font-bold">
        {late ? `${late} late` : "See who"}
        <ChevronRight aria-hidden="true" size={20} />
      </span>
    </Link>
  );
}
