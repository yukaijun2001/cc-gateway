import type { IncomingMessage, ServerResponse } from "node:http";
import { BackendError } from "../services/backend-error.js";
import { logLicenseAccessCheckFailed } from "../domain/license-diagnostics.js";
import type { AuthHttpDependencies } from "./http-contracts.js";
export function createAuthHttpHandler(dependencies: AuthHttpDependencies) {
  const { backend, json, error, backendError, readJson, setSession, clearSession, token, current, requireUser, publicAuthUser, loginKey, loginLimit, recordLoginFailure, clearLoginFailures, licenseEnforcementEnabled, checkLicenseAccess, readAuthMethods, consoleIdentifier, publicKeyUsage } = dependencies;
  return async function authApi(req: IncomingMessage, res: ServerResponse, p: string, url: URL): Promise<unknown> {
  let authBody: Awaited<ReturnType<typeof readJson>> | undefined;
  if (req.method === "POST" && ["/auth/login", "/auth/admin-login", "/auth/send-code", "/auth/verify-code", "/auth/register-password", "/auth/complete-register", "/auth/2fa/verify"].includes(p)) {
    authBody = await readJson(req);
    let retry;
    try { retry = await dependencies.admitAuthRequest(req, p, authBody.identifier ?? authBody.email ?? authBody.challenge_token); }
    catch { return error(res, 503, "authentication_unavailable", "认证保护暂时不可用，请稍后重试"); }
    if (retry) return error(res, 429, "auth_rate_limited", "认证请求过于频繁，请稍后重试", { "retry-after": retry });
  }
  const licenseGuard = async ({ recovery = false } = {}) => {
    if (!licenseEnforcementEnabled()) return true;
    let access;
    try { access = await checkLicenseAccess(); }
    catch (cause) { logLicenseAccessCheckFailed("auth", cause); access = { allowed: false, reason: "license_revocation_unavailable", blocked: true }; }
    if (access?.allowed === true) return true;
    return error(res, 402, access?.reason || "license_invalid", access?.reason || "License is not active");
  };
  if (req.method === "GET" && p === "/auth/methods") return json(res, 200, { methods: await readAuthMethods() });
  if (req.method === "GET" && p === "/public/console-identifier") return json(res, 200, consoleIdentifier);
  if (p.startsWith("/public/key-usage")) return publicKeyUsage(req, res, url);
  // Login and verification remain reachable on an unlicensed installation so
  // a platform admin can authenticate and enter the recovery UI.
  if (req.method === "POST" && p === "/auth/send-code") { try { const b = authBody!; return json(res, 200, await backend.sendVerificationCode(b.email, { exposeCode: process.env.NODE_ENV === "test" })); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && p === "/auth/verify-code") { try { const b = authBody!; const result = await backend.verifyCode(b.email, b.code); if (result.access_token) setSession(res, result.access_token); return json(res, 200, result); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && (p === "/auth/login" || p === "/auth/admin-login")) {
    const kind = p.endsWith("admin-login") ? "admin" : "user";
    const b = authBody!;
    const key = loginKey(req, kind, b.identifier ?? b.email);
    const retryAfter = loginLimit(key);
    if (retryAfter) return error(res, 429, "login_rate_limited", "Too many failed login attempts", { "retry-after": retryAfter });
    try {
      const result = await backend.login({ identifier: b.identifier ?? b.email, password: b.password, kind });
      clearLoginFailures(key);
      if (typeof result.access_token === 'string') setSession(res, result.access_token);
      return json(res, 200, result);
    } catch (cause) {
      if (!(cause instanceof BackendError) || cause.code !== "invalid_credentials") throw cause;
      const nextRetry = recordLoginFailure(key);
      return error(res, nextRetry ? 429 : cause.status, nextRetry ? "login_rate_limited" : cause.code, nextRetry ? "Too many failed login attempts" : cause.message, nextRetry ? { "retry-after": nextRetry } : {});
    }
  }
  if (req.method === "POST" && p === "/auth/2fa/verify") {
    try {
      const result = await backend.verifyTwoFactor(authBody! as { challenge_token: unknown; code: unknown });
      if (typeof result.access_token === 'string') setSession(res, result.access_token);
      return json(res, 200, result);
    } catch (cause) { return backendError(res, cause); }
  }
  if (req.method === "GET" && p === "/auth/2fa/enrollment") {
    const user = await requireUser(req, res);
    if (!user) return;
    try { return json(res, 200, await backend.twoFactorEnrollment(user)); }
    catch (cause) { return backendError(res, cause); }
  }
  if (req.method === "POST" && p === "/auth/refresh") { const oldToken = token(req); const u = await current(req); if (!u) return error(res, 401, "invalid_token", "Invalid or expired token"); const t = await backend.refreshSession(oldToken); setSession(res, t); return json(res, 200, { access_token: t }); }
  if (req.method === "POST" && p === "/auth/logout") { const t = token(req); if (t) await backend.revokeSession(t); clearSession(res); return json(res, 200, { ok: true }); }
  if (req.method === "GET" && p === "/auth/features") return json(res, 200, { openai_features_enabled: false });
  if (req.method === "GET" && p === "/auth/me") { const u = await requireUser(req, res); return u ? json(res, 200, publicAuthUser(u)) : undefined; }
  if (req.method === "PATCH" && p === "/auth/me") { const u = await requireUser(req, res); if (!u) return; try { return json(res, 200, await backend.updateMe(u, await readJson(req))); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && ["/auth/register-password", "/auth/complete-register"].includes(p)) { if (await licenseGuard() !== true) return; try { const result = await backend.register(authBody!); setSession(res, result.access_token); return json(res, 201, result); } catch (cause) { return backendError(res, cause); } }
  return null;
}

}
