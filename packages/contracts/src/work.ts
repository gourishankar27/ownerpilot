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
  /** The share of what they make that they want to keep for tax. */
  taxPercent: number;
  /** Whether the server can send reminder emails. */
  canEmail: boolean;
  /** Whether there are plans to choose, and what this person's plan does not have. */
  hasPlans: boolean;
  locked: PaidPart[];
};

/** Parts of the app that can be only for the paid plan. */
export type PaidPart = "papers" | "reminders" | "photos" | "tax" | "planner";

/** What someone pays for OwnerPilot, and what the free plan has. */
export type Plan = {
  paid: boolean;
  every: "month" | "year" | null;
  /** When it renews, or when it stops if it was canceled. */
  until: string | null;
  ends: boolean;
  cardFailed: boolean;
  /** The free plan. Zero means there is no limit, or no helper. */
  jobsAMonth: number;
  jobsAdded: number;
  questionsAMonth: number;
  paidQuestionsAMonth: number;
  paidParts: PaidPart[];
  prices: { every: "month" | "year"; cents: number }[];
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
  /** What the quote will promise. Only used for a new job. */
  includes?: string[];
  /** The day of the work, if it is known. Only used for a new job. */
  workDate?: string | null;
  /** The checklist to begin with. Only used for a new job. */
  checklist?: string[];
};

export type PhotoInput = {
  /** What a receipt was for, and how much. */
  label: string;
  cents: number;
};

export type Photo = PhotoInput & {
  id: string;
  kind: "receipt" | "before" | "after";
  width: number;
  height: number;
};

export type Task = { id: string; label: string; done: boolean };

/** A line of a checklist, with the id it had before if it is not new. */
export type TaskInput = { id: string | null; label: string };

/** A ready-made job to start new ones from. */
export type TemplateInput = {
  title: string;
  costs: Cost[];
  minutes: number;
  priceCents: number;
  includes: string[];
  checklist: string[];
};

export type Template = TemplateInput & { id: string };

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
  /** "job" is a finished job without an invoice. */
  kind: "deposit" | "invoice" | "job";
  cents: number;
  dueOn: string | null;
  daysLate: number;
};

/** Money in, minus fees and costs. The person's own pay comes out of this. */
export type Profit = {
  incomeCents: number;
  feeCents: number;
  costCents: number;
  minutes: number;
  profitCents: number;
  hourlyCents: number | null;
};

export type FinishInput = {
  costs: Cost[];
  minutes: number;
  /** A tip, or anything they paid on top of the price. */
  extraCents: number;
  doneOn: string;
};

export type JobResult = FinishInput & { profit: Profit };

export type CustomerInput = {
  name: string;
  email: string;
  phone: string;
  /** Only for the person: customers never see these. */
  notes: string;
};

export type Customer = CustomerInput & {
  id: string;
  /** How many jobs, and what came of them. */
  jobs: number;
  paidCents: number;
  owedCents: number;
};

/** A job from before the app, with only what someone still remembers. */
export type PastJobInput = {
  title: string;
  customerName: string;
  doneOn: string;
  priceCents: number;
  costCents: number;
  minutes: number;
  paid: boolean;
};

/** A past customer to write to, and why now. */
export type Nudge = {
  customerId: string;
  name: string;
  phone: string;
  email: string;
  /** "year": around this time last year. "quiet": it has been a while. */
  kind: "year" | "quiet";
  /** The job the reason is about. */
  jobId: string;
  jobTitle: string;
  doneOn: string;
  /** Since their last job, and how often they usually book if that is known. */
  daysSince: number;
  usualDays: number | null;
};

export type TripInput = {
  jobId: string | null;
  drivenOn: string;
  /** Tenths of a mile, there and back. */
  tenths: number;
  /** Where to, and why. */
  label: string;
};

export type Trip = TripInput & {
  id: string;
  jobTitle: string | null;
  /** The IRS rate that day in tenths of a cent, and the drive's worth at it. */
  rate: number;
  valueCents: number;
};

export type Job = JobInput & {
  id: string;
  customerId: string | null;
  tasks: Task[];
  photos: Photo[];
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
  result: JobResult | null;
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

export type PricedProduct = ProductInput & {
  id: string;
  createdAt: string;
  /** How many were sold so far, and what all of them made together. */
  sold: number;
  profit: Profit | null;
};

/** Amounts are for the whole batch, not for each one. */
export type SaleInput = {
  quantity: number;
  incomeCents: number;
  feeCents: number;
  costs: Cost[];
  minutes: number;
  soldOn: string;
};

export type Sale = {
  id: string;
  soldOn: string;
  quantity: number;
  costs: Cost[];
  profit: Profit;
};

/** Everything finished or sold in a stretch of days, together. */
export type Totals = {
  startsOn: string;
  jobs: number;
  sold: number;
  profit: Profit;
};

export type Earner = {
  kind: "job" | "product";
  id: string;
  title: string;
  profit: Profit;
};

export type Numbers = {
  thisMonth: Totals;
  lastMonth: Totals;
  thisYear: Totals;
  /** What paid the most for each hour, up to three. */
  best: Earner[];
};

export type Span = "week" | "month" | "year";

/** How a week, a month or a year went. */
export type Summary = {
  span: Span;
  startsOn: string;
  /** The last day in it. */
  endsOn: string;
  /** Whether today is in it. */
  isNow: boolean;
  totals: Totals;
  /** The one before, to compare with. */
  before: Totals;
  /** Money that came in on these days: payments, tips and sales. */
  receivedCents: number;
  /** The real costs added up by name, the biggest first. */
  costs: Cost[];
  /** What was finished or sold, the best paid for each hour first. */
  earners: Earner[];
  tenths: number;
  milesCents: number;
  /** Each month of a year so far, the oldest first. Empty for a week or a month. */
  months: Totals[];
  /** The first day with anything to show. */
  firstOn: string | null;
};

/** This month so far, next to what is usual by this day. */
export type Pace = {
  startsOn: string;
  madeCents: number;
  /** Work customers said yes to for the rest of the month. */
  bookedJobs: number;
  bookedCents: number;
  usualCents: number;
  slow: boolean;
};

export type MonthAhead = {
  startsOn: string;
  /** The same month the last time it was over. */
  lastYear: Totals;
  level: "busy" | "usual" | "slow";
  /** The biggest costs of that month. */
  spent: Cost[];
  bookedJobs: number;
  bookedCents: number;
};

export type Outlook = {
  /** Months before this one since the first work, and how many each part needs. */
  monthsKnown: number;
  forAlerts: number;
  forPlanner: number;
  thisMonth: Pace;
  nextIsSlow: boolean;
  /** The next twelve months. Empty until there is a year to go by. */
  ahead: MonthAhead[];
};

/** A year in counts. Nobody and nothing is named. */
export type YearCard = {
  year: number;
  /** Whether most of the year is there. */
  ready: boolean;
  jobs: number;
  sold: number;
  minutes: number;
  customers: number;
  busiestMonth: string | null;
  /** Only reviews the owner shows on their page. */
  reviews: number;
  starTenths: number;
  /** Shown on the picture only when the person asks for it. */
  madeCents: number;
};

/** What to keep for one year's tax. A suggestion, not a tax estimate. */
export type TaxYear = {
  year: number;
  profitCents: number;
  suggestedCents: number;
  /** The part of it that can wait until customers pay. */
  waitingCents: number;
  savedCents: number;
  toSaveCents: number;
  savings: { id: string; cents: number; savedOn: string }[];
};

export type Tax = { percent: number; years: TaxYear[] };

export type Service = {
  title: string;
  /** A set price, a starting price, a price for each hour, or "ask me". */
  kind: "fixed" | "from" | "hour" | "ask";
  priceCents: number;
};

/** What people see on the page someone shares. All of it was typed for that page. */
export type CardInput = {
  name: string;
  headline: string;
  area: string;
  about: string;
  phone: string;
  email: string;
  services: Service[];
};

export type Card = CardInput & {
  /** The last part of its address. */
  slug: string;
  shared: boolean;
};

/** What a customer writes about a finished job. */
export type ReviewInput = { stars: number; words: string; name: string };

/** A review as its owner sees it. */
export type Review = {
  jobId: string;
  jobTitle: string;
  customerName: string;
  /** The last part of the customer's private link. */
  token: string;
  /** Null until the customer wrote it. */
  stars: number | null;
  words: string;
  name: string;
  writtenAt: string | null;
  /** Null until the owner decided. */
  shown: boolean | null;
};

/** What the customer sees when they open their link. */
export type PublicReview = {
  trade: TradeKey;
  businessName: string;
  jobTitle: string;
  stars: number | null;
  words: string;
  name: string;
  /** The owner can look, but not write. */
  isOwner: boolean;
};

export type ShownReview = ReviewInput & { writtenOn: string };

export type PublicCard = CardInput & {
  trade: TradeKey;
  /** Only the ones the owner chose to show. */
  reviews: ShownReview[];
};

/** Whether the AI helper is on, and how many questions are left this month. */
export type Helper = {
  on: boolean;
  limit: number;
  left: number;
  renewsOn: string;
};

export type Answer = {
  /** False when the saved numbers do not hold the answer. */
  known: boolean;
  answer: string;
  /** What the answer is about, so the person can check it. */
  sources: { kind: "job" | "product"; id: string; title: string }[];
  helper: Helper;
};

/** A job someone described out loud, to check. Zero means it was not said. */
export type SpokenJob = {
  title: string;
  customerName: string;
  costs: Cost[];
  minutes: number;
  priceCents: number;
  workDate: string | null;
  includes: string[];
};
