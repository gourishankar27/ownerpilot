/**
 * The suggested price. It always covers the costs, the person's time at their
 * hourly goal, and a cushion for surprises. Money is whole cents throughout.
 */

export const CUSHION_PERCENT = 10;

export type PriceParts = {
  /** What the customer pays. */
  price: number;
  costs: number;
  time: number;
  /** The cushion for surprises, plus what rounding up to a tidy price added. */
  cushion: number;
  /** What the marketplace keeps. Zero for jobs. */
  fee: number;
};

export function timeCents(minutes: number, hourlyCents: number) {
  return Math.round((minutes * hourlyCents) / 60);
}

export function sumCents(costs: { cents: number }[]) {
  return costs.reduce((total, cost) => total + cost.cents, 0);
}

function withCushion(costs: number, time: number) {
  return costs + time + Math.ceil(((costs + time) * CUSHION_PERCENT) / 100);
}

/** Rounds up to the next $5. */
export function suggestJobPrice(input: {
  costs: number;
  minutes: number;
  hourlyCents: number;
}): PriceParts {
  const time = timeCents(input.minutes, input.hourlyCents);
  const price = Math.ceil(withCushion(input.costs, time) / 500) * 500;
  return {
    price,
    costs: input.costs,
    time,
    cushion: price - input.costs - time,
    fee: 0,
  };
}

type Fee = { feeBps: number; feeFixedCents: number };

export function feeCents(price: number, fee: Fee) {
  return Math.round((price * fee.feeBps) / 10000) + fee.feeFixedCents;
}

/** The smallest price that leaves `needed` after the marketplace fee. */
export function priceToKeep(needed: number, fee: Fee) {
  let price = Math.ceil(
    ((needed + fee.feeFixedCents) * 10000) / (10000 - fee.feeBps),
  );
  // The fee is rounded to a cent, so step to the exact smallest price.
  while (price > 0 && price - 1 - feeCents(price - 1, fee) >= needed)
    price -= 1;
  while (price - feeCents(price, fee) < needed) price += 1;
  return price;
}

/** Rounds up to the next price that ends in .99. */
export function suggestProductPrice(
  input: { costs: number; minutes: number; hourlyCents: number } & Fee,
): PriceParts {
  const time = timeCents(input.minutes, input.hourlyCents);
  const needed = withCushion(input.costs, time);
  if (needed === 0) {
    return { price: 0, costs: 0, time: 0, cushion: 0, fee: 0 };
  }
  const price = Math.ceil((priceToKeep(needed, input) + 1) / 100) * 100 - 1;
  const fee = feeCents(price, input);
  return {
    price,
    costs: input.costs,
    time,
    cushion: price - fee - input.costs - time,
    fee,
  };
}

/** What one hour earns at a price, after costs and fees. Null without hours. */
export function hourlyAt(
  price: number,
  input: { costs: number; minutes: number; fee?: number },
) {
  if (input.minutes <= 0) return null;
  return Math.round(
    ((price - (input.fee ?? 0) - input.costs) * 60) / input.minutes,
  );
}

export type OfferAnswer =
  /** Covers the costs, the time and the usual cushion. */
  | "yes"
  /** Reaches the hourly goal, with less than the usual cushion. */
  | "tight"
  /** Covers the costs, but pays less than the goal. */
  | "low"
  /** Does not even cover the costs. */
  | "loss"
  /** Nothing to compare yet. */
  | "unknown";

/** Whether an offered price is worth it, and the least that would be. */
export function judgeOffer(input: {
  offer: number;
  costs: number;
  minutes: number;
  hourlyCents: number;
}): { answer: OfferAnswer; needed: number } {
  const { offer, costs, minutes } = input;
  const { price, time } = suggestJobPrice(input);
  // The least that reaches the goal, up to the next $5 but never past the
  // price the app suggests.
  const needed = Math.min(price, Math.ceil((costs + time) / 500) * 500);
  if (offer < costs) return { answer: "loss", needed };
  if (offer === 0 || minutes <= 0) return { answer: "unknown", needed };
  if (offer < costs + time) return { answer: "low", needed };
  return {
    answer: offer < withCushion(costs, time) ? "tight" : "yes",
    needed,
  };
}
