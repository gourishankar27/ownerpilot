import type {
  ActionDraft,
  ActionStatusUpdateInput,
  ActionStatusUpdateResponse,
  ActionCenterSnapshot,
  BriefingResult,
  BusinessDocument,
  DashboardSnapshot,
  ForecastResult,
  ImportLedgerSnapshot,
  ReorderPlanResult,
  ScenarioPlannerRequest,
  ScenarioPlannerResult,
  SchedulerRunResult,
} from "@ownerpilot/contracts";

import { browserApi } from "@/lib/browser-api";

/** Pages pass serverApi(user); components use the browser default. */
export type ApiSend = (path: string, init?: RequestInit) => Promise<Response>;

/** Loads or saves data. Throws when that fails, so no screen shows made-up results. */
async function requestJson<T>(
  path: string,
  init?: RequestInit,
  send: ApiSend = browserApi,
) {
  const response = await send(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`${path.split("?")[0]} answered ${response.status}.`);
  }
  return (await response.json()) as T;
}

export function getDashboardSnapshot(send: ApiSend) {
  return requestJson<DashboardSnapshot>("/api/dashboard", undefined, send);
}

export function getDocuments(send: ApiSend) {
  return requestJson<BusinessDocument[]>("/api/documents", undefined, send);
}

export function getImportLedger(send: ApiSend) {
  return requestJson<ImportLedgerSnapshot>(
    "/api/import-records",
    undefined,
    send,
  );
}

export function getMorningBrief(send: ApiSend) {
  return requestJson<BriefingResult>(
    "/api/briefings/generate",
    {
      method: "POST",
      body: JSON.stringify({ mode: "demo" }),
    },
    send,
  );
}

export function draftAction(actionId: string, send?: ApiSend) {
  return requestJson<ActionDraft>(
    `/api/actions/${actionId}/draft`,
    {
      method: "POST",
      body: JSON.stringify({ actionId }),
    },
    send,
  );
}

export function getActionCenter(send: ApiSend) {
  return requestJson<ActionCenterSnapshot>("/api/actions", undefined, send);
}

export function updateActionStatus(
  actionId: string,
  payload: ActionStatusUpdateInput,
) {
  return requestJson<ActionStatusUpdateResponse>(
    `/api/actions/${actionId}/status`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function runForecast(metric: string, horizon: string) {
  return requestJson<ForecastResult>("/api/forecasts/run", {
    method: "POST",
    body: JSON.stringify({ metric, horizon }),
  });
}

export function runScenario(payload: ScenarioPlannerRequest) {
  return requestJson<ScenarioPlannerResult>("/api/scenarios/run", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getReorderPlan(horizonDays = 14, send?: ApiSend) {
  return requestJson<ReorderPlanResult>(
    `/api/reorder-plan?horizonDays=${horizonDays}`,
    undefined,
    send,
  );
}

export function runScheduler() {
  return requestJson<SchedulerRunResult>("/api/scheduler/run", {
    method: "POST",
  });
}
