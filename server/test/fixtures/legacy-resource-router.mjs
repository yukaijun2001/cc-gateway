// Frozen pre-migration reference. Test-only; never imported by production.
import { BackendError } from "../../compat/backend/service.mjs";

function response(status, body, headers = {}) {
  return { status, body, headers: { "x-rebuild-backend": "persistent-local", ...headers } };
}

function ok(body) { return response(200, body); }
function created(body) { return response(201, body); }
function unsupported(pathname, method) {
  return response(501, { error: "not_implemented", message: `Offline route is not implemented: ${method} ${pathname}` });
}

function parts(pathname) {
  return String(pathname || "/").replace(/^\/api(?=\/|$)/, "").split("/").filter(Boolean).map((part) => decodeURIComponent(part));
}

function paramsOf(searchParams) {
  if (searchParams instanceof URLSearchParams) return searchParams;
  return new URLSearchParams(searchParams || "");
}

function booleanParam(value) {
  return value === true || value === "1" || value === "true";
}

function queryOptions(params) {
  const options = {};
  for (const key of ["page", "limit", "page_size", "search", "query", "sortBy", "direction", "since", "until", "client_id", "model", "owner_user_id", "granularity", "cursor_id", "blocked", "days"]) {
    if (params.has(key)) options[key] = params.get(key);
  }
  return options;
}

function actorFor(service, user) {
  return user && typeof user === "object" && user.id ? user : null;
}

function requireRole(user, role = "admin") {
  if (!user) throw new BackendError(401, "unauthorized", "Authentication required");
  if (role === "admin" && user.role !== "admin") throw new BackendError(403, "forbidden", "Platform administrator role required");
  if (role === "vendor-manager" && user.role !== "admin" && !(user.role === "vendor" && user.vendor_role === "admin")) throw new BackendError(403, "forbidden", "仅平台管理员或供应商管理员可以管理供应商");
}

function hasAccountPoolView(user) {
  return user?.role === "admin" || user?.role === "vendor" || user?.role === "account_viewer"
    || (Array.isArray(user?.permissions) && user.permissions.includes("account_pool_view"));
}

function canWriteAccountPool(user) {
  return user?.role === "admin" || user?.role === "vendor";
}

/**
 * Persistent route adapter. It is intentionally framework-neutral: server.mjs
 * can pass parsed request values and serialize the returned `{status, body}`.
 * Unknown transitions remain 501 rather than pretending an unobserved remote
 * operation succeeded.
 */
export function createBackendRouter(service) {
  if (!service) throw new TypeError("createBackendRouter requires a BackendService");

  return async function route({ method = "GET", pathname = "/", searchParams, body = {}, user = null, token = null } = {}) {
    const requestMethod = String(method).toUpperCase();
    const verb = requestMethod === "HEAD" ? "GET" : requestMethod;
    const p = parts(pathname);
    const params = paramsOf(searchParams);
    const actor = actorFor(service, user);

    try {
      // Public/authentication endpoints.
      if (verb === "GET" && p.join("/") === "auth/methods") return ok({ methods: ["magic_code"] });
      if (verb === "GET" && p.join("/") === "public/console-identifier") return ok({ value: "" });
      if (verb === "POST" && p.join("/") === "auth/send-code") return ok(await service.sendVerificationCode(body.email));
      if (verb === "POST" && p.join("/") === "auth/verify-code") return ok(await service.verifyCode(body.email, body.code));
      if (verb === "POST" && (p.join("/") === "auth/login" || p.join("/") === "auth/admin-login")) {
        return ok(await service.login({ ...body, kind: p[1] === "admin-login" ? "admin" : "user" }));
      }
      if (verb === "POST" && ["auth/register-password", "auth/complete-register"].includes(p.join("/"))) {
        return created(await service.register(body));
      }
      if (verb === "POST" && p.join("/") === "auth/refresh") return ok({ access_token: await service.refreshSession(token) });
      if (verb === "POST" && p.join("/") === "auth/logout") return ok({ ok: await service.revokeSession(token) });
      if (verb === "GET" && p.join("/") === "auth/me") return ok(await service.me(actor));
      if (verb === "PATCH" && p.join("/") === "auth/me") return ok(await service.updateMe(actor, body));

      // The captured pricing page is reachable from the public route tree.
      if (p[0] === "plans" && p.length === 1 && verb === "GET") return ok(await service.listPlans(actor, { catalog: true }));

      if (!actor) return response(401, { error: "unauthorized", message: "Authentication required" });

      // User clients and usage.
      if (p[0] === "clients") {
        if (p.length === 1 && verb === "GET") return ok(await service.listClients(actor, { includeDeleted: booleanParam(params.get("include_deleted")) }));
        if (p.length === 1 && verb === "POST") return created(await service.createClient(actor, body));
        if (p.length >= 2) {
          const id = p[1];
          if (p.length === 2 && verb === "GET") return ok(await service.getClient(actor, id));
          if (p.length === 2 && verb === "PATCH") return ok(await service.updateClient(actor, id, body));
          if (p.length === 2 && verb === "DELETE") return ok(await service.deleteClient(actor, id));
          if (p.length === 3 && verb === "POST" && ["enable", "disable", "suspend", "activate"].includes(p[2])) return ok(await service.setClientStatus(actor, id, p[2] === "enable" || p[2] === "activate" ? "active" : p[2] === "disable" ? "disabled" : "suspended"));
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
        if (p.length === 4 && ["ban", "unban"].includes(p[3]) && verb === "POST") return ok(await service.setUserStatus(actor, p[2], p[3] === "ban" ? "banned" : "active"));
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

      // OAuth/account pool.
      if (p[0] === "admin" && p[1] === "oauth-accounts") {
        if (verb === "GET" && !hasAccountPoolView(actor)) throw new BackendError(403, "forbidden", "Account pool access denied");
        if (verb !== "GET" && verb !== "HEAD" && !canWriteAccountPool(actor)) throw new BackendError(403, "forbidden", "Account pool write access denied");
        if (p.length === 2 && verb === "GET") return ok(await service.listOAuthAccounts(actor, queryOptions(params)));
        if (p.length === 2 && verb === "POST") return created(await service.createOAuthAccount(actor, body));
        if (p.length === 3 && ["import-token", "import-rt"].includes(p[2]) && verb === "POST") {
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

      // Outbound proxies.
      if (p[0] === "admin" && p[1] === "outbound-proxies") {
        if (p.length === 2 && verb === "GET") return ok(await service.listProxies(actor, queryOptions(params)));
        if (p.length === 2 && ["POST", "PUT"].includes(verb)) return created(await service.createProxy(actor, body));
        if (p.length === 3 && verb === "PATCH") return ok(await service.updateProxy(actor, p[2], body));
        if (p.length === 3 && verb === "DELETE") return ok(await service.deleteProxies(actor, [p[2]]));
        if (p.length === 4 && p[3] === "test" && verb === "POST") return ok(await service.testProxy(actor, p[2]));
        if (p.length === 3 && p[2] === "delete-batch" && verb === "POST") return ok(await service.deleteProxies(actor, body.ids || body.proxy_ids || []));
      }

      if (p[0] === "admin" && p[1] === "audit" && verb === "GET") return ok(await service.audit(actor, queryOptions(params)));
      if (p[0] === "healthz" && verb === "GET") return ok(await service.health());
      return unsupported(pathname, verb);
    } catch (error) {
      if (error instanceof BackendError) {
        return response(error.status, { error: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) });
      }
      // License-capacity assertions can originate inside a store transaction,
      // where throwing a BackendError would couple the repository primitive to
      // this HTTP adapter. Preserve their explicit HTTP contract rather than
      // hiding a real license denial behind a generic 500.
      if (error?.status === 402 && typeof error?.code === "string" && error.code.startsWith("license_")) {
        return response(402, { error: error.code, message: error.message || "A valid application license is required" });
      }
      return response(500, { error: "server_error", message: "Internal server error" });
    }
  };
}
