import { BackendError } from '../services/backend-error.js';
import type { BackendService } from '../services/backend-service.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Actor, BackendRecord } from '../services/backend-contracts.js';
import type { JsonResponse, ErrorResponse } from './http-contracts.js';

export interface BillingHttpContext {
  req: IncomingMessage; res: ServerResponse; url: URL; user: Actor;
  backend: Pick<BackendService, 'listPlans' | 'billing' | 'listSubscriptions' | 'listPendingOrders'
    | 'previewSubscription' | 'subscribe' | 'activateOrder' | 'getOrder' | 'createPlan'
    | 'grantSubscription' | 'updateSubscription' | 'revokeSubscription' | 'updatePlan'
    | 'deletePlan' | 'previewGrantSubscription' | 'adjustQuotaBalance'>;
  json: JsonResponse; error: ErrorResponse;
  readJson(request: IncomingMessage): Promise<BackendRecord>;
}

/** Map the paths and response shapes consumed by the captured console. */
export async function handleBillingApi({ req, res, url, user, backend, json, error, readJson }: BillingHttpContext) {
  const pathname = url.pathname.replace(/^\/api(?=\/|$)/, "");
  const method = req.method === "HEAD" ? "GET" : req.method;
  const adminPlan = pathname === "/admin/plans" || pathname.startsWith("/admin/plans/");
  const userSubscription = pathname.match(/^\/admin\/users\/([^/]+)\/subscriptions(?:\/(preview))?$/);
  const balanceAdjustment = pathname.match(/^\/admin\/users\/([^/]+)\/balance\/adjust$/);
  const administrative = adminPlan || userSubscription || balanceAdjustment;
  const recognized = administrative || pathname === "/plans" || pathname === "/me/billing"
    || pathname === "/subscription" || pathname.startsWith("/subscription/");
  if (!recognized) return false;

  try {
    if (pathname === "/plans" && method === "GET") return json(res, 200, await backend.listPlans(user, { catalog: true }));
    if (!user) return error(res, 401, "unauthorized", "Authentication required");
    if (administrative && user.role !== "admin") return json(res, 403, { error: "Admin access required" });

    if (pathname === "/plans") return error(res, 405, "method_not_allowed");
    if (pathname === "/me/billing") {
      if (method === "GET") return json(res, 200, await backend.billing(user));
      return error(res, 405, "method_not_allowed");
    }
    if (pathname === "/subscription") {
      if (method === "GET") {
        const result = await backend.listSubscriptions(user);
        return json(res, 200, Array.isArray(result) ? result : result.subscriptions);
      }
      return error(res, 405, "method_not_allowed");
    }
    if (pathname === "/subscription/pending" && method === "GET") return json(res, 200, await backend.listPendingOrders(user));
    if (pathname === "/subscription/preview" && method === "POST") return json(res, 200, await backend.previewSubscription(user, await readJson(req)));
    if (pathname === "/subscription/subscribe" && method === "POST") return json(res, 201, await backend.subscribe(user, await readJson(req)));
    if (pathname === "/subscription/activate" && method === "POST") return json(res, 200, await backend.activateOrder(user, await readJson(req)));
    const order = pathname.match(/^\/subscription\/order\/([^/]+)$/);
    if (order && method === "GET") return json(res, 200, await backend.getOrder(user, decodeURIComponent(order[1]!)));

    if (pathname === "/admin/plans") {
      if (method === "GET") return json(res, 200, await backend.listPlans(user));
      if (method === "POST") return json(res, 201, await backend.createPlan(user, await readJson(req)));
      return error(res, 405, "method_not_allowed");
    }
    if (pathname === "/admin/plans/subscriptions" && method === "GET") {
      const result = await backend.listSubscriptions(user);
      return json(res, 200, Array.isArray(result) ? result : result.subscriptions);
    }
    if (pathname === "/admin/plans/subscriptions/grant" && method === "POST") {
      const input = await readJson(req);
      return json(res, 201, await backend.grantSubscription(user, input.user_id, input));
    }
    const subscription = pathname.match(/^\/admin\/plans\/subscriptions\/([^/]+)$/);
    if (subscription) {
      const id = decodeURIComponent(subscription[1]!);
      if (method === "PATCH") return json(res, 200, await backend.updateSubscription(user, id, await readJson(req)));
      if (method === "DELETE") return json(res, 200, await backend.revokeSubscription(user, id));
    }
    const plan = pathname.match(/^\/admin\/plans\/([^/]+)$/);
    if (plan && plan[1] !== "subscriptions") {
      const id = decodeURIComponent(plan[1]!);
      if (method === "PATCH") return json(res, 200, await backend.updatePlan(user, id, await readJson(req)));
      if (method === "DELETE") return json(res, 200, await backend.deletePlan(user, id));
    }
    if (userSubscription) {
      const userId = decodeURIComponent(userSubscription[1]!);
      if (method === "GET" && !userSubscription[2]) return json(res, 200, await backend.listSubscriptions(user, { user_id: userId }));
      if (method === "POST" && userSubscription[2]) return json(res, 200, await backend.previewGrantSubscription(user, userId, await readJson(req)));
      if (method === "POST") return json(res, 201, await backend.grantSubscription(user, userId, await readJson(req)));
    }
    if (balanceAdjustment && method === "POST") return json(res, 200, await backend.adjustQuotaBalance(user, decodeURIComponent(balanceAdjustment[1]!), await readJson(req)));
    return error(res, 404, "not_found", "Endpoint not found");
  } catch (cause) {
    if (cause instanceof BackendError) return error(res, cause.status, cause.code, cause.message);
    throw cause;
  }
}
