import type { ProxyErrorSettings, ProxyErrorSummary } from '../pages/proxies/proxy-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** ProxyErrors endpoints; caller-owned DTO/query serialization is preserved. */
export function createProxyErrorsApi({ requestJson }: ResourceTransport) {
  return {
    listSettings: () => requestJson<ProxyErrorSettings>("/admin/proxy-error-events/settings"),
    listSummaryValue: <T = ProxyErrorSummary>(query: ResourceSegment | URLSearchParams) => requestJson<T>(`/admin/proxy-error-events/summary?${query}`),
    setSettings: (body: JsonObject) => requestJson<ProxyErrorSettings>("/admin/proxy-error-events/settings", { method: 'PUT', body: JSON.stringify(body) }),
    listValue: <T = JsonValue>(query: ResourceSegment | URLSearchParams) => requestJson<T>(`/admin/proxy-error-events?${query}`),
  };
}
