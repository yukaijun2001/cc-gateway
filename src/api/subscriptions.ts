import type { CheckoutPreview, SubscribeResult, SubscriptionOrder, ActivationResult } from '../pages/checkout-types.ts';
import type { Plan, PlanSubscription, PendingPlanOrders } from '../pages/plan-types.ts';
import type { ResourceTransport, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Subscriptions endpoints; caller-owned DTO/query serialization is preserved. */
export function createSubscriptionsApi({ requestJson }: ResourceTransport) {
  return {
    pending: () => requestJson<PendingPlanOrders>("/subscription/pending"),
    plans: () => requestJson<Plan[]>("/plans"),
    current: () => requestJson<PlanSubscription[] | PlanSubscription | null>("/subscription"),
    preview: (body: JsonObject) => requestJson<CheckoutPreview>("/subscription/preview", { method: 'POST', body: JSON.stringify(body) }),
    subscribe: (body: JsonObject) => requestJson<SubscribeResult | null>("/subscription/subscribe", { method: 'POST', body: JSON.stringify(body) }),
    activate: (body: JsonObject) => requestJson<ActivationResult | null>("/subscription/activate", { method: 'POST', body: JSON.stringify(body) }),
    order: (id1: ResourceSegment) => requestJson<SubscriptionOrder>(`/subscription/order/${id1}`),
  };
}
