import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Campaigns endpoints; caller-owned DTO/query serialization is preserved. */
export function createCampaignsApi({ requestJson }: ResourceTransport) {
  return {
    list: <T = JsonValue>() => requestJson<T>("/admin/campaigns"),
    listByIdStats: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/campaigns/${id1}/stats`),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/campaigns/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    create: (body: JsonObject) => requestJson<JsonValue>("/admin/campaigns", { method: 'POST', body: JSON.stringify(body) }),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/campaigns/${id1}`, { method: 'DELETE' }),
  };
}
