import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** TlsProfiles endpoints; caller-owned DTO/query serialization is preserved. */
export function createTlsProfilesApi({ requestJson }: ResourceTransport) {
  return {
    list: <T = JsonValue>() => requestJson<T>("/admin/tls-profiles"),
    create: <T = JsonValue>(body: JsonObject) => requestJson<T>("/admin/tls-profiles", { method: 'POST', body: JSON.stringify(body) }),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/tls-profiles/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/tls-profiles/${id1}`, { method: 'DELETE' }),
  };
}
