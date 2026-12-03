import type { BackendRepository } from '../services/backend-contracts.js';
import type { MonitoringRow, MonitoringState, MonitoringRequest, MonitoringJson, MonitoringError, MonitoringReadJson, MonitoringContext, MonitoringHandlerContext, ChannelConfig, MonitoringLog } from './monitoring-contracts.js';
const errorFields = (cause: unknown) => cause as { message?: string; name?: string; status?: number; code?: string };
type MonitoringStore = Omit<BackendRepository, 'read' | 'collection' | 'transact'> & {
  read(): Promise<MonitoringState>;
  collection(name: string): Promise<MonitoringRow[]>;
  transact<T>(operation: (state: MonitoringState) => T | Promise<T>): Promise<T>;
};
import { randomUUID } from "node:crypto";
import { setImmediate as yieldMonitoring } from 'node:timers/promises';
import { makeId, nowIso } from "./schema.js";
import { kafkaPublish, kafkaPublishEvent, openSecret, sealSecret } from "./integrations.js";
import { transportRequest } from "./proxy-transport.js";
import { hostMetricsView, networkQualityView } from "./host-metrics.js";
import { readCacheMonitor, networkMonitorView } from "./system-monitor.js";
import { accountLifecycleView } from "./account-lifecycle.js";
import { isScalarSetting, isScalarSettingValue } from "./settings-defaults.js";
import { DEFAULT_REQUEST_LOG_CATEGORIES, MAX_REQUEST_LOG_RETENTION_DAYS, REQUEST_LOG_RETENTION_KEY,
  isRequestDetailMode, normalizeRequestLogCategories, parseRequestLogRetentionDays, readRequestDetailConfiguration,
  readRequestLogRetentionDays } from './request-log-settings.js';
import { consoleUsageRows } from "./console-data.js";
import { withoutRequestDetail, extractRequestDetail, safeRequestDetail, requestDetailState } from './request-detail.js';
import { isClientCancellation, normalizeRequestOutcome } from './request-outcome.js';
import { withRequestErrorDiagnostics } from './upstream-error-diagnostics.js';
import { preserveClearedFailureUsage } from './account-failure-history.js';
import { getGatewayWorkers, setGatewayWorkers } from "./runtime-config.js";
import { getKafkaRuntimeConfig, kafkaRuntimeStats, setKafkaRuntimeConfig } from "./kafka-runtime.js";
import { DEFAULT_INBOUND_MODERATION, normalizeInboundModeration, publicInboundModeration, validateInboundPatch } from "./inbound-moderation.js";
import { createKibanaSession } from "./kibana-adapter.js";
import { getSystemInfo } from "./system-info.js";
import { LICENSE_SETTING_KEY, LICENSE_INSTANCE_SETTING_KEY, publicLicenseSetting, getLicenseStatus, applyOfflineLicense, applyOnlineLicense, refreshLicense } from "./license-service.js";
import { LICENSE_CONFIGURATION_KEY, readLicenseConfiguration, publicLicenseConfiguration, saveLicenseConfiguration } from "./license-config.js";
import { readSmtpConfig, saveSmtpConfig, publicSmtpConfig, testSmtpConfig, sendSmtpMail, SMTP_SETTING_KEY } from "./smtp.js";

/**
 * Monitoring/admin API adapter for the reconstructed console.
 *
 * The HTTP adapter intentionally receives its response helpers as arguments so
 * this module can be mounted by either server.mjs or the framework-neutral
 * backend router.  `handleMonitoringApi(...)` returns true when it owns the
 * request and false for paths belonging to another domain.
 *
 * All state used by CRUD endpoints is persisted through JsonStore.  Metrics and
 * host/network diagnostics are deterministic local observations (there is no
 * upstream service in offline mode), but retain the exact JSON contracts used
 * by the shipped front-end.
 */

const EXTRA = Object.freeze({
  moderation: "moderationLogs",
  legacyModeration: "monitoring_moderation_logs",
  audit: "monitoring_audit_logs",
  rules: "monitoring_alert_rules",
  channels: "monitoring_alert_channels",
  deliveries: "monitoring_alert_deliveries",
  kafka: "monitoring_kafka_config",
  mappings: "monitoring_model_mappings",
  workers: "monitoring_gateway_workers",
});

const DEFAULT_KAFKA = Object.freeze({
  enabled: false,
  brokers: [],
  rest_url: "",
  topic: "",
  tls_enabled: true,
  sasl: {
    enabled: false,
    mechanism: "scram-sha-256",
    username: "",
    username_configured: false,
    password_configured: false,
    credentials_readable: true,
  },
  scopes: { business: true, auxiliary: false, moderation: false },
  capture: {
    profile: "key_fields",
    fields: {
      headers: true,
      request_parameters: true,
      system: true,
      tools: true,
      messages: false,
      response_headers: true,
      response_body: true,
    },
    mandatory_fields: [],
  },
  generation: 0,
  updated_at: null,
  encryption_ready: false,
});

const DEFAULT_INBOUND = DEFAULT_INBOUND_MODERATION;
const DEFAULT_LOG_CATEGORIES = DEFAULT_REQUEST_LOG_CATEGORIES;

function clone<T>(value: T): T {
  if (value === undefined) return undefined as T;
  return structuredClone(value);
}

function pathOf(input: URL | string) {
  const url = input as URL;
  let pathname = typeof url?.pathname === "string" ? url.pathname : String(url ?? "");
  if (pathname.startsWith("/api/")) pathname = pathname.slice(4);
  else if (pathname === "/api") pathname = "/";
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  return pathname;
}

function paramsOf(input: URL | string) {
  const url = input as URL;
  if (url?.searchParams && typeof url.searchParams.get === "function") return url.searchParams;
  return new URLSearchParams();
}

function methodOf(req: MonitoringRequest) {
  return String(req?.method || "GET").toUpperCase();
}

function isRead(method: string) { return method === "GET" || method === "HEAD"; }

function send(json: MonitoringJson, res: MonitoringContext["res"], status: number, value: unknown) {
  if (typeof json === "function") return json(res, status, value);
  const body = JSON.stringify(value);
  if (res?.writeHead) res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  if (res?.end) res.end(body);
  return undefined;
}

function sendText(text: MonitoringJson, res: MonitoringContext["res"], status: number, value: unknown) {
  if (typeof text === "function") return text(res, status, value);
  if (res?.writeHead) res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  if (res?.end) res.end(String(value));
  return undefined;
}

function fail(error: MonitoringError, res: MonitoringContext["res"], status: number, code: string, message: unknown = code, details?: unknown) {
  if (typeof error === "function") return error(res, status, code, message, details);
  return send(null, res, status, { error: code, message, ...(details === undefined ? {} : { details }) });
}

async function bodyOf(req: MonitoringRequest, readJson: MonitoringReadJson, res: MonitoringContext["res"], json: MonitoringJson): Promise<MonitoringRow | null> {
  try {
    if (typeof readJson === "function") return await readJson(req);
    if (!req?.body) return {};
    if (typeof req.body === "object") return req.body as MonitoringRow;
    return JSON.parse(String(req.body));
  } catch (cause) {
    fail(null, res, 400, "invalid_json", errorFields(cause)?.message || "Invalid JSON");
    return null;
  }
}

async function stateOf(store: MonitoringStore): Promise<MonitoringState> {
  if (!store) return {} as MonitoringState;
  try { return await store.read(); } catch { return {} as MonitoringState; }
}

async function extraArray(store: MonitoringStore, key: string): Promise<MonitoringRow[]> {
  if (store?.readCollections) {
    try {
      const state = await store.readCollections([key]);
      return Array.isArray(state[key]) ? state[key] as MonitoringRow[] : [];
    } catch { return []; }
  }
  const state = await stateOf(store);
  return Array.isArray(state[key]) ? clone(state[key]) : [];
}

async function reportArray(store: MonitoringStore, key: string): Promise<MonitoringRow[]> {
  const state = store.readCollections ? await store.readCollections([key]) : await store.read();
  return Array.isArray(state[key]) ? clone(state[key] as MonitoringRow[]) : [];
}

async function moderationArray(store: MonitoringStore) {
  const [canonical, legacy] = await Promise.all([
    collection(store, EXTRA.moderation),
    extraArray(store, EXTRA.legacyModeration),
  ]);
  const seen = new Set<string>();
  return [...canonical, ...legacy].filter((row) => {
    const key = String(row?.id || `${row?.trace_id || row?.traceId || ""}:${row?.created_at || row?.createdAt || ""}:${row?.decision || ""}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Request-detail fields consumed by the shipped request-log drawer.  The
// moderation store intentionally contains only allow-listed metadata; this
// projection keeps that boundary explicit so request bodies, Authorization
// headers, API keys, and unknown provider fields can never leak through the
// detail endpoint.
function moderationDetailDecision(row: MonitoringRow = {}) {
  return {
    id: row.id || null,
    trace_id: row.trace_id || row.traceId || null,
    created_at: row.created_at || row.createdAt || null,
    decision: row.decision || "error",
    flagged: row.flagged === true,
    matched_categories: Array.isArray(row.matched_categories) ? row.matched_categories.filter((value) => typeof value === "string") : [],
    categories: Array.isArray(row.categories) ? row.categories.filter((value) => typeof value === "string") : [],
    policy_reason: row.policy_reason || null,
    latency_ms: row.latency_ms == null ? null : numeric(row.latency_ms, null),
    upstream_status: row.upstream_status == null ? null : integer(row.upstream_status, null),
    cache_hit: row.cache_hit === true,
    error_code: row.error_code || null,
    client_id: row.client_id || null,
    client_name: row.client_name || null,
    model: row.model || null,
  };
}

function moderationDetailRequest(row: MonitoringRow = {}) {
  // There is deliberately no request text here.  The target drawer labels
  // this panel as the provider response and only needs transport metadata.
  return {
    id: row.id || null,
    trace_id: row.trace_id || row.traceId || null,
    created_at: row.created_at || row.createdAt || null,
    model: row.model || null,
    upstream_status: row.upstream_status == null ? null : integer(row.upstream_status, null),
    latency_ms: row.latency_ms == null ? null : numeric(row.latency_ms, null),
    cache_hit: row.cache_hit === true,
    error_code: row.error_code || null,
  };
}

async function moderationDetail(store: MonitoringStore, traceId: unknown) {
  try {
    const rows = (await moderationArray(store)).filter((row) => String(row.trace_id || row.traceId || "") === String(traceId));
    return {
      moderation_decisions: rows.map(moderationDetailDecision),
      moderation_requests: rows.filter((row) => row.cache_hit !== true && row.error_code !== "moderation_unavailable").map(moderationDetailRequest),
      moderation_observability_error: null,
    };
  } catch (cause) {
    return {
      moderation_decisions: [],
      moderation_requests: [],
      moderation_observability_error: errorFields(cause)?.message || "moderation_detail_unavailable",
    };
  }
}

async function mutateExtra<T>(store: MonitoringStore, key: string, mutator: (rows: MonitoringRow[], state?: MonitoringState) => T | Promise<T>) {
  if (!store?.transact) return mutator([]);
  return store.transact((state) => {
    if (!Array.isArray(state[key])) state[key] = [];
    return mutator(state[key], state);
  });
}

async function collection(store: MonitoringStore, name: string): Promise<MonitoringRow[]> {
  try { return await store.collection(name); } catch { return []; }
}

function stamp<T extends MonitoringRow>(record: T, create = false) {
  const at = nowIso();
  return {
    ...(create && !record.id ? { id: makeId("mon_") } : {}),
    ...record,
    created_at: record.created_at || at,
    updated_at: at,
  };
}

function numeric(value: unknown): number;
function numeric<T>(value: unknown, fallback: T): number | T;
function numeric<T>(value: unknown, fallback: T | number = 0): T | number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function integer(value: unknown): number;
function integer<T>(value: unknown, fallback: T): number | T;
function integer<T>(value: unknown, fallback: T | number = 0): T | number {
  const n = Number.parseInt(value as string, 10);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value: unknown, fallback = false) {
  if (value === true || value === false) return value;
  if (value === "true" || value === "1" || value === 1) return true;
  if (value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

function integrationResult(message: string, details: MonitoringRow = {}) {
  return {
    ok: false,
    status: "not_configured",
    offline: true,
    code: "upstream_not_configured",
    message,
    ...details,
  };
}

async function probeUrl(target: unknown, { method = "HEAD", timeoutMs = 3000, headers = {} }: { method?: string; timeoutMs?: number; headers?: Record<string, string> } = {}) {
  const value = String(target || "").trim();
  let parsed;
  try { parsed = new URL(value); } catch { return { ok: false, status: "not_configured", error: "invalid_url" }; }
  if (!['http:', 'https:'].includes(parsed.protocol)) return { ok: false, status: "not_configured", error: "unsupported_url_scheme" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const response = await fetch(parsed, { method, redirect: "manual", headers, signal: controller.signal });
    return { ok: response.ok || (response.status >= 300 && response.status < 500), status: response.ok ? "reachable" : "http_error", http_status: response.status, latency_ms: Date.now() - started, error: response.ok ? null : `http_${response.status}` };
  } catch (cause) {
    return { ok: false, status: errorFields(cause)?.name === "AbortError" ? "timeout" : "unreachable", http_status: null, latency_ms: Date.now() - started, error: errorFields(cause)?.name === "AbortError" ? "probe_timeout" : (errorFields(cause)?.message || "connection_failed") };
  } finally { clearTimeout(timer); }
}

function pageParams(params: URLSearchParams, defaultLimit = 50) {
  const page = Math.max(1, integer(params.get("page"), 1));
  const limit = Math.min(1000, Math.max(1, integer(params.get("limit") || params.get("page_size"), defaultLimit)));
  return { page, limit };
}

function queryText(item: unknown, q: unknown) {
  if (!q) return true;
  const needle = String(q).toLowerCase();
  return Object.entries(item || {}).some(([key, value]) => {
    if (key.toLowerCase().includes("token") || key.toLowerCase().includes("secret") || key.toLowerCase().includes("password")) return false;
    return value != null && typeof value !== "object" && String(value).toLowerCase().includes(needle);
  });
}

function percentile(values: unknown[], p: number) {
  const xs = values.filter((x) => Number.isFinite(Number(x))).map(Number).sort((a, b) => a - b);
  if (!xs.length) return null;
  const index = (xs.length - 1) * p;
  const lo = Math.floor(index), hi = Math.ceil(index);
  return lo === hi ? xs[lo]! : xs[lo]! + (xs[hi]! - xs[lo]!) * (index - lo);
}

function windowBounds(params: URLSearchParams, now = Date.now()) {
  const fromRaw = params.get("from") || params.get("since") || params.get("date_from");
  const toRaw = params.get("to") || params.get("until") || params.get("date_to");
  let from = fromRaw ? Date.parse(fromRaw) : NaN;
  let to = toRaw ? Date.parse(toRaw) : NaN;
  if (!Number.isFinite(to)) to = now;
  if (!Number.isFinite(from)) {
    const range = params.get("window") || params.get("range") || params.get("days") || "24h";
    if (String(range).toLowerCase() === "all") from = 0;
    else {
      const days = String(range).endsWith("d") ? numeric(String(range).slice(0, -1), 1) : range === "30" ? 30 : range === "7" ? 7 : range === "1" ? 1 : String(range).endsWith("h") ? numeric(String(range).slice(0, -1), 24) / 24 : 1;
      from = to - Math.max(1, days * 86400000);
    }
  }
  if (from > to) [from, to] = [to, from];
  return { from, to };
}

function rowTime(row: MonitoringRow) {
  const value = row?.created_at ?? row?.createdAt ?? row?.timestamp ?? row?.sampledAt;
  const time = Date.parse((value || "") as string);
  return Number.isFinite(time) ? time : 0;
}

function normalizedLog(row: MonitoringRow = {}): MonitoringLog {
  row = withRequestErrorDiagnostics(normalizeRequestOutcome(row));
  const status = numeric(row.response_status ?? row.status_code ?? row.statusCode, row.status === "success" ? 200 : 500);
  const blocked = bool(row.blocked, false) || row.block_source === "gw" || (!row.block_source && Boolean(row.block_reason));
  const source = row.block_source || (blocked ? "gw" : status >= 400 ? "up" : null);
  return {
    ...row,
    id: row.id || randomUUID(),
    trace_id: row.trace_id || row.traceId || randomUUID(),
    created_at: row.created_at || row.createdAt || nowIso(),
    request_model: row.request_model || row.model || "unknown",
    client_name: row.client_name || row.clientName || "—",
    oauth_account_name: row.oauth_account_name || row.account_name || row.oauthAccountName || "—",
    response_status: status,
    blocked,
    block_source: source,
    block_reason: row.block_reason || row.error_code || null,
    latency_ms: row.latency_ms == null ? null : numeric(row.latency_ms, null),
    first_token_ms: row.first_token_ms == null ? null : numeric(row.first_token_ms, null),
    total_tokens: numeric(row.total_tokens ?? row.tokens, 0),
    cost_usd: numeric(row.cost_usd ?? row.spend_usd ?? row.total_cost, 0),
  };
}

async function requestLogRows(store: MonitoringStore, query: { since?: string | null; until?: string | null; clientId?: string | null; filters?: Record<string, unknown> | null; limit?: number | null; cursorAt?: string | null; cursorId?: string | null } = {}, supplied?: MonitoringRow[]): Promise<MonitoringLog[]> {
  const [rawLogs, users, clients, accounts, groups] = await Promise.all([
    supplied || (store.historyWindow ? store.historyWindow("logs", query) : collection(store, "logs")),
    collection(store, "users"),
    collection(store, "clients"),
    store.accountDirectory ? store.accountDirectory().then(rows => rows as MonitoringRow[]) : collection(store, "oauthAccounts"),
    collection(store, "groups"),
  ]);
  const userById = new Map(users.map((row) => [row.id, row]));
  const clientById = new Map(clients.map((row) => [row.id, row]));
  const accountById = new Map(accounts.map((row) => [row.id, row]));
  const groupById = new Map(groups.map((row) => [row.id, row]));
  return rawLogs.map((raw) => {
    const row = normalizedLog(raw);
    const client = clientById.get(row.client_id);
    const accountId = row.oauth_account_id || row.account_id;
    const account = accountById.get(accountId);
    const selectedGroupId = row.selected_group_id || row.group_id || client?.group_id || account?.group_id || account?.group_ids?.[0] || null;
    const group = selectedGroupId ? groupById.get(selectedGroupId) : null;
    const actor = userById.get(row.user_id);
    return {
      ...row,
      user_email: row.user_email || actor?.email || actor?.username || null,
      client_name: row.client_name || client?.name || "—",
      oauth_account_name: row.oauth_account_name && row.oauth_account_name !== "—" ? row.oauth_account_name : account?.name || account?.email || "—",
      oauth_account_id: row.oauth_account_id || accountId || null,
      selected_group_id: selectedGroupId,
      selected_group_name: row.selected_group_name || group?.name || null,
      selected_group_color: row.selected_group_color || group?.color || null,
    };
  });
}

function textMatch(value: unknown, needle: unknown) {
  if (!needle) return true;
  return String(value ?? "").toLowerCase().includes(String(needle).toLowerCase());
}

function parseBoolFilter(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  return bool(value, false);
}

function cursorAfter(row: MonitoringRow, cursorAt: string | null, cursorId: string | null) {
  if (!cursorAt && !cursorId) return false;
  const at = rowTime(row);
  const cursorTime = cursorAt ? Date.parse(cursorAt) : NaN;
  if (Number.isFinite(cursorTime)) {
    if (at < cursorTime) return true;
    if (at > cursorTime) return false;
    if (!cursorId) return true;
    return String(row.id) < String(cursorId);
  }
  return cursorId ? String(row.id) === String(cursorId) : false;
}

// The normal console request includes both timestamp and id.  Keep a
// deterministic fallback for older callers that only send an id: UUID/string
// ordering is not the same as the endpoint's time-descending order, so skip
// the matching row by position instead of returning that row again.
function rowsAfterCursor<T extends MonitoringRow>(rows: T[], cursorAt: string | null, cursorId: string | null) {
  if (!cursorAt && !cursorId) return rows;
  if (!cursorAt && cursorId) {
    const index = rows.findIndex((row) => String(row.id) === String(cursorId));
    return index >= 0 ? rows.slice(index + 1) : rows;
  }
  return rows.filter((row) => cursorAfter(row, cursorAt, cursorId));
}

function metricRows(rows: MonitoringRow[], labelKey: string, valueKey = "n") {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = String(row[labelKey] || "unknown");
    counts.set(label, (counts.get(label) || 0) + numeric(row[valueKey], 1));
  }
  return [...counts.entries()].map(([label, n]) => ({ label, n }));
}

function normalizeKafka(value: MonitoringRow = {}) {
  const source = value && typeof value === "object" ? value : {};
  const sasl = source.sasl && typeof source.sasl === "object" ? source.sasl : {};
  const scopes = source.scopes && typeof source.scopes === "object" ? source.scopes : {};
  const capture = source.capture && typeof source.capture === "object" ? source.capture : {};
  const fields = capture.fields && typeof capture.fields === "object" ? capture.fields : {};
  // Readiness is a property of the current process and mounted secret, not a
  // persisted flag. Re-check both crypto directions, including after recreate.
  const probe = "kafka-encryption-readiness";
  const sealedProbe = sealSecret(probe);
  const encryptionReady = Boolean(sealedProbe && openSecret(sealedProbe) === probe);
  const passwordEnc = typeof sasl.password_enc === "string" && sasl.password_enc.startsWith("v1.") ? sasl.password_enc : null;
  const passwordConfigured = Boolean(passwordEnc || sasl.password_configured || sasl.password);
  const credentialsReadable = !passwordConfigured || Boolean(passwordEnc && openSecret(passwordEnc));
  return {
    enabled: source.enabled === true,
    brokers: Array.isArray(source.brokers) ? source.brokers.map(String).filter(Boolean) : [],
    rest_url: typeof source.rest_url === "string" ? source.rest_url.trim().replace(/\/$/, "") : "",
    topic: typeof source.topic === "string" ? source.topic : "",
    tls_enabled: source.tls_enabled !== false,
    sasl: {
      enabled: sasl.enabled === true,
      mechanism: ["plain", "scram-sha-256", "scram-sha-512"].includes(sasl.mechanism as string) ? sasl.mechanism : "scram-sha-256",
      username: typeof sasl.username === "string" ? sasl.username : "",
      username_configured: sasl.username_configured === true || Boolean(sasl.username),
      password_configured: passwordConfigured,
      password_enc: passwordEnc,
      credentials_readable: credentialsReadable,
    },
    scopes: {
      business: scopes.business !== false,
      auxiliary: scopes.auxiliary === true,
      moderation: scopes.moderation === true,
    },
    capture: {
      profile: ["key_fields", "full", "custom"].includes(capture.profile as string) ? capture.profile : "key_fields",
      fields: {
        headers: fields.headers !== false,
        request_parameters: fields.request_parameters !== false,
        system: fields.system !== false,
        tools: fields.tools !== false,
        messages: fields.messages === true,
        response_headers: fields.response_headers !== false,
        response_body: fields.response_body !== false,
      },
      mandatory_fields: Array.isArray(capture.mandatory_fields) ? capture.mandatory_fields.map(String) : [],
    },
    generation: integer(source.generation, 0),
    updated_at: source.updated_at || null,
    encryption_ready: encryptionReady,
  };
}

function publicKafka(value: MonitoringRow = {}) {
  const normalized = normalizeKafka(value);
  const { password_enc: _passwordEnc, ...sasl } = normalized.sasl;
  return { ...normalized, sasl };
}

export function publicKafkaSetting(row: MonitoringRow | null | undefined) {
  return row?.key === EXTRA.kafka ? { ...row, value: publicKafka(row.value as MonitoringRow) } : row;
}

/** Install the persisted desired Kafka configuration before any gateway event
 * can be emitted. The returned value is the same redacted DTO used by GET. */
export async function hydrateKafkaRuntime(repository: BackendRepository) {
  const store = repository as MonitoringStore;
  const rows = await collection(store, "settings");
  const saved = rows.find((row) => row.key === EXTRA.kafka);
  const raw = (saved === undefined ? kafkaEnvironmentConfig() : saved.value) as MonitoringRow;
  const runtime = normalizeKafka({ ...raw, sasl: { ...(raw?.sasl || {}), password_enc: raw?.sasl?.password_enc || null } });
  setKafkaRuntimeConfig(runtime);
  return publicKafka(runtime);
}

/** Settings read directly by request handlers already apply on the next
 * request. Refresh the actual process-local Kafka configuration here; changing
 * environment variables or starting additional processes still needs restart. */
export async function reloadSystemConfiguration(repository: BackendRepository) {
  const store = repository as MonitoringStore;
  const started = Date.now();
  const rows = await store.collection("settings");
  const workerSetting = rows.find((row) => row.key === EXTRA.workers);
  const desired = workerSetting?.value ?? getGatewayWorkers();
  if (!Number.isSafeInteger(Number(desired)) || Number(desired) < 1 || Number(desired) > 64) throw new Error("invalid_gateway_worker_configuration");
  const kafka = await hydrateKafkaRuntime(store);
  setGatewayWorkers(Number(desired));
  return {
    ok: true, message: "已重新读取配置并应用日志推送配置；数据库业务设置按请求读取，进程环境变更需重启。",
    mode: getSystemInfo().deployment, elapsed_ms: Date.now() - started, pool_transition: "unchanged",
    applied: ["kafka_runtime"], settings_read: rows.length,
    configuredWorkers: Number(desired), activeWorkers: 1, workersApplied: false,
    kafka_generation: kafka.generation, process_restart_required_for: ["environment", "secrets", "worker_process_count"],
  };
}

async function settingsObject(store: MonitoringStore, key: string, fallback: unknown): Promise<unknown> {
  const rows = await collection(store, "settings");
  const found = rows.find((row) => row.key === key);
  if (found === undefined) return clone(fallback);
  if (found.value && typeof found.value === "object" && !Array.isArray(found.value)) return clone(found.value);
  return found.value;
}

function kafkaEnvironmentConfig() {
  const brokers = String(process.env.KAFKA_BROKERS || "").split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
  const username = String(process.env.KAFKA_SASL_USERNAME || "").trim();
  const password = String(process.env.KAFKA_SASL_PASSWORD || "");
  const saslEnabled = String(process.env.KAFKA_SASL_ENABLED || (username || password ? "true" : "false")).toLowerCase() === "true";
  return normalizeKafka({
    ...DEFAULT_KAFKA,
    enabled: String(process.env.KAFKA_ENABLED || "").toLowerCase() === "true",
    rest_url: String(process.env.KAFKA_REST_URL || "").trim().replace(/\/$/, ""),
    topic: String(process.env.KAFKA_TOPIC || "").trim(),
    brokers,
    tls_enabled: String(process.env.KAFKA_TLS_ENABLED || "true").toLowerCase() !== "false",
    sasl: {
      enabled: saslEnabled,
      mechanism: String(process.env.KAFKA_SASL_MECHANISM || "scram-sha-256").toLowerCase(),
      username,
      username_configured: Boolean(username),
      password_configured: Boolean(password),
      password_enc: password ? sealSecret(password) : null,
    },
  });
}

async function loadKafkaRuntime(store: MonitoringStore) {
  const rows = await collection(store, "settings");
  const found = rows.find((row) => row.key === EXTRA.kafka);
  // Environment configuration remains a compatibility bootstrap for an
  // operator who has not opened the console yet. Once a persisted row exists,
  // it is authoritative and survives restarts independently of the process
  // environment.
  const raw = found === undefined ? kafkaEnvironmentConfig() : found.value;
  const runtime = normalizeKafka(raw as MonitoringRow);
  setKafkaRuntimeConfig(runtime);
  return runtime;
}

async function putSetting(store: MonitoringStore, key: string, value: unknown) {
  if (!store?.transact) return value;
  return store.transact((state) => {
    if (!Array.isArray(state.settings)) state.settings = [];
    const index = state.settings.findIndex((row) => row.key === key);
    const record = { id: index >= 0 ? state.settings[index]!.id : makeId("setting_"), key, value, updated_at: nowIso(), ...(index >= 0 ? { created_at: state.settings[index]!.created_at } : { created_at: nowIso() }) };
    if (index >= 0) state.settings[index] = record;
    else state.settings.push(record);
    return clone(record);
  });
}

/**
 * Reject object/array values for the scalar settings the console renders as
 * text. Returns the normalized value, or `undefined` when the write must be
 * answered with 400.
 */
function scalarSettingWrite(key: string, body: MonitoringRow) {
  if (!isScalarSetting(key)) return { value: body.value ?? body };
  if (!body || typeof body !== "object" || Array.isArray(body) || !Object.hasOwn(body, "value")) {
    return { error: "value is required" };
  }
  if (!isScalarSettingValue(body.value)) return { error: "value must be a scalar" };
  return { value: body.value };
}

interface MetricSample {
  at: number; model: string; account: string; status: number; blocked: boolean; source: unknown;
  reason: string; cancelled: boolean; streaming: boolean; latency: number | null; firstToken: number | null; n: number;
}

async function metricSamples(rows: MonitoringRow[], accounts: MonitoringRow[]): Promise<MetricSample[]> {
  const accountById = new Map(accounts.map(account => [account.id, account]));
  const samples: MetricSample[] = [];
  for (let index = 0; index < rows.length; index++) {
    if (index > 0 && index % 512 === 0) await yieldMonitoring();
    const raw = rows[index]!;
    const at = rowTime(raw);
    if (at <= 0) continue;
    const row = normalizedLog(raw);
    const accountId = row.oauth_account_id || row.account_id;
    const account = accountById.get(accountId);
    const recordedName = raw.oauth_account_name || raw.account_name || raw.oauthAccountName;
    samples.push({ at, model: String(row.request_model || 'unknown'),
      account: String((recordedName && recordedName !== '—' ? recordedName : null) || account?.name || account?.email || accountId || '—'),
      status: row.response_status, blocked: row.blocked, source: row.block_source,
      reason: String(row.block_reason || (row.block_source === 'gw' ? 'blocked' : 'upstream_error')),
      cancelled: isClientCancellation(row), streaming: row.streaming === true, latency: row.latency_ms, firstToken: row.first_token_ms,
      n: numeric(row.n, 1) });
  }
  return samples;
}

function metricDistribution(values: number[]) {
  values.sort((left, right) => left - right);
  const at = (fraction: number) => {
    if (!values.length) return null;
    const index = (values.length - 1) * fraction, low = Math.floor(index), high = Math.ceil(index);
    return low === high ? values[low]! : values[low]! + (values[high]! - values[low]!) * (index - low);
  };
  return { p50: at(.5), p95: at(.95), n: values.length };
}

async function loadMetrics(store: MonitoringStore, params: URLSearchParams, prepared?: MetricSample[]): Promise<{ status: number; body: unknown }> {
  for (const key of ["from", "since", "date_from", "to", "until", "date_to"]) {
    if (params.has(key) && !Number.isFinite(Date.parse(params.get(key)!))) return { status: 400, body: { error: "invalid_time_range", message: `${key} must be a valid timestamp` } };
  }
  const { from, to } = windowBounds(params);
  const sinceIso = new Date(from).toISOString(), untilIso = new Date(to).toISOString();
  let samples = prepared;
  try {
    if (!samples && store.metricsSummary) {
      const summary = await store.metricsSummary(sinceIso, untilIso);
      if (summary) {
        const { totals } = summary;
        const total = totals.total;
        return { status: 200, body: {
          window: params.get("window") || params.get("range") || "24h",
          since: sinceIso,
          until: untilIso,
          errorRate: {
            total,
            ok: totals.ok,
            gw: totals.gw,
            up: totals.up,
            gwRate: total ? totals.gw / total : 0,
            upRate: total ? totals.up / total : 0,
            byReason: summary.byReason,
          },
          latency: {
            p50: totals.latency_p50,
            p95: totals.latency_p95,
            n: totals.latency_n,
            byModel: summary.latencyByModel,
          },
          firstToken: {
            p50: totals.first_p50,
            p95: totals.first_p95,
            n: totals.first_n,
            byModel: summary.firstByModel,
          },
          volume: {
            byModel: summary.volumeByModel,
            byAccount: summary.volumeByAccount,
          },
        } };
      }
    }
    if (!samples) {
      const [rows, accounts] = await Promise.all([store.historyWindow ? store.historyWindow('logs', { since: sinceIso, until: untilIso }) : store.collection('logs'), store.accountDirectory ? store.accountDirectory() : store.collection('oauthAccounts')]);
      samples = await metricSamples(rows, accounts);
    }
  }
  catch { return { status: 503, body: { error: "metrics_store_unavailable", message: "指标数据读取失败，请检查数据库连接后重试。" } }; }
  let total = 0, blocked = 0, upstream = 0, ok = 0;
  const byReason = new Map<string, { reason: string; source: unknown; n: number }>();
  const latency: number[] = [], firstToken: number[] = [];
  const latencyByModel = new Map<string, number[]>(), firstByModel = new Map<string, number[]>();
  const models = new Map<string, number>(), accounts = new Map<string, number>();
  const addSample = (map: Map<string, number[]>, model: string, value: number) => {
    const values = map.get(model) ?? []; values.push(value); map.set(model, values);
  };
  for (let index = 0; index < samples.length; index++) {
    if (index > 0 && index % 1024 === 0) await yieldMonitoring();
    const row = samples[index]!;
    if (row.at < from || row.at > to) continue;
    total++;
    if (row.blocked || row.source === 'gw') blocked++;
    if (!row.cancelled && !row.blocked && (row.source === 'up' || row.status >= 400)) upstream++;
    const success = row.status >= 200 && row.status < 300 && !row.blocked;
    if (success) ok++;
    if (!row.cancelled && (row.blocked || row.status >= 400)) {
      const sourceName = row.source || (row.blocked ? 'gw' : 'up');
      const key = `${row.reason}\0${sourceName}`;
      const prior = byReason.get(key) || { reason: row.reason, source: sourceName, n: 0 };
      prior.n++; byReason.set(key, prior);
    }
    if (success && Number.isFinite(row.latency) && row.latency! >= 0) {
      latency.push(row.latency!); addSample(latencyByModel, row.model, row.latency!);
    }
    if (success && row.streaming && Number.isFinite(row.firstToken) && row.firstToken! >= 0) {
      firstToken.push(row.firstToken!); addSample(firstByModel, row.model, row.firstToken!);
    }
    models.set(row.model, (models.get(row.model) ?? 0) + row.n);
    accounts.set(row.account, (accounts.get(row.account) ?? 0) + row.n);
  }
  const grouped = (map: Map<string, number[]>) => [...map].map(([model, values]) => ({ model, ...metricDistribution(values) }));
  return { status: 200, body: {
    window: params.get("window") || params.get("range") || "24h",
    since: new Date(from).toISOString(),
    until: new Date(to).toISOString(),
    errorRate: {
      total,
      ok,
      gw: blocked,
      up: upstream,
      gwRate: total ? blocked / total : 0,
      upRate: total ? upstream / total : 0,
      byReason: [...byReason.values()].sort((a, b) => b.n - a.n),
    },
    latency: {
      ...metricDistribution(latency),
      byModel: grouped(latencyByModel),
    },
    firstToken: {
      ...metricDistribution(firstToken),
      byModel: grouped(firstByModel),
    },
    volume: {
      byModel: [...models].map(([label, n]) => ({ label, n })),
      byAccount: [...accounts].map(([label, n]) => ({ label, n })),
    },
  } };
}

async function loadModeration(store: MonitoringStore, params: URLSearchParams) {
  const [canonical, legacy] = await Promise.all([store.collection(EXTRA.moderation), reportArray(store, EXTRA.legacyModeration)]);
  const seen = new Set<string>();
  let rows = [...canonical, ...legacy].filter(row => {
    const key = String(row?.id || `${row?.trace_id || row?.traceId || ''}:${row?.created_at || row?.createdAt || ''}:${row?.decision || ''}`);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).map((row) => ({
    id: row.id || randomUUID(),
    created_at: row.created_at || nowIso(),
    decision: row.decision || "allow",
    flagged: row.flagged === true,
    client_name: row.client_name || "—",
    client_id: row.client_id || null,
    model: row.model || "—",
    matched_categories: Array.isArray(row.matched_categories) ? row.matched_categories : [],
    categories: Array.isArray(row.categories) ? row.categories : [],
    policy_reason: row.policy_reason || null,
    latency_ms: numeric(row.latency_ms, 0),
    upstream_status: row.upstream_status ?? null,
    cache_hit: row.cache_hit === true,
    error_code: row.error_code || null,
    trace_id: row.trace_id || randomUUID(),
    ...row,
  }));
  const filters: [string, string][] = [["trace_id", "trace_id"], ["client_id", "client_id"], ["model", "model"], ["decision", "decision"], ["error_code", "error_code"], ["upstream_status", "upstream_status"]];
  for (const [query, field] of filters) if (params.get(query)) rows = rows.filter((row) => String((row as MonitoringRow)[field] ?? "") === String(params.get(query)));
  if (params.get("flagged")) rows = rows.filter((row) => row.flagged === bool(params.get("flagged")));
  if (params.get("date_from")) rows = rows.filter((row) => rowTime(row) >= Date.parse(params.get("date_from")!));
  if (params.get("date_to")) rows = rows.filter((row) => rowTime(row) <= Date.parse(params.get("date_to")!));
  rows.sort((a, b) => rowTime(b) - rowTime(a));
  const { limit } = pageParams(params, 50);
  const cursorAt = params.get("cursor_at");
  const cursorId = params.get("cursor_id");
  if (cursorAt || cursorId) {
    const index = rows.findIndex((row) => (cursorAt && row.created_at === cursorAt) || (cursorId && row.id === cursorId));
    if (index >= 0) rows = rows.slice(index + 1);
  }
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return { items, limit, has_more: rows.length > items.length, next_cursor: rows.length > items.length && last ? { at: last.created_at, id: last.id } : null };
}

async function loadUsageKeys(store: MonitoringStore, params: URLSearchParams) {
  const { from, to } = windowBounds(params);
  const [clients, usageRows] = await Promise.all([
    store.collection("clients"),
    consoleUsageRows(store, { since: new Date(from).toISOString(), until: new Date(to).toISOString() }),
  ]);
  const q = String(params.get("q") || "").trim().toLowerCase();
  const requestedStatus = String(params.get("status") || "all");
  const byClient = new Map<unknown, { requests: number; tokens: number; cost: number; latest: MonitoringRow | null }>();
  for (let index = 0; index < usageRows.length; index++) {
    if (index > 0 && index % 512 === 0) await yieldMonitoring();
    const row = normalizedLog(usageRows[index]!);
    const at = rowTime(row);
    if (at && (at < from || at > to)) continue;
    for (const id of new Set([row.client_id, row.clientId])) {
      const own = byClient.get(id) ?? { requests: 0, tokens: 0, cost: 0, latest: null };
      own.requests += numeric(row.request_count, 1);
      own.tokens += numeric(row.total_tokens, 0);
      own.cost += numeric(row.cost_usd, 0);
      if (!own.latest || at > rowTime(own.latest) || at === rowTime(own.latest) && String(row.id).localeCompare(String(own.latest.id)) > 0) own.latest = { id: row.id, created_at: row.created_at };
      byClient.set(id, own);
    }
  }
  const rows = clients.filter((client) => {
    if (q && ![client.name, client.username, client.email, client.id].some((value) => String(value || "").toLowerCase().includes(q))) return false;
    return requestedStatus === "all" || requestedStatus === "" || String(client.status || "active") === requestedStatus;
  }).map((client) => {
    const own = byClient.get(client.id);
    return {
      id: client.id,
      name: client.name || client.id,
      token_mask: client.token_mask || (client.token ? `${String(client.token).slice(0, 6)}…` : `ck_…${String(client.id).slice(-6)}`),
      email: client.email || "",
      username: client.username || "",
      status: client.status || "active",
      request_count: own?.requests ?? 0,
      total_tokens: own?.tokens ?? 0,
      total_cost: own?.cost ?? 0,
      last_used_at: own?.latest?.created_at || client.last_used_at || null,
      created_at: client.created_at || nowIso(),
    };
  });
  const sort = String(params.get("sort") || "cost");
  const direction = String(params.get("direction") || "desc").toLowerCase() === "asc" ? 1 : -1;
  const sortValue = (row: typeof rows[number]) => {
    if (sort === "name") return String(row.name || "").toLowerCase();
    if (sort === "status") return String(row.status || "");
    if (sort === "requests") return row.request_count;
    if (sort === "tokens") return row.total_tokens;
    if (sort === "last_used") return row.last_used_at ? rowTime({ created_at: row.last_used_at }) : null;
    if (sort === "created_at") return row.created_at ? rowTime({ created_at: row.created_at }) : null;
    return row.total_cost;
  };
  rows.sort((a, b) => {
    const av = sortValue(a), bv = sortValue(b);
    if (av === bv) return String(a.id).localeCompare(String(b.id)) * direction;
    if (av === null || av === undefined) return 1;
    if (bv === null || bv === undefined) return -1;
    return av < bv ? -direction : direction;
  });
  const { page, limit } = pageParams(params, 50);
  const start = (page - 1) * limit;
  const items = rows.slice(start, start + limit);
  return {
    summary: {
      total_keys: rows.length,
      total_requests: rows.reduce((sum, row) => sum + row.request_count, 0),
      total_tokens: rows.reduce((sum, row) => sum + row.total_tokens, 0),
      total_cost: rows.reduce((sum, row) => sum + row.total_cost, 0),
    },
    items,
    total: rows.length,
    page,
    pages: Math.max(1, Math.ceil(rows.length / limit)),
    limit,
  };
}

async function loadAudit(store: MonitoringStore, params: URLSearchParams) {
  const [base, existing, users, vendors] = await Promise.all([
    reportArray(store, EXTRA.audit),
    store.collection("auditLogs"),
    store.collection("users"),
    store.collection("vendors"),
  ]);
  const actors = new Map([...users, ...vendors].map((row) => [row.id, row]));
  const deduped = new Map<string, MonitoringRow>();
  for (const row of [...base, ...existing]) deduped.set(String(row.id || `${row.actor_user_id || row.actor || ""}:${row.created_at || ""}:${row.action || ""}`), row);
  let rows = [...deduped.values()].map((row) => {
    const actorRecord = actors.get(row.actor_user_id) || actors.get(row.actor_id);
    const actorEmail = row.actor_email || actorRecord?.email || actorRecord?.username || row.actor || null;
    const resourceType = row.resource_type || row.resource || null;
    const details = row.details ?? null;
    const summary = row.summary || (details && typeof details === "object" ? Object.entries(details).map(([key, value]) => `${key}=${typeof value === "object" ? JSON.stringify(value) : value}`).join(", ") : null);
    return {
    id: row.id || randomUUID(),
    created_at: row.created_at || nowIso(),
    actor_email: actorEmail,
    actor: row.actor || actorEmail || row.actor_user_id || null,
    action: row.action || "unknown",
    resource_type: resourceType,
    resource_id: row.resource_id || null,
    summary,
    ip: row.ip || null,
    details,
    user_agent: row.user_agent || null,
    actor_user_id: row.actor_user_id || row.actor_id || null,
    ...row,
    };
  });
  const q = String(params.get("actor") || "").trim().toLowerCase();
  if (q) rows = rows.filter((row) => [row.actor_email, row.actor, row.actor_user_id].some((value) => String(value || "").toLowerCase().includes(q)));
  for (const key of ["action", "resource_type"]) if (params.get(key)) rows = rows.filter((row) => String((row as MonitoringRow)[key] || "") === params.get(key));
  if (params.get("since")) rows = rows.filter((row) => rowTime(row) >= Date.parse(params.get("since")!));
  if (params.get("until")) rows = rows.filter((row) => rowTime(row) <= Date.parse(params.get("until")!));
  rows.sort((a, b) => rowTime(b) - rowTime(a) || String(b.id).localeCompare(String(a.id)));
  const limit = Math.min(1000, Math.max(1, integer(params.get("limit"), 50)));
  const offset = Math.max(0, integer(params.get("offset"), 0));
  return { total: rows.length, items: rows.slice(offset, offset + limit), limit, offset };
}

async function clearAudit({ store, req, res, json, error, readJson, actorId }: Pick<MonitoringHandlerContext, 'req' | 'res' | 'json' | 'error' | 'readJson'> & { store: MonitoringStore; actorId: unknown }) {
  let body: unknown;
  try { body = typeof readJson === 'function' ? await readJson(req) : typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch (cause) { return fail(error, res, (cause as { statusCode?: number })?.statusCode ?? 400, 'invalid_json', '请求内容必须为有效 JSON'); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || !('confirm' in body) || body.confirm !== true) return fail(error, res, 400, 'confirmation_required', '请确认清空审计日志');
  const makeRecord = (deleted: number) => {
    const at = nowIso();
    return { id: makeId(), actor_user_id: actorId ?? null, action: 'clear_audit_logs', resource: 'audit_logs',
      summary: `已清空 ${deleted} 条历史审计日志`, details: { deleted }, created_at: at, updated_at: at };
  };
  const deleted = store.clearAuditLogs ? await store.clearAuditLogs(makeRecord) : await store.transact(state => {
    const deleted = (Array.isArray(state.auditLogs) ? state.auditLogs.length : 0)
      + (Array.isArray(state[EXTRA.audit]) ? state[EXTRA.audit]!.length : 0);
    state[EXTRA.audit] = [];
    state.auditLogs = [makeRecord(deleted)];
    return deleted;
  });
  preparedMonitoring.get(store)?.invalidate();
  return send(json, res, 200, { ok: true, deleted });
}

function requestLogFilters(params: URLSearchParams) {
  const reasons = String(params.get("block_reason") || "").split(",").map(value => value.trim()).filter(Boolean);
  return {
    q: String(params.get("q") || params.get("search") || "").trim().toLowerCase() || null,
    userEmail: params.get("user_email"),
    clientName: params.get("client_name"),
    accountName: params.get("oauth_account_name"),
    groupId: params.get("group_id"),
    model: params.get("model"),
    traceId: params.get("trace_id"),
    responseStatus: params.get("response_status"),
    status: params.get("status"),
    blockSource: params.get("block_source"),
    streaming: parseBoolFilter(params.get("streaming")),
    blockReasons: reasons.length ? reasons : null,
  };
}

function requestLogMatches(row: MonitoringLog, filters: ReturnType<typeof requestLogFilters>) {
  const status = String(row.status || "");
  const code = Number(row.response_status);
  const cancelled = status === "cancelled" || row.block_source === "client" || code === 499;
  const failed = !cancelled && (Boolean(row.blocked) || code >= 400 || status === "error" || row.block_source === "gw" || row.block_source === "up");
  return (!filters.q || JSON.stringify(row).toLowerCase().includes(filters.q))
    && textMatch(row.user_email, filters.userEmail)
    && textMatch(row.client_name, filters.clientName)
    && textMatch(row.oauth_account_name, filters.accountName)
    && (!filters.groupId || (filters.groupId === "__none__" ? !row.selected_group_id : row.selected_group_id === filters.groupId))
    && (!filters.model || textMatch(row.request_model || row.model, filters.model))
    && (!filters.traceId || String(row.trace_id || "") === filters.traceId)
    && (!filters.responseStatus || String(row.response_status ?? "") === String(filters.responseStatus))
    && (!filters.status || filters.status === status || filters.status === "cancelled" && cancelled || filters.status === "blocked" && row.blocked || filters.status === "success" && !cancelled && !row.blocked && code >= 200 && code < 400 || filters.status === "error" && failed)
    && (!filters.blockSource || String(row.block_source || "") === filters.blockSource)
    && (filters.streaming == null || row.streaming === filters.streaming)
    && (!filters.blockReasons || filters.blockReasons.includes(String(row.block_reason || "")));
}

async function loadRequestLogs(store: MonitoringStore, params: URLSearchParams) {
  const limit = Math.min(1000, Math.max(1, integer(params.get("limit") || params.get("page_size"), 50)));
  const since = params.get("since") || params.get("created_at")
    || (params.get('range') === '24h' ? new Date(Date.now() - 86400000).toISOString() : null);
  const until = params.get("until");
  const exact = params.get("created_at");
  const exactMs = exact ? Date.parse(exact) : NaN;
  const filters = requestLogFilters(params);
  const query = {
    since: Number.isFinite(exactMs) ? new Date(exactMs).toISOString() : since,
    until: Number.isFinite(exactMs) && /^\d{4}-\d{2}-\d{2}$/.test(exact || "") ? new Date(exactMs + 86400000 - 1).toISOString() : until,
    clientId: params.get("client_id"),
    filters,
    limit: store.historyWindow ? limit + 1 : null,
    cursorAt: params.get("cursor_at"),
    cursorId: params.get("cursor_id") || params.get("cursor"),
  };
  let rows = await requestLogRows(store, query, store.historyWindow ? undefined : await store.collection('logs'));
  rows = rows.filter(row => requestLogMatches(row, filters));
  if (!store.historyWindow) {
    const start = query.since ? Date.parse(query.since) : NaN, end = query.until ? Date.parse(query.until) : NaN;
    rows = rows.filter(row => (!Number.isFinite(start) || rowTime(row) >= start) && (!Number.isFinite(end) || rowTime(row) <= end))
      .sort((left, right) => rowTime(right) - rowTime(left) || String(right.id).localeCompare(String(left.id)));
    rows = rowsAfterCursor(rows, params.get("cursor_at"), params.get("cursor_id") || params.get("cursor"));
  }
  const items = rows.slice(0, limit).map(row => withoutRequestDetail(row));
  const next = rows.length > items.length && items.length ? { createdAt: items.at(-1)!.created_at, id: items.at(-1)!.id } : null;
  return { logs: items, items, cursor: next };
}

async function handleRequestLogs({ store, req, res, json, error, readJson, params, actorId }: Pick<MonitoringHandlerContext, "req" | "res" | "json" | "error" | "readJson" | "params"> & { store: MonitoringStore; actorId: unknown }) {
  if (req.method === 'DELETE') {
    const deleted = await store.transact(state => {
      const deleted = state.logs.length, at = nowIso();
      preserveClearedFailureUsage(state, at);
      state.logs = [];
      state.auditLogs.push({ id: makeId(), actor_user_id: actorId ?? null, action: 'clear_request_logs', resource: 'request_logs',
        details: { deleted, usage_records_retained: true }, created_at: at, updated_at: at });
      return deleted;
    });
    preparedMonitoring.get(store)?.invalidate();
    return send(json, res, 200, { ok: true, deleted });
  }
  if (req.method === 'GET') return send(json, res, 200, await loadRequestLogs(store, params));
  return fail(error, res, 405, "method_not_allowed", "Unsupported request log transition"), true;
}

function normalizeRule(input: MonitoringRow = {}, existing: MonitoringRow | number | null = null) {
  const value = { ...((existing || {}) as MonitoringRow), ...(input || {}) };
  return stamp({
    id: (existing as MonitoringRow | null)?.id || value.id || makeId("alert_rule_"),
    name: String(value.name || "未命名规则"),
    metric: value.metric || "available_accounts",
    scope_type: value.scope_type || "all",
    scope_id: value.scope_id || null,
    scope_name: value.scope_name || null,
    operator: value.operator || "lt",
    threshold: numeric(value.threshold, 0),
    duration_seconds: integer(value.duration_seconds, 0),
    severity: value.severity || "warning",
    channel_ids: Array.isArray(value.channel_ids) ? value.channel_ids.map(String) : [],
    enabled: value.enabled !== false,
    current_state: value.current_state || "normal",
    data_status: value.data_status || "ok",
    last_value: value.last_value ?? null,
    pending_since: value.pending_since || null,
    firing_since: value.firing_since || null,
    ack_at: value.ack_at || null,
    last_evaluated_at: value.last_evaluated_at || null,
  }, !existing);
}

function alertComparison(value: unknown, operator: unknown, threshold: unknown) {
  if (!Number.isFinite(Number(value)) || !Number.isFinite(Number(threshold))) return false;
  const left = Number(value), right = Number(threshold);
  if (operator === "lt") return left < right;
  if (operator === "lte") return left <= right;
  if (operator === "gt") return left > right;
  if (operator === "gte") return left >= right;
  if (operator === "eq") return left === right;
  if (operator === "neq") return left !== right;
  return false;
}

function accountMatchesAlertScope(account: MonitoringRow, rule: MonitoringRow, groupIds: Set<string>) {
  if (rule.scope_type !== "group") return true;
  if (!rule.scope_id || !groupIds.has(String(rule.scope_id))) return false;
  const ids = Array.isArray(account.group_ids) ? account.group_ids : account.group_id ? [account.group_id] : [];
  return ids.map(String).includes(String(rule.scope_id));
}

function accountAvailableForAlert(account: MonitoringRow) {
  if (account.deleted_at || account.status !== "active") return false;
  if (account.cooldown_until && Date.parse(account.cooldown_until as string) > Date.now()) return false;
  if (account.stats?.cooldown === true) return false;
  return !["unhealthy", "revoked", "token_error", "failed", "identity_verification_required"].includes(String(account.health_status || ""));
}

async function alertMetricSnapshot(store: MonitoringStore, rule: MonitoringRow) {
  const [accounts, groups, rows] = await Promise.all([
    store.collection("oauthAccounts"),
    store.collection("groups"),
    rule.metric === "rpm" ? consoleUsageRows(store, { since: new Date(Date.now() - 60_000).toISOString() }) : [],
  ]);
  const groupIds = new Set(groups.map((group) => String(group.id)));
  if (rule.scope_type === "group" && (!rule.scope_id || !groupIds.has(String(rule.scope_id)))) return { status: "unavailable", value: null, reason: "scope_not_found" };
  const scopedAccounts = accounts.filter((account) => accountMatchesAlertScope(account, rule, groupIds));
  if (rule.metric === "available_accounts") return { status: "ok", value: scopedAccounts.filter(accountAvailableForAlert).length };
  if (rule.metric === "rpm") {
    const ids = new Set(scopedAccounts.map((account) => String(account.id)));
    const since = Date.now() - 60_000;
    const value = rows.filter((row) => {
      const at = rowTime(row);
      if (at < since || at > Date.now()) return false;
      const accountId = row.account_id || row.oauth_account_id;
      return !accountId || ids.has(String(accountId));
    }).reduce((sum, row) => sum + numeric(row.request_count, 1), 0);
    return { status: "ok", value };
  }
  return { status: "unavailable", value: null, reason: "metric_not_supported" };
}

/**
 * Evaluate persisted alert rules against current account/usage state. Rule
 * transitions and delivery records are persisted atomically; webhook delivery
 * itself is then performed through the same adapter used by the test button.
 */
export async function evaluateAlertRules(repository: BackendRepository | undefined) {
  const store = repository as MonitoringStore;
  // Storage failures must not masquerade as an empty pool or a healthy loop.
  const persistedState = store.readCollections ? await store.readCollections([EXTRA.rules]) as MonitoringState : await store.read();
  const rawRules = Array.isArray(persistedState[EXTRA.rules]) ? persistedState[EXTRA.rules]! : [];
  if (!rawRules.length) return [];
  const snapshots = await Promise.all(rawRules.map((row) => alertMetricSnapshot(store, normalizeRule(row, row))));
  const jobs: { delivery: ReturnType<typeof normalizeDelivery>; channel: MonitoringRow }[] = [];
  const updated = await store.transact((state) => {
    if (!Array.isArray(state[EXTRA.rules])) state[EXTRA.rules] = [];
    if (!Array.isArray(state[EXTRA.deliveries])) state[EXTRA.deliveries] = [];
    const now = Date.now();
    for (let index = 0; index < rawRules.length; index += 1) {
      const rawRule = rawRules[index]!;
      const ruleId = String(rawRule?.id || "");
      const currentIndex = state[EXTRA.rules]!.findIndex((candidate) => String(candidate?.id || "") === ruleId);
      // A rule removed or re-scoped while its metric was read must not be
      // resurrected or evaluated using a snapshot of the former scope.
      if (currentIndex < 0) continue;
      const currentRecord = state[EXTRA.rules]![currentIndex]!;
      if (["metric", "scope_type", "scope_id"].some((key) => currentRecord[key] !== rawRule[key])) continue;
      const previous = normalizeRule(currentRecord, currentRecord);
      const snapshot = snapshots[index]!;
      const next = { ...previous, last_evaluated_at: nowIso(), data_status: snapshot.status, last_value: snapshot.value };
      const breached = snapshot.status === "ok" && previous.enabled && alertComparison(snapshot.value, previous.operator, previous.threshold);
      const priorState = previous.current_state || "normal";
      let nextState = "normal";
      let pendingSince = null;
      let firingSince = null;
      if (breached) {
        const started = previous.pending_since || previous.firing_since || (priorState === "pending" ? (previous.last_evaluated_at || previous.updated_at) : null) || nowIso();
        const elapsed = now - Date.parse(started as string);
        if (priorState !== "firing" && previous.duration_seconds > 0 && elapsed < previous.duration_seconds * 1000) {
          nextState = "pending";
          pendingSince = started;
        } else {
          nextState = "firing";
          firingSince = previous.firing_since || started;
        }
      }
      next.current_state = nextState;
      next.pending_since = pendingSince;
      next.firing_since = firingSince;
      if (nextState === "normal") next.ack_at = null;
      const enteredFiring = nextState === "firing" && priorState !== "firing";
      if (enteredFiring) {
        next.ack_at = null;
        for (const channelId of next.channel_ids || []) {
          const channel = (state[EXTRA.channels] || []).find((candidate) => candidate.id === channelId && candidate.enabled !== false);
          if (!channel) continue;
          const delivery = normalizeDelivery({
            rule_id: next.id,
            rule_name: next.name,
            event_type: "firing",
            channel_id: channel.id,
            channel_name: channel.name,
            channel_type: channel.type === "email" ? "email" : "webhook",
            status: "pending",
            attempts: 0,
            severity: next.severity,
            metric: next.metric,
            scope_name: next.scope_name || (next.scope_type === "group" ? next.scope_id : "全部账号池"),
            current_value: snapshot.value,
            threshold: next.threshold,
            opened_at: firingSince || nowIso(),
          });
          state[EXTRA.deliveries]!.push(delivery);
          jobs.push({ delivery, channel });
        }
      }
      const persisted = { ...next, updated_at: nowIso() };
      state[EXTRA.rules]![currentIndex] = persisted;
    }
    return state[EXTRA.rules]!.map((row) => normalizeRule(row, row));
  });
  for (const job of jobs) {
    const sent = await deliverWebhook(job.delivery, job.channel, null, store).catch((cause) => ({ ok: false, status: "failed", http_status: null, error: errorFields(cause)?.message || "notification_delivery_failed", retryable: true, latency_ms: 0, config_enc: null }));
    await mutateExtra(store, EXTRA.deliveries, (items) => {
      const index = items.findIndex((item) => item.id === job.delivery.id);
      if (index < 0) return null;
      items[index] = normalizeDelivery({ ...items[index], status: sent.status, attempts: 1, http_status: sent.http_status, last_error: sent.error, retryable: sent.retryable, channel_config_enc: sent.config_enc, latency_ms: sent.latency_ms, updated_at: nowIso() }, items[index]);
      return items[index];
    });
  }
  return updated;
}

function invalidChannel(message: string, status = 400) {
  const error = new Error(message) as Error & { status: number; code: string };
  error.status = status;
  error.code = "invalid_channel";
  return error;
}

function maskedUrl(value: unknown) {
  try {
    const url = new URL(String(value || ""));
    if (!["http:", "https:"].includes(url.protocol)) return "已安全配置";
    return `${url.origin}/…`;
  } catch {
    return "已安全配置";
  }
}

function normalizedHeaders(value: unknown): Record<string, string> {
  if (value === undefined || value === null || value === "") return {};
  let source = value;
  if (typeof source === "string") {
    try { source = JSON.parse(source); } catch { throw invalidChannel("请求头必须是有效的 JSON 对象"); }
  }
  if (!source || typeof source !== "object" || Array.isArray(source)) throw invalidChannel("请求头必须是 JSON 对象");
  const headers: Record<string, string> = {};
  for (const [name, raw] of Object.entries(source)) {
    if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(name)) throw invalidChannel(`请求头名称无效：${name}`);
    if (raw === undefined || raw === null || typeof raw === "object") throw invalidChannel(`请求头 ${name} 的值无效`);
    headers[name] = String(raw);
  }
  return headers;
}

function validBodyTemplate(value: unknown) {
  const template = String(value ?? "");
  if (!template.trim()) throw invalidChannel("请填写请求体模板");
  try { JSON.parse(template); } catch { throw invalidChannel("请求体模板必须保持有效的 JSON 格式"); }
  return template;
}

/**
 * Normalize a channel write. Raw endpoint, headers and body template are
 * sealed before persistence and never copied into list/read DTOs. On update a
 * changed URL requires both dependent fields to be resubmitted, because the
 * console never echoes the existing secret values back into the browser.
 */
function normalizeChannel(input: MonitoringRow = {}, existing: MonitoringRow | null = null) {
  const value = { ...((existing || {}) as MonitoringRow), ...(input || {}) };
  const name = String(value.name ?? "").trim();
  if (!name) throw invalidChannel("请填写渠道名称");
  const type = String(value.type || "webhook").toLowerCase();
  if (type === "email") {
    const recipientsInput = Object.hasOwn(input || {}, "recipients") ? input.recipients : undefined;
    let recipientsEnc = existing?.recipients_enc || null;
    let recipientCount = integer(existing?.recipient_count, 0);
    if (recipientsInput !== undefined) {
      const recipients = (Array.isArray(recipientsInput) ? recipientsInput : String(recipientsInput || "").split(/[;,\n]/))
        .map((value) => String(value || "").trim()).filter(Boolean);
      if (!recipients.length || recipients.some((value) => !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value))) throw invalidChannel("请填写有效的邮件接收地址");
      recipientsEnc = sealSecret(JSON.stringify([...new Set(recipients)]));
      if (!recipientsEnc) throw invalidChannel("通知渠道加密密钥未配置", 503);
      recipientCount = [...new Set(recipients)].length;
    }
    if (!recipientsEnc) throw invalidChannel("请填写邮件接收地址");
    const subject = String(input.subject ?? openSecret(existing?.subject_enc) ?? existing?.subject ?? "{{alert_title}}").trim();
    const bodyTemplate = String(input.body_template ?? openSecret(existing?.body_template_enc) ?? existing?.body_template ?? "{{alert_content}}\n\n规则：{{rule_name}}\n级别：{{severity}}\n指标：{{metric}}\n当前值：{{current_value}}\n阈值：{{threshold}}\n时间：{{opened_at}}").trim();
    if (!subject || subject.length > 250 || !bodyTemplate || bodyTemplate.length > 20000) throw invalidChannel("邮件主题或正文模板无效");
    const subjectEnc = sealSecret(subject), bodyTemplateEnc = sealSecret(bodyTemplate);
    if (!subjectEnc || !bodyTemplateEnc) throw invalidChannel("通知渠道加密密钥未配置", 503);
    return stamp({ id: (existing as MonitoringRow | null)?.id || value.id || makeId("alert_channel_"), name, type: "email", preset: "email", recipients_enc: recipientsEnc, recipient_count: recipientCount, subject_enc: subjectEnc, body_template_enc: bodyTemplateEnc, enabled: value.enabled !== false, last_tested_at: value.last_tested_at || null, last_error: value.last_error || null }, !existing);
  }
  if (type !== "webhook") throw invalidChannel("通知渠道类型仅支持 Webhook 或 Email");
  const preset = ["standard", "bark", "wecom", "feishu", "custom"].includes(value.preset as string) ? value.preset : "custom";
  let urlEnc = existing?.url_enc || null;
  let urlMasked = existing?.url_masked || null;
  let headersEnc = existing?.headers_enc || null;
  let bodyTemplateEnc = existing?.body_template_enc || null;
  let changedUrl = false;
  if (Object.hasOwn(input || {}, "url")) {
    const raw = String(input.url ?? "").trim();
    if (!raw && !existing) throw invalidChannel("请填写 Webhook 地址");
    if (raw) {
      let parsed;
      try { parsed = new URL(raw); } catch { throw invalidChannel("Webhook 地址无效"); }
      if (!["http:", "https:"].includes(parsed.protocol)) throw invalidChannel("Webhook 地址必须是 http 或 https");
      let previous = "";
      try { previous = (openSecret(existing?.url_enc) || existing?.url || "") as string; } catch {}
      changedUrl = Boolean(existing && previous && previous !== raw);
      urlEnc = sealSecret(raw);
      if (!urlEnc) throw invalidChannel("通知渠道加密密钥未配置", 503);
      urlMasked = maskedUrl(raw);
    }
  }
  if (!urlEnc && !existing?.url) throw invalidChannel("请填写 Webhook 地址");
  if (!urlMasked) urlMasked = maskedUrl(existing?.url || "");
  if (changedUrl && (!Object.hasOwn(input, "headers") || !Object.hasOwn(input, "body_template"))) {
    throw invalidChannel("修改 Webhook 地址时，请同时重新填写请求头和请求体模板，避免旧凭据发送到新地址");
  }
  if (Object.hasOwn(input || {}, "headers")) {
    headersEnc = sealSecret(JSON.stringify(normalizedHeaders(input.headers)));
    if (!headersEnc) throw invalidChannel("通知渠道加密密钥未配置", 503);
  }
  if (Object.hasOwn(input || {}, "body_template")) {
    bodyTemplateEnc = sealSecret(validBodyTemplate(input.body_template));
    if (!bodyTemplateEnc) throw invalidChannel("通知渠道加密密钥未配置", 503);
  }
  if (!existing && !bodyTemplateEnc) throw invalidChannel("请填写请求体模板");
  return stamp({
    id: (existing as MonitoringRow | null)?.id || value.id || makeId("alert_channel_"),
    name,
    type: "webhook",
    preset,
    url_enc: urlEnc,
    headers_enc: headersEnc,
    body_template_enc: bodyTemplateEnc,
    url_masked: urlMasked,
    enabled: value.enabled !== false,
    last_tested_at: value.last_tested_at || null,
    last_error: value.last_error || null,
  }, !existing);
}

function channelView(channel: MonitoringRow | undefined) {
  const { url_enc: _urlEnc, headers_enc: _headersEnc, body_template_enc: _bodyTemplateEnc, recipients_enc: _recipientsEnc, subject_enc: _subjectEnc, subject: _subject, url: _url, headers: _headers, body_template: _body, ...safe } = channel || {};
  return {
    ...safe,
    id: safe.id,
    name: safe.name || "Webhook",
    type: safe.type === "email" ? "email" : "webhook",
    preset: safe.type === "email" ? "email" : safe.preset || "standard",
    enabled: safe.enabled !== false,
    ...(safe.type === "email" ? { recipient_count: integer(safe.recipient_count, 0), recipients_configured: Boolean(_recipientsEnc) } : { url_masked: safe.url_masked || "已安全配置" }),
    last_tested_at: safe.last_tested_at || null,
    last_error: safe.last_error || null,
  };
}

function openedChannel(channel: MonitoringRow | null): ChannelConfig {
  if (!channel) throw invalidChannel("通知渠道不存在", 404);
  if (channel.type === "email") {
    let recipients = [];
    try { recipients = JSON.parse(openSecret(channel.recipients_enc) || "[]"); } catch {}
    if (!Array.isArray(recipients) || !recipients.length) throw invalidChannel("邮件通知渠道配置不完整", 409);
    const subject = openSecret(channel.subject_enc) || channel.subject;
    const bodyTemplate = openSecret(channel.body_template_enc) || channel.body_template;
    if (!subject || !bodyTemplate) throw invalidChannel("邮件通知模板无法读取", 409);
    return { recipients, subject, body_template: bodyTemplate };
  }
  const url = openSecret(channel.url_enc) || channel.url || "";
  const headersRaw = openSecret(channel.headers_enc) || channel.headers || "{}";
  const bodyTemplate = openSecret(channel.body_template_enc) || channel.body_template || "";
  if (!url || !bodyTemplate) throw invalidChannel("通知渠道配置不完整", 409);
  let headers;
  try { headers = normalizedHeaders(headersRaw); } catch { throw invalidChannel("通知渠道请求头已损坏", 409); }
  return { url: url as string, headers, body_template: bodyTemplate };
}

function renderTemplate(template: unknown, variables: MonitoringRow) {
  return String(template).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match, name) => {
    if (!Object.hasOwn(variables, name)) return match;
    return JSON.stringify(String(variables[name] ?? "")).slice(1, -1);
  });
}

function deliveryVariables(delivery: MonitoringRow, channel: MonitoringRow): MonitoringRow {
  return {
    event_id: delivery.id,
    event_type: delivery.event_type || "test",
    alert_title: delivery.alert_title || `测试通知 · ${channel.name}`,
    alert_content: delivery.alert_content || "这是一条来自 Claude 控制台的测试通知。",
    severity: delivery.severity || "info",
    rule_name: delivery.rule_name || "通知渠道测试",
    metric: delivery.metric || "test",
    scope_name: delivery.scope_name || "全部账号池",
    current_value: delivery.current_value ?? "—",
    threshold: delivery.threshold ?? "—",
    opened_at: delivery.opened_at || delivery.created_at || nowIso(),
    alert_url: delivery.alert_url || `${String(process.env.CONSOLE_PUBLIC_URL || "http://127.0.0.1:3000").replace(/\/$/, "")}/admin/alerts`,
  };
}

function retryableWebhook(status: number | null) {
  return status == null || status === 408 || status === 425 || status === 429 || status >= 500;
}

async function deliverWebhook(delivery: MonitoringRow, channel: MonitoringRow, configOverride: ChannelConfig | null = null, store: MonitoringStore | null = null) {
  const config = configOverride || openedChannel(channel);
  const variables = deliveryVariables(delivery, channel);
  const body = renderTemplate(config.body_template, variables);
  if (channel?.type === "email") {
    const smtp = store ? await readSmtpConfig(store).catch(() => null) : null;
    if (!smtp?.configured) return { ok: false, status: "failed", http_status: null, error: "smtp_not_configured", retryable: false, latency_ms: 0, config_enc: sealSecret(JSON.stringify(config)) };
    const renderText = (template: unknown) => String(template).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match, key) => Object.hasOwn(variables, key) ? String(variables[key] ?? "") : match);
    const sent = await sendSmtpMail(smtp, { to: config.recipients, subject: renderText(config.subject || "{{alert_title}}"), text: renderText(config.body_template) });
    return { ok: sent.ok, status: sent.ok ? "sent" : "failed", http_status: null, error: sent.ok ? null : sent.error, retryable: sent.retryable, latency_ms: sent.latency_ms || 0, config_enc: sealSecret(JSON.stringify(config)) };
  }
  const headers = { ...config.headers, "content-type": config.headers!["Content-Type"] || config.headers!["content-type"] || "application/json" };
  const timeoutMs = Math.max(100, Number(process.env.ALERT_WEBHOOK_TIMEOUT_MS) || 5000);
  const started = Date.now();
  let httpStatus = null;
  let error = null;
  let ok = false;
  try {
    const response = await transportRequest(config.url!, { method: "POST", headers, body }, timeoutMs);
    httpStatus = response.status;
    await response.text().catch(() => "");
    ok = response.status >= 200 && response.status < 300;
    if (!ok) error = `webhook_http_${response.status}`;
  } catch (cause) {
    error = errorFields(cause)?.name === "TimeoutError" || /timeout/i.test(String(errorFields(cause)?.message))
      ? "webhook_timeout"
      : `webhook_delivery_failed: ${errorFields(cause)?.message || "network_error"}`;
  }
  return {
    ok,
    status: ok ? "sent" : "failed",
    http_status: httpStatus,
    error,
    retryable: !ok && retryableWebhook(httpStatus),
    latency_ms: Date.now() - started,
    config_enc: sealSecret(JSON.stringify(config)),
  };
}

function deliveryView(delivery: MonitoringRow | undefined) {
  const { channel_config_enc: _channelConfigEnc, ...safe } = delivery || {};
  return safe;
}

function normalizeDelivery(input: MonitoringRow = {}, existing: MonitoringRow | number | null = null) {
  const value = { ...((existing || {}) as MonitoringRow), ...(input || {}) };
  return stamp({
    id: (existing as MonitoringRow | null)?.id || value.id || makeId("alert_delivery_"),
    rule_id: value.rule_id || null,
    rule_name: value.rule_name || null,
    event_type: value.event_type || "test",
    channel_id: value.channel_id || null,
    channel_name: value.channel_name || null,
    channel_type: value.channel_type === "email" || (existing as MonitoringRow | null)?.channel_type === "email" ? "email" : "webhook",
    status: value.status || "pending",
    attempts: integer(value.attempts, 0),
    last_error: value.last_error || null,
    http_status: value.http_status ?? null,
    retryable: value.retryable !== false,
    alert_title: value.alert_title || null,
    alert_content: value.alert_content || null,
    severity: value.severity || null,
    metric: value.metric || null,
    scope_name: value.scope_name || null,
    current_value: value.current_value ?? null,
    threshold: value.threshold ?? null,
    opened_at: value.opened_at || null,
    alert_url: value.alert_url || null,
    channel_config_enc: value.channel_config_enc || null,
    latency_ms: value.latency_ms ?? null,
  }, !existing);
}

async function handleAlerts({ store, req, res, json, error, readJson, params, pathname }: Pick<MonitoringHandlerContext, "req" | "res" | "json" | "error" | "readJson" | "params" | "pathname"> & { store: MonitoringStore }) {
  const parts = pathname.split("/").filter(Boolean);
  const kind = parts[2];
  const id = parts[3];
  const action = parts[4];
  if (!["rules", "channels", "deliveries", "summary"].includes(kind!)) return false;
  const method = methodOf(req);
  if (!id && method === 'GET') return send(json, res, 200, await loadAlerts(store, kind!, params));
  const key = kind === "rules" ? EXTRA.rules : kind === "channels" ? EXTRA.channels : EXTRA.deliveries;
  const rawRows = await extraArray(store, key);
  let rows = rawRows.map<MonitoringRow>(kind === "rules" ? normalizeRule : kind === "channels" ? channelView : (row) => deliveryView(normalizeDelivery(row)));
  if (!id && ["POST", "PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    let next;
    try {
      next = kind === "rules" ? normalizeRule(body) : kind === "channels" ? normalizeChannel(body) : normalizeDelivery(body);
    } catch (cause) {
      return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "invalid_channel", errorFields(cause).message), true;
    }
    await mutateExtra(store, key, (items) => { items.push(next); return next; });
    return send(json, res, 201, kind === "channels" ? channelView(next) : next);
  }
  if (!id) return fail(error, res, 404, "not_found", `${kind} not found`), true;
  const index = rows.findIndex((row) => String(row.id) === String(id));
  if (action === "ack" && kind === "rules" && method === "POST") {
    if (index < 0) return fail(error, res, 404, "not_found", "rule not found"), true;
    let next;
    await mutateExtra(store, key, (items) => {
      const item = normalizeRule(items[index], items[index]);
      // Acknowledging is not recovery. Keep a firing incident open until its
      // metric recovers, otherwise the next background tick would resend it.
      next = { ...item, ack_at: nowIso(), updated_at: nowIso() };
      items[index] = next;
      return next;
    });
    return send(json, res, 200, next);
  }
  if (action === "test" && kind === "channels" && method === "POST") {
    if (index < 0) return fail(error, res, 404, "not_found", "channel not found"), true;
    const channel = rawRows[index]!;
    let delivery = normalizeDelivery({
      channel_id: channel.id,
      channel_name: channel.name,
      channel_type: channel.type === "email" ? "email" : "webhook",
      event_type: "test",
      status: "pending",
      attempts: 0,
      retryable: true,
    });
    const sent = await deliverWebhook(delivery, channel, null, store);
    delivery = normalizeDelivery({
      ...delivery,
      status: sent.status,
      attempts: 1,
      http_status: sent.http_status,
      last_error: sent.error,
      retryable: sent.retryable,
      channel_config_enc: sent.config_enc,
      latency_ms: sent.latency_ms,
    }, delivery);
    await mutateExtra(store, EXTRA.deliveries, (items) => { items.push(delivery); return delivery; });
    await mutateExtra(store, key, (items) => {
      const item = items[index];
      items[index] = { ...item, last_tested_at: nowIso(), last_error: sent.error, updated_at: nowIso() };
      return items[index];
    });
    return send(json, res, 200, {
      ok: sent.ok,
      status: sent.status,
      http_status: sent.http_status,
      error: sent.error,
      delivery: deliveryView(delivery),
    });
  }
  if (action === "retry" && kind === "deliveries" && method === "POST") {
    if (index < 0) return fail(error, res, 404, "not_found", "delivery not found"), true;
    const previousDelivery = rawRows[index]!;
    if (previousDelivery.status !== "failed") return fail(error, res, 409, "delivery_not_retryable", "Only failed deliveries can be retried"), true;
    if (previousDelivery.retryable === false) return fail(error, res, 409, "delivery_not_retryable", "This delivery is not retryable"), true;
    let config = null;
    if (previousDelivery.channel_config_enc) {
      try { config = JSON.parse(openSecret(previousDelivery.channel_config_enc) || "null"); } catch { config = null; }
    }
    let channel = null;
    if (!config && previousDelivery.channel_id) {
      const channels = await extraArray(store, EXTRA.channels);
      channel = channels.find((item) => item.id === previousDelivery.channel_id) || null;
    }
    if (!config && !channel) return fail(error, res, 404, "channel_not_found", "Delivery channel is no longer configured"), true;
    const sent = await deliverWebhook(previousDelivery, channel || { name: previousDelivery.channel_name || "Webhook", type: previousDelivery.channel_type || "webhook" }, config, store);
    let next;
    await mutateExtra(store, key, (items) => {
      const item = normalizeDelivery(items[index], items[index]);
      next = {
        ...item,
        status: sent.status,
        attempts: item.attempts + 1,
        http_status: sent.http_status,
        last_error: sent.error,
        retryable: sent.retryable,
        channel_config_enc: item.channel_config_enc || sent.config_enc,
        latency_ms: sent.latency_ms,
        updated_at: nowIso(),
      };
      items[index] = next;
      return next;
    });
    return send(json, res, 200, {
      ok: sent.ok,
      status: sent.status,
      http_status: sent.http_status,
      error: sent.error,
      delivery: deliveryView(next),
    });
  }
  if (index < 0) return fail(error, res, 404, "not_found", `${kind} not found`), true;
  if (method === "GET") return send(json, res, 200, kind === "deliveries" ? deliveryView(rawRows[index]) : rows[index]);
  if (method === "DELETE") {
    await mutateExtra(store, key, (items) => { items.splice(index, 1); return true; });
    return send(json, res, 200, { ok: true, id });
  }
  if (["PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    let next;
    try {
      await mutateExtra(store, key, (items) => {
        const previous = items[index];
        next = kind === "rules" ? normalizeRule(body, previous) : kind === "channels" ? normalizeChannel(body, previous) : normalizeDelivery(body, previous);
        items[index] = next;
        return next;
      });
    } catch (cause) {
      return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "invalid_channel", errorFields(cause).message), true;
    }
    return send(json, res, 200, kind === "channels" ? channelView(next) : kind === "deliveries" ? deliveryView(next) : next);
  }
  return false;
}

async function handleKafka({ store, req, res, json, error, readJson, pathname }: Pick<MonitoringHandlerContext, "req" | "res" | "json" | "error" | "readJson" | "pathname"> & { store: MonitoringStore }) {
  if (pathname === "/admin/log-export/kafka" && methodOf(req) === "GET") {
    const runtime = await loadKafkaRuntime(store);
    return send(json, res, 200, publicKafka(runtime));
  }
  if (pathname === "/admin/log-export/kafka" && ["PUT", "PATCH"].includes(methodOf(req))) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const old = await loadKafkaRuntime(store);
    if (body.expected_generation !== undefined && integer(body.expected_generation, -1) !== old.generation) {
      return fail(error, res, 409, "generation_conflict", "Kafka 配置已被其他管理员更新", { expected_generation: old.generation });
    }
    const requestedPassword = typeof body.sasl?.password === "string" ? body.sasl.password.trim() : "";
    const oldPasswordEnc = old.sasl.password_enc || null;
    const clearPassword = body.sasl?.clear_password === true || body.sasl?.clearPassword === true;
    const passwordEnc = clearPassword ? null : requestedPassword ? sealSecret(requestedPassword) : oldPasswordEnc;
    const requestedSasl = body.sasl && typeof body.sasl === "object" ? body.sasl : {};
    const requestedEnabled = body.enabled === undefined ? old.enabled : body.enabled === true;
    const nextSaslEnabled = requestedSasl.enabled === undefined ? old.sasl.enabled : requestedSasl.enabled === true;
    const nextBrokers = Array.isArray(body.brokers) ? body.brokers.map((item) => String(item).trim()).filter(Boolean) : old.brokers;
    const nextTopic = typeof body.topic === "string" ? body.topic.trim() : old.topic;
    const nextUsername = typeof requestedSasl.username === "string" ? requestedSasl.username.trim() : old.sasl.username;
    const usernameChanged = nextUsername !== old.sasl.username;
    const credentialsReady = !nextSaslEnabled || Boolean(passwordEnc && nextUsername);
    const sealedProbe = sealSecret("kafka-encryption-probe");
    const encryptionReady = Boolean(sealedProbe && openSecret(sealedProbe) === "kafka-encryption-probe");
    if (requestedPassword && !passwordEnc) {
      return fail(error, res, 503, "encryption_not_configured", "服务端加密密钥未就绪，不能保存 Kafka 密码"), true;
    }
    if (passwordEnc && !openSecret(passwordEnc)) return fail(error, res, 409, "kafka_credentials_unreadable", "Kafka 密码无法解密，请恢复原部署加密密钥，或重新填写/显式清除密码；原配置未修改"), true;
    const nextRestUrl = typeof body.rest_url === "string" ? body.rest_url.trim().replace(/\/$/, "") : old.rest_url;
    if (requestedEnabled && nextBrokers.length === 0 && !nextRestUrl) return fail(error, res, 400, "kafka_brokers_required", "启用日志推送前，请至少填写一个 Kafka Broker 或 REST Proxy 地址"), true;
    if (requestedEnabled && !nextTopic) return fail(error, res, 400, "kafka_topic_required", "启用日志推送前，请填写 Kafka Topic"), true;
    if (nextSaslEnabled && !nextUsername) return fail(error, res, 400, "kafka_sasl_username_required", "启用 SASL 后请填写用户名"), true;
    const nextMechanism = ["plain", "scram-sha-256", "scram-sha-512"].includes(requestedSasl.mechanism as string) ? requestedSasl.mechanism : old.sasl.mechanism;
    const nextTlsEnabled = body.tls_enabled === undefined ? old.tls_enabled : body.tls_enabled !== false;
    if (nextSaslEnabled && nextMechanism === "plain" && !nextTlsEnabled) return fail(error, res, 400, "kafka_plain_requires_tls", "SASL PLAIN 必须启用 TLS"), true;
    if (nextSaslEnabled && usernameChanged && !requestedPassword) return fail(error, res, 400, "kafka_sasl_password_required", "用户名变更后请重新填写密码"), true;
    if (nextSaslEnabled && !credentialsReady) return fail(error, res, 400, "kafka_sasl_password_required", "启用 SASL 后请填写密码"), true;
    if (requestedEnabled && nextSaslEnabled && !encryptionReady) return fail(error, res, 503, "encryption_not_configured", "服务端加密密钥未就绪，暂不能启用 SASL 日志推送"), true;
    const scopes = { ...old.scopes, ...(body.scopes || {}) };
    if (requestedEnabled && !Object.values(scopes).some(Boolean)) return fail(error, res, 400, "kafka_scope_required", "启用日志推送前，请至少选择一个推送范围"), true;
    const merged = normalizeKafka({
      ...old,
      ...body,
      brokers: nextBrokers,
      rest_url: nextRestUrl,
      topic: nextTopic,
      enabled: requestedEnabled,
      sasl: {
        ...old.sasl,
        ...requestedSasl,
        enabled: nextSaslEnabled,
        username: nextUsername,
        password_enc: passwordEnc,
        password_configured: Boolean(passwordEnc),
      },
      scopes,
      capture: { ...old.capture, ...(body.capture || {}), fields: { ...old.capture.fields, ...(body.capture?.fields || {}) } },
      generation: old.generation + 1,
      updated_at: nowIso(),
      encryption_ready: encryptionReady,
    });
    // The plaintext is intentionally omitted from both runtime and storage.
    delete (merged.sasl as MonitoringRow).password;
    await putSetting(store, EXTRA.kafka, merged);
    setKafkaRuntimeConfig(merged);
    return send(json, res, 200, { ...publicKafka(merged), gateway_reload_notified: true });
  }
  if (pathname === "/admin/log-export/kafka/status" && methodOf(req) === "GET") {
    const cfg = await loadKafkaRuntime(store);
    const configured = cfg.enabled && (cfg.brokers.length > 0 || Boolean(cfg.rest_url)) && Boolean(cfg.topic);
    const runtime = getKafkaRuntimeConfig();
    const stats = kafkaRuntimeStats();
    const transportConfigured = Boolean(cfg.rest_url || cfg.brokers.length);
    const credentialsReadable = !cfg.sasl.enabled || (cfg.sasl.credentials_readable !== false && (!cfg.sasl.password_enc || Boolean(openSecret(cfg.sasl.password_enc))));
    const effectiveStatus = !configured
      ? "not_configured"
      : !transportConfigured || !credentialsReadable
        ? "configured_but_unreachable"
        : "configured";
    return send(json, res, 200, {
      enabled: cfg.enabled,
      status: effectiveStatus,
      ok: effectiveStatus === "configured",
      active_generation: cfg.generation,
      desired_generation: cfg.generation,
      effective_profile: cfg.capture.profile,
      success_sample_rate: 1,
      queue_count: 0,
      capture_bytes: 0,
      queue_bytes: 0,
      inflight_bytes: 0,
      budget_bytes: 0,
      sent_count: stats.sent_count,
      failed_count: stats.failed_count,
      dropped_count: stats.dropped_count,
      truncated_count: stats.truncated_count,
      ack_latency_ms: stats.ack_latency_ms,
      workers: 0,
      protection_state: effectiveStatus === "configured" ? "normal" : effectiveStatus,
      transport: cfg.rest_url ? "rest_proxy" : cfg.brokers.length ? "native" : null,
      last_success_at: stats.last_success_at,
      last_failure_at: stats.last_failure_at,
      last_error: stats.last_error || (effectiveStatus === "not_configured" ? "Kafka adapter is not configured" : effectiveStatus === "configured_but_unreachable" ? (!credentialsReadable ? "Kafka SASL credentials cannot be decrypted" : "Kafka REST/native transport is not configured") : null),
    });
  }
  if (pathname === "/admin/log-export/kafka/test" && methodOf(req) === "POST") {
    const cfg = await loadKafkaRuntime(store);
    if (!cfg.enabled || (!cfg.brokers.length && !cfg.rest_url) || !cfg.topic) return send(json, res, 200, integrationResult("Kafka adapter is not configured", { status: "not_configured", tested_at: nowIso(), queued: false }));
    const body = await bodyOf(req, readJson, res, json);
    const published = await kafkaPublish(cfg.topic, { type: "console_test", generation: body?.generation ?? cfg.generation, tested_at: nowIso() }, undefined, { config: getKafkaRuntimeConfig() });
    return send(json, res, 200, { ...published, tested_at: nowIso() });
  }
  return false;
}

async function handleLicense({ store, req, res, json, error, readJson, pathname }: Pick<MonitoringHandlerContext, "req" | "res" | "json" | "error" | "readJson" | "pathname"> & { store: MonitoringStore }) {
  const method = methodOf(req);
  if (pathname === "/admin/license/config") {
    try {
      if (method === "GET") return send(json, res, 200, publicLicenseConfiguration(await readLicenseConfiguration(store)));
      if (["PUT", "PATCH"].includes(method)) {
        const body = await bodyOf(req, readJson, res, json);
        if (body == null) return true;
        return send(json, res, 200, await saveLicenseConfiguration(store, body));
      }
      res?.setHeader?.("Allow", "GET, PUT, PATCH");
      return fail(error, res, 405, "method_not_allowed", "License configuration supports GET, PUT and PATCH"), true;
    } catch (cause) {
      return fail(error, res, errorFields(cause).status || 500, errorFields(cause).code || "license_config_failed", errorFields(cause).status ? errorFields(cause).message : "License configuration could not be processed"), true;
    }
  }
  if (pathname === "/admin/license/status" && ["GET", "POST"].includes(method)) return send(json, res, 200, await getLicenseStatus(store));
  if (pathname === "/admin/license/refresh" && method === "POST") return send(json, res, 200, await refreshLicense(store));
  if (["/admin/license/offline", "/admin/license/online"].includes(pathname) && method === "POST") {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    if (!body || typeof body !== "object" || Array.isArray(body)) return fail(error, res, 400, "invalid_license_body", "License body must be an object"), true;
    return send(json, res, 200, await (pathname.endsWith("/offline") ? applyOfflineLicense(store, body) : applyOnlineLicense(store, body)));
  }
  return false;
}

async function handleSystemAndExtras({ store, cache, req, res, json, error, readJson, params, pathname }: Pick<MonitoringHandlerContext, "cache" | "req" | "res" | "json" | "error" | "readJson" | "params" | "pathname"> & { store: MonitoringStore }) {
  const method = methodOf(req);
  if (pathname === "/admin/host-metrics" && method === "GET") return send(json, res, 200, await hostMetricsView({ cache }));
  if (pathname === "/admin/network-quality" && method === "GET") return send(json, res, 200, await networkQualityView());
  if (pathname === "/admin/system-monitor/cache" && method === "GET") return send(json, res, 200, await readCacheMonitor(store, { hours: params.get("hours") }));
  if (pathname === "/admin/system-monitor/network" && method === "GET") return send(json, res, 200, networkMonitorView());
  if (pathname === "/admin/account-lifecycle" && method === "GET") {
    try {
      return send(json, res, 200, await loadAccountLifecycle(store, params));
    } catch (cause) {
      return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "invalid_time_range", errorFields(cause).message), true;
    }
  }
  if (pathname === "/admin/kibana/session" && method === "POST") return send(json, res, 200, await createKibanaSession());
  if (pathname === "/admin/claude-openai-model-mappings" && method === "GET") return send(json, res, 200, { items: [], enabled: false, reason: "claude_only" });
  if (pathname === "/admin/system/info" && method === "GET") return send(json, res, 200, getSystemInfo());
  if (pathname === "/admin/system/gateway" && method === "GET") return send(json, res, 200, { status: "ok", oauth: "offline", pool: "ready", default_profile: "local", clients: [], detail: "本地离线网关运行正常", upstream: null, error: null });
  if (pathname === "/admin/system/gateway/workers" && method === "GET") {
    const configuredWorkers = Math.min(64, Math.max(1, integer(await settingsObject(store, EXTRA.workers, getGatewayWorkers()), getGatewayWorkers())));
    setGatewayWorkers(configuredWorkers);
    return send(json, res, 200, { workers: configuredWorkers, configuredWorkers, role: "primary", workerIndex: 0 });
  }
  if (pathname === "/admin/system/gateway/workers" && ["POST", "PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const workers = integer(body.workers, 1);
    if (workers < 1 || workers > 64) return fail(error, res, 400, "invalid_workers", "workers must be an integer from 1 to 64"), true;
    setGatewayWorkers(workers);
    await putSetting(store, EXTRA.workers, workers);
    return send(json, res, 200, { workers, configuredWorkers: workers, role: "primary", workerIndex: 0 });
  }
  if (pathname === "/admin/system/reload" && method === "POST") {
    return send(json, res, 200, await reloadSystemConfiguration(store));
  }
  if (pathname === "/admin/settings" && method === "GET") {
    const smtpKeys = new Set([SMTP_SETTING_KEY, "smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass", "smtp_from"]);
    return send(json, res, 200, (await collection(store, "settings")).filter((row) => !smtpKeys.has(row.key as string)).map(publicLicenseSetting).map(publicKafkaSetting));
  }
  if (pathname === "/admin/settings/smtp" && method === "GET") {
    try { return send(json, res, 200, publicSmtpConfig(await readSmtpConfig(store))); }
    catch (cause) { return fail(error, res, errorFields(cause).status || 500, errorFields(cause).code || "smtp_config_invalid", errorFields(cause).message || "SMTP 配置读取失败"), true; }
  }
  if (pathname === "/admin/settings/smtp" && ["PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    try { return send(json, res, 200, await saveSmtpConfig(store, body)); }
    catch (cause) { return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "smtp_config_invalid", errorFields(cause).message || "SMTP 配置保存失败"), true; }
  }
  if (pathname === "/admin/settings/smtp/test" && method === "POST") {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    try {
      const config = await readSmtpConfig(store);
      const result = await testSmtpConfig(config, body.recipient || config.from);
      return send(json, res, result.ok ? 200 : (result.status === "not_configured" ? 409 : 502), result);
    } catch (cause) { return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "smtp_test_failed", errorFields(cause).message || "SMTP 测试失败"), true; }
  }
  if (pathname.startsWith("/admin/settings/") && [LICENSE_SETTING_KEY, LICENSE_CONFIGURATION_KEY].includes(decodeURIComponent(pathname.slice("/admin/settings/".length)))) {
    const key = decodeURIComponent(pathname.slice("/admin/settings/".length));
    if (method === "GET") return send(json, res, 200, publicLicenseSetting({ key, value: await settingsObject(store, key, {}) }));
    return fail(error, res, 400, "license_settings_managed", "Use the validated /admin/license endpoints to update license configuration"), true;
  }
  if (pathname.startsWith("/admin/settings/") && decodeURIComponent(pathname.slice("/admin/settings/".length)) === LICENSE_INSTANCE_SETTING_KEY) {
    return fail(error, res, 403, "license_instance_managed", "License instance identity is managed by the deployment and cannot be changed."), true;
  }
  if (pathname.startsWith("/admin/settings/") && decodeURIComponent(pathname.slice("/admin/settings/".length)) === EXTRA.kafka) {
    if (method === "GET") return send(json, res, 200, publicKafkaSetting({ key: EXTRA.kafka, value: await settingsObject(store, EXTRA.kafka, kafkaEnvironmentConfig()) }));
    return fail(error, res, 400, "kafka_settings_managed", "Use /admin/log-export/kafka to validate and save Kafka configuration"), true;
  }
  // Scalar keys are rendered directly by /admin/system; an object value is a
  // React #31 crash and an invalid billing rate, so refuse it at the boundary.
  if (pathname.startsWith("/admin/settings/") && ["PUT", "PATCH"].includes(method)) {
    const key = decodeURIComponent(pathname.slice("/admin/settings/".length));
    if ([SMTP_SETTING_KEY, "smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass", "smtp_from"].includes(key)) return fail(error, res, 400, "smtp_managed_separately", "请通过 /admin/settings/smtp 管理 SMTP 配置"), true;
    if (isScalarSetting(key) || key === 'two_factor_enabled') {
      const body = await bodyOf(req, readJson, res, json);
      if (body == null) return true;
      if (key === 'two_factor_enabled') {
        const value = body.value === true || String(body.value ?? '').toLowerCase() === 'true' ? 'true' : body.value === false || String(body.value ?? '').toLowerCase() === 'false' ? 'false' : null;
        if (value === null) return fail(error, res, 400, 'invalid_two_factor_setting', 'two_factor_enabled must be true or false'), true;
        const result = await store.transact(state => {
          const existing = state.settings.find(row => row.key === key);
          const now = nowIso();
          const record = { id: existing?.id || makeId('setting_'), key, value, created_at: existing?.created_at || now, updated_at: now };
          if (existing) Object.assign(existing, record); else state.settings.push(record);
          if (value === 'true') for (const session of state.sessions || []) if (!session.revoked_at) Object.assign(session, { revoked_at: now, updated_at: now });
          return record;
        });
        return send(json, res, 200, result);
      }
      const write = scalarSettingWrite(key, body);
      if (write.error) return fail(error, res, 400, "invalid_setting_value", `${key}: ${write.error}`), true;
      if (key === 'request_log_detail_mode' && !isRequestDetailMode(write.value)) return fail(error, res, 400, 'invalid_request_log_detail_mode', '请选择有效的请求日志详情模式'), true;
      let value = write.value;
      if (key === REQUEST_LOG_RETENTION_KEY) {
        const days = parseRequestLogRetentionDays(value);
        if (days === null) return fail(error, res, 400, 'invalid_request_log_retention', `日志保留天数必须是 0–${MAX_REQUEST_LOG_RETENTION_DAYS} 的整数`), true;
        value = String(days);
      }
      const record = await putSetting(store, key, value);
      return send(json, res, 200, record);
    }
  }
  if (pathname === "/admin/settings/inbound-moderation" && method === "GET") {
    const saved = await settingsObject(store, "inbound_moderation_config", DEFAULT_INBOUND);
    return send(json, res, 200, publicInboundModeration(saved));
  }
  if (pathname === "/admin/settings/inbound-moderation" && ["PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const old = await settingsObject(store, "inbound_moderation_config", DEFAULT_INBOUND);
    let next;
    try {
      const patch = { ...body };
      if (body.clear_api_key === true) {
        patch.api_key_enc = null;
        patch.api_key = "";
      }
      next = validateInboundPatch(patch, old);
    } catch (cause) {
      return fail(error, res, errorFields(cause).status || 400, errorFields(cause).code || "invalid_moderation_config", errorFields(cause).message), true;
    }
    next.updated_at = nowIso();
    await putSetting(store, "inbound_moderation_config", next);
    return send(json, res, 200, { ...publicInboundModeration(next), gateway_reload_notified: true });
  }
  if (pathname === "/admin/settings/request-log-categories" && method === "GET") return send(json, res, 200, normalizeRequestLogCategories(await settingsObject(store, "request_log_categories", DEFAULT_LOG_CATEGORIES)));
  if (pathname === "/admin/settings/request-log-categories" && ["PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const next = { ...normalizeRequestLogCategories(body), updated_at: nowIso(), gateway_reload_notified: true };
    await putSetting(store, "request_log_categories", next);
    return send(json, res, 200, next);
  }
  if (pathname === "/admin/settings/console-identifier" && method === "GET") return send(json, res, 200, { value: String(await settingsObject(store, "console_identifier", "")) });
  if (pathname === "/admin/settings/console_identifier" && ["PUT", "PATCH"].includes(method)) {
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const value = String(body.value ?? body.console_identifier ?? "");
    await putSetting(store, "console_identifier", value);
    return send(json, res, 200, { value });
  }
  if (pathname.startsWith("/admin/settings/") && ["PUT", "PATCH"].includes(method)) {
    const key = decodeURIComponent(pathname.slice("/admin/settings/".length));
    const body = await bodyOf(req, readJson, res, json);
    if (body == null) return true;
    const value = body.value ?? body;
    const record = await putSetting(store, key, value);
    return send(json, res, 200, record);
  }
  if (pathname.startsWith("/admin/settings/") && method === "GET") {
    const key = decodeURIComponent(pathname.slice("/admin/settings/".length));
    if (key === 'request_log_detail_mode') {
      const configuration = await readRequestDetailConfiguration(store);
      return send(json, res, 200, { key, value: configuration.mode, source: configuration.source });
    }
    if (key === REQUEST_LOG_RETENTION_KEY) {
      const rows = await store.collection('settings');
      const saved = rows.find(row => row.key === key && !row.deleted_at);
      return send(json, res, 200, { key, value: String(readRequestLogRetentionDays(rows)), updated_at: saved?.updated_at ?? null });
    }
    if ([SMTP_SETTING_KEY, "smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass", "smtp_from"].includes(key)) return fail(error, res, 404, "not_found", "SMTP configuration uses /admin/settings/smtp"), true;
    const value = await settingsObject(store, key, "");
    return send(json, res, 200, { value, updated_at: nowIso() });
  }
  return false;
}

/**
 * Mount point.  Return true when the endpoint was consumed; return false so
 * the caller can continue to its ordinary resource router.
 */
async function loadAlerts(store: MonitoringStore, kind: string, params: URLSearchParams) {
  if (kind === 'summary') {
    const [rawRules, rawDeliveries] = await Promise.all([reportArray(store, EXTRA.rules), reportArray(store, EXTRA.deliveries)]);
    const rules = rawRules.map(normalizeRule), deliveries = rawDeliveries.map(normalizeDelivery);
    return { summary: {
      normal: rules.filter(row => row.current_state === 'normal').length,
      pending: rules.filter(row => row.current_state === 'pending').length,
      firing: rules.filter(row => row.current_state === 'firing').length,
      unacknowledged: rules.filter(row => row.current_state === 'firing' && !row.ack_at).length,
      data_unavailable: rules.filter(row => row.data_status !== 'ok').length,
      failed_deliveries: deliveries.filter(row => row.status === 'failed').length,
    } };
  }
  const key = kind === 'rules' ? EXTRA.rules : kind === 'channels' ? EXTRA.channels : EXTRA.deliveries;
  const rawRows = await reportArray(store, key);
  let items = rawRows.map<MonitoringRow>(kind === 'rules' ? normalizeRule : kind === 'channels' ? channelView : row => deliveryView(normalizeDelivery(row)));
  if (kind === 'deliveries') items = items.slice(0, Math.min(1000, Math.max(1, integer(params.get('limit') || params.get('page_size'), 100))));
  return { items };
}

async function loadAccountLifecycle(store: MonitoringStore, params: URLSearchParams) {
  const now = Date.now();
  const days = params.get('range') === '30d' ? 30 : params.get('range') === '7d' ? 7 : null;
  const fromParam = days ? new Date(now - days * 86400000).toISOString() : params.get('from');
  const toParam = days ? new Date(now).toISOString() : params.get('to');
  const parseTs = (v: string | null) => {
    if (!v) return null;
    const ms = Date.parse(v);
    return Number.isFinite(ms) ? ms : null;
  };
  const end = parseTs(toParam) ?? now;
  const start = parseTs(fromParam) ?? end - 7 * 86400000;
  if (Number.isFinite(start) && Number.isFinite(end) && start < end && store.accountLifecycleLogs) {
    const [accounts, logSummary, groups] = await Promise.all([
      store.accountDirectory ? store.accountDirectory() : store.collection('oauthAccounts'),
      store.accountLifecycleLogs(new Date(start).toISOString(), new Date(end).toISOString()),
      store.collection('groups'),
    ]);
    if (logSummary) {
      return accountLifecycleView({ accounts, logSummary, groups, from: fromParam, to: toParam, now });
    }
    const logs = await store.collection('logs');
    return accountLifecycleView({ accounts, logs, groups, from: fromParam, to: toParam, now });
  }
  const [accounts, logs, groups] = await Promise.all([
    store.accountDirectory ? store.accountDirectory() : store.collection('oauthAccounts'), store.collection('logs'), store.collection('groups'),
  ]);
  return accountLifecycleView({ accounts, logs, groups, from: fromParam, to: toParam, now });
}

interface PreparedMonitoringRead { capturedAt: number; body: unknown }
interface PreparedMonitoringDefinition { path: string; load(): Promise<unknown>; intervalMs: number }
export interface PreparedMonitoringReads {
  start(): void;
  refresh(): Promise<void>;
  stop(): Promise<void>;
  invalidate(): void;
  latest(pathname: string, params: URLSearchParams): PreparedMonitoringRead | null;
}
const preparedMonitoring = new WeakMap<BackendRepository, PreparedMonitoringReads>();
const preparedKey = (pathname: string, params: URLSearchParams) => {
  const sorted = new URLSearchParams(params); sorted.sort();
  return pathname + '?' + sorted.toString();
};

/** Explicit display loaders, bounded to default views, owned by one repository lifecycle. */
export function createPreparedMonitoringReads(repository: BackendRepository, cache: MonitoringContext['cache'] = null): PreparedMonitoringReads {
  const existing = preparedMonitoring.get(repository);
  if (existing) return existing;
  const store = repository as MonitoringStore;
  const snapshots = new Map<string, PreparedMonitoringRead>();
  let metricSource: Promise<MetricSample[]> | null = null;
  const definitions: PreparedMonitoringDefinition[] = [];
  const register = (path: string, load: (params: URLSearchParams) => Promise<unknown>, intervalMs = 15_000) => {
    const url = new URL(path, 'http://gateway.local');
    definitions.push({ path: preparedKey(url.pathname, url.searchParams), load: () => load(url.searchParams), intervalMs });
  };
  for (const window of ['1h', '24h', '7d', '30d']) register(`/admin/metrics?window=${window}`, async params => {
    if (store.metricsSummary) {
      const result = await loadMetrics(store, params);
      if (result.status !== 200) throw new Error('metrics_unavailable');
      return result.body;
    }
    metricSource ??= Promise.all([
      store.historyWindow ? store.historyWindow('logs', { since: new Date(Date.now() - 30 * 86400000).toISOString() }) : store.collection('logs'),
      store.accountDirectory ? store.accountDirectory() : store.collection('oauthAccounts'),
    ]).then(([rows, accounts]) => metricSamples(rows, accounts));
    const result = await loadMetrics(store, params, await metricSource);
    if (result.status !== 200) throw new Error('metrics_unavailable');
    return result.body;
  });
  register('/admin/usage/keys?direction=desc&limit=50&page=1&range=today&sort=cost', params => loadUsageKeys(store, params));
  register('/admin/audit?limit=50&offset=0', params => loadAudit(store, params));
  register('/admin/moderation-logs?limit=50', params => loadModeration(store, params));
  register('/admin/request-logs?mode=cursor&limit=50&range=24h', params => loadRequestLogs(store, params), 10_000);
  for (const range of ['7d', '30d']) register(`/admin/account-lifecycle?range=${range}`, params => loadAccountLifecycle(store, params));
  register('/admin/host-metrics', () => hostMetricsView({ cache }), 3000);
  register('/admin/network-quality', () => networkQualityView(), Math.max(5000, Number(process.env.NETWORK_QUALITY_PING_INTERVAL_MS) || 60_000));
  for (const hours of ['3', '24']) register(`/admin/system-monitor/cache?hours=${hours}`, params => readCacheMonitor(store, { hours: params.get('hours') }));
  for (const kind of ['summary', 'rules', 'channels']) register(`/admin/alerts/${kind}`, params => loadAlerts(store, kind, params));
  register('/admin/alerts/deliveries?limit=100', params => loadAlerts(store, 'deliveries', params));
  const keys = new Set(definitions.map(definition => definition.path));
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: Promise<void> | null = null;
  let running = false;
  let epoch = 0;
  const attempts = new Map<string, { next: number; failures: number; revision?: string }>();
  const refresh = () => {
    if (pending) return pending;
    const generation = epoch;
    const task = (async () => {
      const version = repository.consoleReadVersion ? await repository.consoleReadVersion().catch(() => null) : null;
      const revision = version ? JSON.stringify(version) : undefined;
      let index = 0;
      await Promise.all([0, 1].map(async () => {
        while (generation === epoch && index < definitions.length) {
          const definition = definitions[index++]!;
          const attempt = attempts.get(definition.path);
          if (attempt && Date.now() < attempt.next) continue;
          const previous = snapshots.get(definition.path);
          const dynamic = /host-metrics|network-quality|alerts\//.test(definition.path);
          if (!dynamic && revision && attempt?.revision === revision && previous && Date.now() - previous.capturedAt < 60_000) {
            attempts.set(definition.path, { ...attempt, next: Math.min(previous.capturedAt + 60_000, Date.now() + definition.intervalMs) });
            continue;
          }
          await yieldMonitoring();
          if (generation !== epoch) break;
          const capturedAt = Date.now();
          try {
            const body = await definition.load();
            if (generation !== epoch) continue;
            if (Buffer.byteLength(JSON.stringify(body)) > 2 * 1024 * 1024) throw new Error('prepared_report_too_large');
            snapshots.set(definition.path, { capturedAt, body });
            attempts.set(definition.path, { next: Date.now() + definition.intervalMs, failures: 0, revision });
          } catch {
            if (generation !== epoch) continue;
            const failures = Math.min((attempt?.failures ?? 0) + 1, 5);
            attempts.set(definition.path, { next: Date.now() + Math.min(60_000, 5000 * 2 ** (failures - 1)), failures });
          }
        }
      }));
    })();
    pending = task;
    void task.finally(() => { if (pending === task) { pending = null; metricSource = null; } });
    return task;
  };
  const schedule = () => {
    if (!running) return;
    const now = Date.now();
    const next = Math.min(...definitions.map(definition => attempts.get(definition.path)?.next ?? now));
    timer = setTimeout(async () => { timer = null; await refresh(); schedule(); }, Math.max(250, next - now));
    timer.unref();
  };
  const model: PreparedMonitoringReads = {
    start() { if (running) return; running = true; void refresh().then(schedule); },
    refresh,
    async stop() { running = false; epoch++; if (timer) clearTimeout(timer); timer = null; await pending; snapshots.clear(); attempts.clear(); preparedMonitoring.delete(repository); },
    invalidate() { epoch++; snapshots.clear(); attempts.clear(); },
    latest(pathname, params) {
      let key = preparedKey(pathname, params);
      if (pathname === '/admin/host-metrics' && [...params.keys()].every(name => name === 'intervalMs')) key = '/admin/host-metrics?';
      if (!keys.has(key)) return null;
      const snapshot = snapshots.get(key);
      const now = Date.now();
      const definition = definitions.find(candidate => candidate.path === key)!;
      const maxAge = Math.max(repository.consoleReadVersion ? 90_000 : 30_000, definition.intervalMs * 2);
      if (!snapshot || snapshot.capturedAt > now || now - snapshot.capturedAt >= maxAge
        || new Date(snapshot.capturedAt).toDateString() !== new Date(now).toDateString()) return null;
      return { capturedAt: snapshot.capturedAt, body: structuredClone(snapshot.body) };
    },
  };
  preparedMonitoring.set(repository, model);
  return model;
}

export async function handleMonitoringApi({ req, res, u, url, store: repository, cache = null, json, error, readJson, text }: MonitoringContext) {
  const store = repository as MonitoringStore;
  const pathname = pathOf(url);
  const method = methodOf(req);
  if (!pathname.startsWith("/admin/")) return false;
  if (!u) {
    fail(error, res, 401, "unauthorized", "Authentication required");
    return true;
  }
  if ((pathname.startsWith("/admin/settings/smtp") || pathname.startsWith("/admin/alerts/") || pathname.startsWith("/admin/license/") || pathname.startsWith("/admin/log-export/kafka")) && u.role !== "admin") {
    fail(error, res, 403, "forbidden", "Platform administrator role required");
    return true;
  }
  if (/^\/admin\/request-logs(?:\/|$)/.test(pathname) && u.role !== 'admin') return fail(error, res, 403, 'forbidden', 'Platform administrator role required'), true;
  if (pathname === '/admin/audit' && method === 'DELETE') {
    if (u.role !== 'admin') return fail(error, res, 403, 'forbidden', 'Platform administrator role required'), true;
    await clearAudit({ store, req, res, json, error, readJson, actorId: u.id });
    return true;
  }
  const params = paramsOf(url);
  if (method === 'GET' && u.role === 'admin') {
    const hit = preparedMonitoring.get(repository)?.latest(pathname, params);
    if (hit) { send(json, res, 200, hit.body); return true; }
  }
  if (pathname === "/admin/metrics" && method === "GET") { const result = await loadMetrics(store, params); send(json, res, result.status, result.body); return true; }
  if (pathname === "/admin/request-logs" && (method === "GET" || method === "DELETE")) { await handleRequestLogs({ store, req, res, json, error, readJson, params, actorId: u.id }); return true; }
  if (/^\/admin\/request-logs\/[^/]+$/.test(pathname) && method === "GET") {
    const id = decodeURIComponent(pathname.split("/").pop()!);
    const raw = store.requestLogDetail ? await store.requestLogDetail(id) : (await collection(store, 'logs')).find(row => row.id === id || row.trace_id === id);
    const item = raw ? (await requestLogRows(store, {}, [raw]))[0] : null;
    if (!item) fail(error, res, 404, "not_found", "Request log not found");
    else {
      const detail = { ...item, detail_capture: requestDetailState(item), stream_saw_message_stop: item.stream_saw_message_stop ?? null, ...(await moderationDetail(store, item.trace_id)) };
      const captured = safeRequestDetail(extractRequestDetail(detail), 4 * 1024 * 1024).value as MonitoringRow;
      send(json, res, 200, { ...withoutRequestDetail(detail), ...captured, detail_logging_config: await readRequestDetailConfiguration(store) });
    }
    return true;
  }
  if (pathname === "/admin/moderation-logs" && method === "GET") { send(json, res, 200, await loadModeration(store, params)); return true; }
  if (pathname === "/admin/usage/keys" && method === "GET") { send(json, res, 200, await loadUsageKeys(store, params)); return true; }
  if (pathname === "/admin/audit" && method === "GET") { send(json, res, 200, await loadAudit(store, params)); return true; }
  if (pathname.startsWith("/admin/alerts/")) {
    const handled = await handleAlerts({ store, req, res, json, error, readJson, params, pathname });
    return handled === false ? false : true;
  }
  if (pathname.startsWith("/admin/log-export/kafka")) {
    const handled = await handleKafka({ store, req, res, json, error, readJson, pathname });
    return handled === false ? false : true;
  }
  if (pathname.startsWith("/admin/license/")) {
    const handled = await handleLicense({ store, req, res, json, error, readJson, pathname });
    return handled === false ? false : true;
  }
  const handled = await handleSystemAndExtras({ store, cache, req, res, json, error, readJson, params, pathname });
  return handled === false ? false : true;
}

export { DEFAULT_KAFKA, DEFAULT_INBOUND, DEFAULT_LOG_CATEGORIES };
