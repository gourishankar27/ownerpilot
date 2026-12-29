import type {
  ActionDraft,
  ActionStatusUpdateInput,
  ActionStatusUpdateResponse,
  ActionCenterSnapshot,
  BriefingResult,
  BusinessDocument,
  DashboardSnapshot,
  ExpenseEntry,
  ForecastResult,
  ImportLedgerSnapshot,
  InvestigationResult,
  ModelProfile,
  ModelProviderSettingsInput,
  ModelProviderSettingsResponse,
  PurchaseTransaction,
  QuickAddExpenseInput,
  QuickAddPurchaseInput,
  QuickAddSaleInput,
  ReorderPlanResult,
  ScenarioPlannerRequest,
  ScenarioPlannerResult,
  SchedulerRunResult,
  SalesTransaction,
} from "@ownerpilot/contracts";

import {
  fallbackActionCenter,
  fallbackBriefing,
  fallbackDashboard,
  fallbackDocuments,
  fallbackImportLedger,
  fallbackInvestigation,
  fallbackReorderPlan,
} from "@/lib/fallback-data";

import { browserApi } from "@/lib/browser-api";

/** Pages pass serverApi(user); components use the browser default. */
export type ApiSend = (path: string, init?: RequestInit) => Promise<Response>;

async function safeJson<T>(
  path: string,
  fallback: T,
  init?: RequestInit,
  send: ApiSend = browserApi,
) {
  try {
    const response = await send(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      return fallback;
    }

    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

export function getDashboardSnapshot(send: ApiSend) {
  return safeJson<DashboardSnapshot>(
    "/api/dashboard",
    fallbackDashboard,
    undefined,
    send,
  );
}

export function getDocuments(send: ApiSend) {
  return safeJson<BusinessDocument[]>(
    "/api/documents",
    fallbackDocuments,
    undefined,
    send,
  );
}

export function getImportLedger(send: ApiSend) {
  return safeJson<ImportLedgerSnapshot>(
    "/api/import-records",
    fallbackImportLedger,
    undefined,
    send,
  );
}

export function getMorningBrief(send: ApiSend) {
  return safeJson<BriefingResult>(
    "/api/briefings/generate",
    fallbackBriefing,
    {
      method: "POST",
      body: JSON.stringify({ mode: "demo" }),
    },
    send,
  );
}

export function runInvestigation(question: string) {
  return safeJson<InvestigationResult>(
    "/api/investigations",
    {
      ...fallbackInvestigation,
      question,
    },
    {
      method: "POST",
      body: JSON.stringify({ question }),
    },
  );
}

export function draftAction(actionId: string, send?: ApiSend) {
  return safeJson<ActionDraft>(
    `/api/actions/${actionId}/draft`,
    {
      actionType: "vendor_follow_up",
      targetEntity: "Primary distributor",
      rationale: "Cash buffer is tight before the next weekend sales peak.",
      draftText:
        "Hello, I would like to split the next invoice into two settlement windows so I can rebalance our near-expiry stock first.",
      approvalRequired: true,
    },
    {
      method: "POST",
      body: JSON.stringify({ actionId }),
    },
    send,
  );
}

export function getActionCenter(send: ApiSend) {
  return safeJson<ActionCenterSnapshot>(
    "/api/actions",
    fallbackActionCenter,
    undefined,
    send,
  );
}

export function updateActionStatus(
  actionId: string,
  payload: ActionStatusUpdateInput,
) {
  return safeJson<ActionStatusUpdateResponse>(
    `/api/actions/${actionId}/status`,
    {
      updated: false,
      item: {
        id: actionId,
        title: "Action update unavailable",
        detail: "Action status could not be updated right now.",
        severity: "warning",
        actionType: "manual_review",
        targetEntity: "Current workspace",
        status: payload.status,
      },
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function getModelProviderProfile(send: ApiSend) {
  return safeJson<ModelProfile>(
    "/api/settings/model-providers",
    {
      mode: "local-open",
      providers: [],
      updatedAt: new Date().toISOString(),
    },
    undefined,
    send,
  );
}

export function saveModelProviderSettings(payload: ModelProviderSettingsInput) {
  return safeJson<ModelProviderSettingsResponse>(
    "/api/settings/model-providers",
    {
      saved: false,
      profile: {
        mode: payload.mode,
        providers: payload.providers,
        updatedAt: new Date().toISOString(),
      },
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function runForecast(metric: string, horizon: string) {
  return safeJson<ForecastResult>(
    "/api/forecasts/run",
    {
      metric,
      horizon,
      baseline: "Forecast service unavailable.",
      projectedRange: "Unavailable",
      assumptions: [],
      warnings: ["Forecast endpoint currently unavailable."],
    },
    {
      method: "POST",
      body: JSON.stringify({ metric, horizon }),
    },
  );
}

export function runScenario(payload: ScenarioPlannerRequest) {
  return safeJson<ScenarioPlannerResult>(
    "/api/scenarios/run",
    {
      scenarioType: payload.scenarioType,
      horizonDays: payload.horizonDays,
      summary: "Scenario service unavailable.",
      deltas: [],
      recommendations: ["Try again after API service is healthy."],
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function getReorderPlan(horizonDays = 14, send?: ApiSend) {
  return safeJson<ReorderPlanResult>(
    `/api/reorder-plan?horizonDays=${horizonDays}`,
    fallbackReorderPlan,
    undefined,
    send,
  );
}

export function runScheduler() {
  return safeJson<SchedulerRunResult>(
    "/api/scheduler/run",
    {
      generatedAt: new Date().toISOString(),
      morningBriefId: "fallback-brief",
      anomalyCount: 0,
      dueReminderCount: 0,
    },
    {
      method: "POST",
    },
  );
}

export function quickAddSale(payload: QuickAddSaleInput) {
  return safeJson<SalesTransaction>(
    "/api/quick-add/sales",
    {
      id: "fallback-sale",
      ...payload,
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function quickAddPurchase(payload: QuickAddPurchaseInput) {
  return safeJson<PurchaseTransaction>(
    "/api/quick-add/purchases",
    {
      id: "fallback-purchase",
      ...payload,
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function quickAddExpense(payload: QuickAddExpenseInput) {
  return safeJson<ExpenseEntry>(
    "/api/quick-add/expenses",
    {
      id: "fallback-expense",
      ...payload,
    },
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}
