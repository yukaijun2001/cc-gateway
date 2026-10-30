import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** VendorUsage endpoints; caller-owned DTO/query serialization is preserved. */
export function createVendorUsageApi({ requestJson }: ResourceTransport) {
  return {
    getQueriesByIdPageValueAccountPageValue: <T = JsonValue>(id1: ResourceSegment, query2: ResourceSegment, query3: ResourceSegment, signal: AbortSignal) => requestJson<T>(`/admin/vendor-usage/queries/${id1}?page=${query2}&account_page=${query3}`, { signal }),
    createQueries: <T = JsonValue>(body: JsonObject) => requestJson<T>("/admin/vendor-usage/queries", { method: 'POST', body: JSON.stringify(body) }),
    removeQueriesById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/vendor-usage/queries/${id1}`, { method: 'DELETE' }),
  };
}
