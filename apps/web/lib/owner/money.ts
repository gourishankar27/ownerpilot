const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const exact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** "$45" for whole dollars, "$27.99" when there are cents. */
export function money(cents: number) {
  return cents % 100 === 0
    ? whole.format(cents / 100)
    : exact.format(cents / 100);
}

/** Rounded, for hourly pay: "$51". */
export const wholeDollars = (cents: number) =>
  money(Math.round(cents / 100) * 100);

/** A share of an amount in whole dollars, such as what to keep for tax. */
export function shareOf(cents: number, percent: number) {
  return Math.round((Math.max(cents, 0) * percent) / 10000) * 100;
}

/** Minutes as hours: "8 hours", "1.5 hours". */
export function hoursText(minutes: number) {
  const hours = +(minutes / 60).toFixed(2);
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

/** What someone typed, such as "1,250.50" or "$45", in cents. Null if it is not an amount. */
export function toCents(text: string) {
  const clean = text.replace(/[$,\s]/g, "");
  if (clean === "") return 0;
  if (!/^\d*\.?\d{0,2}$/.test(clean) || clean === ".") return null;
  return Math.round(Number(clean) * 100);
}

/** Cents as text for an input: empty for zero. */
export function fromCents(cents: number) {
  if (cents === 0) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
