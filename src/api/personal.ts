import type { DashboardReport } from '../pages/overview-types.ts';
import type { GroupRecord } from './groups.ts';
import type { ItemsResult } from './resource-transport.ts';
import type { PlanDashboard } from '../pages/plan-types.ts';
import type { RequestLogResult } from '../pages/request-log-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';
import type { BillingResponse } from '../pages/billing/billing-types.ts';

/** Personal endpoints; caller-owned DTO/query serialization is preserved. */
export function createPersonalApi({ requestJson }: ResourceTransport) {
  return {
    usage: <Result = JsonValue>(query: ResourceSegment) => requestJson<Result>(`/me/usage?${query}`),
    logs: <Result = RequestLogResult>(query: ResourceSegment, signal?: AbortSignal) => requestJson<Result>(`/me/logs?${query}`, { signal, cache: 'no-store' }),
    dashboard: (query: ResourceSegment) => requestJson<DashboardReport>(`/me/dashboard?window=${query}`),
    groups: () => requestJson<ItemsResult<GroupRecord>>("/groups"),
    listBilling: () => requestJson<BillingResponse>("/me/billing"),
    dashboardWeek: () => requestJson<PlanDashboard>("/me/dashboard?window=7d"),
  };
}
