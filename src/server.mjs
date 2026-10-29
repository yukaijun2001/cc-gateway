#!/usr/bin/env node
import { LICENSE_SETTING_KEY, LICENSE_INSTANCE_SETTING_KEY, publicLicenseSetting, checkLicenseAccess, checkLicenseCapacity, assertLicenseCapacityInState, licenseEnforcementEnabled } from "./backend/license-service.mjs";
import { LICENSE_CONFIGURATION_KEY } from "./backend/license-config.mjs";
import http from "node:http";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createConfiguredStore, createConfiguredCache } from "./backend/adapters.mjs";
import { BackendError, BackendService, hashPassword } from "./backend/service.mjs";
import { defaultGroup, defaultUser, publicClient, publicUser, publicAuthUser, publicOAuthAccount, withTimestamps, makeId } from "./backend/schema.mjs";
import { consoleLog, consoleUsageRows, handleConsoleUsageApi, handlePublicKeyUsageApi } from "./backend/console-data.mjs";
import { handleNewBuildApi } from "./backend/new-build-api.mjs";
import { handleExtendedAdminApi } from "./backend/extended-api.mjs";
import { templateInput } from "./backend/account-policy-templates.mjs";
import { handleMonitoringApi, hydrateKafkaRuntime, reloadSystemConfiguration, publicKafkaSetting } from "./backend/monitoring-api.mjs";
import { closeKafkaTransport } from "./backend/integrations.mjs";
import { handleBillingApi } from "./backend/billing-http.mjs";
import { authMethodsSetting, readAuthMethods, writeAuthMethods } from "./backend/auth-methods.mjs";
import { hydrateSecrets, DEFAULT_SECRET_NAMES } from "./backend/secrets.mjs";
import { createClaudeGateway } from "./backend/claude-gateway.mjs";
import { createCurlFetch, createUtlsFetch } from "./backend/curl-fetch.mjs";
import { loadReplicaSeed } from "./backend/replica-seed.mjs";
import { initializeDevelopmentAccounts, initializeProductionAdmin } from "./backend/development-accounts.mjs";
import { resumeProxyTestRuns } from "./backend/proxy-test-runs.mjs";
import { startUsageRefreshScheduler } from "./backend/usage-refresh-scheduler.mjs";
import { startAlertScheduler } from "./backend/alert-scheduler.mjs";
import { startOnboardingWorker } from "./backend/onboarding-worker.mjs";
import { TARGET_DEFAULT_POLICY, TARGET_GROUP, TARGET_PLAN } from "./backend/target-catalog.mjs";
import { resolveClientIp } from "./backend/ip-allowlist.mjs";
import { installBundledClientDefaults } from "./backend/bundled-client-defaults.mjs";
import { ensureDefaultModelPricing } from "./backend/default-model-pricing.mjs";
import { getGatewayWorkers, setGatewayWorkers } from "./backend/runtime-config.mjs";
import { proxyKibanaRequest, kibanaFramePolicy } from "./backend/kibana-adapter.mjs";
import { createAccessLogSink } from "./backend/access-log-sink.mjs";
import { getSystemInfo } from "./backend/system-info.mjs";
await hydrateSecrets({ names: DEFAULT_SECRET_NAMES });
const accessLogSink = createAccessLogSink();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_ROOT = path.join(HERE, "public");
const args = process.argv.slice(2);
const flag = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : f; };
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
const positiveInteger = (value, fallback) => { const parsed = Number(value); return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback; };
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
const loginFailures = new Map();
const configuredAuthMethods = String(process.env.LOCAL_AUTH_METHODS || "magic_code")
  .split(",").map((method) => method.trim()).filter((method) => ["magic_code", "password_login", "password_register"].includes(method));
const CAPTURED = { "auth/methods": { methods: [...new Set(configuredAuthMethods)] }, "public/console-identifier": { value: "" } };
const MIME = new Map([[".html", "text/html; charset=utf-8"], [".js", "application/javascript; charset=utf-8"], [".mjs", "application/javascript; charset=utf-8"], [".css", "text/css; charset=utf-8"], [".json", "application/json; charset=utf-8"], [".svg", "image/svg+xml"], [".woff2", "font/woff2"], [".png", "image/png"], [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".webp", "image/webp"]]);
// 镜像把 Google Fonts 的 CSS 存成了无扩展名文件（assets/fonts.googleapis.com/css2@@<hash>，内容已重写为本地 woff2）。
// 没有扩展名时 Chrome 会以 octet-stream 的严格 MIME 检查拒绝应用样式表，字体因此静默回落到系统字体。
const EXTENSIONLESS_CSS = /^css2@@[0-9a-z]+$/;
const REPLICA_SNAPSHOT_DIR = process.env.REPLICA_SNAPSHOT_DIR || "";
const store = createConfiguredStore({
  dataFile: DATA_FILE,
  env: process.env,
  // A snapshot is opt-in so ordinary development and all isolated tests keep
  // their empty local state. On a fresh DATA_FILE, the captured public DTOs
  // make the console immediately resemble the inspected target instance.
  seed: REPLICA_SNAPSHOT_DIR ? () => loadReplicaSeed(REPLICA_SNAPSHOT_DIR) : null,
});
// Redis is an optional cache seam. In the production Compose profile it is
// configured and initialized at startup, making dependency failures visible
// before nginx begins routing traffic; local tests safely use NullCache.
const cache = createConfiguredCache({ env: process.env });
const backend = new BackendService(store, {
  env: {
    ...process.env,
    OFFLINE_ADMIN_ID: process.env.OFFLINE_ADMIN_ID || "offline-admin",
    OFFLINE_USER_ID: process.env.OFFLINE_USER_ID || "offline-user",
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
  ...(upstreamTransport === "fetch" ? {} : { fetchImpl: upstreamTransport === "utls" ? createUtlsFetch() : createCurlFetch() }),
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

function requestId(value) { return typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : randomUUID(); }
function clientIp(req) {
  return resolveClientIp(req.headers, req.socket.remoteAddress, { trustProxy: TRUST_PROXY });
}
function requestOrigin(req) { const raw = req.headers.origin; if (!raw) return null; try { return new URL(String(raw)).origin; } catch { return "invalid"; } }
function sameOrigin(req, origin) { const proto = TRUST_PROXY ? String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim() : (req.socket.encrypted ? "https" : "http"); return origin === `${proto}://${req.headers.host}`; }
function corsAllowed(req, origin) { return !origin || sameOrigin(req, origin) || CORS_ORIGINS.has(origin); }
function applyHttpHeaders(req, res) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  const secureTransport = req.socket.encrypted || (TRUST_PROXY && String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https");
  if (secureTransport) res.setHeader("strict-transport-security", "max-age=31536000; includeSubDomains");
  const id = requestId(req.headers["x-request-id"]);
  req.requestId = id;
  res.setHeader("x-request-id", id);
  const origin = requestOrigin(req);
  if (origin && corsAllowed(req, origin)) {
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("access-control-allow-credentials", "true");
    res.setHeader("vary", "Origin");
  }
  return origin;
}
function auditRequest(req, res, startedAt) {
  if (!LOG_HTTP) return;
  const record = { timestamp: new Date().toISOString(), level: "info", event: "http_request", request_id: req.requestId, method: req.method, path: String(req.url || "/").split("?")[0], status: res.statusCode, duration_ms: Number((Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(3)), remote_ip: clientIp(req), user_agent: req.headers["user-agent"] || null };
  process.stdout.write(`${JSON.stringify(record)}\n`);
  accessLogSink.write(record);
}
function loginKey(req, kind, identifier) { return hash(`${clientIp(req)}\0${kind}\0${String(identifier || "").trim().toLowerCase()}`); }
function loginLimit(key, now = Date.now()) {
  const state = loginFailures.get(key);
  if (!state) return null;
  if (state.lockedUntil > now) return Math.max(1, Math.ceil((state.lockedUntil - now) / 1000));
  if (state.windowStarted + LOGIN_WINDOW_MS <= now) loginFailures.delete(key);
  return null;
}
function recordLoginFailure(key, now = Date.now()) {
  const previous = loginFailures.get(key);
  const state = !previous || previous.windowStarted + LOGIN_WINDOW_MS <= now ? { count: 0, windowStarted: now, lockedUntil: 0 } : previous;
  state.count += 1;
  if (state.count >= LOGIN_MAX_FAILURES) state.lockedUntil = now + LOGIN_LOCK_MS;
  loginFailures.set(key, state);
  return state.lockedUntil > now ? Math.max(1, Math.ceil((state.lockedUntil - now) / 1000)) : null;
}
function clearLoginFailures(key) { loginFailures.delete(key); }
function allowedCorsHeaders(value) {
  const allowed = new Set(["accept", "authorization", "content-type", "x-request-id"]);
  return String(value || "content-type, authorization, x-request-id").split(",").map((header) => header.trim().toLowerCase()).filter((header) => /^[a-z0-9-]+$/.test(header) && allowed.has(header)).join(", ");
}

function json(res, status, value, extra = {}) { const body = JSON.stringify(value); res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra, "content-length": Buffer.byteLength(body) }); if (res.req?.method === "HEAD") res.end(); else res.end(body); }
function error(res, status, code, message = code, extra = {}) { return json(res, status, { error: code, message }, extra); }
function backendError(res, cause) { if (cause instanceof BackendError) return error(res, cause.status, cause.code, cause.message); throw cause; }
function text(res, status, value) { const body = String(value); res.writeHead(status, { "content-type": "text/plain; charset=utf-8", "content-length": Buffer.byteLength(body) }); res.end(body); }
function cookies(raw = "") { return Object.fromEntries(raw.split(";").map((x) => { const i = x.indexOf("="); return i > 0 ? [x.slice(0, i).trim(), decodeURIComponent(x.slice(i + 1).trim())] : null; }).filter(Boolean)); }
function token(req) { const a = req.headers.authorization || ""; return /^Bearer\s+/i.test(a) ? a.replace(/^Bearer\s+/i, "").trim() : cookies(req.headers.cookie).offline_session || null; }
async function current(req, options = {}) { const t = token(req); return t ? backend.resolveSession(t, options) : null; }
function admin(u) { return u?.role === "admin"; }
function vendor(u) { return u?.role === "vendor"; }
function accountViewer(u) { return !admin(u) && !vendor(u) && (u?.role === "account_viewer" || (Array.isArray(u?.permissions) && u.permissions.includes("account_pool_view"))); }
function canAdmin(u) { return admin(u) || vendor(u) || accountViewer(u); }
function canVendorAdmin(u) { return admin(u) || (vendor(u) && u.vendor_role === "admin"); }

// The captured UI has a deliberately narrow vendor console.  Keep the HTTP
// boundary aligned with that route tree instead of relying on the client to
// hide platform-admin pages.  Vendors can operate their own account/proxy
// pool and read the catalogs needed by those screens; platform configuration,
// billing, monitoring, and user management remain administrator-only.
function vendorCatalogRead(pathname, method) {
  if (!/^(GET|HEAD)$/i.test(method)) return false;
  return pathname === "/admin/groups" ||
    pathname === "/admin/account-policy-templates" ||
    pathname === "/admin/cc-disguise-templates" ||
    pathname === "/admin/cc-disguise-templates/system/default";
}

// Top-level /admin segments a supplier administrator may reach at all. Every
// other segment answers "Admin access required" — the target returns that same
// string both for platform consoles present in its bundle and for segments that
// do not exist at all (probed 2026-10-25).
const SUPPLIER_ADMIN_SEGMENTS = new Set([
  "oauth-accounts",
  "archived-accounts",
  "outbound-proxies",
  "vendor-usage",
  "vendors",
  "groups",
  "account-policy-templates",
  "cc-disguise-templates",
]);

// Routes that only the platform administrator may reach.  A vendor hitting one
// of these receives the generic "Admin access required" instead of the
// supplier-specific denial; the split was captured on 2026-10-25.
const PLATFORM_ADMIN_ONLY = [
  /^\/admin\/(?:settings|system|system-monitor|users|plans|subscriptions|campaigns|alerts|invoices|license|log-export|network-quality|sk-onboarding|clients|docker-console|tls-profiles|claude-openai-model-mappings|proxy-error-events|metrics|key-usage|host-metrics|host-monitor|kibana|policy-templates|onboarding|moderation-logs|cc-disguise|account-lifecycle|request-logs|proxy-errors|account|accounts|openai-accounts|model-mappings|features|audit|audit-logs|logs|requests|usage|usage-stats|overview|wallets|proxies)(?:\/|$)/,
];

// Returns `true` when the route is allowed, otherwise the exact 403 message the
// target uses for that caller class.  Platform-only consoles answer "Admin
// access required" even for vendor administrators; every other supplier denial
// uses the supplier-specific string.  Both were captured 2026-10-25.
function adminRouteAllowed(user, pathname, method) {
  if (admin(user)) return true;
  if (accountViewer(user)) {
    return /^(GET|HEAD)$/i.test(method) &&
      (/^\/admin\/oauth-accounts(?:\/|$)/.test(pathname) || pathname === "/admin/groups");
  }
  if (!vendor(user)) return "Admin access required";
  if (PLATFORM_ADMIN_ONLY.some((re) => re.test(pathname))) return "Admin access required";
  const segment = pathname.slice("/admin/".length).split("/")[0];
  // A segment the supplier console never exposes reports the platform message
  // even though nothing is registered there; only supplier-known segments use
  // the supplier-specific denial.
  if (!SUPPLIER_ADMIN_SEGMENTS.has(segment)) return "Admin access required";
  if (segment === "oauth-accounts") return true;
  if (segment === "archived-accounts") return true;
  // Proxy permissions are enforced inside handleOutboundProxyApi, which needs
  // per-row ownership.  Keep the route reachable here so the module can answer
  // with the target's exact 403/404 split instead of a blanket denial.
  if (segment === "outbound-proxies") return true;
  if (segment === "vendor-usage") return true;
  // The supplier console has three operator roles: vendor administrators and
  // vendor agents (总代理) share the supplier vendor roster; agents only see
  // their own members (enforced inside extended-api).
  if (segment === "vendors") return ["admin", "agent"].includes(user.vendor_role);
  return vendorCatalogRead(pathname, method) || "Not available for vendor accounts";
}
function cookieSuffix() { return `Path=/; HttpOnly; SameSite=Lax${COOKIE_SECURE ? "; Secure" : ""}`; }
function setSession(res, t) { res.setHeader("set-cookie", `offline_session=${encodeURIComponent(t)}; Max-Age=${Math.max(1, Math.floor(SESSION_TTL_MS / 1000))}; ${cookieSuffix()}`); }
function clearSession(res) { res.setHeader("set-cookie", `offline_session=; Max-Age=0; ${cookieSuffix()}`); }
function safe(u) { return publicUser(u); }
async function body(req) {
  const declared = Number(req.headers["content-length"]);
  if (Number.isFinite(declared) && declared > MAX_BODY) throw Object.assign(new Error("request body too large"), { statusCode: 413 });
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw Object.assign(new Error("request body too large"), { statusCode: 413 }); chunks.push(c); }
  return Buffer.concat(chunks);
}
// Target parity (probed 2026-10-25): the upstream is Express + body-parser, so
// a malformed body answers `{"error":"<V8 JSON.parse message>"}` with no
// `message` key, and a body that parses to a non-object (null, string, number,
// boolean) answers body-parser's strict-mode wording instead of a domain error.
async function readJson(req) {
  const b = await body(req);
  if (!b.length) return {};
  const text = b.toString("utf8");
  const first = text.trimStart()[0];
  // body-parser strict mode: a payload must start with `{` or `[`. Anything
  // else (null / "s" / 123 / true) answers a synthesized V8-style message that
  // carries the whole body, exactly as captured on the target.
  if (first !== "{" && first !== "[") {
    throw Object.assign(new Error(`Unexpected token '${first}', "${text}" is not valid JSON`), { statusCode: 400, code: "invalid_json", expose: true });
  }
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw Object.assign(new Error(cause?.message || "Invalid JSON"), { statusCode: 400, code: "invalid_json", expose: true });
  }
}
function hash(v) { return createHash("sha256").update(String(v)).digest("hex"); }
async function requireUser(req, res) { const u = await current(req, { touch: true }); if (!u) { error(res, 401, "unauthorized", "Authentication required"); return null; } return u; }
function route(pathname, base) { if (pathname === base) return { id: null, rest: [] }; if (!pathname.startsWith(`${base}/`)) return null; const p = pathname.slice(base.length + 1).split("/").filter(Boolean); return { id: p.shift() || null, rest: p }; }
function page(rows, url) { const q = url.searchParams; let out = [...rows]; for (const [k, v] of q) { if (["limit", "page", "page_size", "include_deleted", "days", "since", "until", "source", "available_for_binding", "cursor_at", "cursor_id"].includes(k)) continue; if (k === "q" || k === "search") out = out.filter((r) => JSON.stringify(r).toLowerCase().includes(v.toLowerCase())); else if (v) out = out.filter((r) => String(r[k] ?? "") === v); } const p = Math.max(1, Number(q.get("page") || 1)); const l = Math.min(1000, Math.max(1, Number(q.get("limit") || q.get("page_size") || 1000))); return { items: out.slice((p - 1) * l, p * l), total: out.length, page: p, limit: l }; }
const RESOURCES = [
  ["/groups", "groups", defaultGroup], ["/admin/groups", "groups", defaultGroup],
  ["/admin/users", "users", defaultUser], ["/admin/vendors", "vendors", defaultUser],
  ["/admin/outbound-proxies", "outboundProxies", (x) => withTimestamps({ id: makeId("proxy_"), name: "", url: "", status: "active", ...x }, { create: true })],
  ["/admin/account-policy-templates", "policyTemplates", (x) => withTimestamps({ id: makeId("policy_"), ...templateInput(x) }, { create: true })],
  ["/admin/cc-disguise-templates", "disguiseTemplates", (x) => withTimestamps({ id: makeId("disguise_"), name: "", config: {}, is_default: false, ...x }, { create: true })],
  ["/admin/tls-profiles", "tlsProfiles", (x) => withTimestamps({ id: makeId("tls_"), name: "", config: {}, is_default: false, ...x }, { create: true })],
];
function exposed(c, rows) { if (c === "users" || c === "vendors") return rows.map(safe); if (c === "oauthAccounts") return rows.map(publicOAuthAccount); if (c === "clients") return rows.map(publicClient); return rows; }
function groupView(group, accounts = [], clients = []) {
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
function dateKey(value, bucket = "day") { const d = new Date(value || Date.now()); if (Number.isNaN(d.getTime())) return "unknown"; if (bucket === "hour") d.setMinutes(0, 0, 0); else d.setHours(0, 0, 0, 0); return d.toISOString(); }
function numeric(value, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
async function userUsageRows(userId, window = "24h") {
  const [usage, logs, clients, groups] = await Promise.all([
    store.find("usage", (x) => x.user_id === userId),
    store.find("logs", (x) => x.user_id === userId),
    store.collection("clients").catch(() => []),
    store.collection("groups").catch(() => []),
  ]);
  const multiplierByGroup = new Map((groups || []).map((group) => [group.id, Number(group.cost_multiplier) > 0 ? Number(group.cost_multiplier) : 1]));
  const multiplierByClient = new Map((clients || []).map((client) => [client.id, multiplierByGroup.get(client.group_id) ?? 1]));
  const normalize = (row) => {
    const priced = consoleLog(row, multiplierByClient.get(row.client_id));
    return { ...priced, model: priced.model || priced.request_model, request_count: priced.request_count ?? 1, tokens: priced.total_tokens, spend_usd: priced.cost, cost_usd: priced.cost };
  };
  // The request writer records both a usage row and a log. Aggregating both
  // would count each completed request twice; logs are a legacy fallback.
  const source = (usage.length ? usage : logs).map(normalize);
  const days = String(window).endsWith("d") ? numeric(String(window).slice(0, -1), 1) : String(window).endsWith("h") ? numeric(String(window).slice(0, -1), 24) / 24 : 1;
  const since = Date.now() - Math.max(1, days) * 86400000;
  return source.filter((x) => { const t = Date.parse(x.created_at || x.createdAt || ""); return !Number.isFinite(t) || t >= since; });
}
async function snapshotSummary(key, user) {
  if (typeof store?.find !== "function") return null;
  const rows = await store.find("settings", (row) => row.key === "replica_summaries");
  const value = rows[0]?.value;
  // Captured user reports belong only to the captured identity. New local
  // test roles must always see their own persisted records.
  const owner = rows[0]?.owner_user_id;
  if (!owner || owner !== user?.id) return null;
  return value && typeof value === "object" ? value[key] ?? null : null;
}
function usageBucket(rows, bucket = "day") {
  const map = new Map();
  for (const row of rows) { const t = dateKey(row.created_at || row.createdAt, bucket); const model = row.model || row.request_model || "unknown"; const key = `${t}\0${model}`; const item = map.get(key) || { t, bucket: t, model, count: 0, request_count: 0, tokens: 0, input_tokens: 0, output_tokens: 0, cost: 0, spend_usd: 0 }; item.count += numeric(row.count ?? row.request_count, 1); item.request_count += numeric(row.request_count ?? row.count, 1); item.tokens += numeric(row.tokens ?? row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens)); item.input_tokens += numeric(row.input_tokens); item.output_tokens += numeric(row.output_tokens); item.cost += numeric(row.cost ?? row.spend_usd ?? row.cost_usd); item.spend_usd += numeric(row.spend_usd ?? row.cost_usd ?? row.cost); map.set(key, item); }
  return [...map.values()].sort((a, b) => String(a.t).localeCompare(String(b.t)) || String(a.model).localeCompare(String(b.model)));
}
async function dashboardFor(user, window = "24h") {
  const hours = String(window).endsWith("h") ? Math.max(1, Math.min(168, numeric(String(window).slice(0, -1), 24))) : null;
  const days = String(window).endsWith("d") ? Math.max(1, Math.min(90, numeric(String(window).slice(0, -1), 7))) : null;
  const bucket = hours !== null && hours <= 48 ? "hour" : "day";
  const width = bucket === "hour" ? 3600000 : 86400000;
  const count = bucket === "hour" ? (hours ?? 24) : (days ?? 7);
  const untilMs = Date.now();
  const sinceMs = untilMs - (count * width);
  const rows = await userUsageRows(user.id, window);
  const logs = await store.find("logs", (x) => x.user_id === user.id);
  const scopedLogs = logs.filter((x) => { const t = Date.parse(x.created_at || x.createdAt || ""); return !Number.isFinite(t) || (t >= sinceMs && t <= untilMs); });
  const requestCount = rows.reduce((n, x) => n + numeric(x.request_count ?? x.count, 1), 0);
  const tokenCount = rows.reduce((n, x) => n + numeric(x.tokens ?? x.total_tokens, numeric(x.input_tokens) + numeric(x.output_tokens)), 0);
  const success = scopedLogs.length ? scopedLogs.filter((x) => (x.status_code ?? x.response_status ?? 200) < 400 && !x.blocked && !x.block_reason).length / scopedLogs.length : 1;
  const trendMap = new Map();
  // The target dashboard labels hourly buckets without a trailing timezone
  // marker, e.g. `2026-10-22T16:00:00`.
  const labelFor = (ms) => {
    const iso = new Date(Math.floor(ms / width) * width).toISOString();
    return bucket === "hour" ? `${iso.slice(0, 13)}:00:00` : `${iso.slice(0, 10)}:00:00`;
  };
  for (let i = 0; i < count; i += 1) {
    const label = labelFor(sinceMs + i * width);
    trendMap.set(label, { bucket: label, success: 0, blocked: 0, total: 0 });
  }
  for (const row of scopedLogs) {
    const t = Date.parse(row.created_at || row.createdAt || "");
    if (!Number.isFinite(t)) continue;
    const item = trendMap.get(labelFor(t));
    if (!item) continue;
    item.total += 1;
    if ((row.status_code ?? row.response_status ?? 200) < 400 && !row.blocked && !row.block_reason) item.success += 1;
    if (row.blocked || row.block_reason) item.blocked += 1;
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
      blockedCount: scopedLogs.filter((x) => x.blocked || x.block_reason).length,
      blocked_count: scopedLogs.filter((x) => x.blocked || x.block_reason).length,
      tokenCount,
      token_count: tokenCount,
      totalCost: Math.round((rows.reduce((n, x) => n + numeric(x.spend_usd ?? x.cost), 0) + Number.EPSILON) * 1e6) / 1e6,
    },
    trend,
    topClients: [...clientMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    topModels: [...modelMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    // The overview chart keys each point by `bucket`, while the aggregate
    // above keys the same rows by model. Keep both shapes from one source.
    modelTrend: usageBucket(rows, bucket).map((item) => ({ bucket: item.bucket, model: item.model, count: item.count, tokens: item.tokens })),
    recentBlocks: scopedLogs.filter((x) => x.blocked || x.block_reason).slice(-20).reverse(),
    wallet: (await backend.billing(user)).wallet,
    report_generated_at: new Date().toISOString(),
    report_stale: false,
  };
}
async function overviewFor(url) {
  const params = url?.searchParams;
  const slice = ["time", "group", "account", "user", "model"].includes(params?.get("slice")) ? params.get("slice") : "time";
  const granularity = params?.get("granularity") === "hour" ? "hour" : "day";
  const window = granularity === "hour" ? "24h" : "7d";
  const [users, clients, accounts, groups, rows] = await Promise.all([
    store.collection("users"),
    store.collection("clients"),
    store.collection("oauthAccounts"),
    store.collection("groups"),
    consoleUsageRows(store),
  ]);
  const span = granularity === "hour" ? 24 * 3600000 : 7 * 86400000;
  const until = Date.now();
  const since = until - span;
  const scoped = rows.filter((row) => {
    const timestamp = Date.parse(row.created_at || row.createdAt || "");
    return Number.isFinite(timestamp) && timestamp >= since && timestamp <= until;
  });
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const userById = new Map(users.map((user) => [user.id, user]));
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const labelFor = (row) => {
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
  const tops = { users: new Map(), models: new Map(), clients: new Map(), blocks: new Map() };
  let requests = 0, successful = 0, blocked = 0, tokens = 0, cost = 0, official = 0, weighted = 0, cacheRead = 0, cacheWrite = 0, inputTokens = 0;
  for (const row of scoped) {
    const count = numeric(row.request_count, 1);
    const rowTokens = numeric(row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens) + numeric(row.cache_read) + numeric(row.cache_write));
    const rowCost = numeric(row.cost ?? row.spend_usd);
    const rowOfficial = numeric(row.cost_official) > 0 ? numeric(row.cost_official) : rowCost;
    const multiplier = numeric(row.billing_multiplier, rowOfficial > 0 ? rowCost / rowOfficial : 1);
    const status = numeric(row.status_code ?? row.response_status, 200);
    const isBlocked = Boolean(row.blocked || row.block_reason);
    requests += count; tokens += rowTokens; cost += rowCost; official += rowOfficial; weighted += rowOfficial * multiplier;
    cacheRead += numeric(row.cache_read); cacheWrite += numeric(row.cache_write); inputTokens += numeric(row.input_tokens);
    if (isBlocked) blocked += count; else if (status < 400) successful += count;
    const t = dateKey(row.created_at, granularity);
    const label = labelFor(row);
    const key = `${t}\0${label}`;
    const item = seriesMap.get(key) || { t, label, v: 0, cost: 0, tokens: 0 };
    item.v += count; item.cost += rowCost; item.tokens += rowTokens; seriesMap.set(key, item);
    const bump = (map, name, amount = count) => {
      const current = map.get(name) || { label: name, v: 0, cost: 0 };
      current.v += amount; current.cost += rowCost; map.set(name, current);
    };
    const user = userById.get(row.user_id);
    bump(tops.users, user?.username || user?.email || row.user_id || "unknown");
    bump(tops.models, row.request_model || row.model || "unknown");
    bump(tops.clients, row.client_name || clientById.get(row.client_id)?.name || row.client_id || "unknown");
    if (isBlocked) bump(tops.blocks, row.block_reason || "blocked");
  }
  const rank = (map) => [...map.values()].sort((a, b) => b.v - a.v || b.cost - a.cost).slice(0, 10).map((item) => ({ ...item, cost: Math.round((item.cost + Number.EPSILON) * 1e6) / 1e6 }));
  const denominator = inputTokens + cacheRead + cacheWrite;
  const money = (value) => Math.round((value + Number.EPSILON) * 1e6) / 1e6;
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
async function timedProbe(label, probe, timeoutMs = 4_000) {
  const started = process.hrtime.bigint();
  let timer;
  try {
    await Promise.race([
      Promise.resolve().then(probe),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("probe_timeout")), timeoutMs); }),
    ]);
    return { label, status: "ok", latency_ms: Number((Number(process.hrtime.bigint() - started) / 1e6).toFixed(3)), error: null };
  } catch (cause) {
    return { label, status: "error", latency_ms: Number((Number(process.hrtime.bigint() - started) / 1e6).toFixed(3)), error: cause?.message || "probe_failed" };
  } finally {
    clearTimeout(timer);
  }
}
async function systemComponents() {
  const generatedAt = new Date().toISOString();
  const components = [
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
    const database = await timedProbe("PostgreSQL", () => store.read());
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

  let profiles = [];
  let templates = [];
  let profileReadError = null;
  try {
    const state = await store.read();
    profiles = Array.isArray(state.tlsProfiles) ? state.tlsProfiles : [];
    templates = Array.isArray(state.disguiseTemplates) ? state.disguiseTemplates : [];
  } catch (cause) {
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
      const legacyGroup = state.groups.length === 1 && state.groups[0].id === "grp_default" && state.groups[0].name === "默认组";
      if (legacyGroup) {
        state.groups[0] = structuredClone(TARGET_GROUP);
        const moveGroupId = (value) => Array.isArray(value) ? value.map((id) => id === "grp_default" ? TARGET_GROUP.id : id) : value;
        for (const account of state.oauthAccounts) {
          if (account.group_id === "grp_default") account.group_id = TARGET_GROUP.id;
          account.group_ids = moveGroupId(account.group_ids);
        }
        for (const client of state.clients) if (client.group_id === "grp_default") client.group_id = TARGET_GROUP.id;
        for (const policy of state.policyTemplates) policy.group_ids = moveGroupId(policy.group_ids);
      } else if (!state.groups.some((group) => group.id === TARGET_GROUP.id)) {
        state.groups.push(structuredClone(TARGET_GROUP));
      }

      if (!state.policyTemplates.some((policy) => policy.id === TARGET_DEFAULT_POLICY.id)) {
        const legacyPolicyIndex = state.policyTemplates.findIndex((policy) => policy.id === "policy_default" && policy.name === "default");
        if (legacyPolicyIndex >= 0) state.policyTemplates[legacyPolicyIndex] = structuredClone(TARGET_DEFAULT_POLICY);
        else state.policyTemplates.push(structuredClone(TARGET_DEFAULT_POLICY));
      }
    }

    // These two supplied Claude Code 2.1.280 defaults are project assets, not
    // replica-specific catalog data. Install them for both normal deployments
    // and deployments bootstrapped from a captured snapshot.
    installBundledClientDefaults(state);

    if (!REPLICA_SNAPSHOT_DIR && !state.plans.some((plan) => plan.id === TARGET_PLAN.id)) {
      state.plans.push({ ...structuredClone(TARGET_PLAN), enabled: true, sort_order: 0 });
    }
  });
}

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
  if (req.method === "POST" && p === "/auth/verify-code") { try { const b = await readJson(req); const result = await backend.verifyCode(b.email, b.code); if (result.accessToken) setSession(res, result.accessToken); return json(res, 200, result); } catch (cause) { return backendError(res, cause); } }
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
      setSession(res, result.accessToken);
      return json(res, 200, result);
    } catch (cause) {
      if (!(cause instanceof BackendError) || cause.code !== "invalid_credentials") throw cause;
      const nextRetry = recordLoginFailure(key);
      return error(res, nextRetry ? 429 : cause.status, nextRetry ? "login_rate_limited" : cause.code, nextRetry ? "Too many failed login attempts" : cause.message, nextRetry ? { "retry-after": nextRetry } : {});
    }
  }
  if (req.method === "POST" && p === "/auth/refresh") { const oldToken = token(req); const u = await current(req); if (!u) return error(res, 401, "session_expired"); const t = await backend.refreshSession(oldToken); setSession(res, t); return json(res, 200, { accessToken: t }); }
  if (req.method === "POST" && p === "/auth/logout") { const t = token(req); if (t) await backend.revokeSession(t); clearSession(res); return json(res, 200, { ok: true }); }
  if (req.method === "GET" && p === "/auth/features") return json(res, 200, { openaiFeaturesEnabled: false });
  if (req.method === "GET" && p === "/auth/me") { const u = await requireUser(req, res); return u ? json(res, 200, publicAuthUser(u)) : undefined; }
  if (req.method === "PATCH" && p === "/auth/me") { const u = await requireUser(req, res); if (!u) return; try { return json(res, 200, await backend.updateMe(u, await readJson(req))); } catch (cause) { return backendError(res, cause); } }
  if (req.method === "POST" && ["/auth/register-password", "/auth/complete-register"].includes(p)) { if (await licenseGuard() !== true) return; try { const result = await backend.register(await readJson(req)); setSession(res, result.accessToken); return json(res, 201, result); } catch (cause) { return backendError(res, cause); } }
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

async function resourceApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  const cfg = RESOURCES.find(([base]) => route(p, base));
  if (!cfg) return false;
  const [base, collection, make] = cfg;
  const m = route(p, base);
  if (p.startsWith("/admin") && !canAdmin(u)) return error(res, 403, "forbidden");
  if (collection === "vendors" && !canVendorAdmin(u)) return error(res, 403, "forbidden");

  if (!m.id && req.method === "GET") {
    const q = page(await store.collection(collection), url);
    const groupAccounts = collection === "groups" ? await store.collection("oauthAccounts") : [];
    const groupClients = collection === "groups" ? await store.collection("clients") : [];
    const rows = collection === "groups"
      ? q.items.map((group) => groupView(group, groupAccounts, groupClients))
      : exposed(collection, q.items);
    if (collection === "oauthAccounts") return json(res, 200, { accounts: rows, summary: null, pagination: { page: q.page, page_size: q.limit, total_rows: q.total, total_pages: Math.max(1, Math.ceil(q.total / q.limit)), from: q.total ? (q.page - 1) * q.limit + 1 : 0, to: Math.min(q.page * q.limit, q.total) } });
    if (collection === "outboundProxies") return json(res, 200, { proxies: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "vendors") return json(res, 200, { items: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "groups" && base === "/admin/groups") return json(res, 200, { items: rows });
    if (collection === "users") return json(res, 200, { users: rows, total: q.total, page: q.page, limit: q.limit });
    if (["policyTemplates", "disguiseTemplates"].includes(collection)) return json(res, 200, { items: rows, total: q.total, page: q.page, limit: q.limit });
    if (collection === "tlsProfiles") return json(res, 200, { profiles: rows });
    // /api/groups is the narrow assignment projection (6 keys).  The admin
    // console list (/api/admin/groups) keeps the full 11-key row.
    if (collection === "groups" && base === "/groups") {
      return json(res, 200, { items: rows.map(({ id, name, description, cost_multiplier, is_default, vendor_assignable }) => ({ id, name, description, cost_multiplier, is_default, vendor_assignable })) });
    }
    return json(res, 200, rows);
  }
  if (!m.id && ["POST", "PUT", "PATCH"].includes(req.method)) {
    if (collection === "groups") {
      try { return json(res, 201, groupView(await backend.createGroup(u, await readJson(req)), await store.collection("oauthAccounts"), await store.collection("clients"))); }
      catch (cause) { return backendError(res, cause); }
    }
    const x = make(await readJson(req));
    const kind = collection === "users" || collection === "vendors" ? "users" : null;
    const capacity = kind ? await checkLicenseCapacity(store, kind, 1) : null;
    if (capacity?.enforced && !capacity.allowed) return error(res, 402, capacity.reason || "license_limit_exceeded", "当前许可证的用户数额度已用完。请升级授权或清理名额后重试。");
    try {
      if (capacity?.enforced) await store.transact(state => { assertLicenseCapacityInState(state, kind, capacity.limit, 1); state[collection].push(structuredClone(x)); });
      else await store.insert(collection, x);
    } catch (cause) {
      if (cause?.status === 402 || cause?.code?.startsWith?.("license_")) return error(res, cause.status || 402, cause.code || "license_limit_exceeded", cause.message);
      throw cause;
    }
    return json(res, 201, collection === "groups" ? groupView(x, await store.collection("oauthAccounts"), await store.collection("clients")) : exposed(collection, [x])[0]);
  }
  if (!m.id) return error(res, 405, "method_not_allowed", "Method not allowed for this resource");

  if (m.rest.length) {
    const action = m.rest.join("/");
    const old = await store.get(collection, m.id);
    if (!old) return error(res, 404, "not_found", "Resource not found");
    if (action === "test" && req.method === "POST") return json(res, 200, { ok: false, status: "not_configured", offline: true, code: "upstream_not_configured", message: "Resource test adapter is not configured", id: m.id });
    if (action === "password" && req.method === "POST") {
      const b = await readJson(req);
      const encoded = await hashPassword(String(b.password ?? ""), { allowShort: process.env.NODE_ENV !== "production" || process.env.ALLOW_INSECURE_TEST_CREDENTIALS === "true" });
      await store.update(collection, m.id, (x) => ({ ...x, password_hash: encoded }));
      return json(res, 200, { ok: true });
    }
    if (action === "set-default" && req.method === "POST") {
      await store.transact((s) => s[collection].forEach((x) => { x.is_default = x.id === m.id; }));
      return json(res, 200, await store.get(collection, m.id));
    }
    if (action === "clone" && req.method === "POST") {
      const x = make({ ...old, id: undefined, name: `${old.name || "item"} copy` });
      await store.insert(collection, x);
      return json(res, 201, x);
    }
    return error(res, 404, "unknown_action", `Unknown resource action: ${action}`);
  }

  const old = await store.get(collection, m.id);
  if (!old) return error(res, 404, "not_found");
  if (req.method === "GET") return json(res, 200, collection === "groups" ? groupView(old, await store.collection("oauthAccounts"), await store.collection("clients")) : exposed(collection, [old])[0]);
  if (req.method === "DELETE") {
    if (collection === "groups") {
      try { await backend.deleteGroup(u, m.id); return json(res, 200, { ok: true, id: m.id }); }
      catch (cause) { return backendError(res, cause); }
    }
    await store.remove(collection, m.id); return json(res, 200, { ok: true, id: m.id });
  }
  if (["PATCH", "PUT"].includes(req.method)) {
    const b = await readJson(req);
    if (collection === "groups") {
      try { return json(res, 200, groupView(await backend.updateGroup(u, m.id, b), await store.collection("oauthAccounts"), await store.collection("clients"))); }
      catch (cause) { return backendError(res, cause); }
    }
    const next = await store.update(collection, m.id, (x) => withTimestamps({ ...x, ...b, id: x.id }, { create: false }));
    return json(res, 200, exposed(collection, [next])[0]);
  }
  return error(res, 405, "method_not_allowed", "Method not allowed for this resource");
}

async function systemApi(req, res, u, url) {
  const p = url.pathname.slice(4);
  if (!p.startsWith("/admin/system/")) return false;
  if (!admin(u)) return error(res, 403, "forbidden");
  if (req.method === "GET" && p === "/admin/system/info") return json(res, 200, getSystemInfo());
  if (req.method === "GET" && p === "/admin/system/components") return json(res, 200, await systemComponents());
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

async function special(req, res, u, url) {
  const p = url.pathname.slice(4);
  if (p === "/me/logs" && req.method === "GET") {
    const captured = await snapshotSummary("logs", u);
    if (captured && !url.searchParams.has("since") && !url.searchParams.has("until") && !url.searchParams.has("cursor_id") && !url.searchParams.has("cursor_at")) return json(res, 200, captured);
    const rows = await store.find("logs", (x) => x.user_id === u.id);
    return json(res, 200, { items: rows, cursor: null });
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
    return json(res, 200, [...settings.filter((row) => row.key !== "auth_enabled_methods" && !smtpKeys.has(row.key)).map(publicLicenseSetting).map(publicKafkaSetting), authMethodsSetting(settings, configuredAuthMethods)]);
  }
  if (p === "/admin/settings/auth_enabled_methods" && req.method === "GET") {
    const settings = await store.find("settings", (x) => x.key === "auth_enabled_methods");
    return json(res, 200, authMethodsSetting(settings, configuredAuthMethods));
  }
  if (p === "/admin/settings/console-identifier" && req.method === "GET") return json(res, 200, { value: "" });
  if (p === "/admin/settings/inbound-moderation" && req.method === "GET") return json(res, 200, { enabled: false, api_base_url: "", api_key: "", model: "" });
  if (p === "/admin/settings/request-log-categories" && req.method === "GET") return json(res, 200, { categories: [] });
  if (p === "/admin/settings/smtp" || p === "/admin/settings/smtp/test") return false;
  if (p.startsWith("/admin/settings/") && ["PUT", "PATCH"].includes(req.method)) {
    const key = decodeURIComponent(p.slice("/admin/settings/".length));
    if ([LICENSE_SETTING_KEY, LICENSE_CONFIGURATION_KEY].includes(key)) return error(res, 400, "license_settings_managed", "Use the validated /admin/license endpoints to update license configuration");
    if (key === LICENSE_INSTANCE_SETTING_KEY) return error(res, 403, "license_instance_managed", "License instance identity is managed by the deployment and cannot be changed.");
    if (key === "monitoring_kafka_config") return error(res, 400, "kafka_settings_managed", "Use /admin/log-export/kafka to validate and save Kafka configuration");
    const b = await readJson(req);
    if (key === "auth_enabled_methods") {
      const setting = await writeAuthMethods(store, b.value);
      return setting
        ? json(res, 200, setting)
        : error(res, 400, "invalid_auth_methods", "At least one supported authentication method must be enabled");
    }
    const found = (await store.find("settings", (x) => x.key === key))[0];
    if (found) return json(res, 200, await store.update("settings", found.id, (x) => ({ ...x, value: b.value ?? b, updated_at: new Date().toISOString() })));
    const x = withTimestamps({ id: makeId("setting_"), key, value: b.value ?? b }, { create: true });
    await store.insert("settings", x);
    return json(res, 200, x);
  }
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
  return error(res, 404, "not_found", "Endpoint not found");
}
async function staticFile(req, res, url) { if (!["GET", "HEAD"].includes(req.method)) return error(res, 405, "method_not_allowed"); let rel = decodeURIComponent(url.pathname); if (rel === "/") rel = "/index.html"; const ext = path.posix.basename(rel).includes("."); const candidate = path.resolve(PUBLIC_ROOT, `.${rel}`); if (!candidate.startsWith(`${PUBLIC_ROOT}${path.sep}`)) return error(res, 400, "invalid_path"); let file = candidate; try { const info = await stat(file); if (info.isDirectory()) { if (!rel.endsWith("/")) throw new Error(); file = path.join(file, "index.html"); } if (!(await stat(file)).isFile()) throw new Error(); } catch { if (ext) return error(res, 404, "not_found"); file = path.join(PUBLIC_ROOT, "index.html"); } const data = await readFile(file); res.writeHead(200, { "content-type": MIME.get(path.extname(file).toLowerCase()) || (EXTENSIONLESS_CSS.test(path.basename(file)) ? "text/css; charset=utf-8" : "application/octet-stream"), "cache-control": path.basename(file) === "index.html" ? "no-store" : "public, max-age=3600", "content-length": data.length }); if (req.method === "HEAD") res.end(); else res.end(data); }
async function kibanaProxy(req, res, url) {
  const user = await current(req, { touch: true });
  if (!user) return error(res, 401, "unauthorized", "Authentication required");
  if (user.role !== "admin") return error(res, 403, "forbidden", "Platform administrator role required");
  if (licenseEnforcementEnabled()) {
    const access = await checkLicenseAccess(store).catch(() => ({ allowed: false, reason: "license_revocation_unavailable" }));
    if (access.allowed !== true) return error(res, 402, access.reason || "license_invalid", access.reason || "License is not active");
  }
  let requestBody = undefined;
  if (!["GET", "HEAD"].includes(req.method)) {
    try { requestBody = (await body(req)).toString("utf8"); } catch (cause) { return error(res, cause.statusCode || 400, "invalid_request", cause.message); }
  }
  const result = await proxyKibanaRequest(`${url.pathname}${url.search}`, {
    method: req.method,
    headers: req.headers,
    body: requestBody,
  });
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
let onboardingWorker = null;
const server = http.createServer(async (req, res) => {
  const startedAt = process.hrtime.bigint();
  applyHttpHeaders(req, res);
  res.req = req;
  res.setTimeout(REQUEST_TIMEOUT_MS, () => { if (!res.headersSent) error(res, 408, "request_timeout", "Request timed out"); req.destroy(); });
  res.once("finish", () => auditRequest(req, res, startedAt));
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || `${HOST}:${PORT}`}`);
    if (/^\/(?:api\/)?v1\/messages(?:\/count_tokens)?$/.test(url.pathname)) {
      // A Messages SSE response may legitimately last beyond the management
      // API's short inactivity timeout.  The gateway owns an explicit total
      // upstream budget and aborts/reclaims its account lease on disconnect.
      res.setTimeout(positiveInteger(process.env.CLAUDE_UPSTREAM_TIMEOUT_MS, 120_000) + 10_000);
    }
    const origin = requestOrigin(req);
    if (origin === "invalid" || !corsAllowed(req, origin)) return error(res, 403, "cors_forbidden", "Origin is not allowed");
    if (url.pathname === "/healthz") {
      if (!["GET", "HEAD"].includes(req.method)) return error(res, 405, "method_not_allowed", "Method not allowed for this resource");
      return json(res, 200, { ok: true, status: "alive", mode: "offline-api" });
    }
    if (url.pathname === "/readyz") {
      if (!["GET", "HEAD"].includes(req.method)) return error(res, 405, "method_not_allowed", "Method not allowed for this resource");
      try {
        await Promise.race([
          Promise.all([store.read(), cache.ping()]),
          new Promise((_, reject) => setTimeout(() => reject(new Error("dependency_probe_timeout")), 1_500)),
        ]);
      } catch {
        return error(res, 503, "not_ready", "Service is not ready");
      }
      // Keep the readiness endpoint useful to the Docker installer without
      // exposing queue contents or credentials.  The onboarding worker is an
      // in-process scheduler, so its liveness is part of Gateway readiness:
      // an image can pass database probes while still silently omitting the
      // automatic Session Key executor.
      const onboardingWorkerStatus = onboardingWorker?.status?.() ?? { enabled: false, running: false };
      const workerEnabled = onboardingWorkerStatus.enabled === true;
      const workerRunning = onboardingWorkerStatus.running === true;
      const workerReady = onboardingWorker !== null && (!workerEnabled || workerRunning);
      return json(res, workerReady ? 200 : 503, {
        ok: workerReady,
        status: workerReady ? "ready" : "not_ready",
        mode: "offline-api",
        persistent: true,
        onboarding_worker: { enabled: workerEnabled, running: workerRunning },
      });
    }
    if (url.pathname === "/v1/messages" || url.pathname === "/api/v1/messages") return await claudeGateway.handle(req, res, { clientIp: clientIp(req) });
    if (url.pathname === "/v1/messages/count_tokens" || url.pathname === "/api/v1/messages/count_tokens") return await claudeGateway.handle(req, res, { countTokens: true, clientIp: clientIp(req) });
    if (url.pathname === "/v1/models" || url.pathname === "/api/v1/models") return await claudeGateway.handleModels(req, res);
    // The target serves the SPA shell for the browser OAuth callback at this
    // API-looking path so the client router can finish the exchange.
    if (url.pathname === "/api/auth/callback" && (req.method === "GET" || req.method === "HEAD")) return await staticFile(req, res, { pathname: "/index.html" });
    // `/admin/kibana` is the local SPA route.  Only the trailing-slash
    // subtree belongs to the authenticated Kibana reverse proxy; proxying
    // the exact route would replace the console shell with an upstream page
    // before the React route can establish its session.
    if (url.pathname.startsWith("/admin/kibana/")) return await kibanaProxy(req, res, url);
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    return await staticFile(req, res, url);
  } catch (e) {
    if (e instanceof BackendError && !res.headersSent) return backendError(res, e);
    if (!res.headersSent && e.expose && e.statusCode === 400) return json(res, 400, { error: e.message });
    if (!res.headersSent) error(res, e.statusCode || 500, e.statusCode ? "request_error" : "server_error", process.env.NODE_ENV === "production" && !e.statusCode ? "Internal server error" : e.message);
    else res.destroy();
  }
});
server.requestTimeout = REQUEST_TIMEOUT_MS;
server.headersTimeout = HEADERS_TIMEOUT_MS;
server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
await backend.init();
await cache.init();
await seedState();
// Load the persisted desired Kafka configuration before the listener accepts
// requests. Event publishers otherwise have no way to consume a saved console
// configuration on a cold restart.
await hydrateKafkaRuntime(store);
await resumeProxyTestRuns(store);
const developmentAccounts = await initializeDevelopmentAccounts(store, { env: process.env });
if (developmentAccounts.enabled) {
  console.log(`Local development accounts: ${developmentAccounts.created} created, ${developmentAccounts.existing} existing, ${developmentAccounts.conflicts} conflicts, ${developmentAccounts.blocked} blocked`);
}
const productionAdmin = await initializeProductionAdmin(store, { env: process.env });
if (productionAdmin.enabled) {
  console.log(`Production administrator: ${productionAdmin.created} created, ${productionAdmin.existing} existing login account(s) left unchanged`);
}
const modelPricing = await ensureDefaultModelPricing(store);
if (modelPricing.created) console.log(`Claude model pricing: ${modelPricing.created} default price row(s) created`);
server.listen(PORT, HOST, () => console.log(`Rebuild server listening at http://${HOST}:${PORT}`));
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
onboardingWorker = startOnboardingWorker({
  store,
  env: process.env,
  log: (entry) => console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", ...entry })),
});
const shutdown = () => { usageRefresh?.stop(); const alertsDrained = alertScheduler.stop(); const onboardingDrained = onboardingWorker.stop(); server.close(async () => { await alertsDrained; await onboardingDrained; await closeKafkaTransport().catch(() => undefined); await cache.close().catch(() => undefined); await store.close?.().catch?.(() => undefined); await accessLogSink.flush(); process.exit(0); }); };
process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
