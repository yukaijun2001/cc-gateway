import type { Actor, BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import type { OAuthImportState, OAuthImportOptions, IdentityProbe, OAuthFailure } from './oauth-account-contracts.js';
import {consoleSubscription} from './console-data.js';
import { createHash } from "node:crypto";
import { CLAUDE_PROVIDER, isClaudeInferenceBackend, isClaudeOAuthAccount, isClaudeProvider, makeId, normalizeClaudeProvider, publicOAuthAccount, withTimestamps } from './schema.js';
import { requestJson, sealSecret } from './integrations.js';
import { proxyConnectionUrl } from './proxy-transport.js';
import { ACCOUNT_POLICY_FIELDS, DEFAULT_ACCOUNT_OPTIONS, DEFAULT_POLICY_TEMPLATE_OPTIONS, accountRequestTimeoutSeconds, normalizeAccountOptions, normalizeAccountPolicy } from './account-policy-templates.js';
import { transitionAccountRuntime, type RuntimeAccount } from './account-runtime-client.js';
import { checkLicenseCapacity, assertLicenseCapacityInState } from './license-service.js';
import { accountPolicyInputError, resolveAccountPolicyUser } from './account-policy-access.js';

const TOKEN_INPUT_KEYS = new Set(["access_token", "oauth_token", "token", "refresh_token"]);
const CREDENTIAL_FIELD = /(?:token|secret|password|credential|api[_-]?key|session[_-]?key|authorization)/i;
const MUTABLE_ACCOUNT_FIELDS = new Set([
  "name", "label", "email", "provider", "auth_kind", "inference_backend", "group_id", "group_ids",
  "owner_user_id", "status", "account_type", "subscription_info", "cc_template_id", "disguise_template_id",
  "outbound_proxy_mode", "outbound_proxy_id", "policy", "system_rewrite", "max_concurrency", "max_sessions",
  "options", "max_concurrent", "max_rpm", "max_tpm", "session_ttl_seconds", "request_timeout_seconds", "cooldown_seconds", "max_retries", "max_daily_req", "max_daily_tok", "max_daily_cost", "priority", "weight", "notes", "enabled", "error", "error_code", "error_message",
  "policy_template_id",
]);

export class OAuthTokenImportError extends Error {
  status: number; statusCode: number; code: string; detail: unknown;
  constructor(status: number, code: string, message: string, detail?: unknown) {
    super(message);
    this.name = "OAuthTokenImportError";
    this.status = status;
    this.statusCode = status;
    this.code = code;
    this.detail = detail;
  }
}

function fail(status: number, code: string, message: string): never { throw new OAuthTokenImportError(status, code, message); }
const fingerprint = (token: string) => token ? createHash("sha256").update(token).digest("hex").slice(0, 16) : null;
const isObject = (value: unknown): value is BackendRecord => value !== null && typeof value === "object" && !Array.isArray(value);
const DEFAULT_ACCOUNT_NAME = "Claude OAuth account";
const emailAccountName = (email: unknown) => String(email || "").split("@")[0]!.trim();
const firstText = (...values: unknown[]) => values.map((value) => String(value ?? "").trim()).find(Boolean) || "";

function sameIdentity(left: unknown, right: unknown) {
  const a = String(left ?? "").trim().toLowerCase();
  const b = String(right ?? "").trim().toLowerCase();
  return Boolean(a && b && a === b);
}

/** Re-login mints a fresh token, so fingerprints never match the old card.
 *  Match the Claude account itself and overwrite that row instead of inserting another one. */
function findExistingClaudeAccount(accounts: BackendRecord[], { accessFingerprint, refreshFingerprint, email, accountUuid }: { accessFingerprint: string | null; refreshFingerprint: string | null; email: unknown; accountUuid: unknown }) {
  return accounts.find((item) => !item.deleted_at && isClaudeProvider(item.provider ?? CLAUDE_PROVIDER) && (
    (accessFingerprint && item.access_token_fingerprint === accessFingerprint)
    || (refreshFingerprint && item.refresh_token_fingerprint === refreshFingerprint)
    || sameIdentity(email, item.email)
    || sameIdentity(accountUuid, item.account_uuid)
  ));
}


const POLICY_FIELDS = ACCOUNT_POLICY_FIELDS;

/**
 * Resolve the same template the original new-account form selected. The
 * target's vendor response intentionally omits policy/account_options, so a
 * missing payload is completed from the shipped editor defaults rather than
 * inventing a second server-side schema.
 */
export function applyAccountPolicyTemplate(state: OAuthImportState, input: BackendRecord) {
  const templates = state.policyTemplates ?? [];
  const requestedId = input.policy_template_id == null || input.policy_template_id === "" ? null : String(input.policy_template_id);
  const template = requestedId
    ? templates.find((row) => String(row.id) === requestedId)
    : templates.find((row) => row.is_default);
  if (requestedId && !template) fail(400, "policy_template_not_found", "账号策略模板不存在");

  const flattened = Object.fromEntries(POLICY_FIELDS.filter((key) => Object.hasOwn(input, key)).map((key) => [key, input[key]]));
  const explicitPolicy = { ...flattened, ...(isObject(input.policy) ? input.policy : {}) };
  accountRequestTimeoutSeconds(explicitPolicy.request_timeout_seconds, true);
  const policy = normalizeAccountPolicy({ ...(isObject(template?.policy) ? template.policy : {}), ...explicitPolicy });
  const explicitOptions = isObject(input.options) ? input.options : isObject(input.account_options) ? input.account_options : null;
  const options = normalizeAccountOptions(explicitOptions ?? template?.account_options, template ? DEFAULT_ACCOUNT_OPTIONS : DEFAULT_POLICY_TEMPLATE_OPTIONS);
  const groups = Array.isArray(input.group_ids)
    ? input.group_ids.map(String)
    : Array.isArray(template?.group_ids) ? template.group_ids.map(String) : [];
  return { policy, options, group_ids: groups, policy_template_id: template?.id ?? null };
}

/**
 * The native fee form sends an empty/omitted CC selector when the deployment
 * default is selected. The original hint says the resolved template is saved
 * at creation time, so resolve that selector inside the import transaction
 * instead of making existing accounts follow future default changes.
 * Source: source/parts/273-ree.js:17-29, 276-fee.js:318-327,353-363,1363-1375.
 * The target's unknown-ID error DTO is unobserved; the local 400 below is an
 * explicit reconstruction choice recorded in the console audit report.
 */
function resolveCcTemplateId(state: OAuthImportState, input: BackendRecord) {
  const raw = input.cc_template_id == null ? "" : String(input.cc_template_id).trim();
  if (raw) {
    const template = (state.disguiseTemplates ?? []).find((row) => String(row.id) === raw);
    if (!template) fail(400, "cc_template_not_found", "CC 伪装模板不存在");
    return template.id;
  }
  return (state.disguiseTemplates ?? []).find((row) => row.is_default)?.id ?? null;
}

/** Run against the transaction's state, so concurrent imports cannot overbook. */
export function validateProxyBinding(state: OAuthImportState, account: BackendRecord) {
  const mode = (account.outbound_proxy_mode ?? (account.outbound_proxy_id ? "manual" : "direct")) as string;
  if (!["direct", "manual", "auto"].includes(mode)) fail(400, "invalid_proxy_mode", "代理绑定方式无效");
  if (mode === "direct") return { outbound_proxy_mode: mode, outbound_proxy_id: null };
  const limit = Math.max(0, Number((state.settings || []).find(v => v.key === "outbound_proxy_max_accounts_per_proxy")?.value) || 0);
  const count = (id: unknown) => state.oauthAccounts.filter(v => v.id !== account.id && !v.deleted_at && v.status !== "archived" && v.outbound_proxy_id === id).length;
  const usable = (v: BackendRecord) => !v.deleted_at && v.status === "active" && v.health_status !== "unhealthy";
  const id = account.outbound_proxy_id || (mode === "auto" ? state.outboundProxies.find(v => usable(v) && (!limit || count(v.id) < limit))?.id : null);
  const proxy = state.outboundProxies.find(v => v.id === id);
  if (!proxy || !usable(proxy)) fail(400, "proxy_unavailable", "所选代理不可用");
  if (limit && count(id) >= limit) fail(409, "proxy_capacity_exceeded", "所选代理绑定数已达上限");
  return { outbound_proxy_mode: mode, outbound_proxy_id: id };
}

export async function updateOAuthAccount(store: BackendRepository, id: unknown, patch: BackendRecord) {
  if (Object.hasOwn(patch, 'request_timeout_seconds')) accountRequestTimeoutSeconds(patch.request_timeout_seconds, true);
  if (isObject(patch.policy) && Object.hasOwn(patch.policy, 'request_timeout_seconds')) accountRequestTimeoutSeconds(patch.policy.request_timeout_seconds, true);
  const reactivating = patch?.status === "active" || (patch?.deleted_at === null && patch?.status !== "archived");
  const capacity = reactivating ? await checkLicenseCapacity(store, "accounts", 0) : null;
  if (capacity?.enforced && !["active", "license_limit_exceeded"].includes(capacity.reason!)) fail(402, capacity.reason || "license_invalid", "A valid application license is required");
  return store.transact(async rawState => {
    const state = rawState as OAuthImportState;
    const row = state.oauthAccounts.find(v => v.id === id && !v.deleted_at);
    if (!row) fail(404, "not_found", "OAuth account not found");
    if (Object.hasOwn(patch, 'policy_template_id') && patch.policy_template_id) {
      const applied = applyAccountPolicyTemplate(state, { policy_template_id: patch.policy_template_id });
      patch = { ...Object.fromEntries(POLICY_FIELDS.map(key => [key, applied.policy[key]])), policy: applied.policy, options: applied.options, max_concurrency: applied.policy.max_concurrent, ...patch, policy_template_detached: false };
    }
    if (Object.hasOwn(patch, 'policy_template_id') && !patch.policy_template_id) patch = { ...patch, policy_template_id: null, policy_template_detached: true };
    const next: BackendRecord = { ...row, ...patch, id: row.id, updated_at: new Date().toISOString() };
    if (Object.hasOwn(patch, 'request_timeout_seconds') || isObject(patch.policy) && Object.hasOwn(patch.policy, 'request_timeout_seconds')) {
      const seconds = accountRequestTimeoutSeconds(patch.request_timeout_seconds ?? (patch.policy as BackendRecord | undefined)?.request_timeout_seconds, true);
      next.request_timeout_seconds = seconds;
      next.policy = { ...(isObject(row.policy) ? row.policy : {}), ...(isObject(patch.policy) ? patch.policy : {}), request_timeout_seconds: seconds };
    }
    if (capacity?.enforced && row.status !== "active" && next.status === "active") {
      try { assertLicenseCapacityInState(state, "accounts", capacity.limit, 1); }
      catch (caught) { const cause = caught as OAuthFailure; fail(cause.status || 402, cause.code || "license_limit_exceeded", cause.message); }
    }
    // Unrelated metadata edits must also work while a bound proxy is offline.
    if (["outbound_proxy_mode", "outbound_proxy_id"].some(key => Object.hasOwn(patch, key)) || row.status === "archived" && next.status !== "archived") Object.assign(next, validateProxyBinding(state, next));
    try { await transitionAccountRuntime(row as unknown as RuntimeAccount, next); }
    catch (caught) { const cause = caught as OAuthFailure; fail(cause.status || 503, cause.code || "account_runtime_transition_failed", cause.message); }
    Object.assign(row, next);
    return structuredClone(row);
  });
}

function publicIdentityValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(publicIdentityValue);
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !CREDENTIAL_FIELD.test(key)).map(([key, child]) => [key, publicIdentityValue(child)]));
}

export function hasCredentialInput(input: unknown) {
  return isObject(input) && [...TOKEN_INPUT_KEYS].some((key) => Object.hasOwn(input, key));
}

/** Metadata routes cannot smuggle credentials, ciphertext or nested secrets. */
export function rejectCredentialMutation(value: unknown, { allowTokenInputs = false }: {allowTokenInputs?: boolean} = {}, depth = 0) {
  if (depth > 16) fail(400, "invalid_account_input", "Account input is too deeply nested");
  if (Array.isArray(value)) {
    for (const item of value) rejectCredentialMutation(item, { allowTokenInputs: false }, depth + 1);
    return;
  }
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    const setting = (key === "passthroughMaxTokens" && typeof child === "boolean") || (["minCacheCreationTokens", "maxCreditTokens"].includes(key) && (child === null || typeof child === "number" && Number.isFinite(child) && child >= 0));
    if (CREDENTIAL_FIELD.test(key) && !setting && !(allowTokenInputs && depth === 0 && TOKEN_INPUT_KEYS.has(key))) {
      fail(400, "credential_field_not_allowed", "Use the OAuth Token import endpoint to set credentials");
    }
    rejectCredentialMutation(child, { allowTokenInputs: false }, depth + 1);
  }
}

export function oauthAccountPatch(input: BackendRecord = {}) {
  rejectCredentialMutation(input);
  if (Object.hasOwn(input, 'request_timeout_seconds')) accountRequestTimeoutSeconds(input.request_timeout_seconds, true);
  return Object.fromEntries(Object.entries(input).filter(([key]) => MUTABLE_ACCOUNT_FIELDS.has(key)));
}

function readToken(input: BackendRecord, keys: string[]) {
  const provided = keys.find((key) => Object.hasOwn(input, key));
  if (!provided) return "";
  if (typeof input[provided] !== "string") fail(400, "invalid_oauth_token", "OAuth token must be a string");
  const token = (input[provided] as string).trim();
  if (token && token.length < 8) fail(400, "invalid_oauth_token", "OAuth token is too short");
  if (token.length > 16_384 || /[\s\x00-\x1f\x7f]/.test(token)) fail(400, "invalid_oauth_token", "OAuth token contains invalid characters or exceeds the maximum length");
  return token;
}

function expiry(input: BackendRecord, at: number) {
  const value = input.expires_at ?? input.token_expires_at;
  if (value !== undefined && value !== null && value !== "") {
    const timestamp = typeof value === "number" ? (value < 1e12 ? value * 1000 : value) : Date.parse(String(value));
    if (!Number.isFinite(timestamp) || timestamp <= at) fail(400, "invalid_token_expiry", "Token expiry must be a future ISO date or Unix timestamp");
    return new Date(timestamp).toISOString();
  }
  if (input.expires_in !== undefined && input.expires_in !== null && input.expires_in !== "") {
    const duration = Number(input.expires_in);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 10 * 365 * 86400) fail(400, "invalid_token_expiry", "expires_in must be a positive duration of at most 10 years");
    return new Date(at + duration * 1000).toISOString();
  }
  return null;
}

function concurrency(value: unknown) {
  if (value === undefined || value === null || value === "") return 1;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) fail(400, "invalid_max_concurrency", "max_concurrency must be an integer from 1 to 1000");
  return parsed;
}

/** Operator-supplied OAuth Token import requires no authorization-code flow.
 * A probe is performed only when an identity endpoint has been configured.
 * Persistence is one transaction: concurrent submissions cannot duplicate a
 * token. The raw token exists only in this call and the upstream request.
 */
export async function importClaudeOAuthToken({ store, user, input = {}, env = process.env, clock = () => Date.now(), onboardingQueueId = null }: OAuthImportOptions) {
  const canImport = user?.role === "admin" || (user?.role === "vendor" && user?.vendor_role === "admin");
  if (!canImport) fail(user ? 403 : 401, user ? "forbidden" : "unauthorized", "Administrator role required to import Claude OAuth tokens");
  if (!isObject(input)) fail(400, "invalid_account_input", "Account input must be a JSON object");
  const policyError = accountPolicyInputError(user ? await resolveAccountPolicyUser(store, user) : user, input);
  if (policyError) throw new OAuthTokenImportError(403, policyError.error, policyError.message, { forbidden_fields: policyError.forbidden_fields });
  const capacity = await checkLicenseCapacity(store, "accounts", 0);
  if (capacity.enforced && !["active", "license_limit_exceeded"].includes(capacity.reason!)) throw new OAuthTokenImportError(402, capacity.reason || "license_invalid", "A valid application license is required");
  const provider = input.provider ?? CLAUDE_PROVIDER;
  if (!isClaudeProvider(provider)) fail(400, "unsupported_provider", "Only Claude/Anthropic provider accounts are supported");
  if (input.auth_kind != null && !isClaudeOAuthAccount(input.auth_kind)) fail(400, "unsupported_auth_kind", "Only OAuth authentication is supported");
  if (input.inference_backend != null && !isClaudeInferenceBackend(input.inference_backend)) fail(400, "unsupported_inference_backend", "Claude runtime must be native or docker");
  // Expiry is metadata accepted only by this import transition.
  const { expires_at: _expiresAt, expires_in: _expiresIn, token_expires_at: _tokenExpiresAt, ...credentialInput } = input;
  rejectCredentialMutation(credentialInput, { allowTokenInputs: true });
  const accessToken = readToken(input, ["access_token", "oauth_token", "token"]);
  const refreshToken = readToken(input, ["refresh_token"]);
  if (!accessToken && !refreshToken) fail(400, "oauth_token_required", "Paste an OAuth Token before submitting");
  const at = clock();
  const tokenExpiresAt = expiry(input, at);
  const accessTokenEnc = accessToken ? sealSecret(accessToken, { env }) : null;
  const refreshTokenEnc = refreshToken ? sealSecret(refreshToken, { env }) : null;
  if ((accessToken && !accessTokenEnc) || (refreshToken && !refreshTokenEnc)) fail(503, "token_encryption_not_configured", "Configure OAUTH_TOKEN_ENCRYPTION_KEY before importing OAuth tokens");
  const accessFingerprint = fingerprint(accessToken);
  const refreshFingerprint = fingerprint(refreshToken);
  const snapshot = await store.read() as OAuthImportState;
  const appliedPolicy = applyAccountPolicyTemplate(snapshot, input);
  const resolvedCcTemplateId = normalizeClaudeProvider(provider) === CLAUDE_PROVIDER ? resolveCcTemplateId(snapshot, input) : null;
  const maxConcurrency = concurrency(input.max_concurrency ?? input.max_concurrent ?? appliedPolicy.policy.max_concurrent);
  const prior = findExistingClaudeAccount(snapshot.oauthAccounts, { accessFingerprint, refreshFingerprint, email: input.email, accountUuid: input.account_uuid });
  if (prior && input.replace_existing !== true && input.overwrite_existing !== true && input.allow_overwrite !== true) throw new OAuthTokenImportError(409, "account_already_exists", "该 Claude 账号已存在，重新授权会覆盖原账号", {overwrite_allowed:true,existing:{id:prior.id,name:prior.name},replace_mode:"restore"});
  const binding = prior && input.replace_outbound_proxy !== true ? {outbound_proxy_mode:prior.outbound_proxy_mode??'direct',outbound_proxy_id:prior.outbound_proxy_id??null} : validateProxyBinding(snapshot, input);
  const selectedProxy = snapshot.outboundProxies.find(v => v.id === binding.outbound_proxy_id);
  const identityUrl = String(env.OAUTH_USERINFO_URL || env.OAUTH_USERINFO_ENDPOINT || "").trim();
  let probe: IdentityProbe = { status: "not_configured", ok: false, http_status: null };
  let identity: BackendRecord = {};
  if (identityUrl && accessToken) {
    const response = await requestJson(identityUrl, { headers: { accept: "application/json", authorization: `Bearer ${accessToken}` }, proxyUrl: selectedProxy ? proxyConnectionUrl(selectedProxy) : undefined }, { timeoutMs: Math.max(1, Number(env.OAUTH_TIMEOUT_MS) || 8000) });
    probe = { status: response.response?.ok ? "verified" : response.response ? "failed" : "unavailable", ok: response.response?.ok === true, http_status: response.response?.status ?? null, checked_at: new Date(clock()).toISOString() };
    if (probe.ok && isObject(response.body)) identity = response.body;
  } else if (refreshToken && !accessToken) {
    probe = { status: "access_token_required", ok: false, http_status: null };
  }
  const status = tokenExpiresAt && Date.parse(tokenExpiresAt) <= clock() ? "expired" : "active";
  const identityEmail = String(identity.email ?? "").trim();
  const derivedName = emailAccountName(identityEmail);
  const imported: BackendRecord = withTimestamps({
    // 目标站账号 id 是裸 UUID（实测 GET /api/admin/oauth-accounts 返回
    // 318fdcd4-45e0-444f-8abc-63fa77e0a13a 这类值）；带 oauth_ 前缀的 id 会被
    // per-account 路由当成不可见账号并回 403 Not available for vendor accounts。
    id: makeId(),
    name: firstText(input.name, input.label, derivedName, identity.name, identity.email) || DEFAULT_ACCOUNT_NAME,
    label: firstText(input.label, input.name, derivedName, identity.name, identity.email) || DEFAULT_ACCOUNT_NAME,
    email: String(input.email ?? identityEmail).trim(),
    provider: normalizeClaudeProvider(provider),
    auth_kind: "oauth",
    import_source: "operator_oauth_token",
    ...(onboardingQueueId ? { onboarding_queue_id: onboardingQueueId } : {}),
    import_status: "imported",
    imported_at: new Date(at).toISOString(),
    owner_user_id: input.owner_user_id ?? (user?.role === "vendor" ? user.id : null),
    inference_backend: input.inference_backend ?? "native",
    max_concurrency: maxConcurrency,
    group_ids: appliedPolicy.group_ids,
    policy_template_id: appliedPolicy.policy_template_id,
    group_id: input.group_id ?? null,
    cc_template_id: resolvedCcTemplateId,
    ...Object.fromEntries(POLICY_FIELDS.map((key) => [key, appliedPolicy.policy[key]])),
    ...oauthAccountPatch(Object.fromEntries(Object.entries(input).filter(([key]) => MUTABLE_ACCOUNT_FIELDS.has(key) && !["provider", "auth_kind", "inference_backend", "cc_template_id", "disguise_template_id"].includes(key)))),
    policy: appliedPolicy.policy,
    options: appliedPolicy.options,
    ...binding,
    status,
    credential_present: true,
    access_token_enc: accessTokenEnc,
    refresh_token_enc: refreshTokenEnc,
    access_token_fingerprint: accessFingerprint,
    refresh_token_fingerprint: refreshFingerprint,
    token_fingerprint: accessFingerprint || refreshFingerprint,
    token_expires_at: tokenExpiresAt,
    identity_probe: probe,
    last_probe_status: probe.status,
    ...(probe.ok ? {
      account_uuid: identity.account_uuid ?? identity.id ?? null,
      organization_uuid: identity.organization_uuid ?? identity.organization_id ?? null,
      subscription_info: consoleSubscription(publicIdentityValue(identity.subscription_info ?? identity.subscription ?? null),identity.organization as BackendRecord | undefined),
    } : {}),
  }, { create: true });
  let overwritten = false;
  const account = await store.transact((rawState) => {
    const state = rawState as OAuthImportState;
    // This identifier is passed only by the in-process worker, not read from
    // request metadata. Commit the account and queue result together so a
    // crash after import cannot mint another OAuth credential on retry.
    const completeQueue = (account: BackendRecord) => {
      if (onboardingQueueId) {
        const queueItem = state.onboardingQueue.find((row) => row.id === onboardingQueueId);
        if (queueItem) Object.assign(queueItem, {
          status: "imported", account_id: account.id, last_error: null,
          completed_at: new Date(clock()).toISOString(), updated_at: new Date(clock()).toISOString(),
          result: { status: "imported", account_id: account.id },
        });
      }
      return structuredClone(account);
    };
    const priorQueueImport = onboardingQueueId ? state.oauthAccounts.find((row) => row.onboarding_queue_id === onboardingQueueId) : null;
    if (priorQueueImport) return completeQueue(priorQueueImport);
    imported.cc_template_id = resolveCcTemplateId(state, input);
    // Resolve again under the transaction lock: a template may have changed
    // during identity probing, and its old snapshot must not overwrite it.
    const currentPolicy = applyAccountPolicyTemplate(state, input);
    Object.assign(imported, Object.fromEntries(POLICY_FIELDS.map(key => [key, currentPolicy.policy[key]])), {
      policy: currentPolicy.policy, options: currentPolicy.options, policy_template_id: currentPolicy.policy_template_id,
      policy_template_detached: false,
      max_concurrency: concurrency(input.max_concurrency ?? input.max_concurrent ?? currentPolicy.policy.max_concurrent), group_ids: currentPolicy.group_ids,
    });
    const existing = findExistingClaudeAccount(state.oauthAccounts, { accessFingerprint, refreshFingerprint, email: imported.email || input.email, accountUuid: imported.account_uuid || input.account_uuid });
    if (existing && input.replace_existing !== true && input.overwrite_existing !== true && input.allow_overwrite !== true) throw new OAuthTokenImportError(409, "account_already_exists", "该 Claude 账号已存在，重新授权会覆盖原账号", {overwrite_allowed:true,existing:{id:existing.id,name:existing.name},replace_mode:"restore"});
    if (!existing && capacity.enforced) assertLicenseCapacityInState(state, "accounts", capacity.limit, 1);
    if (existing) {
      overwritten = true;
      const replacement: BackendRecord = { ...existing, ...imported, ...(input.replace_outbound_proxy === true ? {} : {outbound_proxy_mode:existing.outbound_proxy_mode,outbound_proxy_id:existing.outbound_proxy_id}), id: existing.id, created_at: existing.created_at, owner_user_id: existing.owner_user_id, group_id: existing.group_id, group_ids: existing.group_ids, cc_template_id: existing.cc_template_id ?? imported.cc_template_id, disguise_template_id: existing.disguise_template_id ?? imported.disguise_template_id, usage:existing.usage, stats:existing.stats, claude_utilization:existing.claude_utilization, usage_windows:existing.usage_windows, status: existing.status, token_revision:(Number(existing.token_revision)||0)+1, updated_at: new Date(clock()).toISOString() };
      // Credential-only reauthorization must not apply new-account defaults to
      // a saved policy. Explicit policy/template choices remain intentional edits.
      const selectsTemplate = input.policy_template_id != null && input.policy_template_id !== '';
      if (!selectsTemplate) {
        if (Object.hasOwn(existing, 'policy_template_id')) replacement.policy_template_id = existing.policy_template_id;
        else delete replacement.policy_template_id;
        if (Object.hasOwn(existing, 'policy_template_detached')) replacement.policy_template_detached = existing.policy_template_detached;
        else delete replacement.policy_template_detached;
      }
      if (!selectsTemplate && !isObject(input.policy) && !POLICY_FIELDS.some(key => Object.hasOwn(input, key)) && !Object.hasOwn(input, 'max_concurrency')) {
        for (const key of [...POLICY_FIELDS, 'policy', 'max_concurrency']) {
          if (Object.hasOwn(existing, key)) replacement[key] = existing[key];
          else delete replacement[key];
        }
      }
      if (!selectsTemplate && !isObject(input.options) && !isObject(input.account_options)) {
        if (Object.hasOwn(existing, 'options')) replacement.options = existing.options;
        else delete replacement.options;
      }
      if(input.replace_outbound_proxy === true) Object.assign(replacement, validateProxyBinding(state, replacement));
      state.oauthAccounts[state.oauthAccounts.findIndex((item) => item.id === existing.id)] = replacement;
      return completeQueue(replacement);
    }
    Object.assign(imported, validateProxyBinding(state, imported));
    state.oauthAccounts.push(imported);
    return completeQueue(imported);
  });
  return { ok: true, imported: true, overwritten, status: "imported", account: publicOAuthAccount(account), policy: account.policy ?? null, usage: account.usage ?? null, probe };
}
