import { BackendError } from "../services/backend-error.js";
import type { AuthenticatedResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function clientResources(context: AuthenticatedResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// User clients and usage.
if (p[0] === "clients") {
  if (p.length === 1 && verb === "GET") {
    const includeDeleted = booleanParam(params.get("include_deleted"));
    if (params.get('page_mode') === '1') return ok(await service.listClientPage(actor, { includeDeleted, page: Number(params.get('page') || 1), limit: Number(params.get('limit') || 100) }));
    return ok(await service.listClients(actor, { includeDeleted }));
  }
  if (p.length === 1 && verb === "POST") return created(await service.createClient(actor, body));
  if (p.length >= 2) {
    const id = p[1];
    if (p.length === 2 && verb === "GET") return ok(await service.getClient(actor, id));
    if (p.length === 2 && verb === "PATCH") return ok(await service.updateClient(actor, id, body));
    if (p.length === 2 && verb === "DELETE") return ok(await service.deleteClient(actor, id));
    if (p.length === 3 && verb === "POST" && ["enable", "disable", "suspend", "activate"].includes(p[2] ?? "")) return ok(await service.setClientStatus(actor, id, p[2] === "enable" || p[2] === "activate" ? "active" : p[2] === "disable" ? "disabled" : "suspended"));
    if (p.length === 3 && verb === "POST" && p[2] === "rotate") return ok(await service.rotateClient(actor, id));
  }
}
if (p[0] === "groups" && p.length === 1 && verb === "GET") return ok({ items: await service.listGroups(actor) });
if (p[0] === "me" && p[1] === "logs" && verb === "GET") return ok(await service.listLogs(actor, queryOptions(params)));
if (p[0] === "me" && p[1] === "usage" && verb === "GET") return ok(await service.usage(actor, queryOptions(params)));
if (p[0] === "me" && p[1] === "dashboard" && verb === "GET") {
  const usage = await service.usage(actor, { granularity: "day", since: params.get("since"), until: params.get("until") });
  return ok({ spend_usd: usage.buckets.reduce((sum, item) => sum + Number(item.spend_usd || 0), 0), request_count: usage.buckets.reduce((sum, item) => sum + Number(item.request_count || 0), 0), buckets: usage.buckets });
}
if (p[0] === "me" && p[1] === "billing" && verb === "GET") return ok(await service.billing(actor));


  return undefined;
}
