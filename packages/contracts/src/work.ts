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

export type Cost = { label: string; cents: number };

export type JobInput = {
  title: string;
  customerName: string;
  costs: Cost[];
  minutes: number;
  hourlyCents: number;
  priceCents: number;
  isSample: boolean;
};

export type JobStage = "priced" | "quoted" | "working" | "done";

export type Job = JobInput & { id: string; stage: JobStage; createdAt: string };

export type MarketplaceKey =
  "etsy" | "amazon" | "ebay" | "site" | "person" | "other";

export type ProductInput = {
  name: string;
  costs: Cost[];
  minutes: number;
  hourlyCents: number;
  marketplace: MarketplaceKey;
  /** The marketplace's share in hundredths of a percent: 1500 is 15%. */
  feeBps: number;
  feeFixedCents: number;
  priceCents: number;
  isSample: boolean;
};

export type PricedProduct = ProductInput & { id: string; createdAt: string };
