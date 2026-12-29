import type { Trip } from "@ownerpilot/contracts";

/** "42 miles", "1 mile" or "7.5 miles", from tenths of a mile. */
export function milesText(tenths: number) {
  const miles = (tenths / 10).toLocaleString("en-US");
  return `${miles} ${tenths === 10 ? "mile" : "miles"}`;
}

/** Tenths of a mile from what someone typed. Null if it is not a distance. */
export function toTenths(text: string) {
  const clean = text.replace(/[,\s]/g, "");
  if (!/^\d*\.?\d*$/.test(clean) || !Number(clean)) return null;
  const tenths = Math.round(Number(clean) * 10);
  return tenths > 0 && tenths <= 100_000 ? tenths : null;
}

export function sumTrips(trips: Trip[]) {
  return {
    tenths: trips.reduce((sum, trip) => sum + trip.tenths, 0),
    cents: trips.reduce((sum, trip) => sum + trip.valueCents, 0),
  };
}
