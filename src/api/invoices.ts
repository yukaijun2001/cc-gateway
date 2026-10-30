import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Invoices endpoints; caller-owned DTO/query serialization is preserved. */
export function createInvoicesApi({ requestJson }: ResourceTransport) {
  return {
    listModelPricing: <T = JsonValue>() => requestJson<T>("/admin/invoices/model-pricing"),
    updateModelPricingById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/invoices/model-pricing/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    createModelPricing: (body: JsonObject) => requestJson<JsonValue>("/admin/invoices/model-pricing", { method: 'POST', body: JSON.stringify(body) }),
    removeModelPricingById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/invoices/model-pricing/${id1}`, { method: 'DELETE' }),
    listBillingEvaluationFailures: <T = JsonValue>() => requestJson<T>("/admin/invoices/billing-evaluation-failures"),
    createModelPricingPreview: <T = JsonValue>(body: JsonObject) => requestJson<T>("/admin/invoices/model-pricing/preview", { method: 'POST', body: JSON.stringify(body) }),
    listModelPricingSourceLicense: <T = JsonValue>() => requestJson<T>("/admin/invoices/model-pricing?source=license"),
  };
}
