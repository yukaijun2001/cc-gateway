import type { Plan } from '../pages/plan-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Plans endpoints; caller-owned DTO/query serialization is preserved. */
export function createPlansApi({ requestJson }: ResourceTransport) {
  return {
    list: <T = Plan[]>() => requestJson<T>("/admin/plans"),
    updateSubscriptionsById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/plans/subscriptions/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    removeSubscriptionsById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/plans/subscriptions/${id1}`, { method: 'DELETE' }),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/plans/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    create: (body: JsonObject) => requestJson<JsonValue>("/admin/plans", { method: 'POST', body: JSON.stringify(body) }),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/plans/${id1}`, { method: 'DELETE' }),
    listSubscriptions: <T = JsonValue>() => requestJson<T>("/admin/plans/subscriptions"),
    createSubscriptionsGrant: (body: JsonObject) => requestJson<JsonValue>("/admin/plans/subscriptions/grant", { method: 'POST', body: JSON.stringify(body) }),
  };
}
