import { BackendError } from "../services/backend-error.js";
import type { AuthenticatedResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function adminResources(context: AuthenticatedResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// Administrative groups/users/plans/vendors.
if (p[0] === "admin" && p[1] === "groups") {
  const observer = actor.role === "account_viewer" || (Array.isArray(actor.permissions) && actor.permissions.includes("account_pool_view"));
  if (p.length === 2 && verb === "GET" && observer) return ok({ items: await service.listGroups(actor) });
  requireRole(actor);
  if (p.length === 2 && verb === "GET") return ok({ items: await service.listGroups(actor) });
  if (p.length === 2 && verb === "POST") return created(await service.createGroup(actor, body));
  if (p.length === 3 && verb === "PATCH") return ok(await service.updateGroup(actor, p[2], body));
  if (p.length === 3 && verb === "DELETE") return ok(await service.deleteGroup(actor, p[2]));
}
if (p[0] === "admin" && p[1] === "plans") {
  requireRole(actor);
  if (p.length === 2 && verb === "GET") return ok(await service.listPlans(actor));
  if (p.length === 2 && verb === "POST") return created(await service.createPlan(actor, body));
  if (p.length === 3 && p[2] !== "subscriptions" && verb === "PATCH") return ok(await service.updatePlan(actor, p[2], body));
  if (p.length === 3 && p[2] !== "subscriptions" && verb === "DELETE") return ok(await service.deletePlan(actor, p[2]));
  if (p.length === 3 && p[2] === "subscriptions" && verb === "GET") {
    const result = await service.listSubscriptions(actor);
    return ok(Array.isArray(result) ? result : (result?.subscriptions ?? []));
  }
  if (p.length === 4 && p[2] === "subscriptions" && verb === "PATCH") return ok(await service.updateSubscription(actor, p[3], body));
  if (p.length === 4 && p[2] === "subscriptions" && verb === "DELETE") return ok(await service.revokeSubscription(actor, p[3]));
  if (p.length === 4 && p[2] === "subscriptions" && p[3] === "grant" && verb === "POST") return created(await service.grantSubscription(actor, body.user_id, body));
}
if (p[0] === "admin" && p[1] === "users") {
  requireRole(actor);
  if (p.length === 2 && verb === "GET") return ok(await service.listUsers(actor, { ...queryOptions(params), search: params.get("search") }));
  if (p.length === 3 && verb === "PATCH") return ok(await service.updateUser(actor, p[2], body));
  if (p.length === 4 && p[3] === "delete-banned" && verb === "DELETE") return ok(await service.deleteBannedUser(actor, p[2]));
  if (p.length === 4 && ["ban", "unban"].includes(p[3] ?? "") && verb === "POST") return ok(await service.setUserStatus(actor, p[2], p[3] === "ban" ? "banned" : "active"));
  if (p.length === 4 && p[3] === "role" && verb === "POST") return ok(await service.setUserRole(actor, p[2], body.role));
  if (p.length === 4 && p[3] === "subscriptions" && verb === "GET") return ok(await service.listSubscriptions(actor, { user_id: p[2] }));
  if (p.length === 5 && p[3] === "subscriptions" && p[4] === "preview" && verb === "POST") return ok(await service.previewGrantSubscription(actor, p[2], body));
  if (p.length === 4 && p[3] === "subscriptions" && verb === "POST") return created(await service.grantSubscription(actor, p[2], body));
  if (p.length === 5 && p[3] === "balance" && p[4] === "adjust" && verb === "POST") return ok(await service.adjustQuotaBalance(actor, p[2], body));
}
if (p[0] === "admin" && p[1] === "vendors") {
  requireRole(actor, "vendor-manager");
  if (p.length === 2 && verb === "GET") return ok(await service.listVendors(actor, { includeUsage: booleanParam(params.get("include_usage")) }));
  if (p.length === 2 && verb === "POST") return created(await service.createVendor(actor, body));
  if (p.length === 3 && verb === "GET") return ok(await service.getUser(p[2]));
  if (p.length === 3 && verb === "PATCH") return ok(await service.updateVendor(actor, p[2], body));
  if (p.length === 4 && p[3] === "password" && verb === "POST") return ok(await service.changeVendorPassword(actor, p[2], body.password));
  if (p.length === 3 && verb === "DELETE") return ok(await service.deleteVendor(actor, p[2]));
}
if (p[0] === "admin" && p[1] === "vendor-usage" && verb === "GET") return ok(await service.vendorUsage(actor, queryOptions(params)));


  return undefined;
}
