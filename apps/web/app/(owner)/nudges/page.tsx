import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { Nudge } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { nudgeReason } from "@/lib/owner/nudges";
import { loadList, requirePart } from "@/lib/owner/server";

export default async function NudgesPage() {
  const profile = await requirePart("planner");
  const nudges = await loadList<Nudge>("/nudges");
  return (
    <Screen
      back="/customers"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="A short message to someone you know is the easiest way to get work."
      title="Who could book again"
      trade={profile.trade}
    >
      {nudges.length ? (
        <>
          <ul className="op-card py-1">
            {nudges.map((nudge) => (
              <li key={nudge.customerId} className="op-line last:border-0">
                <Link
                  className="op-row min-h-[70px] py-3"
                  href={`/nudges/${nudge.customerId}`}
                >
                  <span className="min-w-0">
                    <b className="block break-words">{nudge.name}</b>
                    <span className="block text-[15px] break-words">
                      {nudgeReason(nudge)}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="flex-none"
                    size={20}
                  />
                </Link>
              </li>
            ))}
          </ul>
          <Tip>Tap a name for a ready message. Nothing is sent for you.</Tip>
        </>
      ) : (
        <Tip>
          <b className="block">Nobody to write to right now</b>
          People show up here about 2 months after their last job, or when the
          day of a job from last year comes round again. Finished jobs need a
          customer’s name for this.
        </Tip>
      )}
      <Link className="op-button op-button-plain" href="/jobs/past">
        Add a job you did before
      </Link>
    </Screen>
  );
}
