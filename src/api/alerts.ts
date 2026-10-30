import type { AlertRule, AlertChannel, AlertDelivery, AlertSummary, AlertActionResult, AlertRowsResult, AlertChannelPayload } from '../pages/alerts/alert-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Alerts endpoints; caller-owned DTO/query serialization is preserved. */
export function createAlertsApi({ requestJson }: ResourceTransport) {
  return {
    listRules: () => requestJson<AlertRowsResult<AlertRule, "rules">>("/admin/alerts/rules"),
    listChannels: () => requestJson<AlertRowsResult<AlertChannel, "channels">>("/admin/alerts/channels"),
    listSummary: () => requestJson<{summary: AlertSummary}>("/admin/alerts/summary"),
    listDeliveriesLimit100: () => requestJson<AlertRowsResult<AlertDelivery, "deliveries">>("/admin/alerts/deliveries?limit=100"),
    setRulesByIdSerialized: (id1: ResourceSegment, body: string) => requestJson<JsonValue>(`/admin/alerts/rules/${id1}`, { method: 'PUT', body }),
    createRulesSerialized: (body: string) => requestJson<JsonValue>("/admin/alerts/rules", { method: 'POST', body }),
    removeRulesById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/alerts/rules/${id1}`, { method: 'DELETE' }),
    setChannelsById: (id1: ResourceSegment, body: JsonObject | AlertChannelPayload) => requestJson<JsonValue>(`/admin/alerts/channels/${id1}`, { method: 'PUT', body: JSON.stringify(body) }),
    createChannels: (body: JsonObject | AlertChannelPayload) => requestJson<JsonValue>("/admin/alerts/channels", { method: 'POST', body: JSON.stringify(body) }),
    setChannelsByIdSerialized: (id1: ResourceSegment, body: string) => requestJson<JsonValue>(`/admin/alerts/channels/${id1}`, { method: 'PUT', body }),
    createChannelsSerialized: (body: string) => requestJson<JsonValue>("/admin/alerts/channels", { method: 'POST', body }),
    createChannelsByIdTest: (id1: ResourceSegment) => requestJson<AlertActionResult>(`/admin/alerts/channels/${id1}/test`, { method: 'POST' }),
    removeChannelsById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/alerts/channels/${id1}`, { method: 'DELETE' }),
    createRulesByIdAck: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/alerts/rules/${id1}/ack`, { method: 'POST' }),
    createDeliveriesByIdRetry: (id1: ResourceSegment) => requestJson<AlertActionResult>(`/admin/alerts/deliveries/${id1}/retry`, { method: 'POST' }),
  };
}
