import { BackendError } from "../services/backend-error.js";
import type { AuthenticatedResourceContext, ResourceReply } from "./resource-contracts.js";
import { response, ok, created, booleanParam, queryOptions, requireRole, hasAccountPoolView, canWriteAccountPool } from "./resource-helpers.js";

export async function accountResources(context: AuthenticatedResourceContext): Promise<ResourceReply | undefined> {
  const { service, verb, p, params, actor, body, token } = context;
// OAuth/account pool.
if (p[0] === "admin" && p[1] === "oauth-accounts") {
  if (verb === "GET" && !hasAccountPoolView(actor)) throw new BackendError(403, "forbidden", "Account pool access denied");
  if (verb !== "GET" && verb !== "HEAD" && !canWriteAccountPool(actor)) throw new BackendError(403, "forbidden", "Account pool write access denied");
  if (p.length === 2 && verb === "GET") return ok(await service.listOAuthAccounts(actor, queryOptions(params)));
  if (p.length === 2 && verb === "POST") return created(await service.createOAuthAccount(actor, body));
  if (p.length === 3 && ["import-token", "import-rt"].includes(p[2] ?? "") && verb === "POST") {
    // /import-token is the admin-only alias; vendors are denied before
    // any credential parsing, matching the target's 403.
    if (p[2] === "import-token" && actor?.role === "vendor") throw new BackendError(403, "Not available for vendor accounts", "Not available for vendor accounts");
    const imported = await service.importOAuthToken(actor, body);
    const { account, ...meta } = imported;
    return response(imported.overwritten ? 200 : 201, { ...meta, ...account });
  }
  if (p[2] === "today-summary" && verb === "GET") return ok(await service.oauthSummary(actor));
  if (p[2] === "effective-capacity" && verb === "GET") return ok(await service.oauthEffectiveCapacity(actor));
  if (p[2] === "usage-windows" && p[3] === "all" && verb === "GET") return ok(await service.oauthUsageWindows(actor));
  if (p.length === 3 && verb === "GET") return ok((await service.listOAuthAccounts(actor)).accounts.find((item) => item.id === p[2]) || null);
  if (p.length === 4 && verb === "PATCH") return ok(await service.updateOAuthAccount(actor, p[2], body));
  if (p.length === 3 && verb === "DELETE") return ok(await service.deleteOAuthAccount(actor, p[2]));
  if (p.length === 4 && verb === "POST") return ok(await service.oauthAction(actor, p[2], p[3]));
}


  return undefined;
}
