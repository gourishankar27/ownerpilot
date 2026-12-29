import type { Nudge } from "@ownerpilot/contracts";

import { monthName } from "@/lib/owner/dates";

const count = (days: number, size: number, word: string) => {
  const many = Math.round(days / size);
  return many === 1 ? `a ${word}` : `${many} ${word}s`;
};

/** "3 weeks", "2 months" or "a year". */
export function longAgo(days: number) {
  if (days < 56) return count(days, 7, "week");
  if (days < 350) return count(days, 30.4, "month");
  return count(days, 365, "year");
}

/** Why it is a good time to write to them. */
export function nudgeReason(nudge: Nudge) {
  if (nudge.kind === "year")
    return `You did ${nudge.jobTitle} for them last ${monthName(nudge.doneOn)}.`;
  const since = `It has been ${longAgo(nudge.daysSince)} since ${nudge.jobTitle}.`;
  return nudge.usualDays
    ? `${since} They usually book every ${longAgo(nudge.usualDays).replace(/^a /, "")}.`
    : since;
}

/** A message to start from. */
export function nudgeMessage(nudge: Nudge, businessName: string) {
  const start = `Hi ${nudge.name.split(" ")[0]}!`;
  const ask =
    nudge.kind === "year"
      ? `Thank you again for having me for ${nudge.jobTitle} last ${monthName(nudge.doneOn)}. Are you planning something this year? My calendar is filling up, so tell me the day and I will hold it for you.`
      : `Thank you again for having me for ${nudge.jobTitle}. Is there anything coming up that I can help with? I would love to work with you again.`;
  return `${start} ${ask}\n\n${businessName}`;
}
