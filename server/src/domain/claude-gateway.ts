import type { GatewayRecord, GatewayRow, GatewayStore, GatewayBackend, GatewayOptions, AccountSelection, UpstreamOptions, UpstreamResult, GatewayFailure, MetricOptions, GatewayBody, GatewayUsage, GatewayRequest, GatewayResponse, GatewaySettlement } from './claude-gateway-contracts.js';
import type { RewriteResult } from './cc-request-contracts.js';
import type { GatewayFetch, GatewayTlsProfile } from './claude-gateway-contracts.js';
import type { ModerationStore } from './moderation-contracts.js';
import type { BillingRepository } from '../services/request-billing.js';
const failure = (error: unknown) => error as GatewayFailure;
type GatewayError = Error & {status: number; code: string};
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from 'node:timers/promises';
import { openSecret, oauthRefresh, sealSecret } from "./integrations.js";
import { isSupportedClaudeAccount, normalizeClaudeProvider, withTimestamps } from "./schema.js";
import { DEFAULT_ACCOUNT_OPTIONS, accountRequestTimeoutSeconds, normalizeAccountOptions } from "./account-policy-templates.js";
import { applyHeaderOverrides, createSseRestorer, gatewayFallbackSystem, normalizeModelParameters, normalizeThinkingToolChoice, reconcileToolReferences, relocateMisplacedRequestFields, restoreClaudeResponse, rewriteClaudeRequest, stripThinkingHistory, withCallerFeatureBetas } from "./cc-request-rewrite.js";
import { assertCallerSystem, callerSystemIssue, hasCallerSystem } from './caller-system.js';
import { clientInferenceResponseHeaders } from './inference-response-headers.js';
import { normalizeRequestProtocol, requestProtocolIssue } from './request-protocol.js';
import { createRequestDetailCapture } from './request-detail.js';
import { createUpstreamErrorDiagnostics } from './upstream-error-diagnostics.js';
import { MESSAGES_BODY_LIMIT_BYTES } from './request-body-limit.js';
import { NEAR_LIMIT_PERCENT, accountCooldownUntil, accountUsagePressure, rateLimitCooldown, withCooldown } from './account-cooldown.js';
import { ipMatchesAllowlist, normalizeIp } from "./ip-allowlist.js";
import { settleRequestBilling } from "../services/request-billing.js";
import { logLicenseAccessCheckFailed } from "./license-diagnostics.js";
import { FABLE_5_2_MODEL, type BillingModeEvidence } from './model-pricing-mode.js';
import { categoryEnabled, readRequestLogCategories } from "./request-log-settings.js";
import { normalizeInboundModeration, runInboundModeration } from "./inbound-moderation.js";
import { proxyConnectionUrl } from "./proxy-transport.js";
import { proxyAccountInference } from "./account-runtime-client.js";
import { accountUpstreamHeaders } from "./upstream-headers.js";
import { isPublicClaudeModel, publicClaudeModels } from "./public-models.js";
import { fetchWithTimeouts, inferenceAbort, inferenceFailure, upstreamError, upstreamTimeouts, type UpstreamTimeouts } from './upstream-timeouts.js';
import { acquireGatewaySession, gatewaySessionCapacity, liveGatewayLeases, prepareGatewaySessions, releaseGatewaySession } from './gateway-sessions.js';
import { ClaudeModelDiscovery, accountMatchesModelClient, classifyModelResult, modelCapabilityState, modelDiscoveryReserved } from './model-discovery.js';
import { AUTO_REJECT_BEFORE_TRUNCATE, ContextRejectTracker, contextGuardApplies, conversationGuardKey, countTokensBody, estimateTokens, fixedTokens, isLongContextCreditsError, promptTooLongMessage, quickEstimateTokens, truncateContext, type ContextGuardMode, type TruncationSteps } from './context-guard.js';

type ContextGuardOutcome =
  | { kind: 'pass' }
  | { kind: 'reject'; tokens: number; limit: number; exact: boolean; mode: ContextGuardMode; rejectCount?: number }
  | { kind: 'truncated'; payload: GatewayRecord; original: number; truncated: number; steps: TruncationSteps; exact: boolean; mode: ContextGuardMode; afterRejects?: number };
const LONG_CONTEXT_CREDITS_CLIENT_MESSAGE = 'prompt is too long: input exceeds 200000 maximum tokens (usage credits are required for long context requests)';

/**
 * Claude Messages API gateway.  The gateway intentionally knows one upstream
 * provider (Anthropic/Claude) and one account pool.  Credentials are read from
 * encrypted account fields and are never returned to callers or persisted in
 * plaintext.
 */
const DEFAULT_ANTHROPIC_VERSION = "2023-06-01";
const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504]);
const DEFAULT_BUSY_RETRY_AFTER_MS = 5000;
const MAX_RETRY_AFTER_SECONDS = 30;
const CAPACITY_POLL_MIN_MS = 100;
const CAPACITY_POLL_MAX_MS = 750;
const QUEUEABLE_BLOCK_REASONS = new Set(["account_concurrency_exhausted", "session_slots_exhausted"]);
const active = new Map<string, number>();
let roundRobin = 0;

function numberEnv(name: string, fallback: number, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : fallback;
}
function iso() { return new Date().toISOString(); }
function asInt(value: unknown, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback; }
function accountKey(account: GatewayRow | null | undefined) { return String(account?.id || account?.email || ""); }
function statusOf(account: GatewayRow | null | undefined) { return String(account?.status || "active").toLowerCase(); }
function tokenFromAccount(account: GatewayRow | null | undefined) {
  return openSecret(account?.access_token_enc || account?.oauth_access_token_enc || account?.token_enc) || null;
}
function refreshFromAccount(account: GatewayRow | null | undefined) {
  return openSecret(account?.refresh_token_enc || account?.oauth_refresh_token_enc) || null;
}
function accountHasCredential(account: GatewayRow) { return Boolean(tokenFromAccount(account) || refreshFromAccount(account)); }

/** Diagnose only inside the authenticated Key's account group. Never expose
 * account identities or relax group/model/state/credential restrictions. */
function selectionCandidates(accounts: GatewayRow[], client: GatewayRecord, excluded: ReadonlySet<string>, modelAllowed: (account: GatewayRow) => boolean, model = "") {
  const scoped = accounts.filter(account => isSupportedClaudeAccount(account) && !account.deleted_at && !account.archived_at
    && !excluded.has(String(account.id)) && accountMatchesModelClient(account, client));
  const activeRows = scoped.filter(account => statusOf(account) === 'active' && account.enabled !== false);
  const credentialRows = activeRows.filter(accountHasCredential);
  const modelRows = credentialRows.filter(modelAllowed);
  // Accounts whose subscription window for this model is exhausted wait for
  // the recorded reset instead of answering every new request with a 429.
  const now = Date.now();
  const cooling = modelRows.map(account => accountCooldownUntil(account, model, now)).filter((until): until is number => until !== null);
  const rows = modelRows.filter(account => accountCooldownUntil(account, model, now) === null);
  const blockReason = !activeRows.length ? client.group_id ? 'group_no_active_accounts' : 'no_active_account'
    : !credentialRows.length ? 'account_credentials_unavailable' : !modelRows.length ? 'model_unavailable' : 'account_quota_cooldown';
  const retryAfter = blockReason === 'account_quota_cooldown' ? Math.max(1, Math.ceil((Math.min(...cooling) - now) / 1000)) : blockReason === 'model_unavailable' ? 60 : 5;
  return { rows, unavailable: { account: null, reason: 'no_usable_account', blockReason, retryAfter } as AccountSelection };
}
const SELECTION_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
  group_no_active_accounts: 'No enabled Claude OAuth account is assigned to this API key group. Check the key and account group bindings.',
  no_active_account: 'No enabled Claude OAuth account is available. Check account enabled, archived and credential status.',
  account_credentials_unavailable: 'Claude account credentials in this API key group are missing or unreadable. Check the server encryption key or reauthorize the account.',
  model_unavailable: 'No Claude account in this API key group currently has verified access to the requested model. Refresh account model discovery or select an available model.',
  account_concurrency_exhausted: 'All eligible Claude accounts are at their in-flight concurrency limit. Retry after active requests finish.',
  session_slots_exhausted: 'All session slots for eligible Claude accounts are occupied by active requests. Retry after a session becomes idle.',
  model_probe_in_progress: 'Eligible Claude account capacity is temporarily reserved for model verification. Retry shortly.',
  account_quota_cooldown: 'Every eligible Claude account in this API key group has reached its subscription usage limit for this model. Retry after the time in retry-after.',
});
function expiresAt(account: GatewayRow) {
  const raw = account?.token_expires_at || account?.access_token_expires_at;
  const time = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(time) ? time : null;
}
function accountConcurrency(account: GatewayRow) {
  const configured = asInt(account?.max_concurrency, numberEnv("CLAUDE_ACCOUNT_MAX_CONCURRENCY", 5, { max: 10000 }));
  return Math.max(1, Math.min(10000, configured));
}
const liveLeases = liveGatewayLeases;
function observedRequestDurationMs(account: GatewayRow) {
  const usage = account?.usage;
  const last = usage && typeof usage === "object" ? Number(usage.last_latency_ms) : NaN;
  return Number.isFinite(last) && last > 0 ? Math.max(1000, Math.min(120_000, last)) : DEFAULT_BUSY_RETRY_AFTER_MS;
}
/** Estimate the next practical retry point for a blocked selection. Lease
 * expiry is only a crash-recovery upper bound, so prefer the account's last
 * observed latency and the age of its active leases. */
function busyRetryAfterSeconds(rows: GatewayRow[], blockReason: string, now = Date.now()) {
  let shortestMs = Infinity;
  if (blockReason === "model_probe_in_progress") {
    for (const account of rows) {
      const discovery = account.model_discovery;
      const lease = discovery && typeof discovery === "object" ? (discovery as GatewayRecord).lease : null;
      const expiresAt = lease && typeof lease === "object" ? Number((lease as GatewayRecord).expires_at) : NaN;
      if (Number.isFinite(expiresAt) && expiresAt > now) shortestMs = Math.min(shortestMs, expiresAt - now);
    }
    // Model probes may run for tens of seconds; cap the hint so clients keep
    // checking, while still honoring a probe that is about to release.
    const waitMs = Number.isFinite(shortestMs) ? Math.min(shortestMs, DEFAULT_BUSY_RETRY_AFTER_MS) : DEFAULT_BUSY_RETRY_AFTER_MS;
    return Math.max(1, Math.min(5, Math.ceil(waitMs / 1000)));
  }
  for (const account of rows) {
    const expectedMs = observedRequestDurationMs(account);
    for (const lease of liveGatewayLeases(account, now)) {
      if (!(Number(lease.expires_at) > now)) continue;
      const startedAt = Date.parse(String(lease.created_at || lease.last_used_at || "")) || now;
      const elapsed = Math.max(0, now - startedAt);
      const leaseRemaining = Math.max(1000, Number(lease.expires_at) - now);
      const estimate = Math.min(Math.max(1000, expectedMs - elapsed), leaseRemaining, MAX_RETRY_AFTER_SECONDS * 1000);
      shortestMs = Math.min(shortestMs, estimate);
    }
  }
  const waitMs = Number.isFinite(shortestMs) ? shortestMs : DEFAULT_BUSY_RETRY_AFTER_MS;
  return Math.max(1, Math.min(MAX_RETRY_AFTER_SECONDS, Math.ceil(waitMs / 1000)));
}
function headerValue(headers: GatewayRecord, name: string) {
  const value = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}
function sessionFromMetadata(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const metadata = value as GatewayRecord;
  const direct = metadata.session_id ?? metadata.sessionId;
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  const user = metadata.user_id;
  if (typeof user !== "string") return "";
  try {
    const parsed = JSON.parse(user) as GatewayRecord;
    const nested = parsed.session_id ?? parsed.sessionId;
    return typeof nested === "string" ? nested.trim() : "";
  } catch { return ""; }
}
function requestSessionId(payload: GatewayRecord, headers: GatewayRecord = {}) {
  const header = String(headerValue(headers, "x-claude-code-session-id") || "").trim();
  return header || sessionFromMetadata(payload.metadata) || randomUUID();
}
function withSessionIdentity(payload: GatewayRecord, sessionId: string): GatewayRecord {
  const body = structuredClone(payload);
  const metadata = body.metadata;
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const value = metadata as GatewayRecord;
    for (const key of ['session_id', 'sessionId']) if (typeof value[key] === 'string') value[key] = sessionId;
    if (typeof value.user_id === 'string') {
      try {
        const user = JSON.parse(value.user_id) as GatewayRecord;
        if (user && typeof user === 'object' && !Array.isArray(user)) {
          let changed = false;
          for (const key of ['session_id', 'sessionId']) if (typeof user[key] === 'string') { user[key] = sessionId; changed = true; }
          if (changed) value.user_id = JSON.stringify(user);
        }
      } catch { /* opaque user_id values remain untouched */ }
    }
  }
  return body;
}
function getActive(account: GatewayRow | null | undefined) { return active.get(accountKey(account)) || 0; }
function setActive(account: GatewayRow | null | undefined, value: number) { const key = accountKey(account); if (key) active.set(key, Math.max(0, value)); }
function bodyBytes(value: unknown) { return Buffer.byteLength(String(value || ""), "utf8"); }
function bodyTooLarge(receivedBytes: number, limitBytes: number) {
  return Object.assign(new Error("request body too large"), { status: 413, code: "request_too_large", receivedBytes, limitBytes }) as GatewayError & { receivedBytes: number; limitBytes: number };
}
async function readBody(req: GatewayRequest, maxBytes = numberEnv("CLAUDE_MAX_BODY_BYTES", MESSAGES_BODY_LIMIT_BYTES, { max: MESSAGES_BODY_LIMIT_BYTES })) {
  const declared = Number(req.headers["content-length"]);
  if (Number.isFinite(declared) && declared > maxBytes) throw bodyTooLarge(declared, maxBytes);
  const chunks: Buffer[] = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > maxBytes) throw bodyTooLarge(size, maxBytes); chunks.push(chunk); }
  return Buffer.concat(chunks).toString("utf8");
}
function sendJson(res: GatewayResponse, status: number, value: unknown, headers: Record<string, string> = {}) {
  if (res.headersSent) return;
  const encoded = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers, "content-length": Buffer.byteLength(encoded) });
  res.end(encoded);
}
function sendError(res: GatewayResponse, status: number, type: string, message: unknown, extra: GatewayRecord = {}) {
  return sendJson(res, status, { type: "error", error: { type, message }, ...extra });
}
function clientCancelled(cause: GatewayFailure | null | undefined) {
  return cause?.code === 'client_cancelled' || String(cause?.message || "") === "client_disconnected";
}
function bearer(req: GatewayRequest) {
  const raw = req.headers.authorization || req.headers["x-api-key"] || "";
  return /^Bearer\s+/i.test(raw as string) ? String(raw).replace(/^Bearer\s+/i, "").trim() : String(raw).trim();
}
function publicModelPayload(models: Array<{id: string; display_name: string; created_at?: string | null}> = publicClaudeModels(process.env)) {
  return {
    object: "list",
    data: models.map((model) => ({
      type: "model",
      id: model.id,
      display_name: model.display_name,
      created_at: model.created_at === undefined ? "2026-10-29T00:00:00Z" : model.created_at,
    })),
  };
}
async function authClient(req: GatewayRequest, backend: GatewayBackend | null) {
  const supplied = bearer(req);
  if (!supplied || !backend?.authenticateClientToken) return null;
  return backend.authenticateClientToken(supplied) as Promise<GatewayRow | null>;
}
function usageMode(usage: GatewayRecord): Partial<Pick<GatewayUsage, 'speed' | 'service_tier'>> {
  return {
    ...(usage.speed === 'standard' || usage.speed === 'fast' ? { speed: usage.speed } : {}),
    ...(usage.service_tier === 'standard' || usage.service_tier === 'priority' || usage.service_tier === 'batch' ? { service_tier: usage.service_tier } : {}),
  };
}
function usageLogFields(usage: GatewayUsage, payload: GatewayRecord, billing: Partial<BillingModeEvidence>): GatewayRecord {
  return {
    ...(usage.cache_creation_1h_input_tokens ? { cache_creation_1h_input_tokens: usage.cache_creation_1h_input_tokens } : {}),
    ...(usage.speed ? { upstream_speed: usage.speed } : {}),
    ...(usage.service_tier ? { upstream_service_tier: usage.service_tier } : {}),
    ...(payload.speed === 'fast' || payload.speed === 'standard' ? { requested_speed: payload.speed } : {}),
    ...(billing.billing_mode ? { billing_mode: billing.billing_mode, billing_mode_source: billing.billing_mode_source } : {}),
  };
}
function pickUsage(body: GatewayBody | null | undefined) {
  const usage = body?.usage || {};
  return {
    ...usageMode(usage),
    input_tokens: asInt(usage.input_tokens),
    output_tokens: asInt(usage.output_tokens),
    cache_creation_input_tokens: asInt(usage.cache_creation_input_tokens),
    cache_read_input_tokens: asInt(usage.cache_read_input_tokens),
    cache_creation_1h_input_tokens: asInt(usage.cache_creation?.ephemeral_1h_input_tokens ?? usage.cache_creation_1h_input_tokens),
  };
}
function parseSseUsage(text: unknown, current: GatewayUsage = {}): GatewayUsage {
  const out = { ...current };
  for (const line of String(text || "").split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    try {
      const data = JSON.parse(line.slice(5).trim());
      const usage = data?.usage || data?.message?.usage;
      if (usage) {
        Object.assign(out, usageMode(usage));
        // Anthropic sends input usage in message_start and output usage in a
        // later message_delta; merge only fields actually present so a later
        // partial event cannot reset counters to zero.
        for (const key of ["input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"]) {
          if (Object.hasOwn(usage, key)) out[key] = asInt(usage[key]);
        }
        if (usage.cache_creation && Object.hasOwn(usage.cache_creation, "ephemeral_1h_input_tokens")) {
          out.cache_creation_1h_input_tokens = asInt(usage.cache_creation.ephemeral_1h_input_tokens);
        } else if (Object.hasOwn(usage, "cache_creation_1h_input_tokens")) {
          out.cache_creation_1h_input_tokens = asInt(usage.cache_creation_1h_input_tokens);
        }
      }
    } catch { /* partial SSE frames are expected */ }
  }
  return out;
}

// Anthropic can fail after sending HTTP 200 SSE headers. Preserve that HTTP
// response for the client, while recording the error's semantic status for
// metrics/account health. Unknown provider error types are upstream 502s.
const STREAM_ERROR_STATUS: Readonly<Record<string, number>> = Object.freeze({ invalid_request_error: 400, authentication_error: 401, permission_error: 403, not_found_error: 404, request_too_large: 413, rate_limit_error: 429, api_error: 500, overloaded_error: 529 });

// Observe complete SSE frames even when lines/frames span network chunks.
// TTFT ignores headers, keepalives and metadata. Continue observing after TTFT
// so an error after partial content cannot be counted/billed as success.
function streamObserver(started: number) {
  let pending = "", measured: number | null = null, failure: {type: string; status: number; message: string | null; request_id: string | null} | null = null, eventName = "", data: string[] = [];
  let completed = false, lastEvent: string | null = null, lastEventMs: number | null = null;
  const dispatch = () => {
    let event;
    try { event = JSON.parse(data.join("\n")); } catch { /* error events still fail closed below */ }
    if (!failure && (eventName === "error" || event?.type === "error")) {
      const rawType = event?.error?.type;
      const type = typeof rawType === "string" && /^[a-z][a-z0-9_]{0,99}$/.test(rawType) ? rawType : "api_error";
      const code = event?.error?.code;
      const details = { message: typeof event?.error?.message === 'string' ? event.error.message : null, request_id: typeof event?.request_id === 'string' ? event.request_id : null };
      failure = typeof code === 'string' && /^upstream_(?:connect|header|idle|total)_timeout$/.test(code)
        ? { type: code, status: 504, ...details } : { type, status: STREAM_ERROR_STATUS[type] || 502, ...details };
    }
    if (typeof event?.type === 'string') { lastEvent = event.type; lastEventMs = Math.max(0, Date.now() - started); }
    if (event?.type === 'message_stop') completed = true;
    const delta = event?.delta;
    const generated = event?.type === "content_block_delta" && delta &&
      [delta.text, delta.thinking, delta.partial_json].some(value => typeof value === "string" && value.length > 0);
    const initialText = event?.type === "content_block_start" &&
      [event.content_block?.text, event.content_block?.thinking].some(value => typeof value === "string" && value.length > 0);
    if (measured === null && (generated || initialText)) measured = Math.max(0, Date.now() - started);
    eventName = ""; data = [];
  };
  return {
    push(text: string) {
      pending += text;
      const lines = pending.split(/\r?\n/);
      pending = lines.pop()!.slice(-65536);
      for (const line of lines) {
        if (!line) { dispatch(); continue; }
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
    },
    get value() { return measured; },
    get error() { return failure; },
    get completed() { return completed && !failure; },
    get sawMessageStop() { return completed; },
    get lastEvent() { return lastEvent; },
    get lastEventMs() { return lastEventMs; },
  };
}
function parseUpstreamBody(bodyText: string) {
  try { return JSON.parse(bodyText); } catch { return { raw: String(bodyText).slice(0, 2000) }; }
}
const INVALID_THINKING_SIGNATURE = /Invalid `signature` in `thinking` block/i;
const REVOKED_OAUTH_TOKEN = /OAuth access token has been revoked/i;
/** Upstream 401 saying this account's OAuth access token was revoked. */
export function isRevokedOAuthTokenError(status: number, body: GatewayRecord | null | undefined) {
  if (status !== 401 || !body || typeof body !== "object") return false;
  const error = body.error && typeof body.error === "object" ? body.error as GatewayRecord : null;
  return REVOKED_OAUTH_TOKEN.test(String(error?.message ?? body.message ?? ""));
}
function hasThinkingHistory(payload: GatewayRecord) {
  return Array.isArray(payload.messages) && payload.messages.some(message => message?.role === "assistant" && Array.isArray(message.content)
    && message.content.some((block: GatewayRecord | null) => ["thinking", "redacted_thinking"].includes(String(block?.type))));
}
/** Account and organization limits come with retry-after or
 * anthropic-ratelimit-* headers. */
function accountRateLimited(headers: Headers | null | undefined) {
  if (!headers) return true;
  for (const [name] of headers) if (name.toLowerCase() === "retry-after" || name.toLowerCase().startsWith("anthropic-ratelimit-")) return true;
  return false;
}
function retryDelay(attempt: number) { return Math.min(2500, 150 * (2 ** attempt)) + Math.floor(Math.random() * 50); }
async function cancelResponse(response: Response | null) {
  try { await response?.body?.cancel?.(); } catch { /* an already-consumed body is harmless */ }
}
function accountSort(a: GatewayRow, b: GatewayRow) {
  const ca = getActive(a); const cb = getActive(b);
  if (ca !== cb) return ca - cb;
  const ta = Date.parse(a.last_used_at || "") || 0; const tb = Date.parse(b.last_used_at || "") || 0;
  return ta - tb;
}

export class ClaudeGateway {
  store: GatewayStore; backend: GatewayBackend | null; fetch: GatewayFetch; runtimeFetch: typeof fetch;
  licenseAccess: (() => Promise<GatewayRecord>) | null; env: NodeJS.ProcessEnv; upstreamUrl: string;
  anthropicVersion: string; maxRetries: number; requestTimeoutMs: number; accountMaxConcurrency: number; oauthBeta: string;
  timeouts: UpstreamTimeouts;
  models: ClaudeModelDiscovery;
  contextRejects: ContextRejectTracker = new ContextRejectTracker();
  accountWaitMs: number;
  private capacityWaiters = new Set<() => void>();
  constructor({ store, backend = null, fetchImpl = globalThis.fetch, runtimeFetchImpl = globalThis.fetch, licenseAccess = null, env = process.env }: GatewayOptions = {}) {
    if (!store) throw new TypeError("ClaudeGateway requires a store");
    this.store = store as GatewayStore;
    this.backend = backend;
    this.fetch = fetchImpl;
    this.runtimeFetch = runtimeFetchImpl;
    this.licenseAccess = typeof licenseAccess === "function" ? licenseAccess : null;
    this.env = env;
    this.upstreamUrl = String(env.ANTHROPIC_MESSAGES_URL || env.CLAUDE_MESSAGES_URL || "https://api.anthropic.com/v1/messages").trim();
    this.anthropicVersion = String(env.ANTHROPIC_VERSION || DEFAULT_ANTHROPIC_VERSION).trim();
    const optionInteger = (name: string, fallback: number, min: number, max: number) => { const n = Number(env[name]); return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback; };
    this.maxRetries = optionInteger("CLAUDE_UPSTREAM_RETRIES", 2, 0, 8);
    this.timeouts = upstreamTimeouts(env);
    this.requestTimeoutMs = this.timeouts.totalMs;
    this.accountMaxConcurrency = optionInteger("CLAUDE_ACCOUNT_MAX_CONCURRENCY", 5, 1, 10000);
    this.accountWaitMs = optionInteger("CLAUDE_ACCOUNT_WAIT_MS", 5000, 0, 60000);
    this.oauthBeta = String(env.CLAUDE_OAUTH_BETA === undefined ? "oauth-2025-04-20" : env.CLAUDE_OAUTH_BETA).trim();
    this.models = new ClaudeModelDiscovery({ store: this.store, env,
      allowed: this.licenseAccess ? async () => { const access = await this.licenseAccess!(); return access.allowed === true && access.limit_exceeded !== true; } : null,
      request: async (account, { model, afterId, signal }) => {
        const prepared = await this.prepareRequest(account, { model: model || 'claude-sonnet-4-6', max_tokens: 1, messages: [{ role: 'user', content: 'Reply OK.' }] }, {}, false);
        let endpoint = this.upstreamUrl;
        let payload: GatewayRecord = {};
        if (model) {
          // A capability probe needs no tools, thinking budget or cached
          // conversation. Keep the account's client identity/header policy.
          const blocks = Array.isArray(prepared.payload.system) ? prepared.payload.system : [];
          const identity = blocks.find(block => block && typeof block === 'object' && /You are Claude Code/.test(String((block as GatewayRecord).text || '')));
          payload = { model, max_tokens: 16, stream: false, messages: [{ role: 'user', content: 'Reply OK.' }],
            ...(/^claude-(?:opus-(?:4-[78]|5(?:-[56])?)|sonnet-5(?:-[56])?|haiku-5-5|(?:fable|mythos)-5(?:-[12])?)(?:-\d{8})?$/.test(model) ? { thinking: { type: 'adaptive' } } : {}),
            ...(identity ? { system: [{ type: 'text', text: String((identity as GatewayRecord).text).slice(0, 512) }] } : {}) };
        } else {
          const url = new URL(this.upstreamUrl.replace(/\/messages\/?$/, '/models'));
          url.searchParams.set('limit', '100');
          if (afterId) url.searchParams.set('after_id', afterId);
          endpoint = url.toString();
        }
        const timeoutMs = this.models.timeoutMs;
        return this.upstream(account, payload, { endpoint, headers: prepared.headers, signal, method: model ? 'POST' : 'GET',
          timeouts: { connectMs: Math.min(this.timeouts.connectMs, timeoutMs), headerMs: timeoutMs, idleMs: timeoutMs, totalMs: timeoutMs } });
      },
    });
  }

  async accounts() {
    const rows = await this.store.collection("oauthAccounts");
    return rows.filter((account) => {
      return isSupportedClaudeAccount(account) && statusOf(account) === "active" && account.enabled !== false && !account.deleted_at && accountHasCredential(account);
    });
  }

  requestTimeoutFor(account: GatewayRow): number {
    const policy = account.policy as GatewayRecord | undefined;
    const configured = account.request_timeout_seconds ?? policy?.request_timeout_seconds;
    return configured == null ? this.requestTimeoutMs : accountRequestTimeoutSeconds(configured) * 1000;
  }

  leaseExpiresAt(account: GatewayRow) {
    return Date.now() + Math.max(this.requestTimeoutFor(account), 60_000) + 30_000;
  }

  async selectAccount(client: GatewayRecord = {}, excluded: string | readonly string[] | null = null, sessionId = "", model = ""): Promise<AccountSelection> {
    const callerSessionId = sessionId || randomUUID();
    const excludedIds = new Set(excluded == null ? [] : typeof excluded === "string" ? [excluded] : excluded.map(String));
    // Below the near-limit mark accounts are equivalent; above it they are used last.
    const nearLimit = (account: GatewayRow) => Number(accountUsagePressure(account, model) >= NEAR_LIMIT_PERCENT);
    const modelAllowed = (account: GatewayRow) => !this.models.enabled || !model || modelCapabilityState(account, model) !== 'unsupported';
    const modelPriority = (account: GatewayRow) => Number(this.models.enabled && !!model && modelCapabilityState(account, model) === 'available');
    // Store-backed lease acquisition is the cross-container concurrency seam.
    // JsonStore/PostgresStore transact() serializes this read-modify-write so
    // two gateway replicas cannot select the same account past its limit.
    if (typeof this.store.transact === "function") {
      const acquired = await this.store.transact((state) => {
        const { rows, unavailable } = selectionCandidates(state.oauthAccounts || [], client, excludedIds, modelAllowed, model);
        if (!rows.length) return unavailable;
        for (const account of rows) {
          if (client.id) prepareGatewaySessions(account);
          else { account.gateway_leases = liveLeases(account); account.active_concurrency = account.gateway_leases.length; }
        }
        const available = rows.filter((account) => account.active_concurrency! + modelDiscoveryReserved(account) < (account.max_concurrency ? accountConcurrency(account) : this.accountMaxConcurrency)
          && gatewaySessionCapacity(account, client, callerSessionId).available);
        if (!available.length) {
          const blockReason = rows.some(account => modelDiscoveryReserved(account)) ? 'model_probe_in_progress'
            : rows.every(account => !gatewaySessionCapacity(account, client, callerSessionId).available) ? 'session_slots_exhausted' : 'account_concurrency_exhausted';
          return { account: null, reason: 'all_accounts_busy', blockReason, retryAfter: busyRetryAfterSeconds(rows, blockReason) };
        }
        available.sort((a, b) => {
          const capability = modelPriority(b) - modelPriority(a);
          if (capability) return capability;
          const sticky = Number(gatewaySessionCapacity(b, client, callerSessionId).existing) - Number(gatewaySessionCapacity(a, client, callerSessionId).existing);
          if (sticky) return sticky;
          const pressure = nearLimit(a) - nearLimit(b);
          if (pressure) return pressure;
          const concurrency = asInt(a.active_concurrency) - asInt(b.active_concurrency);
          if (concurrency) return concurrency;
          const ta = Date.parse(a.last_used_at || "") || 0; const tb = Date.parse(b.last_used_at || "") || 0;
          return ta - tb || String(a.id).localeCompare(String(b.id));
        });
        const chosen = available[0]!;
        // Expiry recovers capacity if a replica exits without running finally.
        const lease = acquireGatewaySession(chosen, client, callerSessionId, this.leaseExpiresAt(chosen));
        chosen.gateway_leases!.push(lease);
        chosen.active_concurrency = chosen.gateway_leases!.length;
        chosen.peak_concurrency = Math.max(asInt(chosen.peak_concurrency), chosen.active_concurrency);
        chosen.last_probe_at = iso();
        chosen.updated_at = chosen.last_probe_at;
        return { account: structuredClone(chosen), leaseId: lease.id, sessionId: lease.derived_session_id };
      });
      if (acquired?.account) {
        // Keep a process-local mirror for cheap sorting/diagnostics. The
        // persisted lease remains authoritative for release and failover.
        setActive(acquired.account, asInt(acquired.account.active_concurrency));
      }
      return acquired;
    }
    const { rows, unavailable } = selectionCandidates(await this.store.collection('oauthAccounts'), client, excludedIds, modelAllowed, model);
    if (!rows.length) return unavailable;
    const available = rows.filter((account) => getActive(account) + modelDiscoveryReserved(account) < (account.max_concurrency ? accountConcurrency(account) : this.accountMaxConcurrency)
      && gatewaySessionCapacity(account, client, callerSessionId).available);
    if (!available.length) {
      const blockReason = rows.some(account => modelDiscoveryReserved(account)) ? 'model_probe_in_progress'
        : rows.every(account => !gatewaySessionCapacity(account, client, callerSessionId).available) ? 'session_slots_exhausted' : 'account_concurrency_exhausted';
      return { account: null, reason: 'all_accounts_busy', blockReason, retryAfter: busyRetryAfterSeconds(rows, blockReason) };
    }
    available.sort((a, b) => modelPriority(b) - modelPriority(a) || nearLimit(a) - nearLimit(b) || accountSort(a, b));
    const priority = modelPriority(available[0]!), pressure = nearLimit(available[0]!);
    const preferred = available.filter(account => modelPriority(account) === priority && nearLimit(account) === pressure);
    // Stable tie-breaker avoids every process choosing the same account after a restart.
    const min = getActive(preferred[0]);
    const ties = preferred.filter((x) => getActive(x) === min);
    // As in the transactional path, a session's existing account outranks usage pressure.
    const sticky = available.find(account => modelPriority(account) === priority && gatewaySessionCapacity(account, client, callerSessionId).existing);
    const account = sticky || ties[(roundRobin++) % ties.length] || available[0]!;
    setActive(account, getActive(account) + 1);
    if (client.id) {
      try {
        let leaseId: string | undefined, upstreamSession: string | undefined;
        const saved = await this.store.update('oauthAccounts', account.id, old => {
          prepareGatewaySessions(old);
          if (old.active_concurrency! + modelDiscoveryReserved(old) >= (old.max_concurrency ? accountConcurrency(old) : this.accountMaxConcurrency)) throw new Error('all_accounts_busy');
          const lease = acquireGatewaySession(old, client, callerSessionId, this.leaseExpiresAt(old));
          old.gateway_leases!.push(lease); old.active_concurrency = old.gateway_leases!.length;
          leaseId = lease.id; upstreamSession = lease.derived_session_id;
          return old;
        });
        return { account: saved, leaseId, sessionId: upstreamSession };
      } catch (error) {
        setActive(account, Math.max(0, getActive(account) - 1));
        if (['session_slots_full', 'all_accounts_busy'].includes((error as Error).message)) {
          return { account: null, reason: 'all_accounts_busy', blockReason: (error as Error).message === 'session_slots_full' ? 'session_slots_exhausted' : 'account_concurrency_exhausted', retryAfter: Math.ceil(DEFAULT_BUSY_RETRY_AFTER_MS / 1000) };
        }
        throw error;
      }
    }
    return { account };
  }

  private wakeCapacityWaiters() {
    for (const wake of [...this.capacityWaiters]) wake();
  }

  private waitForCapacity(ms: number, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout>;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', finish);
        this.capacityWaiters.delete(finish);
        resolve();
      };
      this.capacityWaiters.add(finish);
      signal?.addEventListener('abort', finish, { once: true });
      timer = setTimeout(finish, Math.max(1, ms));
      timer.unref?.();
      if (signal?.aborted) finish();
    });
  }

  /** Bounded wait in front of account selection. Releases in this process wake
   * waiters immediately; short polling lets multi-replica releases and expired
   * leases be observed too. No lease is acquired while waiting. */
  async selectAccountWithWait(
    client: GatewayRecord = {},
    excluded: string | readonly string[] | null = null,
    sessionId = "",
    model = "",
    { waitMs = this.accountWaitMs, signal }: { waitMs?: number; signal?: AbortSignal } = {},
  ): Promise<AccountSelection> {
    if (signal?.aborted) return { account: null, reason: 'client_cancelled', blockReason: 'client_cancelled', retryAfter: 1 };
    const deadline = Date.now() + Math.max(0, waitMs);
    let selected = await this.selectAccount(client, excluded, sessionId, model);
    let attempt = 0;
    while (!selected.account && selected.blockReason && QUEUEABLE_BLOCK_REASONS.has(selected.blockReason)
      && !signal?.aborted && Date.now() < deadline) {
      const backoff = Math.min(CAPACITY_POLL_MAX_MS, CAPACITY_POLL_MIN_MS * (2 ** Math.min(attempt, 4)));
      const jitter = Math.floor(Math.random() * 50);
      attempt += 1;
      await this.waitForCapacity(Math.max(1, Math.min(backoff + jitter, deadline - Date.now())), signal);
      if (signal?.aborted) break;
      selected = await this.selectAccount(client, excluded, sessionId, model);
    }
    return selected;
  }

  async refreshAccount(account: GatewayRow, { proxyUrl }: {proxyUrl?: string} = {}) {
    const refreshToken = refreshFromAccount(account);
    if (!refreshToken) return null;
    const oauthFlow = account.oauth_flow === "setup_token" || account.credential_kind === "long_lived_access" ? "setup_token" : "login";
    const result = await oauthRefresh(refreshToken, { oauthFlow, proxyUrl, env: this.env }) as GatewayRecord & {ok: boolean; token?: GatewayRecord};
    if (!result?.ok || !result.token?.access_token) return result;
    const token = result.token;
    const patch = {
      access_token_enc: sealSecret(token.access_token),
      ...(token.refresh_token ? { refresh_token_enc: sealSecret(token.refresh_token) } : {}),
      token_expires_at: token.expires_in ? new Date(Date.now() + Number(token.expires_in) * 1000).toISOString() : account.token_expires_at || null,
      last_refreshed_at: iso(),
      error_code: null,
      error_message: null,
      import_status: "active",
    };
    const updated = await this.store.update("oauthAccounts", account.id, (old) => withTimestamps({ ...old, ...patch }, { create: false }));
    Object.assign(account, updated);
    return { ok: true, account: updated };
  }

  async tokenFor(account: GatewayRow, { proxyUrl }: {proxyUrl?: string} = {}) {
    let token = tokenFromAccount(account);
    const expiry = expiresAt(account);
    if (!token || (expiry !== null && expiry <= Date.now() + 30_000)) {
      const refreshed = await this.refreshAccount(account, { proxyUrl });
      if (refreshed?.ok) token = tokenFromAccount(account);
      else token = null;
    }
    return token;
  }

  async accountProxy(account: GatewayRow) {
    const mode = String(account?.outbound_proxy_mode || (account?.outbound_proxy_id ? "manual" : "direct")).toLowerCase();
    if (mode === "direct") return { ok: true, proxyUrl: undefined };
    if (!account?.outbound_proxy_id) {
      return mode === "manual"
        ? { ok: false, error: "account_proxy_unavailable" }
        : { ok: true, proxyUrl: undefined };
    }
    const proxies = await this.store.collection("outboundProxies");
    const proxy = proxies.find((row) => row.id === account.outbound_proxy_id && !row.deleted_at && row.status === "active");
    if (!proxy) return { ok: false, error: "account_proxy_unavailable" };
    try { return { ok: true, proxyUrl: proxyConnectionUrl(proxy) }; }
    catch { return { ok: false, error: "account_proxy_unavailable" }; }
  }

  async tlsProfileFor(account: GatewayRow): Promise<GatewayTlsProfile | null> {
    let profileId = null;
    const templateId = account?.cc_template_id || account?.disguise_template_id || null;
    if (templateId) {
      const templates = await this.store.collection("disguiseTemplates");
      profileId = templates.find(row => String(row.id) === String(templateId))?.tls_profile_id || null;
    }
    const profiles = await this.store.collection("tlsProfiles");
    const profile = profiles.find(row => profileId && String(row.id) === String(profileId))
      || profiles.find(row => row.is_default === true)
      || profiles[0];
    if (!profile) return null;
    return {
      id: profile.id || null,
      cipher_suites: Array.isArray(profile.cipher_suites) ? profile.cipher_suites : [],
      extensions: Array.isArray(profile.extensions) ? profile.extensions : [],
      curves: Array.isArray(profile.curves) ? profile.curves : [],
      point_formats: Array.isArray(profile.point_formats) ? profile.point_formats : [],
      signature_algorithms: Array.isArray(profile.signature_algorithms) ? profile.signature_algorithms : [],
      alpn_protocols: Array.isArray(profile.alpn_protocols) ? profile.alpn_protocols : ["http/1.1"],
      supported_versions: Array.isArray(profile.supported_versions) ? profile.supported_versions : [],
      key_share_groups: Array.isArray(profile.key_share_groups) ? profile.key_share_groups : [],
      psk_modes: Array.isArray(profile.psk_modes) ? profile.psk_modes : [],
    };
  }

  async upstream(account: GatewayRow, payload: GatewayRecord, { signal, forceRefresh = false, endpoint = this.upstreamUrl, headers: requestHeaders = {}, onDispatch, method = 'POST', timeouts = this.timeouts }: UpstreamOptions = {}): Promise<UpstreamResult> {
    const selectedProxy = await this.accountProxy(account);
    if (!selectedProxy.ok) return { response: null, error: selectedProxy.error, status: 502 };
    const proxyUrl = selectedProxy.proxyUrl;
    if (proxyUrl && String(this.env.CLAUDE_UPSTREAM_TRANSPORT || "curl").toLowerCase() === "fetch") return { response: null, error: "fetch_transport_proxy_unsupported", status: 409 };
    const needsUtls = String(this.env.CLAUDE_UPSTREAM_TRANSPORT || "curl").trim().toLowerCase() === "utls";
    const tlsProfile = needsUtls ? await this.tlsProfileFor(account) : null;
    if (needsUtls && !tlsProfile) return { response: null, error: "tls_profile_not_configured", status: 503 };
    if (forceRefresh) await this.refreshAccount(account, { proxyUrl }).catch(() => undefined);
    const token = await this.tokenFor(account, { proxyUrl });
    if (!token) return { response: null, error: "account_token_unavailable", status: 401 };
    const headers: Record<string, string> = {
      accept: "application/json",
      "content-type": "application/json",
      ...accountUpstreamHeaders(requestHeaders),
      authorization: `Bearer ${token}`,
      ...(payload?.stream ? { "accept-encoding": "identity" } : {}),
    };
    if (!headers["anthropic-version"]) headers["anthropic-version"] = this.anthropicVersion;
    if (this.oauthBeta) {
      headers["anthropic-beta"] = headers["anthropic-beta"] ? `${headers["anthropic-beta"]}, ${this.oauthBeta}` : this.oauthBeta;
    }
    onDispatch?.(headers, payload, endpoint);
    const controller = new AbortController();
    const onAbort = () => controller.abort(signal?.reason);
    signal?.addEventListener?.("abort", onAbort, { once: true });
    if (signal?.aborted) onAbort();
    try {
      const isDockerRuntime = method === "POST" && String(account?.inference_backend || "native").trim().toLowerCase() === "docker";
      // Generation probes use the account's actual inference runtime. Model
      // catalogue GETs run in Gateway with the same bound proxy/TLS profile;
      // the existing worker protocol remains limited to inference POSTs.
      const fetcher: GatewayFetch = isDockerRuntime
        ? (_url, options) => proxyAccountInference({ accountId: account.id, endpoint, payload, headers, signal: options.signal || undefined, timeouts, proxyUrl, ...(tlsProfile ? { tlsProfile } : {}), env: this.env, fetchImpl: this.runtimeFetch })
        : this.fetch;
      const response = await fetchWithTimeouts(fetcher, endpoint, { method, headers, ...(method === 'POST' ? { body: JSON.stringify(payload) } : {}), signal: controller.signal, redirect: "manual", ...(proxyUrl ? { proxyUrl } : {}), ...(tlsProfile ? { tlsProfile } : {}) }, timeouts);
      return { response, cleanup: () => { signal?.removeEventListener?.("abort", onAbort); controller.abort(upstreamError('client_cancelled')); } };
    } catch (caught) {
      const cause = failure(inferenceFailure(caught, controller.signal));
      signal?.removeEventListener?.("abort", onAbort);
      if (cause?.code === "account_runtime_unavailable") return { response: null, error: cause.code, status: 503 };
      if (cause?.code === 'client_cancelled') return { response: null, error: cause.code, status: 499, cancelled: true };
      if (cause?.status === 504 || cause?.code === 'upstream_aborted') return { response: null, error: cause.code, status: cause.status };
      return { response: null, error: "upstream_request_failed", status: 502 };
    }
  }

  async updateAccountMetrics(account: GatewayRow, usage: GatewayUsage, { statusCode, error = null, diagnostics = null, latencyMs, concurrent = null }: MetricOptions = {}) {
    const now = iso();
    try {
      await this.store.update("oauthAccounts", account.id, (old) => {
        const previous = old.usage && typeof old.usage === "object" ? old.usage : {};
        const total = {
          requests: asInt(previous.requests) + 1,
          input_tokens: asInt(previous.input_tokens) + asInt(usage.input_tokens),
          output_tokens: asInt(previous.output_tokens) + asInt(usage.output_tokens),
          cache_creation_input_tokens: asInt(previous.cache_creation_input_tokens) + asInt(usage.cache_creation_input_tokens),
          cache_read_input_tokens: asInt(previous.cache_read_input_tokens) + asInt(usage.cache_read_input_tokens),
          last_status_code: statusCode ?? null,
          last_latency_ms: latencyMs ?? null,
          last_error: error || null,
          last_used_at: now,
        };
        const previousError = String(old.error_message || old.last_error || "");
        const clearStaleGatewayError = !error && statusCode !== undefined && statusCode >= 200 && statusCode < 400
          && (old.error_code === "upstream_error" || /^(?:aborted|client_disconnected|client_cancelled)$/i.test(previousError));
        const usageWindows = old.usage_windows && typeof old.usage_windows === "object" ? old.usage_windows : {};
        const day = now.slice(0, 10);
        const window = usageWindows[day] && typeof usageWindows[day] === "object" ? usageWindows[day] : {};
        usageWindows[day] = { ...window, requests: asInt(window.requests) + 1, ...Object.fromEntries(["input_tokens", "output_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"].map((key) => [key, asInt(window[key]) + asInt(usage[key])])) };
        // active_concurrency is released separately in finally; preserving the
        // persisted value here avoids racing a second request's lease.
        return withTimestamps({ ...old, usage: total, usage_windows: usageWindows, last_used_at: now, last_probe_at: now, ...(error ? { error_code: old.error_code === "oauth_token_revoked" && statusOf(old) !== "active" ? old.error_code : "upstream_error", error_message: String(error).slice(0, 500), error_diagnostics: diagnostics, upstream_error_message: diagnostics?.message ?? null } : clearStaleGatewayError ? { error_code: null, error_message: null, error_diagnostics: null, upstream_error_message: null, ...(old.last_error === previousError ? { last_error: null } : {}) } : {}) }, { create: false });
      });
    } catch { /* metrics cannot turn a successful upstream response into failure */ }
  }

  async releaseAccount(account: GatewayRow, leaseId?: string) {
    setActive(account, Math.max(0, getActive(account) - 1));
    try {
      if (typeof this.store.update !== "function" || !account?.id) return;
      try {
        const saved = await this.store.update("oauthAccounts", account.id, (old) => {
          if (leaseId) releaseGatewaySession(old, leaseId);
          else old.active_concurrency = Math.max(0, asInt(old.active_concurrency) - 1);
          return withTimestamps(old, { create: false });
        });
        if (leaseId) setActive(account, asInt(saved.active_concurrency));
      } catch { /* account may have been removed while request was in flight */ }
    } finally {
      this.wakeCapacityWaiters();
    }
  }

  async renewAccountLease(account: GatewayRow, leaseId: string) {
    await this.store.update('oauthAccounts', account.id, current => {
      const lease = current.gateway_leases?.find(row => row.id === leaseId && Number(row.expires_at) > Date.now());
      if (!lease) throw Object.assign(new Error('account_lease_lost'), { code: 'account_lease_lost', status: 503 });
      lease.expires_at = this.leaseExpiresAt(account);
      return current;
    });
  }

  /**
   * Disable an account whose OAuth access token the upstream reported as
   * revoked. Only the credential that was actually sent is blamed: if the
   * stored access token changed meanwhile (refresh / re-authorization), the
   * account is left alone. Returns true when this call disabled it.
   */
  async disableRevokedAccount(account: GatewayRow, { usedAccessTokenEnc, upstreamRequestId = null, message = "" }: { usedAccessTokenEnc: unknown; upstreamRequestId?: string | null; message?: string }) {
    if (!account?.id || typeof this.store.update !== "function") return false;
    const at = iso();
    let disabled = false;
    try {
      await this.store.update("oauthAccounts", account.id, (old) => {
        disabled = false;
        if (old.deleted_at || statusOf(old) !== "active") return old;
        if (usedAccessTokenEnc && old.access_token_enc !== usedAccessTokenEnc) return old;
        disabled = true;
        return withTimestamps({ ...old, status: "disabled", error_code: "oauth_token_revoked", error_message: String(message || "OAuth access token has been revoked").slice(0, 500), auto_disabled_reason: "oauth_token_revoked", auto_disabled_at: at }, { create: false });
      });
    } catch { return false; /* account removed while in flight */ }
    if (!disabled) return false;
    account.status = "disabled";
    console.warn(JSON.stringify({ level: "warn", event: "account_auto_disabled", reason: "oauth_token_revoked", account_id: account.id, upstream_request_id: upstreamRequestId, at }));
    if (typeof this.store.insert === "function") {
      try {
        await this.store.insert("auditLogs", { id: randomUUID(), actor_user_id: null, action: "auto_disable_oauth_account", resource: "oauthAccounts", resource_id: account.id, details: { reason: "oauth_token_revoked", upstream_status: 401, upstream_request_id: upstreamRequestId }, created_at: at, updated_at: at });
      } catch { /* audit is best effort */ }
    }
    return true;
  }

  async markAccountCooldown(account: GatewayRow, headers: Headers) {
    const mark = rateLimitCooldown(headers, Date.now(), Number(account.cooldown_seconds ?? (account.policy as GatewayRecord | undefined)?.cooldown_seconds ?? 60));
    if (!mark) return null;
    try { await this.store.update("oauthAccounts", account.id, (old) => withTimestamps(withCooldown(old, mark) as GatewayRow, { create: false })); }
    catch { /* scheduling hint only; the 429 is still returned or failed over */ }
    return mark;
  }

  async logRequest(input: GatewayRecord) {
    if (!this.backend?.appendRequest) return;
    try { await this.backend.appendRequest(input); } catch { /* best effort */ }
  }

  async logRequestIfEnabled(category: string, input: GatewayRecord) {
    const categories = await readRequestLogCategories(this.store);
    const capture = input.detail_capture as GatewayRecord | undefined;
    const omitSuccess = capture?.mode === 'errors_only_no_success' && input.status === 'success' && Number(input.status_code) < 400 && input.stream_terminal_state !== 'incomplete';
    if (categoryEnabled(categories, category) && !omitSuccess) return this.logRequest(input);
    if (category !== "message" || input.blocked === true || !input.account_id || !this.backend?.appendUsage) return;
    try { await this.backend.appendUsage(input); } catch { /* best effort */ }
  }

  async inboundModeration(payload: GatewayRecord, traceId: string, client: GatewayRow, model: string): Promise<GatewayRecord & {blocked?: boolean; status?: number; code?: string; error?: string}> {
    let config: unknown = {};
    try {
      const rows = await this.store.collection("settings");
      config = rows.find((row) => row?.key === "inbound_moderation_config")?.value || {};
    } catch {
      config = {};
    }
    const normalized = normalizeInboundModeration(config);
    if (!normalized.enabled) return { ok: true, skipped: true, decision: "allow", flagged: false, matched_categories: [] };
    const categories = await readRequestLogCategories(this.store);
    // The shipped console describes this switch as controlling both the
    // moderation upstream call and its dedicated result log.  A disabled
    // switch therefore bypasses the provider entirely rather than silently
    // enforcing a policy that the operator turned off.
    if (!categoryEnabled(categories, "moderation")) return { ok: true, skipped: true, disabled: true, decision: "allow", flagged: false, matched_categories: [] };
    return runInboundModeration({
      store: this.store as ModerationStore,
      config: normalized,
      payload,
      traceId,
      client,
      model,
      timeoutMs: numberEnv("INBOUND_MODERATION_TIMEOUT_MS", 5000, { max: 60_000 }),
      recordLogs: true,
    });
  }

  async settleBilling(input: GatewaySettlement): Promise<{official_usd?: number; spend_usd: number; billing_multiplier: number; billing_failure: boolean} & Partial<BillingModeEvidence>> {
    try {
      return await settleRequestBilling({ store: this.store as BillingRepository, ...input });
    } catch {
      return { spend_usd: 0, billing_multiplier: 1, billing_failure: true };
    }
  }

  /**
   * Resolve the same concrete template binding that account creation saved.
   * `canonicalCcMessages` is the original client's switch that requires a
   * bound CC template; absence is a request-time 503 rather than a silent
   * passthrough. Accounts captured without options retain the legacy
   * passthrough behavior unless they explicitly have a template binding.
   */
  async prepareRequest(account: GatewayRow, payload: GatewayRecord, inboundHeaders: GatewayRecord, countTokens: boolean): Promise<RewriteResult> {
    const hasOptions = account?.options && typeof account.options === "object" && !Array.isArray(account.options);
    const options = hasOptions ? normalizeAccountOptions(account.options) : normalizeAccountOptions(DEFAULT_ACCOUNT_OPTIONS);
    const templateId = account?.cc_template_id || account?.disguise_template_id || null;
    let template = null;
    if (templateId) {
      const templates = await this.store.collection("disguiseTemplates");
      template = (templates || []).find((row) => String(row.id) === String(templateId)) ?? null;
    }
    if (options.canonicalCcMessages && (hasOptions || template)) {
      if (!template) {
        const error = new Error("A bound CC disguise template is required") as GatewayError;
        error.status = 503;
        error.code = "cc_template_required";
        throw error;
      }
    }
    if (!template || (hasOptions && !options.canonicalCcMessages)) {
      const body = structuredClone(payload);
      assertCallerSystem(body);
      if (!hasCallerSystem(body)) body.system = gatewayFallbackSystem(template, account, body, options);
      const strict = options.validate.strictContract === true;
      if (!strict) {
        relocateMisplacedRequestFields(body, body);
        normalizeThinkingToolChoice(body);
      }
      reconcileToolReferences(body);
      normalizeRequestProtocol(body, { keepEmptySystem: strict });
      if (!strict) normalizeModelParameters(body);
      const headers: Record<string, string> = {};
      applyHeaderOverrides(headers, options, inboundHeaders, false, null);
      const version = headerValue(inboundHeaders, "anthropic-version");
      if (strict && typeof version === "string" && version.trim()) headers["anthropic-version"] = version.trim();
      withCallerFeatureBetas(headers, body, inboundHeaders, options.clean.blockedAnthropicBetaFlags);
      return { payload: body, headers, toolMapping: new Map(), restoreKeys: false, mode: "passthrough", rewritten: false };
    }
    return rewriteClaudeRequest({ payload, account, template, inboundHeaders, options, countTokens });
  }

  /** Exact input size of an outbound body via upstream count_tokens on the
   * selected account, or null when the count is unavailable. */
  async countInputTokens(account: GatewayRow, payload: GatewayRecord, headers: Record<string, string>, signal: AbortSignal, timeouts: UpstreamTimeouts): Promise<number | null> {
    const endpoint = this.upstreamUrl.replace(/\/messages\/?$/, "/messages/count_tokens");
    const result = await this.upstream(account, countTokensBody(payload), { signal, timeouts, endpoint, headers });
    try {
      if (!result.response?.ok) { await cancelResponse(result.response); return null; }
      const value = Number(parseUpstreamBody(await result.response.text())?.input_tokens);
      return Number.isFinite(value) && value > 0 ? value : null;
    } catch { return null; }
    finally { result.cleanup?.(); }
  }

  /** Long-context guard (Claude 4.x only): measures the final outbound body
   * via upstream count_tokens. Built-in 'auto' flow: rejects the first
   * AUTO_REJECT_BEFORE_TRUNCATE (2) consecutive oversized requests for a
   * conversation with Anthropic's prompt-too-long 400 so clients can compact,
   * then automatically falls back to deterministic truncation on the 3rd+
   * oversized request. See context-guard.ts. */
  async guardContext(account: GatewayRow, payload: GatewayRecord, headers: Record<string, string>, signal: AbortSignal, timeouts: UpstreamTimeouts, conversationKey = ''): Promise<ContextGuardOutcome> {
    const options = normalizeAccountOptions(account?.options).contextGuard;
    if (!options.enabled || !contextGuardApplies(payload.model)) return { kind: 'pass' };
    const tracker = (this.contextRejects ??= new ContextRejectTracker());
    const quick = quickEstimateTokens(payload);
    if (quick < options.limitTokens * 0.75) {
      if (conversationKey) tracker.clear(conversationKey);
      return { kind: 'pass' };
    }
    const counted = await this.countInputTokens(account, payload, headers, signal, timeouts);
    const priorRejects = conversationKey ? tracker.count(conversationKey) : 0;
    if (priorRejects < AUTO_REJECT_BEFORE_TRUNCATE) {
      // Only reject on an exact count so English/JSON payloads are never
      // false-rejected when count_tokens is unavailable (or needs a 401 refresh);
      // any genuinely oversized request that slips through is caught by the
      // upstream 429 long-context fallback (which also increments the counter).
      if (counted === null) return { kind: 'pass' };
      if (counted <= options.limitTokens) {
        if (conversationKey) tracker.clear(conversationKey);
        return { kind: 'pass' };
      }
      const rejectCount = conversationKey ? tracker.record(conversationKey) : undefined;
      return { kind: 'reject', tokens: counted, limit: options.limitTokens, exact: true, mode: options.mode, ...(rejectCount ? { rejectCount } : {}) };
    }
    const estimate = Math.max(1, estimateTokens(payload));
    // Without an exact count, bytes/3 calibrates the structured estimate
    // (it stays conservative for CJK text, where one character is ~3 bytes).
    const exact = counted ?? quick;
    if (exact <= options.limitTokens) {
      if (conversationKey) tracker.clear(conversationKey);
      return { kind: 'pass' };
    }
    let ratio = Math.min(3, Math.max(0.3, exact / estimate));
    if (fixedTokens(payload) * ratio >= options.limitTokens) return { kind: 'reject', tokens: exact, limit: options.limitTokens, exact: counted !== null, mode: options.mode };
    let trimmed = truncateContext(payload, { targetTokens: options.targetTokens, ratio });
    if (!trimmed.changed) return { kind: 'reject', tokens: exact, limit: options.limitTokens, exact: counted !== null, mode: options.mode };
    let after = counted === null ? trimmed.estimatedTokens : await this.countInputTokens(account, trimmed.payload, headers, signal, timeouts) ?? trimmed.estimatedTokens;
    if (after > options.limitTokens) {
      // The estimate drifted for this content: recalibrate once from the
      // original body with a 5% margin.
      ratio = Math.min(3, Math.max(0.3, after / Math.max(1, estimateTokens(trimmed.payload))));
      trimmed = truncateContext(payload, { targetTokens: Math.floor(options.targetTokens * 0.95), ratio });
      after = await this.countInputTokens(account, trimmed.payload, headers, signal, timeouts) ?? trimmed.estimatedTokens;
      if (after > options.limitTokens) return { kind: 'reject', tokens: exact, limit: options.limitTokens, exact: counted !== null, mode: options.mode };
    }
    if (conversationKey) tracker.touch(conversationKey);
    return { kind: 'truncated', payload: trimmed.payload, original: exact, truncated: after, steps: trimmed.steps, exact: counted !== null, mode: options.mode, ...(priorRejects ? { afterRejects: priorRejects } : {}) };
  }

  /** The body was never parsed, so only its size is recorded. Logging it as a
   * gateway block keeps it visible in the request log without reaching an account. */
  async rejectOversizedBody(req: GatewayRequest, res: GatewayResponse, client: GatewayRow, clientIp: string, countTokens: boolean, { receivedBytes = 0, limitBytes = MESSAGES_BODY_LIMIT_BYTES }: { receivedBytes?: number; limitBytes?: number }) {
    const traceId = randomUUID();
    const message = `Request body exceeds the gateway limit of ${limitBytes} bytes (received at least ${receivedBytes} bytes). Remove older images or attachments, or compact the conversation.`;
    const responseBody = { type: "error", error: { type: "request_too_large", message }, block_source: "gw", block_reason: "request_too_large", request_id: traceId };
    const category = countTokens ? "derived" : "message";
    const detailCapture = await createRequestDetailCapture(this.store, req, { omitted: "request body exceeded the gateway limit", received_bytes: receivedBytes, limit_bytes: limitBytes }, traceId, category);
    detailCapture.gatewayResponse(responseBody, { "x-request-id": traceId });
    const input = { trace_id: traceId, user_id: client.owner_user_id || null, client_id: client.id, client_ip: normalizeIp(clientIp) || null, request_model: null, status: "blocked", status_code: 413, latency_ms: 0, streaming: false, blocked: true, block_source: "gw", block_reason: "request_too_large", error_message: message };
    await this.logRequestIfEnabled(category, { ...detailCapture.snapshot(input), ...input });
    return sendJson(res, 413, responseBody, { "x-request-id": traceId });
  }

  async handle(req: GatewayRequest, res: GatewayResponse, { countTokens = false, clientIp = "" } = {}) {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-methods": "POST,OPTIONS", "access-control-allow-headers": "authorization,content-type,x-api-key,anthropic-version,anthropic-beta,x-request-id", "access-control-max-age": "600" }); return res.end(); }
    if (req.method !== "POST") return sendError(res, 405, "method_not_allowed", "Only POST /v1/messages is supported", { allow: "POST" });
    const client = await authClient(req, this.backend);
    if (!client) return sendError(res, 401, "authentication_error", "A valid Claude client token is required");
    if (this.licenseAccess) {
      let access;
      try { access = await this.licenseAccess(); }
      catch (cause) { logLicenseAccessCheckFailed("gateway.messages", cause); access = { allowed: false, reason: "license_revocation_unavailable", blocked: true }; }
      if (access?.allowed !== true) {
        const reason = String(access?.reason || "license_invalid");
        return sendJson(res, 402, { type: "error", error: { type: "license_error", message: reason }, code: reason });
      }
      if (access.limit_exceeded === true) return sendJson(res, 402, { type: "error", error: { type: "license_error", message: "license_limit_exceeded" }, code: "license_limit_exceeded" });
    }
    let payload: GatewayBody;
    try {
      const raw = await readBody(req);
      payload = raw ? JSON.parse(raw) : null;
    } catch (caught) {
      const cause = failure(caught);
      if (cause.status === 413) return this.rejectOversizedBody(req, res, client, clientIp, countTokens, caught as { receivedBytes?: number; limitBytes?: number });
      return sendError(res, cause.status || 400, cause.code || "invalid_request_error", "Request body must be valid JSON");
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return sendError(res, 400, "invalid_request_error", "Request body must be an object");
    const started = Date.now();
    const traceId = randomUUID();
    const detailCapture = await createRequestDetailCapture(this.store, req, payload, traceId, countTokens ? 'derived' : 'message');
    let streamObservation: ReturnType<typeof streamObserver> | null = null;
    const recordRequest = async (category: string, input: GatewayRecord, gatewayReply?: { body: GatewayRecord; headers?: GatewayRecord }) => {
      if (gatewayReply) detailCapture.gatewayResponse(gatewayReply.body, gatewayReply.headers);
      return this.logRequestIfEnabled(category, { ...detailCapture.snapshot(input, streamObservation), ...input });
    };
    const callerSuppliedMaxTokens = Object.hasOwn(payload, "max_tokens");
    relocateMisplacedRequestFields(payload, payload);
    delete payload.safeguards;
    if (countTokens && !callerSuppliedMaxTokens) delete payload.max_tokens;
    if (typeof payload.model !== "string" || !/^claude-[A-Za-z0-9._:-]{1,150}$/.test(payload.model)) return sendError(res, 400, "invalid_request_error", "A Claude model is required");
    if (!this.models.enabled && !isPublicClaudeModel(payload.model, this.env)) return sendError(res, 400, "invalid_request_error", "Requested model is not available");
    if (!Array.isArray(payload.messages) || !payload.messages.length) return sendError(res, 400, "invalid_request_error", "messages are required");
    if (countTokens) {
      if (payload.stream !== undefined || payload.max_tokens !== undefined) return sendError(res, 400, "invalid_request_error", "count_tokens does not accept stream or max_tokens");
    } else {
      if (!Number.isSafeInteger(payload.max_tokens) || payload.max_tokens! < 1) return sendError(res, 400, "invalid_request_error", "a positive integer max_tokens is required");
      if (payload.stream !== undefined && typeof payload.stream !== "boolean") return sendError(res, 400, "invalid_request_error", "stream must be a boolean");
      if (payload.service_tier === 'batch' || payload.speed === 'batch') return sendError(res, 400, 'invalid_request_error', 'Batch requires asynchronous Message Batches execution; this synchronous Messages endpoint does not support Batch');
    }
    const sourceIp = normalizeIp(clientIp);
    const allowlistMode = String(client.ip_allowlist_mode || "off").toLowerCase();
    const allowedIps = Array.isArray(client.allowed_ips) ? client.allowed_ips : [];
    const ipAllowed = sourceIp ? ipMatchesAllowlist(sourceIp, allowedIps) : false;
    const blockedByAllowlist = allowlistMode === "enforce" && !ipAllowed;
    const wouldBlockByAllowlist = allowlistMode === "monitor" && !ipAllowed;
    const logBase = {
      trace_id: traceId,
      user_id: client.owner_user_id || null,
      client_id: client.id,
      client_ip: sourceIp || null,
      blocked: false,
      ip_allowlist_would_block: wouldBlockByAllowlist,
    };
    const systemIssue = callerSystemIssue(payload);
    const protocolIssue = systemIssue ? { code: 'invalid_system', path: 'system', message: systemIssue } : requestProtocolIssue(payload);
    if (protocolIssue) {
      const responseBody = { type: 'error', error: { type: 'invalid_request_error', message: protocolIssue.message }, code: protocolIssue.code, param: protocolIssue.path, block_source: 'client', block_reason: protocolIssue.code, request_id: traceId };
      await recordRequest(countTokens ? 'derived' : 'message', { ...logBase, request_model: payload.model, status: 'blocked', status_code: 400, latency_ms: Date.now() - started, streaming: Boolean(payload.stream), blocked: true, block_source: 'client', block_reason: protocolIssue.code, error_message: protocolIssue.message }, { body: responseBody, headers: { 'x-request-id': traceId } });
      return sendJson(res, 400, responseBody, { 'x-request-id': traceId });
    }
    if (blockedByAllowlist) {
      const responseBody = { type: 'error', error: { type: 'permission_error', message: 'Request source IP is not allowed' }, request_id: traceId, block_reason: 'ip_not_allowed', block_source: 'gw' };
      await recordRequest(countTokens ? "derived" : "message", {
        ...logBase,
        request_model: payload.model,
        status: "blocked",
        status_code: 403,
        latency_ms: Date.now() - started,
        streaming: Boolean(payload.stream),
        blocked: true,
        block_reason: "ip_not_allowed",
        block_source: "gw",
        error_message: "Request source IP is not allowed",
      }, { body: responseBody });
      return sendJson(res, 403, responseBody);
    }
    if (this.models.enabled && !countTokens && !await this.models.pricingReady(payload.model)) return sendError(res, 503, 'model_pricing_unconfigured', 'This model requires an effective price configuration before inference', { request_id: traceId });
    // Enter-request moderation is executed before account selection, matching
    // the console description and ensuring a blocked request never consumes an
    // OAuth lease or reaches Anthropic.
    if (!countTokens) {
      const moderation = await this.inboundModeration(payload, traceId, client, payload.model);
      if (moderation?.blocked) {
        const responseBody = { type: 'error', error: { type: moderation.code === 'moderation_unavailable' ? 'api_error' : 'permission_error', message: moderation.error || 'Request blocked by moderation policy' }, request_id: traceId, block_reason: moderation.code || 'content_moderation_blocked', block_source: 'gw' };
        await recordRequest("message", {
          ...logBase,
          request_model: payload.model,
          status: "blocked",
          status_code: moderation.status || 503,
          latency_ms: Date.now() - started,
          streaming: Boolean(payload.stream),
          blocked: true,
          block_reason: moderation.code || "content_moderation_blocked",
          block_source: "gw",
          error_message: moderation.error || "Request blocked by moderation policy",
        }, { body: responseBody });
        return sendJson(res, moderation.status || 503, responseBody);
      }
    }
    const requestSession = requestSessionId(payload, req.headers);
    const guardKey = countTokens ? '' : conversationGuardKey(String(client.id || ''), payload, req.headers);
    let selected: AccountSelection;
    const selectionAbort = new AbortController();
    const abortSelection = () => selectionAbort.abort();
    const abortSelectionOnClose = () => { if (!res.writableEnded) selectionAbort.abort(); };
    req.once('aborted', abortSelection);
    res.once('close', abortSelectionOnClose);
    if (req.aborted || res.destroyed) selectionAbort.abort();
    try { selected = await this.selectAccountWithWait(client, null, requestSession, payload.model, { signal: selectionAbort.signal }); }
    catch (caught) {
      const cause = failure(caught);
      if (cause.code !== 'database_pool_timeout') throw caught;
      const message = 'PostgreSQL connection pool is busy; retry after pending database operations complete';
      const responseBody = { type: 'error', error: { type: 'api_error', message }, code: cause.code, block_source: 'gw', block_reason: cause.code, request_id: traceId };
      await recordRequest(countTokens ? 'derived' : 'message', { ...logBase, request_model: payload.model, status: 'blocked', status_code: 503, latency_ms: Date.now() - started, streaming: Boolean(payload.stream), blocked: true, block_source: 'gw', block_reason: cause.code, error_message: message }, { body: responseBody, headers: { 'retry-after': '1', 'x-request-id': traceId } }).catch(() => {});
      return sendJson(res, 503, responseBody, { 'retry-after': '1', 'x-request-id': traceId });
    } finally {
      req.off('aborted', abortSelection);
      res.off('close', abortSelectionOnClose);
    }
    if (selectionAbort.signal.aborted && !res.writableEnded) {
      if (selected.account) await this.releaseAccount(selected.account, selected.leaseId).catch(() => {});
      await recordRequest(countTokens ? 'derived' : 'message', {
        ...logBase, request_model: payload.model, status: 'cancelled', status_code: 499,
        latency_ms: Date.now() - started, streaming: Boolean(payload.stream), blocked: false,
        block_source: 'client', block_reason: null,
        error_message: 'Client disconnected while waiting for account capacity',
      }).catch(() => {});
      try { res.destroy(); } catch { /* connection is already closed */ }
      return;
    }
    if (!selected.account) {
      const blockReason = selected.blockReason || selected.reason || 'no_active_account';
      const message = SELECTION_MESSAGES[blockReason] || 'All eligible Claude accounts are currently unavailable. Check account scheduling status.';
      const retryAfter = String(selected.retryAfter || 5);
      const responseBody = { type: 'error', error: { type: 'overloaded_error', message }, code: blockReason, block_source: 'gw', block_reason: blockReason, 'retry-after': retryAfter, request_id: traceId };
      await recordRequest(countTokens ? "derived" : "message", {
        ...logBase, request_model: payload.model, status: "blocked", status_code: 503,
        latency_ms: Date.now() - started, streaming: Boolean(payload.stream), blocked: true,
        block_source: 'gw', block_reason: blockReason, error_message: message,
      }, { body: responseBody, headers: { 'retry-after': retryAfter, 'x-request-id': traceId } });
      return sendJson(res, 503, responseBody, { 'retry-after': retryAfter, 'x-request-id': traceId });
    }
    let account = selected.account;
    const requestTimeoutMs = this.requestTimeoutFor(account);
    const requestTimeouts = { ...this.timeouts, totalMs: requestTimeoutMs };
    const requestAbort = inferenceAbort(req, res, requestTimeoutMs);
    const controller = requestAbort;
    const release = () => this.releaseAccount(account, selected.leaseId);
    let released = false;
    let releasePromise = Promise.resolve();
    let renewal: Promise<void> | undefined;
    let switchingAccount = false;
    const heartbeat = setInterval(() => {
      if (released || switchingAccount || renewal || controller.signal.aborted || !selected.leaseId) return;
      renewal = this.renewAccountLease(account, selected.leaseId).catch(cause => { controller.abort(inferenceFailure(cause)); }).finally(() => { renewal = undefined; });
    }, 30_000);
    heartbeat.unref();
    const done = () => { if (!released) { released = true; clearInterval(heartbeat); releasePromise = (async () => { await renewal; await release(); })(); } return releasePromise; };
    const switchAccount = async (replacement: AccountSelection & { account: GatewayRow }) => {
      switchingAccount = true;
      try { await renewal; await release(); account = replacement.account; selected = replacement; }
      finally { switchingAccount = false; }
    };
    let result: UpstreamResult | undefined;
    let completedLatencyMs: number | null = null;
    let attempt = 0;
    let outbound: Omit<RewriteResult, "rewritten"> = { payload, headers: {}, toolMapping: new Map(), restoreKeys: false, mode: "passthrough" };
    let withoutThinking = false;
    // Every account that already failed this request; failover never returns to one.
    const tried = new Set<string>();
    let guardHeaders: Record<string, string> = {};
    let longContextRejected = false;
    const responseHeaders = (headers: Headers) => {
      const base = clientInferenceResponseHeaders(headers, traceId) as Record<string, string>;
      const extra = Object.keys(guardHeaders);
      if (!extra.length) return base;
      // Browser callers must be able to read the truncation marker too.
      const expose = base['access-control-expose-headers'];
      return { ...base, ...guardHeaders, ...(expose ? { 'access-control-expose-headers': [expose, ...extra].join(', ') } : {}) };
    };
    try {
      for (;;) {
        const sessionId = selected.sessionId || requestSession;
        outbound = await this.prepareRequest(account, withSessionIdentity(withoutThinking ? stripThinkingHistory(payload) : payload, sessionId), { ...req.headers, "x-claude-code-session-id": sessionId }, countTokens);
        // A captured template must not replace the scheduler's real identity
        // with a fixed placeholder or a fresh ID on every request.
        outbound.headers['x-claude-code-session-id'] = sessionId;
        detailCapture.select(account, client.group_id, sessionId, outbound.mode, outbound.mode !== 'passthrough');
        guardHeaders = {}; delete (logBase as GatewayRecord).context_truncation;
        if (!countTokens) {
          const guard = await this.guardContext(account, outbound.payload, outbound.headers, controller.signal, requestTimeouts, guardKey);
          if (guard.kind === 'reject') {
            completedLatencyMs = Date.now() - started;
            await done();
            const message = promptTooLongMessage(guard.tokens, guard.limit);
            const responseBody = { type: 'error', error: { type: 'invalid_request_error', message }, block_source: 'gw', block_reason: 'context_too_long', request_id: traceId };
            await recordRequest('message', { ...logBase, request_model: payload.model, status: 'blocked', status_code: 400, latency_ms: completedLatencyMs, streaming: Boolean(payload.stream), blocked: true, block_source: 'gw', block_reason: 'context_too_long', error_message: message, context_guard: { mode: guard.mode, tokens: guard.tokens, limit: guard.limit, exact_count: guard.exact, ...(guard.rejectCount ? { reject_count: guard.rejectCount } : {}) }, account_id: account.id, oauth_account_id: account.id }, { body: responseBody, headers: { 'x-request-id': traceId } });
            return sendJson(res, 400, responseBody, { 'x-request-id': traceId });
          }
          if (guard.kind === 'truncated') {
            outbound.payload = guard.payload;
            guardHeaders = { 'x-gateway-context-truncated': `${guard.original}->${guard.truncated}` };
            (logBase as GatewayRecord).context_truncation = { mode: guard.mode, original_tokens: guard.original, truncated_tokens: guard.truncated, exact_count: guard.exact, ...(guard.afterRejects ? { after_rejects: guard.afterRejects } : {}), steps: guard.steps };
          }
        }
        result = await this.upstream(account, outbound.payload, { signal: controller.signal, timeouts: requestTimeouts, forceRefresh: attempt > 0 && result?.response?.status === 401, endpoint: countTokens ? this.upstreamUrl.replace(/\/messages\/?$/, "/messages/count_tokens") : this.upstreamUrl, headers: outbound.headers, onDispatch: (headers, body, endpoint) => detailCapture.outbound(headers, body, endpoint) });
        if (result.response) detailCapture.response(result.response);
        const code = result.response?.status || result.status || 502;
        if (this.models.enabled && !countTokens && result.response && [400, 403, 404].includes(code)) {
          const response = result.response;
          const text = await response.text(), body = parseUpstreamBody(text); detailCapture.body(text);
          await this.models.observe(account, payload.model, code, body, { headers: response.headers }).catch(() => {});
          result.response = new Response(text, { status: response.status, headers: response.headers });
          if (classifyModelResult(code, body).state === 'unsupported' && attempt < this.maxRetries) {
            const replacement = await this.selectAccount(client, [...tried.add(String(account.id))], requestSession, payload.model);
            if (replacement.account) {
              result.cleanup?.();
              await switchAccount({ ...replacement, account: replacement.account }); attempt += 1;
              continue;
            }
          }
        }
        // thinkingHistoryPolicy=retry_without_thinking: the first attempt keeps
        // the history; only an explicit invalid-signature 400 is retried once
        // on the same account without thinking blocks, and is not an account error.
        if (code === 400 && result.response && !withoutThinking && !controller.signal.aborted
          && normalizeAccountOptions(account.options).clean.thinkingHistoryPolicy === "retry_without_thinking" && hasThinkingHistory(payload)) {
          const response = result.response;
          const text = await response.text(); detailCapture.body(text);
          if (INVALID_THINKING_SIGNATURE.test(String(parseUpstreamBody(text)?.error?.message || ""))) {
            result.cleanup?.(); withoutThinking = true;
            continue;
          }
          result.response = new Response(text, { status: response.status, headers: response.headers });
        }
        // A 429 without rate-limit headers rejects the request itself; other
        // accounts would reject it too, so it is neither retried nor failed over.
        // "Usage credits are required for long context requests" is about this
        // request's size, not the account: no cooldown, failover or retry.
        longContextRejected = false;
        if (code === 429 && result.response) {
          const response = result.response;
          const text = await response.text(); detailCapture.body(text);
          const body = parseUpstreamBody(text);
          longContextRejected = isLongContextCreditsError(429, body?.error?.message || body?.message);
          result.response = new Response(text, { status: response.status, headers: response.headers });
        }
        // "OAuth access token has been revoked": the account's authorization is
        // gone, so the account is disabled (re-enabled manually after
        // re-authorization) and the request fails over without a same-account
        // refresh retry.
        let tokenRevoked = false;
        if (code === 401 && result.response) {
          const response = result.response;
          const usedAccessTokenEnc = account.access_token_enc;
          const text = await response.text(); detailCapture.body(text);
          const body = parseUpstreamBody(text);
          result.response = new Response(text, { status: response.status, headers: response.headers });
          if (isRevokedOAuthTokenError(401, body)) {
            tokenRevoked = true;
            await this.disableRevokedAccount(account, { usedAccessTokenEnc, upstreamRequestId: response.headers.get("request-id"), message: String(body?.error?.message || body?.message || "") });
          }
        }
        const requestRejected = code === 429 && (longContextRejected || !accountRateLimited(result.response?.headers));
        // A quota 429 records the window's reset on the account, so later
        // requests skip it until then; retrying the same account is pointless.
        const cooled = code === 429 && !requestRejected && !countTokens && result.response
          ? await this.markAccountCooldown(account, result.response.headers) : null;
        if ((code === 401 || code === 429 && !requestRejected) && attempt < this.maxRetries) {
          const replacement = await this.selectAccount(client, [...tried.add(String(account.id))], requestSession, payload.model);
          if (replacement?.account) {
            await cancelResponse(result.response); result.cleanup?.();
            await switchAccount({ ...replacement, account: replacement.account });
            attempt += 1;
            continue;
          }
          if (code === 401 && !tokenRevoked && refreshFromAccount(account) && attempt === 0) { await cancelResponse(result.response); result.cleanup?.(); attempt += 1; continue; }
        }
        // Connect timeout occurs before upstream HTTP headers. Prefer another
        // eligible account/its configured egress within the existing retry
        // budget, rather than repeatedly using the same unavailable proxy.
        // Never fall back to direct traffic or cross the Key's group boundary.
        if (!result.response && result.error === 'upstream_connect_timeout' && attempt < this.maxRetries && !controller.signal.aborted) {
          const replacement = await this.selectAccount(client, [...tried.add(String(account.id))], requestSession, payload.model);
          if (replacement.account) {
            result.cleanup?.();
            await switchAccount({ ...replacement, account: replacement.account }); attempt += 1;
            continue;
          }
        }
        if ((!result.response || RETRYABLE_STATUS.has(code) && !requestRejected && !cooled) && attempt < this.maxRetries && !controller.signal.aborted) { await cancelResponse(result.response); result.cleanup?.(); await sleep(retryDelay(attempt), undefined, { signal: controller.signal }); attempt += 1; continue; }
        break;
      }
      const response = result.response;
      if (!response) {
        completedLatencyMs = Date.now() - started;
        await done();
        const cancelled = result.cancelled === true || result.error === "client_cancelled";
        const responseBody = { type: 'error', error: { type: 'api_error', message: result.error || 'Claude upstream request failed' }, request_id: traceId };
        if (!cancelled) await this.updateAccountMetrics(account, {}, { statusCode: result.status || 502, error: result.error, latencyMs: completedLatencyMs, concurrent: getActive(account) });
        await recordRequest(countTokens ? "derived" : "message", { ...logBase, request_model: payload.model, status: cancelled ? "cancelled" : "error", status_code: result.status || 502, latency_ms: completedLatencyMs, streaming: Boolean(payload.stream), error_message: result.error, account_id: account.id, oauth_account_id: account.id,
          ...(!cancelled && result.status === 504 ? { block_source: 'gw', block_reason: result.error || 'upstream_request_failed' } : {}),
          ...(cancelled ? { block_source: "client", block_reason: null, stream_client_disconnected: true,
            ...(payload.stream ? { stream_terminal_state: "client_cancelled" } : {}),
            client_disconnect_event: requestAbort.disconnectEvent(), cancellation_phase: "before_headers", retry_count: attempt } : {}) }, cancelled ? undefined : { body: responseBody });
        if (cancelled) return;
        return sendJson(res, result.status || 502, responseBody);
      }
      if (!response.ok) {
        const text = await response.text(); detailCapture.body(text); const body = parseUpstreamBody(text); const message = body?.error?.message || body?.message || `Claude upstream returned ${response.status}`;
        const diagnostics = detailCapture.redactDiagnostics(createUpstreamErrorDiagnostics({ status: response.status, body, headers: response.headers, retries: attempt }));
        if (!countTokens) await this.models.observe(account, payload.model, response.status, body, { headers: response.headers }).catch(() => {});
        completedLatencyMs = Date.now() - started;
        await done();
        if (longContextRejected && response.status === 429) {
          if (guardKey) (this.contextRejects ??= new ContextRejectTracker()).record(guardKey);
          await this.updateAccountMetrics(account, {}, { statusCode: 400, error: null, latencyMs: completedLatencyMs, concurrent: getActive(account) });
          const responseBody = { type: 'error', error: { type: 'invalid_request_error', message: LONG_CONTEXT_CREDITS_CLIENT_MESSAGE }, block_source: 'gw', block_reason: 'long_context_credits_required', request_id: traceId };
          await recordRequest(countTokens ? "derived" : "message", { ...logBase, request_model: payload.model, status: "blocked", status_code: 400, upstream_status: 429, latency_ms: completedLatencyMs, streaming: Boolean(payload.stream), blocked: true, block_source: 'gw', block_reason: 'long_context_credits_required', error_message: message, error_diagnostics: diagnostics, upstream_error_message: diagnostics.message, retry_count: attempt, account_id: account.id, oauth_account_id: account.id }, { body: responseBody });
          return sendJson(res, 400, responseBody, responseHeaders(response.headers));
        }
        await this.updateAccountMetrics(account, {}, { statusCode: response.status, error: message, diagnostics, latencyMs: completedLatencyMs, concurrent: getActive(account) });
        await recordRequest(countTokens ? "derived" : "message", { ...logBase, request_model: payload.model, status: "error", status_code: response.status, latency_ms: completedLatencyMs, streaming: Boolean(payload.stream), error_message: message, error_diagnostics: diagnostics, upstream_error_message: diagnostics.message, retry_count: attempt, account_id: account.id, oauth_account_id: account.id });
        return sendJson(res, response.status, body?.type === "error" ? body : { type: "error", error: { type: "api_error", message } }, responseHeaders(response.headers));
      }
      const isStream = Boolean(payload.stream);
      if (!isStream) {
        const text = await response.text(); detailCapture.body(text);
        completedLatencyMs = Date.now() - started;
        const body = parseUpstreamBody(text); const usage = pickUsage(body); await done();
        if (!countTokens) await this.models.observe(account, payload.model, response.status, body, { headers: response.headers }).catch(() => {});
        if (!countTokens) await this.updateAccountMetrics(account, usage, { statusCode: response.status, latencyMs: completedLatencyMs, concurrent: getActive(account) });
        if (!countTokens) {
          const billing = await this.settleBilling({
            traceId,
            model: payload.model,
            usage,
            payload: payload.model === FABLE_5_2_MODEL ? outbound.payload : payload,
            userId: client.owner_user_id || null,
            clientId: client.id,
            groupId: client.group_id || account.group_id || null,
            at: started,
          });
          await recordRequest(countTokens ? "derived" : "message", { ...logBase, ...usageLogFields(usage, payload, billing), request_model: payload.model, status: "success", status_code: response.status, latency_ms: completedLatencyMs, streaming: false, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens, cache_creation_input_tokens: usage.cache_creation_input_tokens, cache_read_input_tokens: usage.cache_read_input_tokens, total_tokens: usage.input_tokens + usage.output_tokens, cost_official_usd: billing.official_usd, spend_usd: billing.spend_usd, billing_multiplier: billing.billing_multiplier, billing_evaluation_failed: billing.billing_failure, account_id: account.id, oauth_account_id: account.id });
        } else {
          const estimatedTokens = asInt(body?.input_tokens ?? body?.usage?.input_tokens);
          await recordRequest("derived", {
            ...logBase,
            request_model: payload.model,
            status: "success",
            status_code: response.status,
            latency_ms: completedLatencyMs,
            streaming: false,
            derived_request: true,
            input_tokens: estimatedTokens,
            output_tokens: 0,
            total_tokens: estimatedTokens,
            account_id: account.id,
            oauth_account_id: account.id,
          });
        }
        return sendJson(res, response.status, restoreClaudeResponse(body, outbound.toolMapping, outbound.restoreKeys), responseHeaders(response.headers));
      }
      res.writeHead(response.status, { ...responseHeaders(response.headers), "content-type": response.headers.get("content-type") || "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", connection: "keep-alive" });
      let usage: GatewayUsage = {}; let buffered = "";
      const decoder = new TextDecoder();
      const observation = streamObservation = streamObserver(started);
      const restorer = outbound.toolMapping.size ? createSseRestorer(outbound.toolMapping, outbound.restoreKeys) : null;
      for await (const chunk of response.body!) {
        detailCapture.chunk(chunk);
        const text = decoder.decode(chunk, { stream: true }); buffered += text;
        observation.push(text);
        // Consume complete lines before discarding them. Keeping only the last
        // 16k of a chunk dropped message_start usage when a large content event
        // arrived in the same read, losing tokens, cache TTLs and actual speed.
        const boundary = buffered.lastIndexOf('\n');
        if (boundary >= 0) { usage = parseSseUsage(buffered.slice(0, boundary + 1), usage); buffered = buffered.slice(boundary + 1); }
        const output = restorer ? restorer.push(text) : text;
        if (output) detailCapture.sent(output);
        if (output && !res.write(Buffer.from(output))) await new Promise<void>((resolve, reject) => {
          const onClose = () => { cleanup(); reject(new Error("client_disconnected")); };
          const onDrain = () => { cleanup(); resolve(); };
          const onAbort = () => { cleanup(); reject(inferenceFailure(new Error('upstream_aborted'), controller.signal)); };
          const cleanup = () => { res.removeListener?.("close", onClose); res.removeListener?.("drain", onDrain); controller.signal.removeEventListener('abort', onAbort); };
          res.once("drain", onDrain); res.once("close", onClose);
          controller.signal.addEventListener('abort', onAbort, { once: true });
          if (controller.signal.aborted) onAbort();
        });
      }
      const tail = decoder.decode();
      observation.push(`${tail}\n\n`);
      usage = parseSseUsage(buffered + tail, usage);
      const finalText = restorer ? `${restorer.push(tail)}${restorer.flush()}` : tail;
      if (finalText && !res.writableEnded) { res.write(Buffer.from(finalText)); detailCapture.sent(finalText); }
      if (!res.writableEnded) res.end();
      completedLatencyMs = Date.now() - started;
      await done();
      if (observation.error) {
        const { type, status } = observation.error;
        const message = observation.error.message || type;
        const diagnostics = detailCapture.redactDiagnostics(createUpstreamErrorDiagnostics({ status, httpStatus: response.status, body: { type: 'error', error: { type, message: observation.error.message }, request_id: observation.error.request_id }, headers: response.headers, retries: attempt, stream: true }));
        await this.updateAccountMetrics(account, {}, { statusCode: status, error: message, diagnostics, latencyMs: completedLatencyMs, concurrent: getActive(account) });
        await recordRequest(countTokens ? "derived" : "message", {
          ...logBase, request_model: payload.model, status: "error", status_code: status,
          upstream_http_status: response.status, upstream_error_type: type,
          latency_ms: completedLatencyMs, first_token_ms: null, streaming: true,
          blocked: false, block_source: "up", block_reason: type, error_message: message, error_diagnostics: diagnostics, upstream_error_message: diagnostics.message, retry_count: attempt,
          account_id: account.id, oauth_account_id: account.id,
        });
        return;
      }
      if (observation.completed) await this.models.observe(account, payload.model, response.status, { type: 'message', content: [], usage }, { headers: response.headers }).catch(() => {});
      await this.updateAccountMetrics(account, usage, { statusCode: response.status, latencyMs: completedLatencyMs, concurrent: getActive(account) });
      const billing = await this.settleBilling({
        traceId,
        model: payload.model,
        usage,
        payload: payload.model === FABLE_5_2_MODEL ? outbound.payload : payload,
        userId: client.owner_user_id || null,
        clientId: client.id,
        groupId: client.group_id || account.group_id || null,
        at: started,
      });
      await recordRequest(countTokens ? "derived" : "message", { ...logBase, ...usageLogFields(usage, payload, billing), request_model: payload.model, status: "success", status_code: response.status, latency_ms: completedLatencyMs, first_token_ms: observation.value, streaming: true, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens, cache_creation_input_tokens: usage.cache_creation_input_tokens, cache_read_input_tokens: usage.cache_read_input_tokens, total_tokens: asInt(usage.input_tokens) + asInt(usage.output_tokens), cost_official_usd: billing.official_usd, spend_usd: billing.spend_usd, billing_multiplier: billing.billing_multiplier, billing_evaluation_failed: billing.billing_failure, account_id: account.id, oauth_account_id: account.id });
    } catch (caught) {
      const cause = failure(inferenceFailure(caught, controller.signal));
      completedLatencyMs ??= Date.now() - started;
      await done();
      const streamFailure = streamObservation?.error;
      const cancelled = !streamFailure && clientCancelled(cause);
      const failureStatus = streamFailure?.status || (cancelled ? 499 : cause?.status || 502);
      const failureType = streamFailure?.type || (cancelled ? "client_cancelled" : cause?.code || "gateway_error");
      const failureMessage = streamFailure?.message || streamFailure?.type || (cancelled ? null : cause?.message || "gateway_error");
      const diagnostics = streamFailure ? detailCapture.redactDiagnostics(createUpstreamErrorDiagnostics({ status: failureStatus, httpStatus: result?.response?.status, body: { type: 'error', error: { type: streamFailure.type, message: streamFailure.message }, request_id: streamFailure.request_id }, headers: result?.response?.headers, retries: attempt, stream: true })) : null;
      const databaseFailure = failureType === 'database_pool_timeout';
      const gatewayReply = !cancelled && !res.headersSent ? { body: { type: 'error', error: { type: cause.code || 'api_error', message: cause.status ? cause.message : 'Claude gateway request failed' }, request_id: traceId } } : undefined;
      if (!cancelled && !databaseFailure) await this.updateAccountMetrics(account, {}, { statusCode: failureStatus, error: failureMessage, diagnostics, latencyMs: completedLatencyMs, concurrent: getActive(account) });
      const upstreamFailed = Boolean(result?.response);
      await recordRequest(countTokens ? "derived" : "message", {
        ...logBase, request_model: payload.model, status: cancelled ? "cancelled" : "error", status_code: failureStatus,
        latency_ms: completedLatencyMs, streaming: Boolean(payload.stream), blocked: !upstreamFailed && !cancelled,
        block_source: cancelled ? "client" : databaseFailure ? 'gw' : upstreamFailed ? "up" : "gw", block_reason: cancelled ? null : failureType,
        error_message: cancelled ? 'client_cancelled' : failureMessage,
        ...(cancelled ? { stream_client_disconnected: true,
          ...(payload.stream ? { stream_terminal_state: "client_cancelled" } : {}),
          client_disconnect_event: requestAbort.disconnectEvent(),
          cancellation_phase: result?.response ? payload.stream ? "stream" : "response_body" : "before_headers",
          upstream_http_status: result?.response?.status ?? null, first_token_ms: streamObservation?.value ?? null, retry_count: attempt } : {}),
        ...(streamFailure ? { upstream_http_status: result!.response!.status, upstream_error_type: streamFailure.type, error_diagnostics: diagnostics, upstream_error_message: diagnostics?.message, retry_count: attempt } : {}),
        account_id: account.id, oauth_account_id: account.id,
      }, gatewayReply);
      if (!cancelled && res.headersSent && payload.stream && !res.destroyed && !streamFailure) {
        res.end(`\n\nevent: error\ndata: ${JSON.stringify({ type: 'error', error: { type: 'api_error', message: failureMessage, code: failureType }, request_id: traceId })}\n\n`);
        return;
      }
      if (cancelled || res.headersSent) {
        try { res.destroy(cause as Error); } catch { /* noop */ }
        return;
      }
      return sendError(res, cause?.status || 502, cause?.code || "api_error", cause?.status ? cause.message : "Claude gateway request failed", { request_id: traceId });
    } finally {
      requestAbort.cleanup();
      result?.cleanup?.();
      await done();
    }
  }

  async handleModels(req: GatewayRequest, res: GatewayResponse) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "access-control-allow-methods": "GET,OPTIONS", "access-control-allow-headers": "authorization,content-type,x-api-key,anthropic-version", "access-control-max-age": "600" });
      return res.end();
    }
    if (req.method !== "GET" && req.method !== "HEAD") return sendError(res, 405, "method_not_allowed", "Only GET /v1/models is supported", { allow: "GET" });
    const client = await authClient(req, this.backend);
    if (!client) return sendError(res, 401, "authentication_error", "A valid Claude client token is required");
    if (this.licenseAccess) {
      let access;
      try { access = await this.licenseAccess(); }
      catch (cause) { logLicenseAccessCheckFailed("gateway.models", cause); access = { allowed: false, reason: "license_revocation_unavailable", blocked: true }; }
      if (access?.allowed !== true) {
        const reason = String(access?.reason || "license_invalid");
        return sendJson(res, 402, { type: "error", error: { type: "license_error", message: reason }, code: reason });
      }
    }
    if (!this.models.enabled) return sendJson(res, 200, publicModelPayload());
    const models = await this.models.visibleModels(client);
    const body = { ...publicModelPayload(models), has_more: false, first_id: models[0]?.id || null, last_id: models.at(-1)?.id || null };
    return sendJson(res, 200, body);
  }
}

export function createClaudeGateway(options?: GatewayOptions) { return new ClaudeGateway(options); }
export function resetClaudeGatewayState() { active.clear(); roundRobin = 0; }
