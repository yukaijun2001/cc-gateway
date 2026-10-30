import { BackendError } from "../services/backend-error.js";
import type { AuthenticatedResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function subscriptionResources(context: AuthenticatedResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// Public billing and subscription surface.  The service owns validation,
// persistence and payment configuration checks; this adapter only maps
// the observed URL/method contract and response shapes.
if (p[0] === "subscription") {
  if (p.length === 1 && verb === "GET") {
    const result = await service.listSubscriptions(actor);
    return ok(Array.isArray(result) ? result : (result?.subscriptions ?? []));
  }
  if (p[1] === "pending" && verb === "GET") return ok(await service.listPendingOrders(actor));
  if (p[1] === "preview" && verb === "POST") return ok(await service.previewSubscription(actor, { plan_id: body.plan_id }));
  if (p[1] === "subscribe" && verb === "POST") return created(await service.subscribe(actor, body));
  if (p[1] === "activate" && verb === "POST") return ok(await service.activateOrder(actor, body));
  if (p[1] === "order" && p[2] && verb === "GET") return ok(await service.getOrder(actor, p[2]));
}


  return undefined;
}
