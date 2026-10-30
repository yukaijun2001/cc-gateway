// Frozen pre-migration reference. Never loaded by production.
import { BackendError } from '../../compat/backend/service.mjs';
import { isAdmin as admin, canAccessConsole as canAdmin, authorizeAdminRoute as adminRouteAllowed } from '../../dist/services/console-authorization.js';
export function createLegacyHttpHandlers(d) {
const { backend, store, cache, json, error, readJson, backendError, setSession, clearSession, token, current, requireUser, publicAuthUser, loginKey, loginLimit, recordLoginFailure, clearLoginFailures, licenseEnforcementEnabled, checkLicenseAccess, readAuthMethods, configuredAuthMethods, CAPTURED, handlePublicKeyUsageApi, requestOrigin, corsAllowed, allowedCorsHeaders, handleBillingApi, special, handleNewBuildApi, handleExtendedAdminApi, handleMonitoringApi, handleConsoleUsageApi, systemApi, resourceApi, publicClient, withTimestamps, text }=d;
function route(pathname, base) { if (pathname === base) return { id: null, rest: [] }; if (!pathname.startsWith(`${base}/`)) return null; const p = pathname.slice(base.length + 1).split("/").filter(Boolean); return { id: p.shift() || null, rest: p }; }

async function authApi(req, res, p, url) {
  const licenseGuard = async ({ recovery = false } = {}) => {
    if (!licenseEnforcementEnabled()) return true;
    let access;
    try { access = await checkLicenseAccess(store); }
    catch { access = { allowed: false, reason: "license_revocation_unavailable", blocked: true }; }
    if (access?.allowed === true) return true;
    return error(res, 402, access?.reason || "license_invalid", access?.reason || "License is not active");
  };
  if (req.method === "GET" && p === "/auth/methods") return json(res, 200, { methods: await readAuthMethods(store, configuredAuthMethods) });
  if (req.method === "GET" && p === "/public/console-identifier") return json(res, 200, CAPTURED["public/console-identifier"]);
  if (p.startsWith("/public/key-usage")) return handlePublicKeyUsageApi({ req, res, url, store, json, error, readJson });
  // Login and verification remain reachable on an unlicensed installation so
  // a platform admin can authenticate and enter the recovery UI.
  if (req.method === "POST" && p === "/auth/send-code") { try { const b = await readJson(req); return json(res, 200, await backend.sendVerificationCode(b.email, { exposeCode: process.env.NODE_ENV === "test" })); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && p === "/auth/verify-code") { try { const b = await readJson(req); const result = await backend.verifyCode(b.email, b.code); if (result.access_token) setSession(res, result.access_token); return json(res, 200, result); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && (p === "/auth/login" || p === "/auth/admin-login")) {
    const kind = p.endsWith("admin-login") ? "admin" : "user";
    let b;
    try { b = await readJson(req); } catch (e) {
      if (e.expose) return json(res, 400, { error: e.message });
      return error(res, e.statusCode || 400, e.statusCode ? "request_too_large" : "invalid_request", e.message);
    }
    const key = loginKey(req, kind, b.identifier ?? b.email);
    const retryAfter = loginLimit(key);
    if (retryAfter) return error(res, 429, "login_rate_limited", "Too many failed login attempts", { "retry-after": retryAfter });
    try {
      const result = await backend.login({ identifier: b.identifier ?? b.email, password: b.password, kind });
      clearLoginFailures(key);
      setSession(res, result.access_token);
      return json(res, 200, result);
    } catch (cause) {
      if (!(cause instanceof BackendError) || cause.code !== "invalid_credentials") throw cause;
      const nextRetry = recordLoginFailure(key);
      return error(res, nextRetry ? 429 : cause.status, nextRetry ? "login_rate_limited" : cause.code, nextRetry ? "Too many failed login attempts" : cause.message, nextRetry ? { "retry-after": nextRetry } : {});
    }
  }
  if (req.method === "POST" && p === "/auth/refresh") { const oldToken = token(req); const u = await current(req); if (!u) return error(res, 401, "invalid_token", "Invalid or expired token"); const t = await backend.refreshSession(oldToken); setSession(res, t); return json(res, 200, { access_token: t }); }
  if (req.method === "POST" && p === "/auth/logout") { const t = token(req); if (t) await backend.revokeSession(t); clearSession(res); return json(res, 200, { ok: true }); }
  if (req.method === "GET" && p === "/auth/features") return json(res, 200, { openai_features_enabled: false });
  if (req.method === "GET" && p === "/auth/me") { const u = await requireUser(req, res); return u ? json(res, 200, publicAuthUser(u)) : undefined; }
  if (req.method === "PATCH" && p === "/auth/me") { const u = await requireUser(req, res); if (!u) return; try { return json(res, 200, await backend.updateMe(u, await readJson(req))); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && ["/auth/register-password", "/auth/complete-register"].includes(p)) { if (await licenseGuard() !== true) return; try { const result = await backend.register(await readJson(req)); setSession(res, result.access_token); return json(res, 201, result); } catch (cause) { return backendError(res, cause); } }
  return null;
}

async function clientApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  if (!route(p, "/clients")) return false;
  try {
    if (p === "/clients") {
      if (req.method === "GET") return json(res, 200, await backend.listClients(u, { includeDeleted: ["1", "true"].includes(url.searchParams.get("include_deleted")) }));
      if (req.method === "POST") return json(res, 201, await backend.createClient(u, await readJson(req)));
      return error(res, 405, "method_not_allowed");
    }
    const item = p.match(/^\/clients\/([^/]+)$/);
    if (item) {
      const id = decodeURIComponent(item[1]);
      if (req.method === "GET") return json(res, 200, await backend.getClient(u, id));
      if (req.method === "PATCH") return json(res, 200, await backend.updateClient(u, id, await readJson(req)));
      if (req.method === "DELETE") return json(res, 200, await backend.deleteClient(u, id));
      return error(res, 405, "method_not_allowed");
    }
    const action = p.match(/^\/clients\/([^/]+)\/(enable|disable|suspend|activate|rotate)$/);
    if (action && req.method === "POST") {
      const id = decodeURIComponent(action[1]);
      if (action[2] === "rotate") return json(res, 200, await backend.rotateClient(u, id));
      const status = ["enable", "activate"].includes(action[2]) ? "active" : action[2] === "disable" ? "disabled" : "suspended";
      return json(res, 200, await backend.setClientStatus(u, id, status));
    }
    return error(res, 404, "unknown_action", "Unknown client action");
  } catch (cause) { return backendError(res, cause); }
}

async function adminManagementApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  const managed = p === "/admin/clients/pending" ||
    /^\/admin\/clients\/[^/]+\/(?:approve|reject)$/.test(p) ||
    /^\/admin\/groups\/clients\/[^/]+$/.test(p) ||
    /^\/admin\/users\/[^/]+\/(?:ban|unban|role)$/.test(p);
  if (!managed) return false;
  if (!admin(u)) return error(res, 403, "forbidden", "Platform administrator role required");
  if (p === "/admin/clients/pending" && req.method === "GET") {
    const users = await store.collection("users");
    const rows = await store.find("clients", (x) => x.status === "pending" && !x.deleted_at);
    return json(res, 200, rows.map((client) => { const owner = users.find((x) => x.id === client.owner_user_id); return { ...publicClient(client), owner_username: owner?.username || null, owner_email: owner?.email || null }; }));
  }
  let match = p.match(/^\/admin\/clients\/([^/]+)\/(approve|reject)$/);
  if (match && req.method === "POST") {
    const id = decodeURIComponent(match[1]);
    if (!(await store.get("clients", id))) return error(res, 404, "not_found", "Client not found");
    const status = match[2] === "approve" ? "active" : "rejected";
    const next = await store.update("clients", id, (x) => withTimestamps({ ...x, status, reviewed_by: u.id, reviewed_at: new Date().toISOString() }, { create: false }));
    return json(res, 200, publicClient(next));
  }
  match = p.match(/^\/admin\/groups\/clients\/([^/]+)$/);
  if (match && req.method === "POST") {
    const id = decodeURIComponent(match[1]);
    if (!(await store.get("clients", id))) return error(res, 404, "not_found", "Client not found");
    const b = await readJson(req);
    const groupId = b.groupId ?? b.group_id ?? null;
    if (groupId && groupId !== "auto" && !(await store.get("groups", groupId))) return error(res, 404, "group_not_found", "Group not found");
    const next = await store.update("clients", id, (x) => withTimestamps({ ...x, group_id: groupId === "auto" ? null : groupId }, { create: false }));
    return json(res, 200, publicClient(next));
  }
  match = p.match(/^\/admin\/users\/([^/]+)\/(ban|unban)$/);
  if (match && req.method === "POST") return json(res, 200, await backend.setUserStatus(u, decodeURIComponent(match[1]), match[2] === "ban" ? "banned" : "active"));
  match = p.match(/^\/admin\/users\/([^/]+)\/role$/);
  if (match && req.method === "POST") return json(res, 200, await backend.setUserRole(u, decodeURIComponent(match[1]), (await readJson(req)).role));
  return false;
}


async function api(req, res, url) {
  const origin = requestOrigin(req);
  if (origin === "invalid" || !corsAllowed(req, origin)) return error(res, 403, "cors_forbidden", "Origin is not allowed");
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": allowedCorsHeaders(req.headers["access-control-request-headers"]), "access-control-max-age": "600" });
    return res.end();
  }
  const p = url.pathname.slice(4);
  const a = await authApi(req, res, p, url); if (a !== null) return a;
  if (p === "/plans" && ["GET", "HEAD"].includes(req.method)) return handleBillingApi({ req, res, url, user: null, backend, json, error, readJson });
  if (!/^\/(?:admin|auth|public|plans|clients|groups|me|subscription|billing|wallet|quota|pricing|invite|redemption)(?:\/|$)/.test(p) || p.startsWith("/auth/") || p.startsWith("/public/")) return false;
  const u = await requireUser(req, res); if (!u) return;
  const licenseRecoveryRoute = p === "/admin/license/status" || p === "/admin/license/config"
    || ["/admin/license/offline", "/admin/license/online", "/admin/license/refresh"].includes(p)
    || p === "/admin/system/info" || p === "/auth/me" || p === "/auth/refresh" || p === "/auth/logout";
  if (p.startsWith("/admin") && !canAdmin(u)) return error(res, 403, "forbidden");
  // Target parity (probed 2026-10-25): a vendor reaching an admin-only console
  // route gets the supplier-specific message; anything else gets the generic
  // admin message.
  if (p.startsWith("/admin")) {
    const allowed = adminRouteAllowed(u, p, req.method);
    if (allowed !== true) return json(res, 403, { error: allowed });
  }
  if (licenseEnforcementEnabled() && !licenseRecoveryRoute) {
    const licenseAccess = await checkLicenseAccess(store).catch(() => ({ allowed: false, reason: "license_revocation_unavailable" }));
    if (licenseAccess.allowed !== true) return error(res, 402, licenseAccess.reason || "license_invalid", licenseAccess.reason || "License is not active");
  }
  // Billing mutations are protected business operations too; do not dispatch
  // them before the entitlement gate above.
  const billing = await handleBillingApi({ req, res, url, user: u, backend, json, error, readJson }); if (billing !== false) return billing;
  // This setting controls the public login screen and therefore needs strict
  // validation rather than the generic settings key/value adapter below.
  if (p === "/admin/settings/auth_enabled_methods" || (p === "/admin/settings" && req.method === "GET")) {
    const authSetting = await special(req, res, u, url);
    if (authSetting !== false) return authSetting;
  }
  const nb = await handleNewBuildApi({ req, res, url, store, u, json, error, readJson }); if (nb !== false) return nb;
  const ex = await handleExtendedAdminApi({ req, res, url, store, json, error, readJson, text, u }); if (ex !== false) return ex;
  if (await handleMonitoringApi({ req, res, u, url, store, cache, json, error, readJson, text })) return;
  const consoleUsage = await handleConsoleUsageApi({ req,res,url,store,u,json,error }); if (consoleUsage !== false) return consoleUsage;
  const s = await special(req, res, u, url); if (s !== false) return s;
  const sys = await systemApi(req, res, u, url); if (sys !== false) return sys;
  const m = await adminManagementApi(req, res, u, url); if (m !== false) return m;
  const c = await clientApi(req, res, u, url); if (c !== false) return c;
  const r = await resourceApi(req, res, u, url); if (r !== false) return r;
  return false;
}

return { authApi, clientApi, adminManagementApi, api };
}
