import { Check } from "lucide-react";

import type { Job, Profile } from "@ownerpilot/contracts";

import { TradeArt } from "@/components/owner/trade-art";

/** What the customer sees, drawn as a ticket. */
export function PaperCard({
  profile,
  job,
  kind,
  number,
  facts,
  totalLabel,
  total,
  after,
}: {
  profile: Profile;
  job: Job;
  kind: string;
  number: string;
  facts: [string, string][];
  totalLabel: string;
  total: string;
  after?: [string, string][];
}) {
  return (
    <section
      aria-label={kind}
      className="relative rounded-[22px] bg-white shadow-[0_10px_24px_rgb(23_24_28/0.14)]"
    >
      <div className="relative min-h-[92px] overflow-hidden rounded-t-[22px] bg-[var(--op-accent)] px-5 py-4">
        <p className="op-num max-w-[calc(100%-110px)] text-[25px] leading-[1.05] break-words">
          {profile.businessName}
        </p>
        <p className="pt-1 font-semibold">
          {kind} {number}
        </p>
        <TradeArt
          className="absolute right-1.5 -bottom-6 size-28"
          trade={profile.trade}
        />
      </div>
      <div className="flex flex-col gap-3 px-5 pt-4 pb-5">
        <div>
          {job.customerName ? (
            <p className="op-quiet">For {job.customerName}</p>
          ) : null}
          <p className="op-num text-[21px]">{job.title}</p>
        </div>
        <ul className="flex flex-col gap-2.5">
          {job.includes.map((line) => (
            <li key={line} className="flex gap-2.5">
              <span className="grid size-[22px] flex-none place-items-center rounded-full bg-[var(--op-tint)] text-[var(--op-dark)]">
                <Check aria-hidden="true" size={14} strokeWidth={3} />
              </span>
              {line}
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-1">
          {facts.map(([label, value]) => (
            <div key={label} className="op-row">
              <dt className="op-quiet">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative mx-5 border-t-[3px] border-dashed border-[var(--op-main)]">
        <span
          aria-hidden="true"
          className="absolute -top-[15px] -left-[33px] size-[26px] rounded-full bg-[var(--op-tint)]"
        />
        <span
          aria-hidden="true"
          className="absolute -top-[15px] -right-[33px] size-[26px] rounded-full bg-[var(--op-tint)]"
        />
      </div>
      <div className="px-5 pt-4 pb-4">
        <div className="op-row">
          <span className="text-lg font-bold">{totalLabel}</span>
          <span className="op-num text-[44px] leading-none text-[var(--op-main)]">
            {total}
          </span>
        </div>
        {after?.map(([label, value]) => (
          <div key={label} className="op-row pt-2">
            <span>{label}</span>
            <span className="font-bold">{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
