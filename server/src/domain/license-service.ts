import type { LicenseStore, LicenseEnvironment, ResolvedLicenseConfiguration, LicenseVerification, RevocationStatus } from "./license-contracts.js";
import type { BackendRecord, BackendState } from "../services/backend-contracts.js";
import { randomUUID } from "node:crypto";
import { verifyOfflineLicense, refreshOnlineLicense, requestJson, sealSecret, openSecret, kafkaPublishEvent } from "./integrations.js";
import { logLicenseRevocationUnavailable } from "./license-diagnostics.js";
import { LICENSE_CONFIGURATION_KEY, resolveLicenseConfiguration, normalizeLicenseServerUrl } from "./license-config.js";

export const LICENSE_SETTING_KEY = "monitoring_license";
export const LICENSE_INSTANCE_SETTING_KEY = "license_instance_identity";
const REVOCATION_CACHE_TTL_MS = 10_000;
const revocationCache = new WeakMap<LicenseStore, { jti: string; endpoint: string; revision: string; at: number; result: RevocationStatus }>();
const object = (value: unknown): BackendRecord => value && typeof value === "object" && !Array.isArray(value) ? value as BackendRecord : {};
const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
const instant = () => new Date().toISOString();
const date = (value: unknown) => Number.isFinite(value) && Number.isFinite(new Date((value as number) * 1000).getTime()) ? new Date((value as number) * 1000).toISOString() : null;
const limit = (value: unknown): number | null => Number.isSafeInteger(value) && (value as number) >= 0 ? value as number : null;
const validInstanceId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const messages: Record<string, string> = {
  license_required: "尚未配置授权，请导入签名授权内容。",
  license_verifier_not_configured: "尚未配置授权签发方公钥，请先保存授权验证配置。",
  license_expired: "授权已过期，请更新授权或向授权服务续期。",
  license_not_yet_valid: "授权尚未生效。",
  license_signature_invalid: "授权签名验证失败。",
  license_malformed: "授权格式无效，需要签发方提供的 compact JWS 字符串。",
  license_refresh_token_missing: "授权服务未提供续期凭证，请重新激活在线授权。",
  license_credentials_unreadable: "续期凭证无法解密，请检查原有加密密钥或重新激活授权。",
  license_encryption_required: "未配置授权凭证加密密钥，无法安全保存在线授权。",
  license_refresh_failed: "授权服务拒绝请求，请检查授权信息及服务状态。",
  license_timeout: "连接授权服务超时。",
  license_unreachable: "无法连接授权服务。",
  license_invalid_response: "授权服务返回了无效响应。",
  online_license_credentials_required: "请填写授权服务 URL 和授权码。",
  license_server_url_invalid: "授权服务 URL 必须是有效的 HTTP(S) 地址，且不能包含用户名、密码、查询参数或 fragment。",
  license_input_invalid: "授权请求格式无效。",
  license_configuration_changed: "授权配置已被其他操作更新，请刷新后重试。",
  license_server_reactivation_required: "授权服务地址已更改，请重新激活在线授权；旧续期凭据未发送。",
  license_api_key_reentry_required: "授权服务地址与 API 密钥绑定地址不同，请先保存新地址并重新填写或清除 API 密钥。",
  license_revoked: "授权已被签发方撤销。",
  license_revocation_unavailable: "无法联系授权服务完成撤销状态检查，访问已暂时阻止。",
  license_limit_exceeded: "当前实例超出许可证用户数或账号数限制。",
  license_instance_mismatch: "授权绑定到其他实例，请向签发方申请当前实例的授权。",
  license_application_mismatch: "授权不适用于此应用实例。",
  license_online_required: "生产实例必须使用在线授权。",
};
const message = (code: unknown) => messages[code as string] || `授权校验失败（${code || "license_invalid"}）。`;

/**
 * Enforcement is opt-in in the library/test process and enabled by the
 * production Compose environment.  Keeping the switch explicit lets the
 * license/status contract be exercised without making an unconfigured local
 * development server unusable.
 */
export function licenseEnforcementEnabled(env: LicenseEnvironment = process.env) {
  // Customer-distributed production builds cannot disable entitlement checks
  // by changing their deployment environment.
  if (String(env.NODE_ENV || "").trim().toLowerCase() === "production") return true;
  return ["1", "true", "yes", "on"].includes(String(env.LICENSE_ENFORCEMENT_ENABLED ?? env.LICENSE_ENFORCEMENT ?? "false").trim().toLowerCase());
}

async function stableInstanceId(store: LicenseStore): Promise<string> {
  const existing = (await store.collection("settings")).find(row => row.key === LICENSE_INSTANCE_SETTING_KEY)?.value;
  if (validInstanceId(existing)) return existing;
  return store.transact(state => {
    state.settings ||= [];
    const row = state.settings.find(item => item.key === LICENSE_INSTANCE_SETTING_KEY);
    if (validInstanceId(row?.value)) return row.value;
    const id = randomUUID();
    const now = instant();
    // Repair a malformed legacy value in place. Pushing another row for the
    // same key would leave the bad row first in collection reads and generate
    // a new instance identity on every status request.
    if (row) {
      row.value = id;
      row.updated_at = now;
      row.created_at ||= now;
    } else {
      state.settings.push({ id: randomUUID(), key: LICENSE_INSTANCE_SETTING_KEY, value: id, created_at: now, updated_at: now });
    }
    return id;
  });
}

async function boundClaimsStatus(store: LicenseStore, checked: LicenseVerification): Promise<LicenseVerification> {
  if (!checked?.ok) return checked;
  const claims = object(checked.claims);
  const instanceId = await stableInstanceId(store);
  if (claims.instance_id !== instanceId) return { ...checked, ok: false, status: "invalid", code: "license_instance_mismatch" };
  const expectedApplication = text(process.env.LICENSE_APPLICATION_ID) || "claude-gateway";
  if (claims.application_id !== expectedApplication) return { ...checked, ok: false, status: "invalid", code: "license_application_mismatch" };
  return checked;
}

function statusEndpoint(serverUrl: unknown) {
  try {
    const url = new URL(serverUrl as string);
    url.pathname = `${url.pathname.replace(/\/$/, "")}/status`;
    url.search = ""; url.hash = "";
    return url.toString();
  } catch { return null; }
}

const billableUser = (row: BackendRecord) => !row?.deleted_at && !["banned", "suspended", "disabled", "deleted", "inactive"].includes(String(row?.status || "active").toLowerCase());
const billableAccount = (row: BackendRecord) => !row?.deleted_at && row?.status !== "archived";

/**
 * Ask the issuer's sibling `/status` endpoint about a signed license.  The
 * result (including failure) is cached for at most ten seconds so a revoked
 * license is noticed promptly without adding a network round-trip to every
 * request.  A failed online revocation check is deliberately fail-closed.
 */
async function remoteRevocationStatus(store: LicenseStore, { cfg, claims }: { cfg: ResolvedLicenseConfiguration; claims: BackendRecord; signature: string | null }): Promise<RevocationStatus> {
  const jti = text(claims?.jti);
  const endpoint = statusEndpoint(cfg?.serverUrl);
  if (!jti || !endpoint || cfg?.credentialsReadable === false || !text(cfg?.apiKey)) return { ok: false, status: "unavailable", code: "license_revocation_unavailable", reason: "license_revocation_unavailable" };
  const previous = revocationCache.get(store);
  const now = Date.now();
  const revision = String(cfg.revision || "");
  if (previous && previous.jti === jti && previous.endpoint === endpoint && previous.revision === revision && now - previous.at < REVOCATION_CACHE_TTL_MS) return previous.result;
  const startedAt = Date.now();
  const result = await requestJson(endpoint, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", ...(cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {}) },
    body: JSON.stringify({ jti }),
  }, { timeoutMs: Number(cfg.timeoutMs) || undefined });
  let checked: RevocationStatus;
  if (result.error || !result.response?.ok) {
    logLicenseRevocationUnavailable({ stage: result.error ? "request" : "http_status", status: typeof result.response?.status === "number" ? result.response.status : undefined, error: result.error, elapsedMs: Date.now() - startedAt, timeoutMs: Number(cfg.timeoutMs) || undefined });
    checked = { ok: false, status: "unavailable", code: "license_revocation_unavailable", reason: "license_revocation_unavailable" };
  } else {
    const body = result.body && typeof result.body === "object" && !Array.isArray(result.body) ? result.body as BackendRecord : null;
    const state = String(body?.status || "").toLowerCase();
    const expiresAt = body?.expires_at == null ? null : Date.parse(body.expires_at as string);
    const expiryValid = body?.expires_at === null || (typeof body?.expires_at === "string" && Number.isFinite(expiresAt));
    const valid = body && typeof body.active === "boolean" && ["active", "revoked", "expired", "not_found"].includes(state)
      && expiryValid && ((state === "not_found" && body.license_id == null) || (state !== "not_found" && String(body.license_id || "") === jti))
      && (body.active === (state === "active"));
    if (!valid) {
      logLicenseRevocationUnavailable({ stage: "response_body", status: typeof result.response?.status === "number" ? result.response.status : undefined, elapsedMs: Date.now() - startedAt, timeoutMs: Number(cfg.timeoutMs) || undefined });
      checked = { ok: false, status: "unavailable", code: "license_revocation_unavailable", reason: "license_revocation_unavailable" };
    } else if (body.active === true && state === "active" && expiresAt !== null && expiresAt <= now) {
      checked = { ok: false, status: "expired", code: "license_expired", reason: "license_expired", expires_at: body.expires_at };
    } else if (body.active === true && state === "active") {
      checked = { ok: true, status: "active", code: null, reason: "active", expires_at: body.expires_at ?? null };
    } else {
      checked = { ok: false, status: state === "expired" ? "expired" : "revoked", code: state === "expired" ? "license_expired" : "license_revoked", reason: state === "expired" ? "license_expired" : "license_revoked", expires_at: body.expires_at ?? null };
    }
  }
  revocationCache.set(store, { jti, endpoint, revision, at: now, result: checked });
  return checked;
}

function publicServerUrl(value: unknown) {
  try {
    const url = new URL(value as string);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    url.username = ""; url.password = ""; url.search = ""; url.hash = "";
    return url.toString();
  } catch { return ""; }
}

async function readConfig(store: LicenseStore) {
  const rows = await store.collection("settings");
  return object(rows.find((row) => row.key === LICENSE_SETTING_KEY)?.value);
}

// Do not expose license material through the general-purpose settings API.
export function publicLicenseSetting(row: BackendRecord | null | undefined) {
  if (row?.key === LICENSE_CONFIGURATION_KEY) return { ...row, value: { managed_by: "/admin/license/config", configured: Boolean((row.value as BackendRecord | null | undefined)?.public_key), api_key_configured: Boolean((row.value as BackendRecord | null | undefined)?.api_key_enc) } };
  return row?.key === LICENSE_SETTING_KEY ? { ...row, value: { managed_by: "/admin/license", configured: Boolean(text((row.value as BackendRecord | null | undefined)?.signature)), mode: (row.value as BackendRecord | null | undefined)?.mode === "online" ? "online" : "offline" } } : row;
}

async function writeConfig(store: LicenseStore, expected: BackendRecord, value: BackendRecord, cfg: ResolvedLicenseConfiguration) {
  return store.transact((state) => {
    state.settings ||= [];
    // In production the verifier trust root is intentionally environment/
    // secret-only, so `recordSnapshot` is null and any legacy database row is
    // ignored. Development/test configurations still use the snapshot for a
    // compare-and-swap activation/renewal update.
    if (cfg && cfg.recordSnapshot != null && JSON.stringify(state.settings.find(row => row.key === LICENSE_CONFIGURATION_KEY) ?? null) !== cfg.recordSnapshot) return false;
    const index = state.settings.findIndex((row) => row.key === LICENSE_SETTING_KEY);
    const previous = index < 0 ? {} : object(state.settings[index]!.value);
    if (JSON.stringify(previous) !== JSON.stringify(expected)) return false;
    const now = instant();
    const row = { id: index < 0 ? randomUUID() : state.settings[index]!.id, key: LICENSE_SETTING_KEY, value, created_at: index < 0 ? now : state.settings[index]!.created_at, updated_at: now };
    if (index < 0) state.settings.push(row); else state.settings[index] = row;
    return true;
  });
}

/** Every read revalidates the signature. Persisted flags and arbitrary claims
 * cannot override this DTO's status, counts, capabilities or credentials. */
export async function getLicenseStatus(store: LicenseStore, { checkRemote = true }: { checkRemote?: boolean } = {}) {
  const [saved, users, accounts, instanceId] = await Promise.all([readConfig(store), store.collection("users"), store.collection("oauthAccounts"), stableInstanceId(store)]);
  const cfg = await resolveLicenseConfiguration(store);
  const signature = text(saved.signature);
  let checked: LicenseVerification = signature ? verifyOfflineLicense(signature, { config: cfg }) : { ok: false, status: "not_configured", code: "license_required" };
  const claims = object(checked.claims);
  const expectedApplication = text(process.env.LICENSE_APPLICATION_ID) || "claude-gateway";
  if (checked.ok && claims.instance_id !== instanceId) checked = { ...checked, ok: false, status: "invalid", code: "license_instance_mismatch" };
  if (checked.ok && claims.application_id !== expectedApplication) checked = { ...checked, ok: false, status: "invalid", code: "license_application_mismatch" };
  const mode = cfg.mode === "online" && String(process.env.NODE_ENV || "").toLowerCase() === "production"
    ? "online" : (saved.mode || cfg.mode) === "online" ? "online" : "offline";
  if (String(process.env.NODE_ENV || "").toLowerCase() === "production" && signature && saved.mode !== "online") {
    checked = { ...checked, ok: false, status: "invalid", code: "license_online_required" };
  }
  const counts = { users: users.filter(billableUser).length, accounts: accounts.filter(billableAccount).length };
  const limits = { users: limit(object(claims.limits).users ?? claims.max_users), accounts: limit(object(claims.limits).accounts ?? claims.max_accounts) };
  const overage = { users: limits.users !== null && counts.users > limits.users, accounts: limits.accounts !== null && counts.accounts > limits.accounts };
  // Online licenses are revocable independently of their signed expiry.  In
  // enforcement mode, consult the issuer's DB-authoritative sibling status
  // endpoint (cached for ten seconds).  A timeout/malformed response is
  // fail-closed rather than silently granting access.
  if (checked.ok && mode === "online" && checkRemote && licenseEnforcementEnabled()) {
    const remote = await remoteRevocationStatus(store, { cfg, claims, signature });
    if (!remote.ok) {
      checked = { ...checked, ok: false, status: remote.status, code: remote.code };
    }
  }
  const code = checked.ok ? null : checked.code || "license_invalid";
  const refreshConfigured = Boolean(text(saved.refresh_token_enc) || text(saved.refresh_token));
  const renewalBindingMatches = bindingMatches(saved, cfg);
  const renewalReadable = !saved.refresh_token_enc || Boolean(openSecret(saved.refresh_token_enc));
  return {
    ok: checked.ok === true, status: checked.status, code, error: code ? message(code) : null,
    mode, licenseType: mode, licenseVersion: text(claims.ver) || text(claims.license_version) || (Number.isFinite(claims.ver) ? String(claims.ver) : null),
    applicationId: text(claims.application_id) || text(claims.applicationId) || expectedApplication, instanceId, keyId: text(checked.keyId),
    machineFingerprint: text(claims.machine_fingerprint), signature: null, signature_present: Boolean(signature),
    counts, limits, overage,
    lease: { status: checked.status, instance_id: text(claims.instance_id), customer_id: text(claims.customer_id) || text(claims.sub), issued_at: date(claims.iat), expires_at: date(claims.exp), max_users: limits.users, max_accounts: limits.accounts },
    timestamp: instant(), lastRenewedAt: text(saved.lastRenewedAt),
    licenseServerUrl: publicServerUrl(cfg.source === "database" ? cfg.serverUrl : text(saved.licenseServerUrl) || cfg.serverUrl),
    lastRefreshError: saved.lastRefreshError ? { code: text((saved.lastRefreshError as BackendRecord).code), message: message((saved.lastRefreshError as BackendRecord).code), at: text((saved.lastRefreshError as BackendRecord).at) } : null,
    capabilities: { verifier_configured: Boolean(cfg.publicKey), format: "compact_jws", refresh_configured: refreshConfigured, can_refresh: mode === "offline" ? Boolean(signature) : refreshConfigured && renewalBindingMatches && renewalReadable && cfg.credentialsReadable !== false },
    configuration_source: cfg.source,
    renewal_warning: mode === "online" && !renewalBindingMatches ? message("license_server_reactivation_required") : mode === "online" && (!renewalReadable || cfg.credentialsReadable === false) ? message("license_credentials_unreadable") : null,
    // This service manages and verifies deployment license status. There is no
    // invented gateway reload or license-based inference enforcement.
    enforcement: licenseEnforcementEnabled() ? "enforced" : "status_only",
    access: (() => {
      if (!licenseEnforcementEnabled()) return { allowed: true, reason: "enforcement_disabled", blocked: false };
      if (!checked.ok) return { allowed: false, reason: code === "license_required" ? "license_required" : code === "license_expired" ? "license_expired" : code === "license_revoked" ? "license_revoked" : "license_revocation_unavailable" === code ? "license_revocation_unavailable" : "license_invalid", blocked: true };
      const over = overage.users || overage.accounts;
      // Existing customers retain administrative access when over quota so
      // they can remove users/accounts or correct state. Creation and inference
      // are independently stopped at the exact limit.
      return { allowed: true, reason: over ? "license_limit_exceeded" : "active", blocked: false, limit_exceeded: Boolean(over) };
    })(),
  };
}

/** Return a public, enforcement-aware status for HTTP guards. */
export async function checkLicenseAccess(store: LicenseStore, { checkRemote = true }: { checkRemote?: boolean } = {}) {
  const status = await getLicenseStatus(store, { checkRemote });
  return { ...(status.access || { allowed: true, reason: "enforcement_disabled", blocked: false }), status: status.status, code: status.code, enforcement: status.enforcement, limits: status.limits, counts: status.counts, overage: status.overage };
}

export async function checkLicenseCapacity(store: LicenseStore, kind: string, additional = 1) {
  if (!licenseEnforcementEnabled()) return { allowed: true, enforced: false, limit: null, count: null };
  const status = await getLicenseStatus(store);
  if (!status.ok) return { allowed: false, enforced: true, reason: status.access?.reason || status.code || "license_invalid", limit: (status.limits as Record<string, number | null>)?.[kind] ?? null, count: (status.counts as Record<string, number>)?.[kind] ?? null };
  const limit = (status.limits as Record<string, number | null>)?.[kind] ?? null;
  const count = (status.counts as Record<string, number>)?.[kind] ?? 0;
  return { allowed: limit === null || count + additional <= limit, enforced: true, reason: limit !== null && count + additional > limit ? "license_limit_exceeded" : "active", limit, count };
}

/** Count license-bearing records against the live transaction snapshot. */
export function assertLicenseCapacityInState(state: BackendState, kind: string | null, limit: number | null | undefined, additional = 1) {
  if (!licenseEnforcementEnabled() || limit == null) return;
  const rows = kind === "users" ? (state.users || []) : (state.oauthAccounts || []);
  const count = rows.filter(kind === "users" ? billableUser : billableAccount).length;
  if (count + additional > limit) {
    const error = new Error("当前许可证的用户数或账号数额度已用完。请升级授权或清理名额后重试。") as Error & { status: number; code: string };
    error.status = 402; error.code = "license_limit_exceeded"; throw error;
  }
}

async function failure(store: LicenseStore, code: string | null | undefined, status = "invalid", extra: BackendRecord = {}) {
  const current = await getLicenseStatus(store);
  return { ...current, ok: false, status, code, error: message(code), ...extra, gatewayReload: { ok: false, required: false, applied: false } };
}

async function savedResult(store: LicenseStore, event: string) {
  const view = await getLicenseStatus(store);
  await kafkaPublishEvent(event, { status: view.status, key_id: view.keyId });
  return { ...view, gatewayReload: { ok: true, required: false, applied: false } };
}

export async function applyOfflineLicense(store: LicenseStore, input: unknown) {
  if (String(process.env.NODE_ENV || "").toLowerCase() === "production") return failure(store, "license_online_required", "invalid");
  const body = object(input);
  const signature = text(body.license_code) || text(body.signed_license);
  if (!signature) return failure(store, "license_required", "not_configured");
  if (signature.length > 65536) return failure(store, "license_input_invalid");
  const cfg = await resolveLicenseConfiguration(store);
  const checked = await boundClaimsStatus(store, verifyOfflineLicense(signature, { config: cfg }));
  if (!checked.ok) return failure(store, checked.code, checked.status);
  const previous = await readConfig(store);
  // Replacing an online license removes old lease claims and renewal secrets.
  if (!await writeConfig(store, previous, { mode: "offline", signature, updatedAt: instant() }, cfg)) return failure(store, "license_configuration_changed", "conflict");
  return savedResult(store, "license.offline");
}

function validServerUrl(raw: unknown) {
  try {
    const url = new URL(raw as string);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && !url.hash && !url.search;
  } catch { return false; }
}

function endpoint(value: unknown) {
  try { return normalizeLicenseServerUrl(String(value || "")); } catch { return null; }
}

function bindingMatches(saved: BackendRecord, cfg: ResolvedLicenseConfiguration) {
  const savedEndpoint = endpoint(saved.licenseServerUrl);
  if (!savedEndpoint) return false;
  if (Object.hasOwn(saved, "configurationServerUrl")) return endpoint(saved.configurationServerUrl) === endpoint(cfg.serverUrl);
  return cfg.serverUrl ? endpoint(cfg.serverUrl) === savedEndpoint : cfg.source !== "database";
}

export async function applyOnlineLicense(store: LicenseStore, input: unknown) {
  const body = object(input);
  const previous = await readConfig(store);
  const cfg = await resolveLicenseConfiguration(store);
  const serverUrl = text(body.license_server_url) || text(body.licenseServerUrl) || (cfg.source === "database" ? cfg.serverUrl : cfg.serverUrl || text(previous.licenseServerUrl));
  const authorizationCode = text(body.authorization_code);
  if (!serverUrl || !authorizationCode) return failure(store, "online_license_credentials_required", "not_configured");
  if (!validServerUrl(serverUrl)) return failure(store, "license_server_url_invalid");
  if (cfg.credentialsReadable === false) return failure(store, "license_credentials_unreadable", "not_configured");
  if (cfg.apiKey && endpoint(serverUrl) !== endpoint(cfg.serverUrl)) return failure(store, "license_api_key_reentry_required", "conflict");
  if (!cfg.publicKey) return failure(store, "license_verifier_not_configured", "not_configured");
  if (authorizationCode.length > 65536 || (serverUrl as string).length > 4096) return failure(store, "license_input_invalid");
  if (!sealSecret("license-encryption-probe")) return failure(store, "license_encryption_required", "not_configured");
  const checked = await refreshOnlineLicense({ serverUrl, authorizationCode, config: cfg });
  if (!checked.ok) return failure(store, checked.code || "license_refresh_failed", checked.status);
  const bound = await boundClaimsStatus(store, verifyOfflineLicense(checked.signed_license, { config: cfg }));
  if (!bound.ok) return failure(store, bound.code || "license_invalid", bound.status);
  const next = { mode: "online", licenseServerUrl: endpoint(serverUrl), configurationServerUrl: endpoint(cfg.serverUrl), signature: checked.signed_license, refresh_token_enc: checked.refresh_token ? sealSecret(checked.refresh_token) : null, lastRenewedAt: instant(), lastRefreshError: null };
  if (!await writeConfig(store, previous, next, cfg)) return failure(store, "license_configuration_changed", "conflict");
  const view = await savedResult(store, "license.online");
  return { ...view, warning: next.refresh_token_enc ? null : message("license_refresh_token_missing") };
}

const pendingRefreshes = new WeakMap<LicenseStore, Promise<Awaited<ReturnType<typeof performRefresh>>>>();
export async function refreshLicense(store: LicenseStore) {
  if (pendingRefreshes.has(store)) return pendingRefreshes.get(store)!;
  const run = performRefresh(store).finally(() => pendingRefreshes.delete(store));
  pendingRefreshes.set(store, run);
  return run;
}

async function performRefresh(store: LicenseStore) {
  const previous = await readConfig(store);
  const current = await getLicenseStatus(store);
  const cfg = await resolveLicenseConfiguration(store);
  if (current.mode === "offline") return { ...current, gatewayReload: { ok: current.ok, required: false, applied: false } };
  const refreshToken = previous.refresh_token_enc ? openSecret(previous.refresh_token_enc) : text(previous.refresh_token);
  const serverUrl = text(previous.licenseServerUrl) || cfg.serverUrl;
  let checked: LicenseVerification;
  if (!refreshToken) checked = { ok: false, status: "not_configured", code: previous.refresh_token_enc ? "license_credentials_unreadable" : "license_refresh_token_missing" };
  else if (!bindingMatches(previous, cfg)) checked = { ok: false, status: "conflict", code: "license_server_reactivation_required" };
  else if (cfg.credentialsReadable === false) checked = { ok: false, status: "not_configured", code: "license_credentials_unreadable" };
  else if (cfg.apiKey && endpoint(serverUrl) !== endpoint(cfg.serverUrl)) checked = { ok: false, status: "conflict", code: "license_api_key_reentry_required" };
  else if (!validServerUrl(serverUrl)) checked = { ok: false, status: "invalid", code: "license_server_url_invalid" };
  else if (!sealSecret("license-encryption-probe")) checked = { ok: false, status: "not_configured", code: "license_encryption_required" };
  else checked = await refreshOnlineLicense({ serverUrl, refreshToken, config: cfg });
  if (!checked.ok) {
    // A failed renewal must not discard a still-valid saved license.
    const code = checked.code || "license_refresh_failed";
    await writeConfig(store, previous, { ...previous, lastRefreshError: { code, at: instant() } }, cfg);
    return failure(store, code, checked.status, { currentStatus: current.status });
  }
  const bound = await boundClaimsStatus(store, verifyOfflineLicense(checked.signed_license, { config: cfg }));
  if (!bound.ok) {
    const code = bound.code || "license_invalid";
    await writeConfig(store, previous, { ...previous, lastRefreshError: { code, at: instant() } }, cfg);
    return failure(store, code, bound.status);
  }
  const next = { mode: "online", licenseServerUrl: endpoint(serverUrl), configurationServerUrl: endpoint(cfg.serverUrl), signature: checked.signed_license, refresh_token_enc: sealSecret(checked.refresh_token || refreshToken), lastRenewedAt: instant(), lastRefreshError: null };
  if (!await writeConfig(store, previous, next, cfg)) return failure(store, "license_configuration_changed", "conflict");
  return savedResult(store, "license.refresh");
}

export type LicenseAutoRenewDecision = { renew: boolean; reason: string; expiresAt: string | null; remainingMs: number | null };

/** Pure decision used by the background renewer. The issuer only accepts a
 * refresh while the current lease is still valid (an expired lease revokes the
 * refresh token), so renewal must happen well before `expires_at`. */
export function licenseAutoRenewDecision(
  status: { mode?: string; signature_present?: boolean; code?: string | null; lease?: { expires_at?: string | null }; capabilities?: { can_refresh?: boolean } },
  { now = Date.now(), renewBeforeMs }: { now?: number; renewBeforeMs: number },
): LicenseAutoRenewDecision {
  const expiresAt = status.lease?.expires_at ?? null;
  const expiry = expiresAt ? Date.parse(expiresAt) : NaN;
  const remainingMs = Number.isFinite(expiry) ? expiry - now : null;
  const base = { expiresAt, remainingMs };
  if (status.mode !== "online") return { renew: false, reason: "not_online", ...base };
  if (!status.signature_present) return { renew: false, reason: "not_activated", ...base };
  if (status.capabilities?.can_refresh !== true) return { renew: false, reason: "cannot_refresh", ...base };
  if (status.code === "license_expired") return { renew: true, reason: "expired", ...base };
  if (remainingMs === null) return { renew: false, reason: "no_expiry", ...base };
  if (remainingMs <= renewBeforeMs) return { renew: true, reason: "due", ...base };
  return { renew: false, reason: "not_due", ...base };
}

type AutoRenewLog = (entry: Record<string, unknown>) => void;

export async function autoRenewLicenseIfDue(store: LicenseStore, { now = Date.now(), renewBeforeMs, log = () => {} }: { now?: number; renewBeforeMs: number; log?: AutoRenewLog }) {
  const status = await getLicenseStatus(store, { checkRemote: false });
  const decision = licenseAutoRenewDecision(status, { now, renewBeforeMs });
  if (!decision.renew) return { attempted: false, ...decision };
  const result = await refreshLicense(store) as { ok?: boolean; code?: string | null; lease?: { expires_at?: string | null } };
  const ok = result?.ok === true;
  log({ level: ok ? "info" : "error", event: ok ? "license_auto_renewed" : "license_auto_renew_failed", reason: decision.reason, previous_expires_at: decision.expiresAt, expires_at: result?.lease?.expires_at ?? null, code: ok ? null : result?.code ?? "license_refresh_failed" });
  return { attempted: true, ok, code: result?.code ?? null, ...decision };
}

/** Background lease renewal using the legitimate refresh-token flow. Returns
 * a stop function. Disabled with LICENSE_AUTO_RENEW=false. */
export function startLicenseAutoRenewal(store: LicenseStore, { env = process.env, log = () => {} }: { env?: LicenseEnvironment; log?: AutoRenewLog } = {}) {
  const enabled = String(env.LICENSE_AUTO_RENEW ?? "true").trim().toLowerCase();
  if (["false", "0", "off", "no"].includes(enabled)) return { stop() {}, enabled: false };
  const positive = (value: unknown, fallback: number) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : fallback; };
  const intervalMs = positive(env.LICENSE_AUTO_RENEW_INTERVAL_MS, 60 * 60 * 1000);
  const renewBeforeMs = positive(env.LICENSE_AUTO_RENEW_BEFORE_SEC, 7 * 24 * 3600) * 1000;
  const firstDelayMs = positive(env.LICENSE_AUTO_RENEW_FIRST_DELAY_MS, 30 * 1000);
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try { await autoRenewLicenseIfDue(store, { renewBeforeMs, log }); }
    catch (error) { log({ level: "error", event: "license_auto_renew_failed", code: "license_auto_renew_exception", message: error instanceof Error ? error.message : String(error) }); }
    finally { running = false; }
  };
  const first = setTimeout(tick, firstDelayMs); first.unref?.();
  const timer = setInterval(tick, intervalMs); timer.unref?.();
  log({ level: "info", event: "license_auto_renew_started", interval_ms: intervalMs, renew_before_sec: renewBeforeMs / 1000 });
  return { stop() { clearTimeout(first); clearInterval(timer); }, enabled: true };
}
