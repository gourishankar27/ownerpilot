import type { Span, Summary } from "@ownerpilot/contracts";

import { addDays, monthName, shortDate } from "@/lib/owner/dates";

export const spans: { span: Span; label: string }[] = [
  { span: "week", label: "Week" },
  { span: "month", label: "Month" },
  { span: "year", label: "Year" },
];

const year = (day: string) => day.slice(0, 4);

/** "Dec 21 to Dec 27", "December", "December 2025" or "2025". */
export function spanDates(
  { span, startsOn, endsOn, isNow }: Summary,
  today: string,
) {
  if (span === "week") {
    const range = `${shortDate(startsOn)} to ${shortDate(endsOn)}`;
    return isNow || year(endsOn) === year(today)
      ? range
      : `${range}, ${year(endsOn)}`;
  }
  if (span === "year") return year(startsOn);
  return year(startsOn) === year(today)
    ? monthName(startsOn)
    : `${monthName(startsOn)} ${year(startsOn)}`;
}

/** Fits after "You made $100": "this week", "that week" or "in December". */
export function spanWords({ span, startsOn, isNow }: Summary) {
  if (isNow) return `this ${span}`;
  if (span === "week") return "that week";
  return `in ${span === "month" ? monthName(startsOn) : year(startsOn)}`;
}

/** A real day the summary can show, or null. */
export function toDay(text: string, today: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(text) || text > today) return null;
  const time = Date.parse(`${text}T12:00:00Z`);
  return !Number.isNaN(time) && addDays(text, 0) === text ? text : null;
}
