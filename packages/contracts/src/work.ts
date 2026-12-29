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
  /** Decides what "today" and "overdue" mean, such as "America/Chicago". */
  timeZone: string;
};

export type Profile = ProfileInput & {
  sells: "jobs" | "products";
  /** Whether the server can send reminder emails. */
  canEmail: boolean;
};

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

export type JobStage = "priced" | "quoted" | "working" | "done" | "lost";

/** Dates are "YYYY-MM-DD", times are full timestamps. */
export type QuoteInput = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  workDate: string | null;
  includes: string[];
  depositCents: number;
  validUntil: string;
};

export type Quote = {
  number: string;
  depositCents: number;
  validUntil: string;
  sentAt: string | null;
};

export type Invoice = {
  number: string;
  issuedOn: string;
  dueOn: string;
  totalCents: number;
  sentAt: string | null;
  autoRemind: boolean;
  lastReminderAt: string | null;
};

export type Payment = { id: string; cents: number; paidOn: string };

/** What the customer should pay next. Deposits have no due date. */
export type Owed = {
  kind: "deposit" | "invoice";
  cents: number;
  dueOn: string | null;
  daysLate: number;
};

export type Job = JobInput & {
  id: string;
  stage: JobStage;
  createdAt: string;
  customerEmail: string;
  customerPhone: string;
  workDate: string | null;
  includes: string[];
  quote: Quote | null;
  invoice: Invoice | null;
  payments: Payment[];
  paidCents: number;
  owed: Owed | null;
};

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
