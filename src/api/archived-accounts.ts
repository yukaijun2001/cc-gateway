import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** ArchivedAccounts endpoints; caller-owned DTO/query serialization is preserved. */
export function createArchivedAccountsApi({ requestJson }: ResourceTransport) {
  return {
    listOwners: <T = JsonValue>() => requestJson<T>("/admin/archived-accounts/owners"),
    listValue: <T = JsonValue>(query: ResourceSegment | URLSearchParams, signal: AbortSignal) => requestJson<T>(`/admin/archived-accounts?${query}`, { signal }),
    getById: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/archived-accounts/${id1}`),
  };
}
