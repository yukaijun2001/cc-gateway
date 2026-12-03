import type { IncomingMessage, ServerResponse } from "node:http";
import { canAccessConsole as canAdmin, authorizeAdminRoute as adminRouteAllowed } from "../services/console-authorization.js";
import type { ConsoleHttpDependencies } from "./http-contracts.js";
import { logLicenseAccessCheckFailed } from "../domain/license-diagnostics.js";
import { createAuthHttpHandler } from "./auth-http.js";
import { createClientHttpHandler } from "./client-http.js";
import { createManagementHttpHandler } from "./management-http.js";
export function createConsoleApiHandler(dependencies: ConsoleHttpDependencies) {
  const { json, error, requestOrigin, corsAllowed, allowedCorsHeaders, requireUser, licenseEnforcementEnabled, checkLicenseAccess, billing: handleBilling } = dependencies;
  const authApi = createAuthHttpHandler(dependencies.auth);
  const business = createConsoleBusinessHandler(dependencies);
  return async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<unknown> {
  const origin = requestOrigin(req);
  if (origin === "invalid" || !corsAllowed(req, origin)) return error(res, 403, "cors_forbidden", "Origin is not allowed");
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": allowedCorsHeaders(req.headers["access-control-request-headers"]), "access-control-max-age": "600" });
    return res.end();
  }
  const p = url.pathname.slice(4);
  const method = req.method ?? "";
  const a = await authApi(req, res, p, url); if (a !== null) return a;
  if (p === "/plans" && ["GET", "HEAD"].includes(method)) return handleBilling(req, res, url, null);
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
    const allowed = adminRouteAllowed(u, p, method);
    if (allowed !== true) return json(res, 403, { error: allowed });
  }
  if (licenseEnforcementEnabled() && !licenseRecoveryRoute) {
    const licenseAccess = await checkLicenseAccess().catch((cause: unknown) => { logLicenseAccessCheckFailed("console", cause); return { allowed: false, reason: "license_revocation_unavailable" }; });
    if (licenseAccess.allowed !== true) return error(res, 402, licenseAccess.reason || "license_invalid", licenseAccess.reason || "License is not active");
  }
  if (dependencies.prepared && await dependencies.prepared(req, res, u, url) !== false) return;
  return business(req, res, u, url);
}
}

export function createConsoleBusinessHandler(dependencies: ConsoleHttpDependencies) {
  const { billing: handleBilling, special, newBuild, extended, monitoring, consoleUsage: handleConsoleUsage,
    system: systemApi, resources: resourceApi } = dependencies;
  const adminManagementApi = createManagementHttpHandler(dependencies.management);
  const clientApi = createClientHttpHandler(dependencies.clients);
  return async function business(req: IncomingMessage, res: ServerResponse, u: import('./http-contracts.js').HttpUser, url: URL): Promise<unknown> {
  const p = url.pathname.slice(4);
  // Billing mutations are protected business operations too; do not dispatch
  // them before the entitlement gate above.
  const billing = await handleBilling(req, res, url, u); if (billing !== false) return billing;
  // This setting controls the public login screen and therefore needs strict
  // validation rather than the generic settings key/value adapter below.
  if (p === "/admin/settings/auth_enabled_methods" || (p === "/admin/settings" && req.method === "GET")) {
    const authSetting = await special(req, res, u, url);
    if (authSetting !== false) return authSetting;
  }
  const nb = await newBuild(req, res, u, url); if (nb !== false) return nb;
  const ex = await extended(req, res, u, url); if (ex !== false) return ex;
  if (await monitoring(req, res, u, url)) return;
  const consoleUsage = await handleConsoleUsage(req, res, u, url); if (consoleUsage !== false) return consoleUsage;
  const s = await special(req, res, u, url); if (s !== false) return s;
  const sys = await systemApi(req, res, u, url); if (sys !== false) return sys;
  const m = await adminManagementApi(req, res, u, url); if (m !== false) return m;
  const c = await clientApi(req, res, u, url); if (c !== false) return c;
  const r = await resourceApi(req, res, u, url); if (r !== false) return r;
  return false;
}
}
