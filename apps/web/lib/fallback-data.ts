import type {
  ActionCenterSnapshot,
  BriefingResult,
  BusinessDocument,
  DashboardSnapshot,
  ImportLedgerSnapshot,
  InvestigationResult,
  ReorderPlanResult,
} from "@ownerpilot/contracts";

export const fallbackDashboard: DashboardSnapshot = {
  workspaceName: "Maple Street Bakery",
  subtitle:
    "Owner command center for margin, stock, and recurring obligations.",
  stats: [
    {
      label: "Monthly revenue",
      value: "$24.8K",
      delta: "+12.5% vs last month",
      tone: "positive",
    },
    {
      label: "Gross margin",
      value: "34.2%",
      delta: "-1.9 pts on frozen bakery items",
      tone: "warning",
    },
    {
      label: "Bills due in 10 days",
      value: "$5.6K",
      delta: "Rent, electricity, supplier payment",
      tone: "critical",
    },
    {
      label: "Near-expiry inventory",
      value: "$1.9K",
      delta: "11 lots expiring within 45 days",
      tone: "warning",
    },
  ],
  marginSeries: [
    { label: "Jan", revenueInr: 19200, marginPct: 35.4 },
    { label: "Feb", revenueInr: 20300, marginPct: 35.1 },
    { label: "Mar", revenueInr: 21400, marginPct: 34.8 },
    { label: "Apr", revenueInr: 22500, marginPct: 34.6 },
    { label: "May", revenueInr: 23700, marginPct: 34.0 },
    { label: "Jun", revenueInr: 24800, marginPct: 34.2 },
  ],
  obligations: [
    {
      id: "rent",
      label: "Shop rent",
      category: "Facility",
      amountInr: 3200,
      dueDate: "2026-05-11",
      recurrence: "monthly",
      status: "due",
    },
    {
      id: "power",
      label: "Electricity bill",
      category: "Utilities",
      amountInr: 520,
      dueDate: "2026-05-14",
      recurrence: "monthly",
      status: "due",
    },
    {
      id: "supplier",
      label: "Primary supplier payment",
      category: "Supplier",
      amountInr: 1850,
      dueDate: "2026-05-16",
      recurrence: "monthly",
      status: "scheduled",
    },
  ],
  inventoryAlerts: [
    {
      id: "expiry-1",
      title: "Oat milk lots need action",
      detail:
        "3 lots expire in 32-41 days and are moving slower than forecast.",
      severity: "warning",
    },
    {
      id: "stock-1",
      title: "House coffee is moving 18% faster",
      detail:
        "Demand increased after a new office account signed up. Reorder threshold hits in 6 days.",
      severity: "info",
    },
  ],
  actionQueue: [
    {
      id: "act-1",
      title: "Reduce June reorder for slow-moving catering trays",
      detail:
        "Projected overstock value: $900 if current purchase pattern continues.",
      severity: "critical",
    },
    {
      id: "act-2",
      title: "Draft supplier negotiation message",
      detail:
        "Electricity and rent increases are compressing cash outlook this cycle.",
      severity: "warning",
    },
  ],
};

export const fallbackBriefing: BriefingResult = {
  headline: "Cash is stable, but margin is softening on frozen bakery products.",
  items: [
    "Yesterday closed at $1.1K sales with stronger walk-in demand.",
    "Gross margin slipped because walk-in cooler electricity costs rose 14%.",
    "Two catering supply items are underperforming against reorder pace.",
  ],
  dueToday: [
    "Confirm shop rent payment by 4pm",
    "Review supplier invoice variance",
  ],
  anomalies: ["Utility cost spike", "Slow movement on expiring oat milk"],
  suggestedActions: [
    "Reduce next reorder quantity for catering trays by 20%",
    "Use expiring oat milk in a weekend latte special",
  ],
  generatedAt: "2026-05-09T09:00:00Z",
};

export const fallbackInvestigation: InvestigationResult = {
  question: "Why did profit drop this month?",
  summary:
    "Profit softened because fixed overhead rose while a few frozen bakery items sold with lower realized margin, and one upcoming supplier payment is compressing short-term cash.",
  confidence: 0.87,
  evidence: [
    {
      label: "Electricity cost variance",
      detail:
        "Electricity climbed from $436 to $520 after cooler-heavy inventory increased.",
      source: "Expense trend",
    },
    {
      label: "Slow catering supply stock",
      detail:
        "The current purchase pace implies $900 of overstock if demand stays flat.",
      source: "Inventory aging model",
    },
    {
      label: "Upcoming supplier payment",
      detail: "$1.9K is due before the next high-traffic weekend cycle.",
      source: "Recurring obligations ledger",
    },
  ],
  risks: [
    "Margin can slip further if slow-moving stock is not rebalanced",
    "Cash buffer narrows if recurring bills and supplier payments land together",
  ],
  recommendations: [
    "Trim June reorder quantities on slow catering supplies",
    "Prioritize near-expiry stock in the next weekend special",
    "Delay one discretionary purchase until after the next payment weekend",
  ],
  provider: "ollama-local",
  mode: "local-open",
  latencyMs: 180,
  estimatedCostUsd: 0,
};

export const fallbackDocuments: BusinessDocument[] = [
  {
    id: "doc-1",
    title: "May supplier invoice",
    kind: "invoice",
    summary:
      "Primary supplier invoice with frozen bakery restock and cold-chain charge.",
    uploadedAt: "2026-05-02",
  },
  {
    id: "doc-2",
    title: "Electricity bill - April cycle",
    kind: "utility",
    summary: "Higher cooler usage due to extra catering stock and summer demand.",
    uploadedAt: "2026-05-05",
  },
];

export const fallbackActionCenter: ActionCenterSnapshot = {
  headline:
    "Focus first on obligations that can tighten cash, then use the imported ledgers to validate what changed most recently.",
  items: [
    {
      id: "draft-supplier",
      title: "Stage supplier follow-up for Primary supplier payment",
      detail:
        "$1,850 is due on 2026-05-16. Prepare a message before the next payment cycle tightens cash.",
      severity: "critical",
      actionType: "vendor_follow_up",
      targetEntity: "Primary supplier payment",
      status: "open",
    },
    {
      id: "obligation-rent",
      title: "Protect cash for Shop rent",
      detail:
        "$3,200 is due in 2 days and should stay visible in the owner plan.",
      severity: "warning",
      actionType: "bill_review",
      targetEntity: "Shop rent",
      status: "open",
    },
  ],
};

export const fallbackImportLedger: ImportLedgerSnapshot = {
  history: [],
  collections: [
    {
      importType: "sales",
      rowCount: 0,
      latestImportAt: null,
      columns: [],
      sampleRows: [],
    },
    {
      importType: "purchases",
      rowCount: 0,
      latestImportAt: null,
      columns: [],
      sampleRows: [],
    },
    {
      importType: "products",
      rowCount: 0,
      latestImportAt: null,
      columns: [],
      sampleRows: [],
    },
    {
      importType: "expenses",
      rowCount: 0,
      latestImportAt: null,
      columns: [],
      sampleRows: [],
    },
    {
      importType: "recurring_obligations",
      rowCount: 0,
      latestImportAt: null,
      columns: [],
      sampleRows: [],
    },
  ],
};


export const fallbackReorderPlan: ReorderPlanResult = {
  generatedAt: "2026-05-13T09:00:00Z",
  horizonDays: 14,
  headline:
    "1 urgent reorder(s), $1.9K estimated purchase plan for the next 14 days.",
  cashAwareBudgetInr: 3800.88,
  totalRecommendedCostInr: 1903,
  recommendations: [
    "Prioritize COF-12 before broad category replenishment.",
    "Recommended purchase cost stays within the cash-aware budget for this planning cycle.",
    "Avoid topping up expiry-sensitive SKUs until existing lots have a movement plan.",
  ],
  items: [
    {
      sku: "COF-12",
      name: "House Coffee Beans 12 oz",
      category: "Coffee",
      currentStock: 120,
      avgDailySales: 17.2,
      daysOfCover: 7,
      recommendedReorderQty: 173,
      estimatedReorderCostInr: 1903,
      priority: "critical",
      expiryRisk: "low",
      supplierName: "Valley Wholesale Foods",
      rationale:
        "Only 7.0 days of cover against a 14-day plan. Reorder 173 units before this SKU interrupts sales.",
    },
    {
      sku: "OAT-32",
      name: "Oat Milk 32 oz",
      category: "Dairy Alternatives",
      currentStock: 86,
      avgDailySales: 3.8,
      daysOfCover: 22.6,
      recommendedReorderQty: 0,
      estimatedReorderCostInr: 0,
      priority: "watch",
      expiryRisk: "medium",
      supplierName: "Valley Wholesale Foods",
      rationale:
        "Hold reorder and move existing stock first because expiry exposure is visible inside the planning window.",
    },
  ],
};
