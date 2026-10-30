import { BackendError } from "../services/backend-error.js";
import type { AuthenticatedResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function proxyResources(context: AuthenticatedResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// Outbound proxies.
if (p[0] === "admin" && p[1] === "outbound-proxies") {
  if (p.length === 2 && verb === "GET") return ok(await service.listProxies(actor, queryOptions(params)));
  if (p.length === 2 && ["POST", "PUT"].includes(verb)) return created(await service.createProxy(actor, body));
  if (p.length === 3 && verb === "PATCH") return ok(await service.updateProxy(actor, p[2], body));
  if (p.length === 3 && verb === "DELETE") return ok(await service.deleteProxies(actor, [p[2]]));
  if (p.length === 4 && p[3] === "test" && verb === "POST") return ok(await service.testProxy(actor, p[2]));
  if (p.length === 3 && p[2] === "delete-batch" && verb === "POST") return ok(await service.deleteProxies(actor, body.ids || body.proxy_ids || []));
}


  return undefined;
}
