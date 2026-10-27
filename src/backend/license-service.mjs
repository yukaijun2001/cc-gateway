import { randomUUID } from "node:crypto";
import { verifyOfflineLicense, refreshOnlineLicense, requestJson, sealSecret, openSecret, kafkaPublishEvent } from "./integrations.mjs";
import { LICENSE_CONFIGURATION_KEY, resolveLicenseConfiguration, normalizeLicenseServerUrl } from "./license-config.mjs";

export const LICENSE_SETTING_KEY = "monitoring_license";
export const LICENSE_INSTANCE_SETTING_KEY = "license_instance_identity";
const REVOCATION_CACHE_TTL_MS = 10_000;
const revocationCache = new WeakMap();
const object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : {};
const text = (value) => typeof value === "string" && value.trim() ? value.trim() : null;
const instant = () => new Date().toISOString();
const date = (value) => Number.isFinite(value) && Number.isFinite(new Date(value * 1000).getTime()) ? new Date(value * 1000).toISOString() : null;
const limit = (value) => Number.isSafeInteger(value) && value >= 0 ? value : null;
const validInstanceId = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const messages = {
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
const message = (code) => messages[code] || `授权校验失败（${code || "license_invalid"}）。`;

/**
 * Enforcement is opt-in in the library/test process and enabled by the
 * production Compose environment.  Keeping the switch explicit lets the
 * license/status contract be exercised without making an unconfigured local
 * development server unusable.
 */
export function licenseEnforcementEnabled(env = process.env) {
  // Customer-distributed production builds cannot disable entitlement checks
  // by changing their deployment environment.
  if (String(env.NODE_ENV || "").trim().toLowerCase() === "production") return true;
  return ["1", "true", "yes", "on"].includes(String(env.LICENSE_ENFORCEMENT_ENABLED ?? env.LICENSE_ENFORCEMENT ?? "false").trim().toLowerCase());
}

async function stableInstanceId(store) {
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
      state.settings.push({ id: `setting_${randomUUID()}`, key: LICENSE_INSTANCE_SETTING_KEY, value: id, created_at: now, updated_at: now });
    }
    return id;
  });
}

async function boundClaimsStatus(store, checked) {
  if (!checked?.ok) return checked;
  const claims = object(checked.claims);
  const instanceId = await stableInstanceId(store);
  if (claims.instance_id !== instanceId) return { ...checked, ok: false, status: "invalid", code: "license_instance_mismatch" };
  const expectedApplication = text(process.env.LICENSE_APPLICATION_ID) || "claude-gateway";
  if (claims.application_id !== expectedApplication) return { ...checked, ok: false, status: "invalid", code: "license_application_mismatch" };
  return checked;
}

function statusEndpoint(serverUrl) {
  try {
    const url = new URL(serverUrl);
    url.pathname = `${url.pathname.replace(/\/$/, "")}/status`;
    url.search = ""; url.hash = "";
    return url.toString();
  } catch { return null; }
}

const billableUser = (row) => !row?.deleted_at && !["banned", "suspended", "disabled", "deleted", "inactive"].includes(String(row?.status || "active").toLowerCase());
const billableAccount = (row) => !row?.deleted_at && row?.status !== "archived";

/**
 * Ask the issuer's sibling `/status` endpoint about a signed license.  The
 * result (including failure) is cached for at most ten seconds so a revoked
 * license is noticed promptly without adding a network round-trip to every
 * request.  A failed online revocation check is deliberately fail-closed.
 */
async function remoteRevocationStatus(store, { cfg, claims, signature }) {
  const jti = text(claims?.jti);
  const endpoint = statusEndpoint(cfg?.serverUrl);
  if (!jti || !endpoint || cfg?.credentialsReadable === false || !text(cfg?.apiKey)) return { ok: false, status: "unavailable", code: "license_revocation_unavailable", reason: "license_revocation_unavailable" };
  const previous = revocationCache.get(store);
  const now = Date.now();
  const revision = String(cfg.revision || "");
  if (previous && previous.jti === jti && previous.endpoint === endpoint && previous.revision === revision && now - previous.at < REVOCATION_CACHE_TTL_MS) return previous.result;
  const result = await requestJson(endpoint, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", ...(cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {}) },
    body: JSON.stringify({ jti }),
  }, { timeoutMs: cfg.timeoutMs });
  let checked;
  if (result.error || !result.response?.ok) {
    checked = { ok: false, status: "unavailable", code: "license_revocation_unavailable", reason: "license_revocation_unavailable" };
  } else {
    const body = result.body && typeof result.body === "object" && !Array.isArray(result.body) ? result.body : null;
    const state = String(body?.status || "").toLowerCase();
    const expiresAt = body?.expires_at == null ? null : Date.parse(body.expires_at);
    const expiryValid = body?.expires_at === null || (typeof body?.expires_at === "string" && Number.isFinite(expiresAt));
    const valid = body && typeof body.active === "boolean" && ["active", "revoked", "expired", "not_found"].includes(state)
      && expiryValid && ((state === "not_found" && body.license_id == null) || (state !== "not_found" && String(body.license_id || "") === jti))
      && (body.active === (state === "active"));
    if (!valid) {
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

function publicServerUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    url.username = ""; url.password = ""; url.search = ""; url.hash = "";
    return url.toString();
  } catch { return ""; }
}

async function readConfig(store) {
  const rows = await store.collection("settings");
  return object(rows.find((row) => row.key === LICENSE_SETTING_KEY)?.value);
}

// Do not expose license material through the general-purpose settings API.
export function publicLicenseSetting(row) {
  if (row?.key === LICENSE_CONFIGURATION_KEY) return { ...row, value: { managed_by: "/admin/license/config", configured: Boolean(row.value?.public_key), api_key_configured: Boolean(row.value?.api_key_enc) } };
  return row?.key === LICENSE_SETTING_KEY ? { ...row, value: { managed_by: "/admin/license", configured: Boolean(text(row.value?.signature)), mode: row.value?.mode === "online" ? "online" : "offline" } } : row;
}

async function writeConfig(store, expected, value, cfg) {
  return store.transact((state) => {
    state.settings ||= [];
    // In production the verifier trust root is intentionally environment/
    // secret-only, so `recordSnapshot` is null and any legacy database row is
    // ignored. Development/test configurations still use the snapshot for a
    // compare-and-swap activation/renewal update.
    if (cfg && cfg.recordSnapshot != null && JSON.stringify(state.settings.find(row => row.key === LICENSE_CONFIGURATION_KEY) ?? null) !== cfg.recordSnapshot) return false;
    const index = state.settings.findIndex((row) => row.key === LICENSE_SETTING_KEY);
    const previous = index < 0 ? {} : object(state.settings[index].value);
    if (JSON.stringify(previous) !== JSON.stringify(expected)) return false;
    const now = instant();
    const row = { id: index < 0 ? `setting_${randomUUID()}` : state.settings[index].id, key: LICENSE_SETTING_KEY, value, created_at: index < 0 ? now : state.settings[index].created_at, updated_at: now };
    if (index < 0) state.settings.push(row); else state.settings[index] = row;
    return true;
  });
}

/** Every read revalidates the signature. Persisted flags and arbitrary claims
 * cannot override this DTO's status, counts, capabilities or credentials. */
export async function getLicenseStatus(store, { checkRemote = true } = {}) {
  const [saved, users, accounts, instanceId] = await Promise.all([readConfig(store), store.collection("users"), store.collection("oauthAccounts"), stableInstanceId(store)]);
  const cfg = await resolveLicenseConfiguration(store);
  const signature = text(saved.signature);
  let checked = signature ? verifyOfflineLicense(signature, { config: cfg }) : { ok: false, status: "not_configured", code: "license_required" };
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
    lastRefreshError: saved.lastRefreshError ? { code: text(saved.lastRefreshError.code), message: message(saved.lastRefreshError.code), at: text(saved.lastRefreshError.at) } : null,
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
export async function checkLicenseAccess(store, { checkRemote = true } = {}) {
  const status = await getLicenseStatus(store, { checkRemote });
  return { ...(status.access || { allowed: true, reason: "enforcement_disabled", blocked: false }), status: status.status, code: status.code, enforcement: status.enforcement, limits: status.limits, counts: status.counts, overage: status.overage };
}

export async function checkLicenseCapacity(store, kind, additional = 1) {
  if (!licenseEnforcementEnabled()) return { allowed: true, enforced: false, limit: null, count: null };
  const status = await getLicenseStatus(store);
  if (!status.ok) return { allowed: false, enforced: true, reason: status.access?.reason || status.code || "license_invalid", limit: status.limits?.[kind] ?? null, count: status.counts?.[kind] ?? null };
  const limit = status.limits?.[kind] ?? null;
  const count = status.counts?.[kind] ?? 0;
  return { allowed: limit === null || count + additional <= limit, enforced: true, reason: limit !== null && count + additional > limit ? "license_limit_exceeded" : "active", limit, count };
}

/** Count license-bearing records against the live transaction snapshot. */
export function assertLicenseCapacityInState(state, kind, limit, additional = 1) {
  if (!licenseEnforcementEnabled() || limit == null) return;
  const rows = kind === "users" ? (state.users || []) : (state.oauthAccounts || []);
  const count = rows.filter(kind === "users" ? billableUser : billableAccount).length;
  if (count + additional > limit) {
    const error = new Error("当前许可证的用户数或账号数额度已用完。请升级授权或清理名额后重试。");
    error.status = 402; error.code = "license_limit_exceeded"; throw error;
  }
}

async function failure(store, code, status = "invalid", extra = {}) {
  const current = await getLicenseStatus(store);
  return { ...current, ok: false, status, code, error: message(code), ...extra, gatewayReload: { ok: false, required: false, applied: false } };
}

async function savedResult(store, event) {
  const view = await getLicenseStatus(store);
  await kafkaPublishEvent(event, { status: view.status, key_id: view.keyId });
  return { ...view, gatewayReload: { ok: true, required: false, applied: false } };
}

export async function applyOfflineLicense(store, input) {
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

function validServerUrl(raw) {
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && !url.hash && !url.search;
  } catch { return false; }
}

function endpoint(value) {
  try { return normalizeLicenseServerUrl(String(value || "")); } catch { return null; }
}

function bindingMatches(saved, cfg) {
  const savedEndpoint = endpoint(saved.licenseServerUrl);
  if (!savedEndpoint) return false;
  if (Object.hasOwn(saved, "configurationServerUrl")) return endpoint(saved.configurationServerUrl) === endpoint(cfg.serverUrl);
  return cfg.serverUrl ? endpoint(cfg.serverUrl) === savedEndpoint : cfg.source !== "database";
}

export async function applyOnlineLicense(store, input) {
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
  if (authorizationCode.length > 65536 || serverUrl.length > 4096) return failure(store, "license_input_invalid");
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

const pendingRefreshes = new WeakMap();
export async function refreshLicense(store) {
  if (pendingRefreshes.has(store)) return pendingRefreshes.get(store);
  const run = performRefresh(store).finally(() => pendingRefreshes.delete(store));
  pendingRefreshes.set(store, run);
  return run;
}

async function performRefresh(store) {
  const previous = await readConfig(store);
  const current = await getLicenseStatus(store);
  const cfg = await resolveLicenseConfiguration(store);
  if (current.mode === "offline") return { ...current, gatewayReload: { ok: current.ok, required: false, applied: false } };
  const refreshToken = previous.refresh_token_enc ? openSecret(previous.refresh_token_enc) : text(previous.refresh_token);
  const serverUrl = text(previous.licenseServerUrl) || cfg.serverUrl;
  let checked;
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
