import type { ProxyProblem, ProxyTestRun, ProxyRecord, ProxyTestResult, ProxyVendorGrants, ProxyImportError } from '../pages/proxies/proxy-types.ts';
import type { ImportProxy, ProxyTestResult as ImportProxyTestResult } from '../pages/accounts/create-account-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** OutboundProxies endpoints; caller-owned DTO/query serialization is preserved. */
export function createOutboundProxiesApi({ requestJson }: ResourceTransport) {
  return {
    failedRunItems: (id: ResourceSegment) => requestJson<{items?: ProxyProblem[]}>(`/admin/outbound-proxies/test-runs/${id}?states=failed,slow,disabled&limit=500`),
    latestRun: () => requestJson<{run: ProxyTestRun | null}>("/admin/outbound-proxies/test-runs/latest"),
    run: (id: ResourceSegment) => requestJson<{run: ProxyTestRun}>(`/admin/outbound-proxies/test-runs/${id}?limit=1`),
    startRun: (kind: "selected" | "disable-failed", body: JsonObject) => requestJson<{run: ProxyTestRun}>(kind === "disable-failed" ? "/admin/outbound-proxies/test-all-disable-failed" : "/admin/outbound-proxies/test-runs", { method: "POST", body: JSON.stringify(body) }),
    cancelRun: (id: ResourceSegment) => requestJson<{run: ProxyTestRun}>(`/admin/outbound-proxies/test-runs/${id}/cancel`, { method: "POST", body: "{}" }),
    createByIdTest: (id1: ResourceSegment, body: JsonObject) => requestJson<ProxyTestResult>(`/admin/outbound-proxies/${id1}/test`, { method: 'POST', body: JSON.stringify(body) }),
    listValue: <T = {proxies?: ImportProxy[]}>(query: ResourceSegment, signal?: AbortSignal) => signal ? requestJson<T>(`/admin/outbound-proxies?${query}`, { signal }) : requestJson<T>(`/admin/outbound-proxies?${query}`),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/outbound-proxies/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    listByIdVendorGrants: (id1: ResourceSegment) => requestJson<ProxyVendorGrants>(`/admin/outbound-proxies/${id1}/vendor-grants`),
    setByIdVendorGrants: (id1: ResourceSegment, body: JsonObject) => requestJson<ProxyVendorGrants>(`/admin/outbound-proxies/${id1}/vendor-grants`, { method: 'PUT', body: JSON.stringify(body) }),
    createDeleteBatch: (body: JsonObject) => requestJson<{deleted: number; archived_accounts: number; reassigned_accounts: number}>("/admin/outbound-proxies/delete-batch", { method: 'POST', body: JSON.stringify(body) }),
    createImport: (body: JsonObject) => requestJson<{errors?: ProxyImportError[]; imported: number; failed: number}>("/admin/outbound-proxies/import", { method: 'POST', body: JSON.stringify(body) }),
    listLimit1000AvailableForBinding1: () => requestJson<{proxies?:ImportProxy[]}>("/admin/outbound-proxies?limit=1000&available_for_binding=1"),
  };
}
