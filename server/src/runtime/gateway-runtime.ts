import type { RuntimeRequest, RuntimeResponse, RuntimeStore, RuntimeRow as Row, RuntimeFailure, ResponseHeaders, GatewayRuntime, UsageBucket, RankedBucket, ComponentStatus } from './gateway-runtime-contracts.js';
export type {GatewayRuntime} from './gateway-runtime-contracts.js';
import type { BackendRecord } from '../services/backend-contracts.js';
import type { HttpUser, ResourceDefinition, GenericResourceDependencies, HttpAuthService, ClientHttpDependencies, ManagementHttpDependencies, ConsoleHttpDependencies } from '../routes/http-contracts.js';
import type { GatewayOptions } from '../domain/claude-gateway-contracts.js';
import type { ExtendedContext } from '../routes/extended-api-contracts.js';
import type { AuthSetting, AuthMethodsStore } from '../domain/auth-methods.js';
import type { DefaultPricingStore } from '../domain/default-model-pricing.js';
import type { ProxyStore } from '../domain/proxy-management-contracts.js';
import { LICENSE_SETTING_KEY, LICENSE_INSTANCE_SETTING_KEY, publicLicenseSetting, checkLicenseAccess, checkLicenseCapacity, assertLicenseCapacityInState, licenseEnforcementEnabled, startLicenseAutoRenewal } from '../domain/license-service.js';
import { LICENSE_CONFIGURATION_KEY } from '../domain/license-config.js';
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createConfiguredStore, createConfiguredCache } from '../domain/adapters.js';
import { BackendError, BackendService, hashPassword } from '../services/backend-service.js';
import { defaultGroup, defaultUser, publicClient, publicUser, publicAuthUser, publicOAuthAccount, withTimestamps, makeId } from '../domain/schema.js';
import { consoleLog, consoleUsageRows, handleConsoleUsageApi, handlePublicKeyUsageApi } from '../domain/console-data.js';
import { isBlockedRequest, normalizeRequestOutcome } from '../domain/request-outcome.js';
import { upstreamTimeouts } from '../domain/upstream-timeouts.js';
import { handleNewBuildApi } from '../routes/new-build-api.js';
import { handleExtendedAdminApi } from '../routes/extended-api.js';
import { templateInput } from '../domain/account-policy-templates.js';
import { recoverPolicyTemplateBindings } from '../domain/policy-template-sync.js';
import { withoutRequestDetail } from '../domain/request-detail.js';
import { handleMonitoringApi, createPreparedMonitoringReads, hydrateKafkaRuntime, reloadSystemConfiguration, publicKafkaSetting } from '../domain/monitoring-api.js';
import { closeKafkaTransport } from '../domain/integrations.js';
import { handleBillingApi } from '../routes/billing-http.js';
import { authMethodsSetting, writeAuthMethods } from '../domain/auth-methods.js';
import { AuthAdmission } from '../services/auth-admission.js';
import { hydrateSecrets, DEFAULT_SECRET_NAMES } from '../domain/secrets.js';
import { createClaudeGateway } from '../domain/claude-gateway.js';
import { createCurlFetch, createUtlsFetch } from '../domain/curl-fetch.js';
import { loadReplicaSeed } from '../domain/replica-seed.js';
import { initializeDevelopmentAccounts, initializeProductionAdmin } from '../domain/development-accounts.js';
import { resumeProxyTestRuns } from '../domain/proxy-test-runs.js';
import { startUsageRefreshScheduler } from '../domain/usage-refresh-scheduler.js';
import { startAlertScheduler } from '../domain/alert-scheduler.js';
import { startRequestLogRetention } from '../domain/request-log-retention.js';
import { REQUEST_LOG_RETENTION_KEY, readRequestLogRetentionDays } from '../domain/request-log-settings.js';
import { ConsoleSnapshots, consolePrincipal } from '../domain/console-snapshots.js';
import { ConsoleReadModels } from '../domain/console-read-models.js';
import { createConsoleBusinessHandler } from '../routes/console-api.js';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { startOnboardingWorker } from '../domain/onboarding-worker.js';
import { TARGET_DEFAULT_POLICY, TARGET_GROUP } from '../domain/target-catalog.js';
import { removeUnusedBootstrapPlan } from '../domain/plan-defaults.js';
import { resolveClientIp } from '../domain/ip-allowlist.js';
import { installBundledClientDefaults } from '../domain/bundled-client-defaults.js';
import { ensureDefaultModelPricing } from '../domain/default-model-pricing.js';
import { getGatewayWorkers, setGatewayWorkers } from '../domain/runtime-config.js';
import { proxyKibanaRequest, kibanaFramePolicy } from '../domain/kibana-adapter.js';
import { createAccessLogSink } from '../domain/access-log-sink.js';
import { getSystemInfo } from '../domain/system-info.js';
import { isAdmin as admin, isVendor as vendor, isAccountViewer as accountViewer, canAccessConsole as canAdmin, canManageVendors as canVendorAdmin, authorizeAdminRoute as adminRouteAllowed } from "../services/console-authorization.js";
import { createGenericResourceHandler } from "../routes/generic-resource-http.js";
import { createGatewayHttpRouter } from "../routes/gateway-http.js";
import { closeAccountReportEvents } from '../routes/account-report-events.js';
import { LoginLimiter } from "../services/login-limiter.js";
import { readBody, readJsonObject, consoleBearer } from "../services/http-body.js";
/** Assemble the existing business runtime without opening a listening socket. */
export async function createGatewayRuntime() {
await hydrateSecrets({ names: DEFAULT_SECRET_NAMES });
const accessLogSink = createAccessLogSink();

const HERE = fileURLToPath(new URL("../../../src/", import.meta.url));
const args = process.argv.slice(2);
const flag = <T extends string | number>(n: string, f: T) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : f; };
const HOST = flag("host", process.env.HOST || "127.0.0.1");
const PORT = Number(flag("port", process.env.PORT || 3000));
const DATA_FILE = process.env.DATA_FILE || path.join(HERE, ".data", "state.json");

// Local development should be usable out of the box, while production must
// still fail closed unless OAuth credentials are supplied by Docker Secrets or
// Vault.  Persisting the generated development key beside the JSON store keeps
// pending PKCE states and imported credentials decryptable across restarts.
async function ensureDevelopmentOAuthKey() {
  if (String(process.env.NODE_ENV || "development").toLowerCase() === "production") return;
  if (String(process.env.OAUTH_TOKEN_ENCRYPTION_KEY || "").trim()) return;
  const keyFile = process.env.OAUTH_TOKEN_ENCRYPTION_KEY_FILE || path.join(path.dirname(DATA_FILE), ".oauth-token-encryption-key");
  try {
    const existing = (await readFile(keyFile, "utf8")).trim();
    if (existing) {
      process.env.OAUTH_TOKEN_ENCRYPTION_KEY = existing;
      return;
    }
  } catch {}
  const generated = randomBytes(32).toString("base64url");
  try {
    await mkdir(path.dirname(keyFile), { recursive: true });
    await writeFile(keyFile, `${generated}\n`, { flag: "wx", mode: 0o600 });
    process.env.OAUTH_TOKEN_ENCRYPTION_KEY = generated;
  } catch {
    // Another process may have initialized the same file concurrently.
    const existing = (await readFile(keyFile, "utf8")).trim();
    if (existing) process.env.OAUTH_TOKEN_ENCRYPTION_KEY = existing;
  }
}
await ensureDevelopmentOAuthKey();
const positiveInteger = (value: unknown, fallback: number) => { const parsed = Number(value); return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback; };
const MAX_BODY = positiveInteger(process.env.MAX_REQUEST_BODY_BYTES, 1024 * 1024);
const REQUEST_TIMEOUT_MS = positiveInteger(process.env.REQUEST_TIMEOUT_MS, 30_000);
const HEADERS_TIMEOUT_MS = positiveInteger(process.env.HEADERS_TIMEOUT_MS, Math.max(REQUEST_TIMEOUT_MS + 1_000, 31_000));
const KEEP_ALIVE_TIMEOUT_MS = positiveInteger(process.env.KEEP_ALIVE_TIMEOUT_MS, 5_000);
const SESSION_TTL_MS = positiveInteger(process.env.SESSION_TTL_MS, 7 * 24 * 60 * 60 * 1000);
const LOGIN_WINDOW_MS = positiveInteger(process.env.LOGIN_RATE_WINDOW_MS, 15 * 60_000);
const LOGIN_MAX_FAILURES = positiveInteger(process.env.LOGIN_RATE_MAX_FAILURES, 5);
const LOGIN_LOCK_MS = positiveInteger(process.env.LOGIN_LOCK_MS, 15 * 60_000);
const TRUST_PROXY = process.env.TRUST_PROXY === "true";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true" || (process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production");
const LOG_HTTP = process.env.HTTP_ACCESS_LOG !== "false";
const CORS_ORIGINS = new Set((process.env.CORS_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean).map((value) => { try { return new URL(value).origin; } catch { throw new Error(`Invalid CORS_ORIGINS entry: ${value}`); } }));
const loginLimiter = new LoginLimiter({ windowMs: LOGIN_WINDOW_MS, maximumFailures: LOGIN_MAX_FAILURES, lockMs: LOGIN_LOCK_MS });
const configuredAuthMethods = String(process.env.LOCAL_AUTH_METHODS || "magic_code")
  .split(",").map((method) => method.trim()).filter((method) => ["magic_code", "password_login", "password_register"].includes(method));
const CAPTURED = { "auth/methods": { methods: [...new Set(configuredAuthMethods)] }, "public/console-identifier": { value: "" } };
const REPLICA_SNAPSHOT_DIR = process.env.REPLICA_SNAPSHOT_DIR || "";
// Share numeric account reports across replicas using the existing Redis client.
// Auth admission retains its own fail-closed behavior if Redis is unavailable.
const cache = createConfiguredCache({ env: process.env });
const store = createConfiguredStore({
  dataFile: DATA_FILE,
  env: process.env,
  cache,
  // A snapshot is opt-in so ordinary development and all isolated tests keep
  // their empty local state. On a fresh DATA_FILE, the captured public DTOs
  // make the console immediately resemble the inspected target instance.
  seed: REPLICA_SNAPSHOT_DIR ? () => loadReplicaSeed(REPLICA_SNAPSHOT_DIR) : null,
}) as unknown as RuntimeStore;
// Redis is an optional cache seam. In the production Compose profile it is
// configured and initialized at startup, making dependency failures visible
// before nginx begins routing traffic; local tests safely use NullCache.
const authAdmission = new AuthAdmission('incrementWindow' in cache ? cache : {}, process.env.NODE_ENV === 'production');
const backend = new BackendService(store, {
  env: {
    ...process.env,
    OFFLINE_ADMIN_ID: process.env.OFFLINE_ADMIN_ID,
    OFFLINE_USER_ID: process.env.OFFLINE_USER_ID,
    REPLICA_CATALOG_DEFAULTS: "true",
  },
  sessionTtlMs: SESSION_TTL_MS,
});
// The public data-plane is deliberately limited to Anthropic's Claude
// Messages API.  The gateway keeps account credentials encrypted at rest and
// records per-account token/cache/concurrency metrics while proxying requests.
// Claude OAuth traffic is fingerprint-gated upstream: Node's TLS handshake is
// answered with 403 while curl's is accepted, so the gateway speaks to
// Anthropic through curl unless CLAUDE_UPSTREAM_TRANSPORT=fetch is set.
const upstreamTransport = String(process.env.CLAUDE_UPSTREAM_TRANSPORT || "curl").trim().toLowerCase();
const claudeGateway = createClaudeGateway({
  store,
  backend,
  env: process.env,
  licenseAccess: () => checkLicenseAccess(store),
  ...(upstreamTransport === "fetch" ? {} : { fetchImpl: (upstreamTransport === "utls" ? createUtlsFetch() : createCurlFetch()) as GatewayOptions['fetchImpl'] }),
});

const SECURITY_HEADERS = Object.freeze({
  "content-security-policy": "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self' data:; form-action 'self'; frame-ancestors 'none'; img-src 'self' data: blob:; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "permissions-policy": "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
});

function requestId(value: unknown) { return typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : randomUUID(); }
function clientIp(req: RuntimeRequest) {
  return resolveClientIp(req.headers, req.socket.remoteAddress, { trustProxy: TRUST_PROXY });
}
function requestOrigin(req: RuntimeRequest) { const raw = req.headers.origin; if (!raw) return null; try { return new URL(String(raw)).origin; } catch { return "invalid"; } }
function sameOrigin(req: RuntimeRequest, origin: string | null) { const proto = TRUST_PROXY ? String(req.headers["x-forwarded-proto"] || "http").split(",")[0]!.trim() : (req.socket.encrypted ? "https" : "http"); return origin === `${proto}://${req.headers.host}`; }
function corsAllowed(req: RuntimeRequest, origin: string | null) { return !origin || sameOrigin(req, origin) || CORS_ORIGINS.has(origin); }
function applyHttpHeaders(req: RuntimeRequest, res: RuntimeResponse) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  const secureTransport = req.socket.encrypted || (TRUST_PROXY && String(req.headers["x-forwarded-proto"] || "").split(",")[0]!.trim() === "https");
  if (secureTransport) res.setHeader("strict-transport-security", "max-age=31536000; includeSubDomains");
  const id = requestId(req.headers["x-request-id"]);
  req.requestId = id;
  res.setHeader("x-request-id", id);
  if (String(req.url || "").startsWith("/api/")) withServerTiming(res);
  const origin = requestOrigin(req);
  if (origin && corsAllowed(req, origin)) {
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("access-control-allow-credentials", "true");
    res.setHeader("vary", "Origin");
  }
  return origin;
}
/** Console API responses report their server time (`Server-Timing: app;dur=…`),
 * visible in the browser's Network panel, so slow endpoints can be told apart
 * from network or rendering time without server access. */
function withServerTiming(res: RuntimeResponse) {
  const startedAt = process.hrtime.bigint();
  const writeHead = res.writeHead;
  res.writeHead = function (this: RuntimeResponse, ...args: Parameters<RuntimeResponse["writeHead"]>) {
    if (!this.headersSent && !this.hasHeader("server-timing")) this.setHeader("server-timing", `app;dur=${(Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(1)}`);
    return writeHead.apply(this, args);
  } as RuntimeResponse["writeHead"];
}
function auditRequest(req: RuntimeRequest, res: RuntimeResponse, startedAt: bigint) {
  if (!LOG_HTTP) return;
  const record = { timestamp: new Date().toISOString(), level: "info", event: "http_request", request_id: req.requestId, method: req.method, path: String(req.url || "/").split("?")[0], status: res.statusCode, duration_ms: Number((Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(3)), remote_ip: clientIp(req), user_agent: req.headers["user-agent"] || null };
  process.stdout.write(`${JSON.stringify(record)}\n`);
  accessLogSink.write(record);
}
function loginKey(req: RuntimeRequest, kind: string, identifier: unknown) { return loginLimiter.key(clientIp(req), kind, identifier); }
function loginLimit(key: string, now = Date.now()) { return loginLimiter.retryAfter(key, now); }
function recordLoginFailure(key: string, now = Date.now()) { return loginLimiter.fail(key, now); }
function clearLoginFailures(key: string) { loginLimiter.clear(key); }
function allowedCorsHeaders(value: unknown) {
  const allowed = new Set(["accept", "authorization", "content-type", "x-request-id"]);
  return String(value || "content-type, authorization, x-request-id").split(",").map((header) => header.trim().toLowerCase()).filter((header) => /^[a-z0-9-]+$/.test(header) && allowed.has(header)).join(", ");
}

function json(res: RuntimeResponse, status: number, value: unknown, extra: ResponseHeaders = {}) {
  const internal = preparedResponses.get(res);
  if (internal) { internal.status = status; internal.value = value; return; }
  const prepared = preparedReads.get(res);
  if (prepared && status === 200) consoleSnapshots.capture(prepared.path, prepared.actor, value, prepared.guard);
  if (status >= 400 && value && typeof value === 'object') {
    const record = value as BackendRecord;
    // These codes drive the console's policy revocation/read-only state.
    // Flattening them to the translated message leaves stale edit controls.
    value = ['account_policy_hidden', 'account_policy_read_only'].includes(String(record.error))
      ? { error: record.error, message: record.message, ...(Array.isArray(record.forbidden_fields) ? { forbidden_fields: record.forbidden_fields } : {}) }
      : { error: record.message || record.error || 'Request failed' };
  }
  const body = JSON.stringify(value);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra, 'content-length': Buffer.byteLength(body) } as import('node:http').OutgoingHttpHeaders);
  if (res.req?.method === 'HEAD') res.end(); else res.end(body);
}
const preparedResponses = new WeakMap<RuntimeResponse, { status: number; value: unknown }>();
const preparedReads = new WeakMap<RuntimeResponse, { path: string; actor: HttpUser; guard: number }>();
function error(res: RuntimeResponse, status: number, code: string, message: unknown = code, extra: ResponseHeaders = {}) { return json(res, status, { error: message }, extra); }
function backendError(res: RuntimeResponse, cause: unknown) { if (cause instanceof BackendError) return error(res, cause.status, cause.code, cause.message); throw cause; }
function text(res: RuntimeResponse, status: number, value: unknown) { const body = String(value); res.writeHead(status, { "content-type": "text/plain; charset=utf-8", "content-length": Buffer.byteLength(body) }); res.end(body); }
function token(req: RuntimeRequest) { return consoleBearer(req); }
async function current(req: RuntimeRequest, options: {touch?: boolean} = {}): Promise<HttpUser | null> { const t = token(req); return t ? await backend.resolveSession(t, options) as HttpUser | null : null; }
function cookieSuffix() { return `Path=/; HttpOnly; SameSite=Lax${COOKIE_SECURE ? "; Secure" : ""}`; }
function setSession(res: RuntimeResponse, t: string) { res.setHeader("set-cookie", `offline_session=${encodeURIComponent(t)}; Max-Age=${Math.max(1, Math.floor(SESSION_TTL_MS / 1000))}; ${cookieSuffix()}`); }
function clearSession(res: RuntimeResponse) { res.setHeader("set-cookie", `offline_session=; Max-Age=0; ${cookieSuffix()}`); }
function safe(u: BackendRecord) { return publicUser(u); }
function body(req: RuntimeRequest) { return readBody(req, MAX_BODY); }
function readJson(req: RuntimeRequest) { return readJsonObject(req, MAX_BODY) as Promise<BackendRecord>; }
async function requireUser(req: RuntimeRequest, res: RuntimeResponse) { const u = await current(req, { touch: true }); if (!u) { error(res, 401, "invalid_token", "Invalid or expired token"); return null; } return u; }
const RESOURCES: ResourceDefinition[] = [
  ["/groups", "groups", defaultGroup], ["/admin/groups", "groups", defaultGroup],
  ["/admin/users", "users", defaultUser], ["/admin/vendors", "vendors", defaultUser],
  ["/admin/outbound-proxies", "outboundProxies", (x) => withTimestamps({ id: makeId("proxy_"), name: "", url: "", status: "active", ...x }, { create: true })],
  ["/admin/account-policy-templates", "policyTemplates", (x) => withTimestamps({ id: makeId("policy_"), ...templateInput(x) }, { create: true })],
  ["/admin/cc-disguise-templates", "disguiseTemplates", (x) => withTimestamps({ id: makeId("disguise_"), name: "", config: {}, is_default: false, ...x }, { create: true })],
  ["/admin/tls-profiles", "tlsProfiles", (x) => withTimestamps({ id: makeId("tls_"), name: "", config: {}, is_default: false, ...x }, { create: true })],
];
function exposed(c: string, rows: Row[]) { if (c === "users" || c === "vendors") return rows.map(safe); if (c === "oauthAccounts") return rows.map(row=>publicOAuthAccount(row)); if (c === "clients") return rows.map(row=>publicClient(row)); return rows; }
function groupView(group: Row, accounts: Row[] = [], clients: Row[] = []) {
  const multiplier = Number(group.cost_multiplier);
  return {
    id: group.id,
    name: group.name ?? "",
    description: group.description ?? null,
    is_default: Boolean(group.is_default),
    vendor_assignable: group.vendor_assignable !== false,
    cost_multiplier: Number.isFinite(multiplier) ? multiplier.toFixed(3) : (group.cost_multiplier ?? "1.000"),
    color: group.color ?? null,
    created_at: group.created_at ?? null,
    updated_at: group.updated_at ?? null,
    account_count: accounts.filter((account) => !account.deleted_at && (account.group_id === group.id || account.group_ids?.includes?.(group.id))).length,
    client_count: clients.filter((client) => !client.deleted_at && client.group_id === group.id).length,
  };
}
function emptyOverview() { return { kpis: { total: 0, successRate: 1, blocked: 0, activeAccounts: 0, activeUsers: 0, totalTokens: 0 }, series: [], top: { users: [], models: [], clients: [], blocks: [] } }; }
function emptyWallet() { return { balance: 0, currency: "USD", quota_usd: 0, used_usd: 0, available_usd: 0 }; }
function emptyDashboard(window = "24h") { return { window, bucket: window === "24h" ? "hour" : "day", wallet: emptyWallet(), kpis: { requestCount: 0, request_count: 0, successRate: 1, success_rate: 1, blockedCount: 0, blocked_count: 0, tokenCount: 0, token_count: 0, totalCost: 0 }, modelTrend: [], topClients: [], topModels: [], recentBlocks: [], spend_usd: 0, request_count: 0, input_tokens: 0, output_tokens: 0, buckets: [] }; }
// `zoneOffsetMs` pins day buckets to a fixed UTC offset (the console shows UTC+8
// days everywhere). Omit it to keep the legacy server-local-day behaviour.
function dateKey(value: unknown, bucket = "day", zoneOffsetMs?: number) { const d = new Date((value || Date.now()) as string | number); if (Number.isNaN(d.getTime())) return "unknown"; if (bucket === "hour") d.setMinutes(0, 0, 0); else if (zoneOffsetMs !== undefined) return new Date(Math.floor((d.getTime() + zoneOffsetMs) / 86400000) * 86400000 - zoneOffsetMs).toISOString(); else d.setHours(0, 0, 0, 0); return d.toISOString(); }
function numeric(value: unknown, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
interface DashboardSourceEntry { revision: string; expires: number; bytes: number; value: Promise<unknown> }
const dashboardSources = new Map<string, DashboardSourceEntry>();
const DASHBOARD_SOURCE_BYTES = 32 * 1024 * 1024;
async function sharedDashboardSource<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!store.consoleReadVersion) return load();
  let identity: Awaited<ReturnType<NonNullable<typeof store.consoleReadVersion>>>;
  try { identity = await store.consoleReadVersion(); } catch { return load(); }
  const revision = JSON.stringify(identity), now = Date.now();
  const saved = dashboardSources.get(key);
  if (saved && saved.revision === revision && saved.expires > now) return saved.value as Promise<T>;
  for (const [name, entry] of dashboardSources) if (entry.expires <= now || name === key) dashboardSources.delete(name);
  while (dashboardSources.size >= 32) dashboardSources.delete(dashboardSources.keys().next().value!);
  const entry: DashboardSourceEntry = { revision, expires: now + 5000, bytes: 0, value: Promise.resolve() };
  const task = load().then(async value => {
    try {
      const latest = await store.consoleReadVersion!();
      if (dashboardSources.get(key) !== entry) return value;
      const bytes = Buffer.byteLength(JSON.stringify(value));
      if (JSON.stringify(latest) !== revision || entry.expires <= Date.now() || bytes > DASHBOARD_SOURCE_BYTES) {
        dashboardSources.delete(key); return value;
      }
      entry.bytes = bytes;
      let total = [...dashboardSources.values()].reduce((sum, cached) => sum + cached.bytes, 0);
      for (const [name, cached] of dashboardSources) {
        if (total <= DASHBOARD_SOURCE_BYTES) break;
        if (name === key) continue;
        dashboardSources.delete(name); total -= cached.bytes;
      }
    } catch { if (dashboardSources.get(key) === entry) dashboardSources.delete(key); }
    return value;
  }, cause => { if (dashboardSources.get(key) === entry) dashboardSources.delete(key); throw cause; });
  entry.value = task;
  dashboardSources.set(key, entry);
  return task;
}
function userWindowDays(window: string): number {
  return String(window).endsWith("d") ? numeric(String(window).slice(0, -1), 1) : String(window).endsWith("h") ? numeric(String(window).slice(0, -1), 24) / 24 : 1;
}
async function userDashboardSource(userId: unknown, days: number) {
  const span = Math.max(30, days);
  return sharedDashboardSource(`user:${String(userId)}:${span}`, async () => {
    const since = new Date(Date.now() - span * 86400000).toISOString();
    const [usage, logs, clients, groups] = await Promise.all([
      store.historyWindow ? store.historyWindow("usage", { userId: String(userId), since }) : store.find("usage", (x) => x.user_id === userId),
      store.historyWindow ? store.historyWindow("logs", { userId: String(userId), since }) : store.find("logs", (x) => x.user_id === userId),
      store.collection("clients").catch(() => []),
      store.collection("groups").catch(() => []),
    ]);
    const multiplierByGroup = new Map((groups || []).map((group) => [group.id, Number(group.cost_multiplier) > 0 ? Number(group.cost_multiplier) : 1]));
    const multiplierByClient = new Map((clients || []).map((client) => [client.id, multiplierByGroup.get(client.group_id) ?? 1]));
    const normalize = (row: Row): Row => {
      const priced = consoleLog(row, multiplierByClient.get(row.client_id));
      return { ...priced, model: priced.model || priced.request_model, request_count: priced.request_count ?? 1, tokens: priced.total_tokens, spend_usd: priced.cost, cost_usd: priced.cost } as Row;
    };
    return { usage: usage.map(normalize), logs: logs.map(normalize) };
  });
}
function selectUserUsage(source: Awaited<ReturnType<typeof userDashboardSource>>, sinceMs: number): Row[] {
  const inWindow = (row: Row) => { const timestamp = Date.parse((row.created_at || row.createdAt || "") as string); return !Number.isFinite(timestamp) || timestamp >= sinceMs; };
  const usage = source.usage.filter(inWindow);
  return usage.length ? usage : source.logs.filter(inWindow);
}
async function userUsageRows(userId: unknown, window = "24h") {
  const days = Math.max(1, userWindowDays(window));
  const source = await userDashboardSource(userId, days);
  return selectUserUsage(source, Date.now() - days * 86400000);
}
async function snapshotSummary(key: string, user: HttpUser) {
  if (typeof store?.find !== "function") return null;
  const rows = await store.find("settings", (row) => row.key === "replica_summaries");
  const value = rows[0]?.value;
  // Captured user reports belong only to the captured identity. New local
  // test roles must always see their own persisted records.
  const owner = rows[0]?.owner_user_id;
  if (!owner || owner !== user?.id) return null;
  return value && typeof value === "object" ? value[key] ?? null : null;
}
function usageBucket(rows: Row[], bucket = "day", zoneOffsetMs?: number) {
  const map = new Map<string, UsageBucket>();
  for (const row of rows) { const t = dateKey(row.created_at || row.createdAt, bucket, zoneOffsetMs); const model = row.model || row.request_model || "unknown"; const key = `${t}\0${model}`; const item = map.get(key) || { t, bucket: t, model, count: 0, request_count: 0, tokens: 0, input_tokens: 0, output_tokens: 0, cost: 0, spend_usd: 0 }; item.count += numeric(row.count ?? row.request_count, 1); item.request_count += numeric(row.request_count ?? row.count, 1); item.tokens += numeric(row.tokens ?? row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens)); item.input_tokens += numeric(row.input_tokens); item.output_tokens += numeric(row.output_tokens); item.cost += numeric(row.cost ?? row.spend_usd ?? row.cost_usd); item.spend_usd += numeric(row.spend_usd ?? row.cost_usd ?? row.cost); map.set(key, item); }
  return [...map.values()].sort((a, b) => String(a.t).localeCompare(String(b.t)) || String(a.model).localeCompare(String(b.model)));
}
async function dashboardFor(user: HttpUser, window = "24h") {
  const hours = String(window).endsWith("h") ? Math.max(1, Math.min(168, numeric(String(window).slice(0, -1), 24))) : null;
  const days = String(window).endsWith("d") ? Math.max(1, Math.min(90, numeric(String(window).slice(0, -1), 7))) : null;
  const bucket = hours !== null && hours <= 48 ? "hour" : "day";
  const width = bucket === "hour" ? 3600000 : 86400000;
  const count = bucket === "hour" ? (hours ?? 24) : (days ?? 7);
  const untilMs = Date.now();
  const sinceMs = untilMs - (count * width);
  const source = await userDashboardSource(user.id, Math.max(1, userWindowDays(window)));
  const rows = selectUserUsage(source, untilMs - Math.max(1, userWindowDays(window)) * 86400000);
  const logs = source.logs;
  const scopedLogs = logs.filter((x) => { const t = Date.parse((x.created_at || x.createdAt || "") as string); return !Number.isFinite(t) || (t >= sinceMs && t <= untilMs); }).map(normalizeRequestOutcome);
  const requestCount = rows.reduce((n, x) => n + numeric(x.request_count ?? x.count, 1), 0);
  const tokenCount = rows.reduce((n, x) => n + numeric(x.tokens ?? x.total_tokens, numeric(x.input_tokens) + numeric(x.output_tokens)), 0);
  const success = scopedLogs.length ? scopedLogs.filter((x) => numeric(x.status_code ?? x.response_status, 200) < 400 && !x.blocked && !x.block_reason).length / scopedLogs.length : 1;
  const trendMap = new Map();
  // Buckets are aligned to UTC+8 (hour buckets are whole hours in any zone) and
  // labelled with the bucket-start instant, identical to `modelTrend[].bucket`,
  // so clients can zero-fill a chart axis straight from `trend`.
  const zoneOffsetMs = 8 * 3600000;
  const bucketStart = (ms: number) => bucket === "hour" ? Math.floor(ms / width) * width : Math.floor((ms + zoneOffsetMs) / width) * width - zoneOffsetMs;
  const labelFor = (ms: number) => new Date(bucketStart(ms)).toISOString();
  // Rolling window: first bucket is partial, last bucket holds "now".
  for (let at = bucketStart(sinceMs); at <= untilMs; at += width) {
    const label = labelFor(at);
    trendMap.set(label, { bucket: label, success: 0, blocked: 0, total: 0 });
  }
  for (const row of scopedLogs) {
    const t = Date.parse((row.created_at || row.createdAt || "") as string);
    if (!Number.isFinite(t)) continue;
    const item = trendMap.get(labelFor(t));
    if (!item) continue;
    item.total += 1;
    if (numeric(row.status_code ?? row.response_status, 200) < 400 && !row.blocked && !row.block_reason) item.success += 1;
    if (isBlockedRequest(row)) item.blocked += 1;
  }
  const trend = [...trendMap.values()];
  const modelMap = new Map();
  const clientMap = new Map();
  for (const row of rows) {
    const model = row.model || row.request_model || "unknown";
    const countValue = numeric(row.request_count ?? row.count, 1);
    const modelItem = modelMap.get(model) || { model, count: 0, tokens: 0 };
    modelItem.count += countValue; modelItem.tokens += numeric(row.tokens ?? row.total_tokens, 0); modelMap.set(model, modelItem);
    const client = row.client_name || row.client_id || "unknown";
    const clientItem = clientMap.get(client) || { name: client, count: 0, tokens: 0 };
    clientItem.count += countValue; clientItem.tokens += numeric(row.tokens ?? row.total_tokens, 0); clientMap.set(client, clientItem);
  }
  return {
    window, bucket, since: new Date(sinceMs).toISOString(), until: new Date(untilMs).toISOString(),
    kpis: {
      requestCount,
      request_count: requestCount,
      successRate: success,
      success_rate: success,
      blockedCount: scopedLogs.filter(isBlockedRequest).length,
      blocked_count: scopedLogs.filter(isBlockedRequest).length,
      tokenCount,
      token_count: tokenCount,
      totalCost: Math.round((rows.reduce((n, x) => n + numeric(x.spend_usd ?? x.cost), 0) + Number.EPSILON) * 1e6) / 1e6,
    },
    trend,
    topClients: [...clientMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    topModels: [...modelMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    // The overview chart keys each point by `bucket`, while the aggregate
    // above keys the same rows by model. Keep both shapes from one source.
    modelTrend: usageBucket(rows, bucket, zoneOffsetMs).map((item) => ({ bucket: item.bucket, model: item.model, count: item.count, tokens: item.tokens })),
    recentBlocks: scopedLogs.filter(isBlockedRequest).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 20),
    wallet: (await backend.billing(user)).wallet,
    report_generated_at: new Date().toISOString(),
    report_stale: false,
  };
}
async function overviewFor(url: URL) {
  const params = url?.searchParams;
  const slice = ["time", "group", "account", "user", "model"].includes(params?.get("slice")!) ? params.get("slice") : "time";
  const granularity = params?.get("granularity") === "hour" ? "hour" : "day";
  const window = granularity === "hour" ? "24h" : "7d";
  const { users, clients, accounts, groups, rows } = await sharedDashboardSource('overview:7d', async () => {
    const [users, clients, accounts, groups, rows] = await Promise.all([
      store.collection("users"),
      store.collection("clients"),
      store.collection("oauthAccounts"),
      store.collection("groups"),
      consoleUsageRows(store, { since: new Date(Date.now() - 7 * 86400000).toISOString() }),
    ]);
    return { users, clients, accounts, groups, rows };
  });
  const span = granularity === "hour" ? 24 * 3600000 : 7 * 86400000;
  const until = Date.now();
  const since = until - span;
  const scoped = rows.filter((row) => {
    const timestamp = Date.parse((row.created_at || row.createdAt || "") as string);
    return Number.isFinite(timestamp) && timestamp >= since && timestamp <= until;
  });
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const userById = new Map(users.map((user) => [user.id, user]));
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const labelFor = (row: BackendRecord) => {
    const account = accountById.get(row.account_id || row.oauth_account_id);
    if (slice === "model") return row.request_model || row.model || "unknown";
    if (slice === "user") {
      const user = userById.get(row.user_id);
      return user?.username || user?.email || row.user_id || "unknown";
    }
    if (slice === "account") return account?.name || account?.email || row.account_id || "unassigned";
    if (slice === "group") {
      const groupId = row.group_id || account?.group_id || account?.group_ids?.[0] || clientById.get(row.client_id)?.group_id;
      return groupById.get(groupId)?.name || "未分组";
    }
    return granularity === "hour" ? "请求" : dateKey(row.created_at, "day").slice(0, 10);
  };
  const seriesMap = new Map();
  const tops = { users: new Map<unknown, RankedBucket>(), models: new Map<unknown, RankedBucket>(), clients: new Map<unknown, RankedBucket>(), blocks: new Map<unknown, RankedBucket>() };
  let requests = 0, successful = 0, blocked = 0, tokens = 0, cost = 0, official = 0, weighted = 0, cacheRead = 0, cacheWrite = 0, inputTokens = 0;
  for (const row of scoped) {
    const count = numeric(row.request_count, 1);
    const rowTokens = numeric(row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens) + numeric(row.cache_read) + numeric(row.cache_write));
    const rowCost = numeric(row.cost ?? row.spend_usd);
    const rowOfficial = numeric(row.cost_official) > 0 ? numeric(row.cost_official) : rowCost;
    const multiplier = numeric(row.billing_multiplier, rowOfficial > 0 ? rowCost / rowOfficial : 1);
    const status = numeric(row.status_code ?? row.response_status, 200);
    const isBlocked = isBlockedRequest(row);
    requests += count; tokens += rowTokens; cost += rowCost; official += rowOfficial; weighted += rowOfficial * multiplier;
    cacheRead += numeric(row.cache_read); cacheWrite += numeric(row.cache_write); inputTokens += numeric(row.input_tokens);
    if (isBlocked) blocked += count; else if (status < 400) successful += count;
    const t = dateKey(row.created_at, granularity);
    const label = labelFor(row);
    const key = `${t}\0${label}`;
    const item = seriesMap.get(key) || { t, label, v: 0, cost: 0, tokens: 0 };
    item.v += count; item.cost += rowCost; item.tokens += rowTokens; seriesMap.set(key, item);
    const bump = (map: Map<unknown, RankedBucket>, name: unknown, amount = count) => {
      const current = map.get(name) || { label: name, v: 0, cost: 0 };
      current.v += amount; current.cost += rowCost; map.set(name, current);
    };
    const user = userById.get(row.user_id);
    bump(tops.users, user?.username || user?.email || row.user_id || "unknown");
    bump(tops.models, row.request_model || row.model || "unknown");
    bump(tops.clients, row.client_name || clientById.get(row.client_id)?.name || row.client_id || "unknown");
    if (isBlocked) bump(tops.blocks, row.block_reason || "blocked");
  }
  const rank = (map: Map<unknown, RankedBucket>) => [...map.values()].sort((a, b) => b.v - a.v || b.cost - a.cost).slice(0, 10).map((item) => ({ ...item, cost: Math.round((item.cost + Number.EPSILON) * 1e6) / 1e6 }));
  const denominator = inputTokens + cacheRead + cacheWrite;
  const money = (value: number) => Math.round((value + Number.EPSILON) * 1e6) / 1e6;
  return {
    window, slice, granularity, since: new Date(since).toISOString(), until: new Date(until).toISOString(),
    kpis: {
      total: requests,
      successRate: requests ? successful / requests : 1,
      blocked,
      activeAccounts: accounts.filter((account) => account.status === "active" && !account.deleted_at).length,
      activeUsers: users.filter((user) => user.status === "active").length,
      totalTokens: tokens,
      total_cost: money(cost), totalCost: money(cost),
      official_cost: money(official), officialCost: money(official),
      avg_multiplier: official > 0 ? weighted / official : (requests ? 1 : null),
      avgMultiplier: official > 0 ? weighted / official : (requests ? 1 : null),
      cache_read: cacheRead, cache_write: cacheWrite, cacheRead, cacheWrite,
      cache_hit_rate: denominator ? cacheRead / denominator : null,
      cacheHitRate: denominator ? cacheRead / denominator : null,
    },
    series: [...seriesMap.values()].sort((a, b) => a.t.localeCompare(b.t) || a.label.localeCompare(b.label)).map((item) => ({ ...item, cost: money(item.cost) })),
    top: { users: rank(tops.users), models: rank(tops.models), clients: rank(tops.clients), blocks: rank(tops.blocks) },
    report_generated_at: new Date().toISOString(),
    report_stale: false,
  };
}
async function timedProbe(label: string, probe: () => unknown, timeoutMs = 4_000) {
  const started = process.hrtime.bigint();
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      Promise.resolve().then(probe),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("probe_timeout")), timeoutMs); }),
    ]);
    return { label, status: "ok", latency_ms: Number((Number(process.hrtime.bigint() - started) / 1e6).toFixed(3)), error: null };
  } catch (caught) { const cause = caught as RuntimeFailure;
    return { label, status: "error", latency_ms: Number((Number(process.hrtime.bigint() - started) / 1e6).toFixed(3)), error: cause?.message || "probe_failed" };
  } finally {
    clearTimeout(timer);
  }
}
async function systemComponents() {
  const generatedAt = new Date().toISOString();
  const components: ComponentStatus[] = [
    {
      key: "api",
      label: "API",
      status: "ok",
      latency_ms: 0,
      detail: `Node ${process.version} · ${Math.floor(process.uptime())}s`,
      error: null,
    },
    {
      key: "gateway",
      label: "Gateway",
      status: "ok",
      latency_ms: 0,
      detail: `网关进程运行中 · 已配置 workers=${getGatewayWorkers()}（当前进程不据此派生额外 worker）`,
      error: null,
    },
  ];

  const tlsSidecarUrl = String(process.env.TLS_SIDECAR_PROBE_URL || process.env.TLS_SIDECAR_URL || "").trim();
  if (!tlsSidecarUrl) {
    components.push({
      key: "tls_sidecar",
      label: "TLS Sidecar",
      status: "not_configured",
      latency_ms: null,
      detail: "未配置 TLS Sidecar 探测地址",
      error: null,
    });
  } else {
    const sidecar = await timedProbe("TLS Sidecar", async () => {
      const response = await fetch(tlsSidecarUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(4_000),
      });
      if (response.status >= 500) throw new Error(`sidecar_http_${response.status}`);
      return response.status;
    });
    components.push({
      key: "tls_sidecar",
      label: "TLS Sidecar",
      status: sidecar.status === "ok" ? "ok" : "error",
      latency_ms: sidecar.latency_ms,
      detail: sidecar.status === "ok" ? tlsSidecarUrl : null,
      error: sidecar.error,
    });
  }

  const postgresConfigured = store.constructor?.name === "PostgresStore";
  if (!postgresConfigured) {
    components.push({
      key: "postgres",
      label: "PostgreSQL",
      status: "not_configured",
      latency_ms: null,
      detail: `当前使用 ${store.constructor?.name || "JSON 存储"}`,
      error: null,
    });
  } else {
    const database = await timedProbe("PostgreSQL", () => store.collection("settings"));
    components.push({
      key: "postgres",
      label: "PostgreSQL",
      status: database.status === "ok" ? "ok" : "error",
      latency_ms: database.latency_ms,
      detail: database.status === "ok" ? "PostgreSQL 事务存储可用" : null,
      error: database.error,
    });
  }

  const redisConfigured = cache.constructor?.name === "RedisCache";
  if (!redisConfigured) {
    components.push({
      key: "redis",
      label: "Redis",
      status: "not_configured",
      latency_ms: null,
      detail: "未配置 REDIS_URL",
      error: null,
    });
  } else {
    const redis = await timedProbe("Redis", () => cache.ping());
    components.push({
      key: "redis",
      label: "Redis",
      status: redis.status === "ok" ? "ok" : "error",
      latency_ms: redis.latency_ms,
      detail: redis.status === "ok" ? "Redis 缓存可用" : null,
      error: redis.error,
    });
  }

  let profiles: Row[] = [];
  let templates: Row[] = [];
  let profileReadError: string | null = null;
  try {
    [profiles, templates] = await Promise.all([store.collection("tlsProfiles"), store.collection("disguiseTemplates")]);
  } catch (caught) { const cause = caught as RuntimeFailure;
    profileReadError = cause?.message || "TLS profile read failed";
  }
  const defaultProfile = profiles.find((profile) => profile?.is_default === true) || null;
  const boundTemplateCount = templates.filter((template) => Boolean(template?.tls_profile_id)).length;
  components.push({
    key: "tls_profiles",
    label: "TLS 指纹",
    status: profileReadError ? "error" : profiles.length === 0 ? "not_configured" : defaultProfile ? "ok" : "warn",
    latency_ms: null,
    detail: profileReadError
      ? null
      : profiles.length === 0
        ? "尚未配置 TLS 指纹"
        : `${profiles.length} 个配置 · ${boundTemplateCount} 个模板已绑定 · 默认 ${defaultProfile?.name || "未设置"}`,
    error: profileReadError,
    metrics: {
      profile_count: profiles.length,
      bound_template_count: boundTemplateCount,
      default_profile: defaultProfile?.name || null,
    },
  });

  return { generated_at: generatedAt, components };
}
function gatewayStatus() { return { status: "ok", oauth: "offline", pool: "ready", default_profile: "local", clients: [], detail: "本地离线网关运行正常", upstream: null, error: null }; }
function gatewayWorkers(workers = getGatewayWorkers()) { return { workers, configuredWorkers: workers, role: "primary", workerIndex: 0, error: null }; }
async function seedState() {
  await store.transact((state) => {
    if (!REPLICA_SNAPSHOT_DIR) {
      const legacyGroup = state.groups.length === 1 && state.groups[0]!.id === "grp_default" && state.groups[0]!.name === "默认组";
      if (legacyGroup) {
        state.groups[0] = structuredClone(TARGET_GROUP);
        const moveGroupId = (value: unknown) => Array.isArray(value) ? value.map((id) => id === "grp_default" ? TARGET_GROUP.id : id) : value;
        for (const account of state.oauthAccounts) {
          if (account.group_id === "grp_default") account.group_id = TARGET_GROUP.id;
          account.group_ids = moveGroupId(account.group_ids);
        }
        for (const client of state.clients) if (client.group_id === "grp_default") client.group_id = TARGET_GROUP.id;
        for (const policy of state.policyTemplates) policy.group_ids = moveGroupId(policy.group_ids) as unknown[];
      } else if (!state.groups.some((group) => group.id === TARGET_GROUP.id)) {
        state.groups.push(structuredClone(TARGET_GROUP));
      }

      if (!state.policyTemplates.some((policy) => policy.id === TARGET_DEFAULT_POLICY.id)) {
        const legacyPolicyIndex = state.policyTemplates.findIndex((policy) => policy.id === "policy_default" && policy.name === "default");
        if (legacyPolicyIndex >= 0) state.policyTemplates[legacyPolicyIndex] = structuredClone(TARGET_DEFAULT_POLICY);
        else state.policyTemplates.push(structuredClone(TARGET_DEFAULT_POLICY));
      }
    }

    // These two supplied Claude Code 2.1.290 defaults are project assets, not
    // replica-specific catalog data. Install them for both normal deployments
    // and deployments bootstrapped from a captured snapshot.
    installBundledClientDefaults(state);

    if (!REPLICA_SNAPSHOT_DIR) removeUnusedBootstrapPlan(state);
    recoverPolicyTemplateBindings(state);
  });
}

const resourceApi = createGenericResourceHandler({
  definitions: RESOURCES, store: store as unknown as GenericResourceDependencies['store'], backend, json, error, readJson, backendError,
  groupView, exposed, hashPassword, withTimestamps,
  checkLicenseCapacity: (kind, additional) => checkLicenseCapacity(store, kind, additional) as ReturnType<GenericResourceDependencies['checkLicenseCapacity']>,
  assertLicenseCapacityInState: assertLicenseCapacityInState as unknown as GenericResourceDependencies['assertLicenseCapacityInState'],
});

async function componentVersion() {
  const version = store.consoleReadVersion ? await store.consoleReadVersion() : { namespace: DATA_FILE, configuration: 'local' };
  return { namespace: version.namespace, revision: version.configuration };
}
const componentReads = new ConsoleReadModels('system-components', {
  readVersion: componentVersion,
  load: async now => {
    const version = await componentVersion();
    return { ...version, capturedAt: now, body: await systemComponents() };
  },
}, { cache, pollIntervalMs: 5000, refreshIntervalMs: 10_000, maxAgeMs: 15_000 });
async function preparedSystemComponents() {
  const prepared = await componentReads.latest();
  return prepared?.body ?? systemComponents();
}
async function systemApi(req: RuntimeRequest, res: RuntimeResponse, u: HttpUser, url: URL) {
  const p = url.pathname.slice(4);
  if (!p.startsWith("/admin/system/")) return false;
  if (!admin(u)) return error(res, 403, "forbidden");
  if (req.method === "GET" && p === "/admin/system/info") return json(res, 200, getSystemInfo());
  if (req.method === "GET" && p === "/admin/system/components") return json(res, 200, await preparedSystemComponents());
  if (req.method === "GET" && p === "/admin/system/gateway") return json(res, 200, gatewayStatus());
  if (req.method === "GET" && p === "/admin/system/gateway/workers") return json(res, 200, gatewayWorkers());
  if (req.method === "POST" && p === "/admin/system/gateway/workers") {
    const b = await readJson(req);
    const workers = Number(b.workers);
    if (!Number.isInteger(workers) || workers < 1 || workers > 64) return error(res, 400, "invalid_workers", "workers must be an integer from 1 to 64");
    setGatewayWorkers(workers);
    return json(res, 200, gatewayWorkers());
  }
  if (req.method === "POST" && p === "/admin/system/reload") return json(res, 200, await reloadSystemConfiguration(store));
  return false;
}

async function special(req: RuntimeRequest, res: RuntimeResponse, u: HttpUser, url: URL) {
  const p = url.pathname.slice(4);
  if (p === "/me/logs" && req.method === "GET") {
    const captured = await snapshotSummary("logs", u);
    if (captured && !url.searchParams.has("since") && !url.searchParams.has("until") && !url.searchParams.has("cursor_id") && !url.searchParams.has("cursor_at")) return json(res, 200, captured);
    const limit = Math.min(1000, Math.max(1, Number(url.searchParams.get("limit") || 100)));
    const rows = store.historyWindow
      ? await store.historyWindow("logs", { userId: String(u.id), clientId: url.searchParams.get("client_id"), since: url.searchParams.get("since"), until: url.searchParams.get("until"), limit: limit + 1, cursorAt: url.searchParams.get("cursor_at"), cursorId: url.searchParams.get("cursor_id") })
      : await store.find("logs", (x) => x.user_id === u.id);
    const items = rows.slice(0, limit).map(row => withoutRequestDetail(row));
    const last = items.at(-1);
    return json(res, 200, { items, cursor: last && rows.length > limit ? { createdAt: last.created_at, id: last.id } : null });
  }
  if (p === "/me/usage" && req.method === "GET") {
    const range = url.searchParams.get("range");
    const captured = await snapshotSummary("usage", u);
    // The all-range export is the console's initial full-history request in the
    // captured target. Time-bounded requests continue to use local records.
    if (captured && (range === "all" || (!range && !url.searchParams.has("since") && !url.searchParams.has("until")))) return json(res, 200, captured);
    return json(res, 200, { buckets: usageBucket(await userUsageRows(u.id, range || "24h"), "day") });
  }
  if (p === "/me/dashboard" && req.method === "GET") {
    const captured = await snapshotSummary("dashboard", u);
    const window = url.searchParams.get("window") || "24h";
    if (captured && window === "24h") return json(res, 200, captured);
    return json(res, 200, await dashboardFor(u, window));
  }
  if (p === "/admin/vendor-usage" && req.method === "GET") return json(res, 200, { days: [], accounts: [], model_usage: { opus: 0, fable: 0 }, model_usage_generated_at: new Date().toISOString() });
  if (p === "/admin/overview" && req.method === "GET") return json(res, 200, await overviewFor(url));
  if (p === "/admin/settings" && req.method === "GET") {
    const settings = await store.collection("settings");
    const smtpKeys = new Set(["smtp_config", "smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass", "smtp_from"]);
    const savedRetention = settings.find(row => row.key === REQUEST_LOG_RETENTION_KEY && !row.deleted_at);
    const retention = { ...savedRetention, key: REQUEST_LOG_RETENTION_KEY, value: String(readRequestLogRetentionDays(settings)) };
    return json(res, 200, [...settings.filter((row) => row.key !== "auth_enabled_methods" && row.key !== REQUEST_LOG_RETENTION_KEY && !smtpKeys.has(row.key as string)).map(publicLicenseSetting).map(publicKafkaSetting), authMethodsSetting(settings as AuthSetting[], configuredAuthMethods), retention]);
  }
  if (p === "/admin/settings/auth_enabled_methods" && req.method === "GET") {
    const settings = await store.find("settings", (x) => x.key === "auth_enabled_methods");
    return json(res, 200, authMethodsSetting(settings as AuthSetting[], configuredAuthMethods));
  }
  if (p === "/admin/settings/console-identifier" && req.method === "GET") return json(res, 200, { value: "" });
  if (p === "/admin/settings/inbound-moderation" && req.method === "GET") return json(res, 200, { enabled: false, api_base_url: "", api_key: "", model: "" });
  if (p === "/admin/settings/request-log-categories" && req.method === "GET") return json(res, 200, { categories: [] });
  if (p === "/admin/settings/smtp" || p === "/admin/settings/smtp/test") return false;
  if (p.startsWith("/admin/settings/") && ["PUT", "PATCH"].includes(req.method!)) {
    const key = decodeURIComponent(p.slice("/admin/settings/".length));
    if ([LICENSE_SETTING_KEY, LICENSE_CONFIGURATION_KEY].includes(key)) return error(res, 400, "license_settings_managed", "Use the validated /admin/license endpoints to update license configuration");
    if (key === LICENSE_INSTANCE_SETTING_KEY) return error(res, 403, "license_instance_managed", "License instance identity is managed by the deployment and cannot be changed.");
    if (key === "monitoring_kafka_config") return error(res, 400, "kafka_settings_managed", "Use /admin/log-export/kafka to validate and save Kafka configuration");
    const b = await readJson(req);
    if (key === "auth_enabled_methods") {
      const setting = await writeAuthMethods(store as unknown as AuthMethodsStore, b.value);
      return setting
        ? json(res, 200, setting)
        : error(res, 400, "invalid_auth_methods", "At least one supported authentication method must be enabled");
    }
    if (key === 'two_factor_enabled') {
      const value = b.value === true || String(b.value ?? '').toLowerCase() === 'true'
        ? 'true' : b.value === false || String(b.value ?? '').toLowerCase() === 'false' ? 'false' : null;
      if (value === null) return error(res, 400, 'invalid_two_factor_setting', 'two_factor_enabled must be true or false');
      const record = await store.transact(state => {
        const existing = state.settings.find(row => row.key === key);
        const now = new Date().toISOString();
        const next = { id: existing?.id || makeId('setting_'), key, value, created_at: existing?.created_at || now, updated_at: now };
        if (existing) Object.assign(existing, next); else state.settings.push(next);
        if (value === 'true') for (const session of state.sessions || []) if (!session.revoked_at) Object.assign(session, { revoked_at: now, updated_at: now });
        return next;
      });
      return json(res, 200, record);
    }
    const found = (await store.find("settings", (x) => x.key === key))[0];
    if (found) return json(res, 200, await store.update("settings", found.id, (x) => ({ ...x, value: b.value ?? b, updated_at: new Date().toISOString() })));
    const x = withTimestamps({ id: makeId("setting_"), key, value: b.value ?? b }, { create: true });
    await store.insert("settings", x);
    return json(res, 200, x);
  }
  return false;
}

async function kibanaProxy(req: RuntimeRequest, res: RuntimeResponse, url: URL) {
  const user = await current(req, { touch: true });
  if (!user) return error(res, 401, "invalid_token", "Invalid or expired token");
  if (user.role !== "admin") return error(res, 403, "forbidden", "Platform administrator role required");
  if (licenseEnforcementEnabled()) {
    const access = await checkLicenseAccess(store).catch(() => ({ allowed: false, reason: "license_revocation_unavailable" }));
    if (access.allowed !== true) return error(res, 402, access.reason || "license_invalid", access.reason || "License is not active");
  }
  let requestBody = undefined;
  if (!["GET", "HEAD"].includes(req.method!)) {
    try { requestBody = (await body(req)).toString("utf8"); } catch (caught) { const cause = caught as RuntimeFailure; return error(res, cause.statusCode || 400, "invalid_request", cause.message); }
  }
  const result = await proxyKibanaRequest(`${url.pathname}${url.search}`, {
    method: req.method,
    headers: req.headers,
    body: requestBody,
  }) as {response?: Response | null; code?: string; message?: unknown; status: number; headers?: Record<string, string>; body?: Buffer};
  if (!result.response) return error(res, 503, result.code || "kibana_unavailable", result.message || "Kibana unavailable");
  const headers = {
    ...result.headers,
    // The outer console embeds Kibana in an iframe.  The process-wide
    // security defaults intentionally deny framing for ordinary pages, but
    // this authenticated reverse-proxy route is the one documented same-
    // origin framing exception.  Keep the exception scoped to Kibana and do
    // not weaken the rest of the console.
    "content-security-policy": kibanaFramePolicy(result.headers?.["content-security-policy"]),
    ...(result.headers?.["content-security-policy-report-only"] ? { "content-security-policy-report-only": kibanaFramePolicy(result.headers["content-security-policy-report-only"]) } : {}),
    "x-frame-options": "SAMEORIGIN",
    "content-length": String(result.body?.length || 0),
  };
  res.writeHead(result.status, headers);
  if (req.method === "HEAD") res.end(); else res.end(result.body);
}
// Assigned during startup after persistence/cache hydration.  Keeping a
// nullable binding lets /readyz safely report the brief pre-worker startup
// window without triggering a temporal-dead-zone error if a probe arrives
// immediately after listen().
let onboardingWorker: ReturnType<typeof startOnboardingWorker> | null = null;
let prefetchConsolePaths: ((paths: string[], actor: BackendRecord) => void) | undefined;
const consoleDependencies: ConsoleHttpDependencies = {
    json, error, readJson, backendError, requestOrigin, corsAllowed, allowedCorsHeaders, requireUser,
    licenseEnforcementEnabled, checkLicenseAccess: () => checkLicenseAccess(store),
    auth: {
      backend: backend as unknown as HttpAuthService, json, error, readJson, backendError, setSession, clearSession, token, current, requireUser, publicAuthUser,
      loginKey, loginLimit, recordLoginFailure, clearLoginFailures, licenseEnforcementEnabled,
      checkLicenseAccess: () => checkLicenseAccess(store), readAuthMethods: () => backend.publicAuthMethods(),
      admitAuthRequest: (request, action, identifier) => authAdmission.admit(clientIp(request), action, identifier),
      consoleIdentifier: CAPTURED["public/console-identifier"],
      publicKeyUsage: (req, res, url) => handlePublicKeyUsageApi({ req, res, url, store, json, error, readJson }),
    },
    clients: { backend: backend as unknown as ClientHttpDependencies['backend'], json, error, readJson, backendError },
    management: { backend: backend as unknown as ManagementHttpDependencies['backend'], store, json, error, readJson, backendError, publicClient, withTimestamps },
    billing: (req, res, url, user) => handleBillingApi({ req, res, url, user, backend, json, error, readJson }),
    special,
    newBuild: (req, res, u, url) => handleNewBuildApi({ req, res, url, store, u, json, error, readJson }),
    extended: (req, res, u, url) => handleExtendedAdminApi({ req, res, url, store, json, error, readJson, text, u, modelDiscovery: claudeGateway.models,
      prefetchConsolePaths: (paths: string[], actor: BackendRecord) => prefetchConsolePaths?.(paths, actor),
      revalidateAccountReportUser: async () => {
        const live = await current(req);
        if (!live || adminRouteAllowed(live,'/admin/oauth-accounts/events','GET') !== true) return null;
        if (licenseEnforcementEnabled() && (await checkLicenseAccess(store)).allowed !== true) return null;
        return live;
      },
    } as unknown as ExtendedContext),
    monitoring: (req, res, u, url) => handleMonitoringApi({ req, res, u, url, store, cache, json, error: error as import('../domain/monitoring-contracts.js').MonitoringError, readJson, text }),
    consoleUsage: (req, res, u, url) => handleConsoleUsageApi({ req, res, url, store, u, json, error }),
    system: systemApi, resources: resourceApi,
};
const business = createConsoleBusinessHandler(consoleDependencies);
const preparedMonitoring = createPreparedMonitoringReads(store, cache);
const consoleSnapshots = new ConsoleSnapshots({
  readVersion: () => store.consoleReadVersion ? store.consoleReadVersion() : Promise.resolve({ namespace: DATA_FILE, configuration: 'local', history: 'local' }),
  user: id => backend.getUser(id) as Promise<HttpUser | null>,
  load: async (pathname, actor, signal) => {
    const req = new IncomingMessage(new Socket()); req.method = 'GET'; req.url = `/api${pathname}`;
    const res = new ServerResponse(req), result = { status: 404, value: undefined as unknown };
    const abort = () => { req.destroy(); res.destroy(); };
    signal?.addEventListener('abort', abort, { once: true });
    preparedResponses.set(res, result);
    try { await business(req, res, actor, new URL(req.url, 'http://console.local')); }
    finally { signal?.removeEventListener('abort', abort); preparedResponses.delete(res); req.destroy(); }
    return result;
  },
});
prefetchConsolePaths = (paths, actor) => consoleSnapshots.prefetch(paths, actor as unknown as HttpUser);
const consoleEventConnections = new Set<() => void>();
consoleDependencies.prepared = async (req, res, actor, url) => {
  const pathname = url.pathname.slice(4);
  if (req.method === 'GET' && pathname === '/me/console-bootstrap') {
    json(res, 200, await consoleSnapshots.bootstrap(actor)); return true;
  }
  if (req.method === 'GET' && pathname === '/me/console-events') {
    const identity = consolePrincipal(actor);
    let closed = false, checking = false, last = '';
    const close = () => {
      if (closed) return;
      closed = true; clearInterval(timer); unsubscribe(); consoleEventConnections.delete(close);
      req.removeListener('aborted', close); res.removeListener('close', close); res.removeListener('error', close);
      if (!res.writableEnded) res.end();
    };
    const send = () => {
      if (closed || res.destroyed || res.writableEnded) return close();
      const status = consoleSnapshots.status();
      if (last === status.version) return;
      last = status.version;
      if (!res.write(`event: console-update\ndata: ${JSON.stringify(status)}\n\n`)) close();
    };
    const timer = setInterval(() => {
      if (checking || closed) return;
      checking = true;
      void (async () => {
        const live = await current(req);
        if (!live || consolePrincipal(live) !== identity) return close();
        if (licenseEnforcementEnabled() && (await checkLicenseAccess(store)).allowed !== true) return close();
        if (!closed && !res.write(': heartbeat\n\n')) return close();
        send();
      })().catch(close).finally(() => { checking = false; });
    }, 15_000);
    timer.unref();
    const unsubscribe = consoleSnapshots.subscribe(send);
    consoleEventConnections.add(close);
    req.once('aborted', close); res.once('close', close); res.once('error', close);
    res.setTimeout(0);
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', connection: 'keep-alive' });
    res.flushHeaders(); send(); return true;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.once('finish', () => { if (res.statusCode < 400) { consoleSnapshots.invalidate(); preparedMonitoring.invalidate(); void componentReads.refresh(true); } });
    return false;
  }
  const saved = await consoleSnapshots.read(pathname + url.search, actor).catch(() => null);
  if (saved) { json(res, 200, saved.value, { 'x-console-snapshot-at': saved.captured_at }); return true; }
  preparedReads.set(res, { path: pathname + url.search, actor, guard: consoleSnapshots.begin() });
  return false;
};
const routes = createGatewayHttpRouter({
  host: HOST, port: PORT, requestTimeoutMs: REQUEST_TIMEOUT_MS,
  upstreamTimeoutMs: upstreamTimeouts().totalMs,
  applyHttpHeaders, auditRequest, requestOrigin, corsAllowed, json, error, backendError,
  storeRead: () => store.readCollections ? store.readCollections([]) : store.read(), cachePing: () => cache.ping(),
  workerStatus: () => {
    const status = onboardingWorker?.status?.() ?? { enabled: false, running: false };
    return { initialized: onboardingWorker !== null, enabled: status.enabled === true, running: status.running === true };
  },
  messages: (req, res, countTokens) => claudeGateway.handle(req, res, { ...countTokens ? { countTokens: true } : {}, clientIp: clientIp(req) }),
  models: (req, res) => claudeGateway.handleModels(req, res),
  kibana: kibanaProxy,
  console: consoleDependencies,
});
await backend.init();
await cache.init();
await seedState();
// Load the persisted desired Kafka configuration before the listener accepts
// requests. Event publishers otherwise have no way to consume a saved console
// configuration on a cold restart.
await hydrateKafkaRuntime(store);
await resumeProxyTestRuns(store as unknown as ProxyStore);
const developmentAccounts = await initializeDevelopmentAccounts(store, { env: process.env });
if (developmentAccounts.enabled) {
  console.log(`Local development accounts: ${developmentAccounts.created} created, ${developmentAccounts.existing} existing, ${developmentAccounts.conflicts} conflicts, ${developmentAccounts.blocked} blocked`);
}
const productionAdmin = await initializeProductionAdmin(store, { env: process.env });
if (productionAdmin.enabled) {
  console.log(`Production administrator: ${productionAdmin.created} created, ${productionAdmin.existing} existing login account(s) left unchanged`);
}
const modelPricing = await ensureDefaultModelPricing(store as unknown as DefaultPricingStore);
if (modelPricing.created) console.log(`Claude model pricing: ${modelPricing.created} default price row(s) created`);
store.startAccountReportSnapshots?.();
preparedMonitoring.start();
consoleSnapshots.start();
componentReads.start();
claudeGateway.models.start();
// The account cards render Anthropic's own quota percentages, so the stored
// usage snapshot has to be re-read on a schedule; otherwise the bars and the
// "用量 … 更新" timestamp stay frozen at import time.
const usageRefreshEnabled = String(process.env.CLAUDE_USAGE_REFRESH_ENABLED ?? "true").trim().toLowerCase() !== "false";
const usageRefresh = usageRefreshEnabled
  ? startUsageRefreshScheduler({
      store,
      intervalMs: Number(process.env.CLAUDE_USAGE_REFRESH_MS) || 10 * 60 * 1000,
      concurrency: Number(process.env.CLAUDE_USAGE_REFRESH_CONCURRENCY) || 3,
      firstDelayMs: Number(process.env.CLAUDE_USAGE_REFRESH_FIRST_DELAY_MS) || 60 * 1000,
      log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", ...entry })),
    })
  : null;
const alertScheduler = startAlertScheduler({ store, log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), ...entry })) });
const requestLogRetention = startRequestLogRetention({
  store,
  onPruned: () => { preparedMonitoring.invalidate(); consoleSnapshots.invalidate(); },
  log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), ...entry })),
});
onboardingWorker = startOnboardingWorker({
  store,
  env: process.env,
  log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", ...entry })),
});
const licenseAutoRenewal = startLicenseAutoRenewal(store, {
  env: process.env,
  log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), ...entry })),
});
async function close() {
  licenseAutoRenewal.stop();
  await requestLogRetention.stop();
  closeAccountReportEvents(store);
  await store.stopAccountReportSnapshots?.();
  for (const close of [...consoleEventConnections]) close();
  await Promise.all([consoleSnapshots.stop(), preparedMonitoring.stop(), componentReads.stop()]);
  usageRefresh?.stop();
  await Promise.allSettled([alertScheduler.stop(), onboardingWorker?.stop(), claudeGateway.models.stop()]);
  await closeKafkaTransport().catch(() => undefined);
  await cache.close().catch(() => undefined);
  await store.close?.();
  await accessLogSink.flush();
}
return { routes, close, store, backend, cache,
  http: { host: HOST, port: PORT, requestTimeout: REQUEST_TIMEOUT_MS, headersTimeout: HEADERS_TIMEOUT_MS, keepAliveTimeout: KEEP_ALIVE_TIMEOUT_MS } };
}
