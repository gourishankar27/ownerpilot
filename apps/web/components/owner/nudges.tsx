import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { Nudge } from "@ownerpilot/contracts";

import { nudgeReason } from "@/lib/owner/nudges";

/** The best person to write to, with a way to the rest. Hidden without any. */
export function NudgeCard({ nudges }: { nudges: Nudge[] }) {
  if (!nudges.length) return null;
  const [first, ...rest] = nudges;
  return (
    <Link
      className="op-card op-row"
      href={rest.length ? "/nudges" : `/nudges/${first.customerId}`}
    >
      <span className="min-w-0">
        <span className="op-num block text-xl break-words">
          {first.name} could book again
        </span>
        <span className="block break-words">{nudgeReason(first)}</span>
        {rest.length ? (
          <span className="block font-bold text-[var(--op-dark)]">
            And {rest.length} more
          </span>
        ) : null}
      </span>
      <ChevronRight aria-hidden="true" className="flex-none" size={20} />
    </Link>
  );
}
