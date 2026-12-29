/** Pricing, quotes, payments and profit. Money is always whole cents. */

export type TradeKey =
  "chef" | "bar" | "mech" | "dev" | "sell" | "clean" | "photo" | "other";

export type ProfileInput = {
  trade: TradeKey;
  /** What the person calls their work when `trade` is "other". */
  tradeLabel: string;
  hourlyCents: number;
  businessName: string;
  email: string;
  phone: string;
};

export type Profile = ProfileInput & { sells: "jobs" | "products" };
