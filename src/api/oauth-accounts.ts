import type {AccountMutationPayload,AccountTokenImportPayload,AccountSessionImportPayload,AccountBulkUpdatePayload} from '../pages/accounts/account-mutation-types.ts';
import type {BulkRefreshRun,BackendSwitchRun} from '../pages/accounts/dialogs.tsx';
import type {AccountModelUsageResult} from '../components/console-widgets.tsx';
import type { CreatedAccount, ImportResult, ProxyPreview } from '../pages/accounts/create-account-types.ts';
import type { AccountListResponse, AccountUsageResponse, AccountTodaySummary, AccountPoolSummary, EffectiveCapacity } from '../pages/accounts/page-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';
import type { AccountModelsStatus } from '../pages/accounts/account-models-panel.tsx';

/** OauthAccounts endpoints; caller-owned DTO/query serialization is preserved. */
export function createOauthAccountsApi({ requestJson }: ResourceTransport) {
  return {
    models: (id: ResourceSegment, signal?: AbortSignal) => requestJson<AccountModelsStatus>(`/admin/oauth-accounts/${id}/models`, { signal }),
    refreshModels: (id: ResourceSegment) => requestJson<AccountModelsStatus>(`/admin/oauth-accounts/${id}/models`, { method: 'POST', body: '{}' }),
    list: (query: string = "", signal?: AbortSignal) => requestJson<AccountListResponse>(query ? `/admin/oauth-accounts?${query}` : "/admin/oauth-accounts", { signal }),
    importTokens: (kind: "si" | "access", body: AccountTokenImportPayload) => requestJson<ImportResult>(kind === "si" ? "/admin/oauth-accounts/import-si-token/batch" : "/admin/oauth-accounts/import-access-token/batch", { method: "POST", body: JSON.stringify(body) }),
    listModelUsageValue: (query: ResourceSegment | URLSearchParams, signal: AbortSignal) => requestJson<AccountModelUsageResult>(`/admin/oauth-accounts/model-usage?${query}`, { signal }),
    reauthorize: <T = JsonValue>(id1: ResourceSegment, body: JsonObject) => requestJson<T>(`/admin/oauth-accounts/${id1}/reauthorize`, { method: 'POST', body: JSON.stringify(body) }),
    completeReauthorization: <T = JsonValue>(id1: ResourceSegment, id2: ResourceSegment, body: JsonObject) => requestJson<T>(`/admin/oauth-accounts/${id1}/reauthorize/${id2}`, { method: 'POST', body: JSON.stringify(body) }),
    get: <T = JsonValue>(id1: ResourceSegment, signal?: AbortSignal, options?: { includeFailureHistory?: boolean }) => signal ? requestJson<T>(`/admin/oauth-accounts/${id1}${options?.includeFailureHistory === false ? '?include_failure_history=0' : ''}`, { signal }) : requestJson<T>(`/admin/oauth-accounts/${id1}${options?.includeFailureHistory === false ? '?include_failure_history=0' : ''}`),
    failureHistory: <T = JsonValue>(id1: ResourceSegment, signal?: AbortSignal) => requestJson<T>(`/admin/oauth-accounts/${id1}/failure-history`, { signal }),
    listByIdSessionSlots: <T = JsonValue>(id1: ResourceSegment, signal?: AbortSignal) => signal ? requestJson<T>(`/admin/oauth-accounts/${id1}/session-slots`, { signal }) : requestJson<T>(`/admin/oauth-accounts/${id1}/session-slots`),
    listByIdDisguiseStatus: <T = JsonValue>(id1: ResourceSegment, signal?: AbortSignal) => signal ? requestJson<T>(`/admin/oauth-accounts/${id1}/disguise-status`, { signal }) : requestJson<T>(`/admin/oauth-accounts/${id1}/disguise-status`),
    update: (id1: ResourceSegment, body: AccountMutationPayload) => requestJson<JsonValue>(`/admin/oauth-accounts/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    refresh: <T = JsonValue>(id1: ResourceSegment, body: JsonObject) => requestJson<T>(`/admin/oauth-accounts/${id1}/refresh`, { method: 'POST', body: JSON.stringify(body) }),
    pullIdentity: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/oauth-accounts/${id1}/pull-identity`, { method: 'POST' }),
    refreshUsage: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/oauth-accounts/${id1}/refresh-usage`, { method: 'POST' }),
    clearError: (id1: ResourceSegment) => requestJson<{ ok: boolean; account: JsonObject }>(`/admin/oauth-accounts/${id1}/clear-error`, { method: 'POST' }),
    clearFailureHistory: (id: ResourceSegment) => requestJson<{ ok: boolean; cleared: number; request_logs_retained: boolean }>(`/admin/oauth-accounts/${id}/clear-failure-history`, { method: 'POST', body: JSON.stringify({ confirm: true }) }),
    clearAllFailureHistory: () => requestJson<{ ok: boolean; cleared: number; accounts_scanned: number; accounts_cleared: number; request_logs_retained: boolean }>(`/admin/oauth-accounts/clear-failure-history`, { method: 'POST', body: JSON.stringify({ confirm: true }) }),
    purge: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/oauth-accounts/${id1}/purge`, { method: 'POST' }),
    setInferenceBackend: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/oauth-accounts/${id1}/inference-backend`, { method: 'POST', body: JSON.stringify(body) }),
    removeDisguiseTemplate: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/oauth-accounts/${id1}/disguise-template`, { method: 'DELETE' }),
    setTemplate: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/oauth-accounts/${id1}/cc-template`, { method: 'PUT', body: JSON.stringify(body) }),
    createImportBySessionKeyProxyPreview: (body: JsonObject) => requestJson<ProxyPreview>("/admin/oauth-accounts/import-by-session-key/proxy-preview", { method: 'POST', body: JSON.stringify(body) }),
    authorize: (body: AccountMutationPayload) => requestJson<{url: string; state: string}>("/admin/oauth-accounts/auth-url", { method: 'POST', body: JSON.stringify(body) }),
    exchange: (body: AccountMutationPayload) => requestJson<CreatedAccount>("/admin/oauth-accounts/exchange", { method: 'POST', body: JSON.stringify(body) }),
    importRefreshToken: (body: AccountMutationPayload) => requestJson<CreatedAccount>("/admin/oauth-accounts/import-rt", { method: 'POST', body: JSON.stringify(body) }),
    importApiKey: (body: AccountMutationPayload) => requestJson<CreatedAccount>("/admin/oauth-accounts/api-key", { method: 'POST', body: JSON.stringify(body) }),
    importSessionKeys: (body: AccountSessionImportPayload) => requestJson<ImportResult>("/admin/oauth-accounts/import-by-session-key/batch", { method: 'POST', body: JSON.stringify(body) }),
    listUsageWindowsIdsValue: (query: ResourceSegment) => requestJson<AccountUsageResponse>(`/admin/oauth-accounts/usage-windows?ids=${query}`),
    listUsageWindowsAll: () => requestJson<AccountUsageResponse>("/admin/oauth-accounts/usage-windows/all"),
    listTodaySummary: (signal?: AbortSignal) => requestJson<AccountTodaySummary>("/admin/oauth-accounts/today-summary", { signal }),
    listPoolSummary: (signal?: AbortSignal) => requestJson<AccountPoolSummary>("/admin/oauth-accounts/pool-summary", { signal }),
    listEffectiveCapacity: (signal?: AbortSignal) => requestJson<EffectiveCapacity>("/admin/oauth-accounts/effective-capacity", { signal }),
    getBulkRefreshById: (id1: ResourceSegment) => requestJson<BulkRefreshRun>(`/admin/oauth-accounts/bulk-refresh/${id1}`),
    getBulkInferenceBackendById: (id1: ResourceSegment) => requestJson<BackendSwitchRun>(`/admin/oauth-accounts/bulk-inference-backend/${id1}`),
    createBulkSystemRewrite: (body: JsonObject) => requestJson<JsonValue>("/admin/oauth-accounts/bulk-system-rewrite", { method: 'POST', body: JSON.stringify(body) }),
    createBulkUpdate: (body: AccountBulkUpdatePayload) => requestJson<JsonValue>("/admin/oauth-accounts/bulk-update", { method: 'POST', body: JSON.stringify(body) }),
    createBulkAssignOwner: (body: JsonObject) => requestJson<JsonValue>("/admin/oauth-accounts/bulk-assign-owner", { method: 'POST', body: JSON.stringify(body) }),
    createBulkRefresh: (body: JsonObject) => requestJson<{ run_id: string }>("/admin/oauth-accounts/bulk-refresh", { method: 'POST', body: JSON.stringify(body) }),
    createBulkInferenceBackend: (body: JsonObject) => requestJson<{ run_id: string }>("/admin/oauth-accounts/bulk-inference-backend", { method: 'POST', body: JSON.stringify(body) }),
  };
}
