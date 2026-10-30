import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import type { UsageQueryContext } from '../domain/vendor-usage-contracts.js';
import type { ProxyContext } from '../domain/proxy-management-contracts.js';
interface RuntimeStatus extends BackendRecord { restart_count?: number; entries?: BackendRecord[] }
const record = (value: unknown) => value as BackendRecord;
/**
 * Contract runtime for endpoints first observed in the 2026-10-17 shipped
 * client (preserved as source/parts/ and rebuilt by build.mjs).
 *
 * Reads and configuration use local persistence. Proxy test tasks use actual
 * configured proxy transport; their workers are reconstructed from the target
 * client and recorded responses, not recovered private backend source:
 *
 *   - reads answer from local state (or from an empty, explicitly-shaped
 *     collection when this deployment holds no such records);
 *   - actions whose dependency cannot exist here (Docker and OpenAI mappings
 *     in a Claude-only deployment) answer with an
 *     explicit error status instead of a fake 2xx;
 *   - configuration writes persist into the existing `settings` collection,
 *     matching the behaviour already shipped for `/admin/settings/*`.
 *
 * Mounted from `server.mjs` in front of the historical adapters, because two of
 * these paths were previously answered incorrectly rather than not at all:
 * `/clients/:id/ips` fell into the `/clients/:id` detail reader, and
 * `/admin/oauth-accounts/:id/reauthorize/:runId` fell into the two-segment
 * reauthorize handler and returned a credential-field rejection.  Everything
 * else here covers paths the dispatch chain answered with `404 not_found`.
 */

import { makeId, nowIso } from "../domain/schema.js";
import { handleVendorUsageQueries } from "../domain/vendor-usage-queries.js";
import { handleProxyTestRuns } from "../domain/proxy-test-runs.js";
import { summarizeClientIpLogs } from "../domain/ip-allowlist.js";

const DAY = 86400000;
const DOCKER_REASON = "Per-account Docker runtime controller is not configured or unavailable.";
const OPENAI_REASON = "Claude-only deployment: OpenAI model mappings are not stored.";

const LEVELS = new Set(["debug", "info", "warn", "error"]);


function base(p: unknown) {
  return String(p).replace(/^\/api(?=\/|$)/, "");
}

function split(p: string, prefix: string) {
  if (p === prefix) return { rest: [] };
  if (!p.startsWith(`${prefix}/`)) return null;
  return { rest: p.slice(prefix.length + 1).split("/").filter(Boolean) };
}

function decoded(value: string) {
  try { return decodeURIComponent(value); } catch { return value; }
}

/** Read one settings row and fall back to the documented default. */
async function settingsValue(store: BackendRepository, key: string, fallback: BackendRecord) {
  const rows = await store.find("settings", (x) => x.key === key);
  const row = rows[0];
  if (!row) return { ...fallback };
  const value = row.value && typeof row.value === "object" ? row.value : fallback;
  return { ...fallback, ...value };
}

async function replicaSummary(store: BackendRepository, key: string): Promise<BackendRecord | null> {
  if (typeof store?.find !== "function") return null;
  const rows = await store.find("settings", (row) => row.key === "replica_summaries");
  const value = rows[0]?.value;
  return value && typeof value === "object" ? (record(value)[key] ?? null) as BackendRecord | null : null;
}

async function writeSettingsValue(store: BackendRepository, key: string, value: BackendRecord) {
  const rows = await store.find("settings", (x) => x.key === key);
  if (rows[0]) {
    return store.update("settings", rows[0].id, (row) => ({ ...row, value, updated_at: nowIso() }));
  }
  const row = { id: makeId("setting_"), key, value, created_at: nowIso(), updated_at: nowIso() };
  await store.insert("settings", row);
  return row;
}

function paginate(rows: unknown[], url: URL) {
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(500, Math.max(1, Number(url.searchParams.get("limit") || url.searchParams.get("page_size") || 50)));
  return { items: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit };
}

/**
 * @returns {Promise<boolean>} true when this module wrote the response.
 */
export async function handleNewBuildApi({ req, res, url, store, u, json, error, readJson }: UsageQueryContext) {
  const method = String(req.method || "GET").toUpperCase();
  const p = base(url.pathname);

  // -------------------------------------------------------------------------
  // Archived accounts (read-only observation).
  // -------------------------------------------------------------------------
  const archived = split(p, "/admin/archived-accounts");
  if (archived) {
    // 2026-10-25 target probe (supplier admin): only two shapes exist —
    //   GET /admin/archived-accounts                     -> list
    //   GET /admin/archived-accounts/{uuid}              -> detail
    //   GET /admin/archived-accounts/owners              -> owner filter list
    // Everything else (`/zzz`, `/owners/zzz`, `/{uuid}/x`, `/owners/x/y`) is a
    // supplier denial, not a 404/405. A non-UUID first segment is denied too,
    // while a well-formed unknown UUID keeps the 404 归档账号不存在 body.
    if (u?.role === "vendor") {
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const okList = archived.rest.length === 0;
      const okOwners = archived.rest.length === 1 && archived.rest[0] === "owners";
      const okDetail = archived.rest.length === 1 && uuidPattern.test(archived.rest[0]!);
      if (!okList && !okOwners && !okDetail) return json(res, 403, { error: "Not available for vendor accounts" }) ?? true;
    }
    if (method === "GET" || method === "HEAD") {
      if (!archived.rest.length) {
        const users = await store.collection("users");
        const vendors = await store.collection("vendors");
        const q = String(url.searchParams.get("query") || "").trim().toLowerCase();
        const owner = String(url.searchParams.get("owner") || "");
        const fromValue = url.searchParams.get("created_from");
        const toValue = url.searchParams.get("created_to");
        const from = fromValue === "" ? null : fromValue;
        const to = toValue === "" ? null : toValue;
        const inScope = (row: BackendRecord) => u?.role === "admin" || row.owner_user_id === u?.id || (u?.role === "vendor" && u.vendor_role === "admin" && vendors.some(v => v.id === row.owner_user_id && v.parent_vendor_id === u.id));
        let rows = (await store.collection("oauthAccounts")).filter(x => Boolean(x.deleted_at) && inScope(x));
        // Target parity (probed 2026-10-25): `owner` is a validation gate, not a
        // free-form filter.  Platform ownership is rejected outright, and any id
        // outside the caller's supplier roster is 400 rather than an empty page.
        if (owner === "__platform__") return json(res, 400, { error: "不能查询平台归属" }) ?? true;
        if (owner) {
          const roster = new Set([u?.id, ...vendors.filter(v => u?.role === "admin" || v.parent_vendor_id === u?.id).map(v => v.id)].filter(Boolean));
          if (!roster.has(owner)) return json(res, 400, { error: "供应商筛选无效" }) ?? true;
          rows = rows.filter(x => x.owner_user_id === owner);
        }
        if (q) rows = rows.filter(x => `${x.name || ""} ${x.email || ""}`.toLowerCase().includes(q));
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;
        if (from !== null && !datePattern.test(from)) return json(res, 400, { error: "添加日期无效，请使用 YYYY-MM-DD" }) ?? true;
        if (to !== null && !datePattern.test(to)) return json(res, 400, { error: "添加日期无效，请使用 YYYY-MM-DD" }) ?? true;
        const fromMs=from?Date.parse(`${from}T00:00:00+08:00`):null;
        const toMs=to?Date.parse(`${to}T00:00:00+08:00`)+DAY:null;
        if (fromMs !== null && !Number.isFinite(fromMs)) return json(res, 400, { error: "添加日期无效，请使用 YYYY-MM-DD" }) ?? true;
        if (toMs !== null && !Number.isFinite(toMs)) return json(res, 400, { error: "添加日期无效，请使用 YYYY-MM-DD" }) ?? true;
        if (Number.isFinite(fromMs)) rows = rows.filter(x => Date.parse(x.created_at as string || "") >= fromMs!);
        if (Number.isFinite(toMs)) rows = rows.filter(x => Date.parse(x.created_at as string || "") < toMs!);
        rows.sort((a,b) => String(b.deleted_at).localeCompare(String(a.deleted_at)));
        const rawPage = url.searchParams.get("page");
        if (rawPage !== null && (!/^\d+$/.test(rawPage) || Number(rawPage) < 1)) return json(res, 400, { error: "分页参数无效" }) ?? true;
        const page = rawPage === null ? 1 : Number(rawPage);
        const rawPageSize = url.searchParams.get("page_size");
        if (rawPageSize !== null && ![20, 50, 100].includes(Number(rawPageSize))) {
          return json(res, 400, { error: "每页条数须为 20、50 或 100" }) ?? true;
        }
        const pageSize = rawPageSize === null ? 20 : Number(rawPageSize);
        const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
        const view = (row: BackendRecord) => ({ id: row.id, name: row.name ?? "", email: row.email ?? "", owner_user_id: row.owner_user_id ?? null, owner_name: users.find(x => x.id === row.owner_user_id)?.username || vendors.find(x => x.id === row.owner_user_id)?.username || null, provider: row.provider ?? "", auth_kind: row.auth_kind ?? "", account_type: row.account_type ?? "", created_at: row.created_at ?? null, deleted_at: row.deleted_at ?? null, last_used_at: row.last_used_at ?? null, health_status: row.health_status ?? null, last_error: row.error_message ?? row.last_error ?? null });
        return json(res, 200, { items: rows.slice((page-1)*pageSize,page*pageSize).map(view), pagination: { page, page_size: pageSize, total_rows: rows.length, total_pages: totalPages } }) ?? true;
      }
      if (archived.rest.length === 1 && archived.rest[0] === "owners") {
        const captured = await replicaSummary(store, "owners");
        if (captured && Array.isArray(captured.items)) return json(res, 200, captured) ?? true;
        const [rows, users, vendors] = await Promise.all([store.collection("oauthAccounts"),store.collection("users"),store.collection("vendors")]);
        const ownerIds = new Set(rows.filter(x => x.deleted_at && (u?.role === "admin" || x.owner_user_id === u?.id || (u?.vendor_role === "admin" && vendors.some(v=>v.id===x.owner_user_id&&v.parent_vendor_id===u.id)))).map(x=>x.owner_user_id).filter(Boolean));
        // Target parity: a vendor administrator's owner filter is the full
        // supplier roster (every child vendor), not only owners that happen to
        // have an archived row right now.  Admin scope keeps archived owners.
        if (u?.role === "vendor" && u?.vendor_role === "admin") {
          for (const vendor of vendors) if (vendor.id !== u.id && vendor.parent_vendor_id === u.id) ownerIds.add(vendor.id);
        }
        return json(res, 200, { items: [...ownerIds].map(id=>{const o=users.find(x=>x.id===id)||vendors.find(x=>x.id===id);return o?{id,username:o.username}:null}).filter(Boolean) }) ?? true;
      }
      if (archived.rest.length === 1) {
        const id = decoded(archived.rest[0]!);
        const [row, users, vendors] = await Promise.all([store.get("oauthAccounts",id),store.collection("users"),store.collection("vendors")]);
        const allowed = row && row.deleted_at && (u?.role === "admin" || row.owner_user_id === u?.id || (u?.vendor_role === "admin" && vendors.some(v=>v.id===row.owner_user_id&&v.parent_vendor_id===u.id)));
        // Target body for a well-formed but unknown/unscoped id is a single
        // `error` key with the Chinese message (probed 2026-10-25).
        if (!allowed) return json(res, 404, { error: "归档账号不存在" }) ?? true;
        return json(res, 200, { id:row.id,name:row.name??"",email:row.email??"",owner_user_id:row.owner_user_id??null,owner_name:users.find(x=>x.id===row.owner_user_id)?.username||vendors.find(x=>x.id===row.owner_user_id)?.username||null,provider:row.provider??"",auth_kind:row.auth_kind??"",account_type:row.account_type??"",created_at:row.created_at??null,deleted_at:row.deleted_at,last_used_at:row.last_used_at??null,health_status:row.health_status??null,last_error:row.error_message??row.last_error??null }) ?? true;
      }
    }
    return error(res, 405, "method_not_allowed", "Unsupported archived-account transition") ?? true;
  }

  // -------------------------------------------------------------------------
  // Docker console: fixed per-account inference workers, not arbitrary exec.
  // -------------------------------------------------------------------------
  const docker = split(p, "/admin/docker-console");
  if (docker && docker.rest.length >= 1) {
    if (u?.role !== "admin") return error(res, 403, "forbidden", "Platform administrator role required") ?? true;
    const dockerId = decoded(docker.rest[0]!);
    const tail = docker.rest.slice(1);
    const account = await store.get("oauthAccounts", dockerId);
    if (!account || account.deleted_at || account.provider === "openai") return json(res, 404, { error: "Account not found" }) ?? true;
    const dockerAccount = String(account.inference_backend || "native").toLowerCase() === "docker";
    if (!dockerAccount) return error(res, 409, "runtime_not_docker", "This Claude account is not configured for Docker runtime") ?? true;
    const { accountRuntimeRequest, accountRuntimeIdentity } = await import("../domain/account-runtime-client.js");
    const sessionIdentity = `account-${accountRuntimeIdentity(dockerId).slice(0, 24)}`;
    const runtimeRequest = (action = "status", verb = "GET", query = "") => accountRuntimeRequest({ accountId: dockerId, action, method: verb, query }) as Promise<RuntimeStatus>;
    const runtimeFailure = (input: unknown) => { const cause = input as {status?: number; code?: string; message?: string}; return error(res, cause?.status || 503, cause?.code || "dependency_unavailable", cause?.message || DOCKER_REASON); };
    if (tail.length === 1 && tail[0] === "sessions" && (method === "GET" || method === "HEAD")) {
      try {
        const state = await runtimeRequest("status");
        const sessions = state.running ? [{
          index: 0,
          gatewaySessionId: sessionIdentity,
          state: state.ready ? "ready" : state.health === "unhealthy" ? "error" : "starting",
          alive: state.running === true,
          ready: state.ready === true,
          generation: state.restart_count == null ? null : state.restart_count + 1,
          pid: state.worker_pid || null,
          serverPort: 39092,
          workdir: "/app",
          bootstrapUsage: null,
          lastError: state.health === "unhealthy" ? { code: "worker_unhealthy", message: "Runtime worker failed its health probe" } : null,
        }] : [];
        return json(res, 200, { docker_id: dockerId, available: true, container: state, sessions }) ?? true;
      } catch (cause) { return runtimeFailure(cause) ?? true; }
    }
    if (tail.length === 3 && tail[0] === "sessions" && ["restart", "remove"].includes(tail[2]!) && method === "POST") {
      if (decoded(tail[1]!) !== "0") return error(res, 404, "session_not_found", "Runtime session not found") ?? true;
      try { return json(res, 200, await runtimeRequest(tail[2] === "restart" ? "restart" : "remove", "POST")) ?? true; }
      catch (cause) { return runtimeFailure(cause) ?? true; }
    }
    if (tail.length === 2 && tail[0] === "container" && tail[1] === "restart" && method === "POST") {
      try { return json(res, 200, await runtimeRequest("restart", "POST")) ?? true; }
      catch (cause) { return runtimeFailure(cause) ?? true; }
    }
    if (tail.length === 1 && tail[0] === "ws-ticket" && method === "POST") {
      // The shipped UI's PTY/REPL path is arbitrary command execution. This
      // runtime deliberately implements fixed inference only, not an exec API.
      return error(res, 409, "docker_console_unsupported", "Interactive PTY/REPL is not provided by the isolated inference runtime") ?? true;
    }
    if (tail.length >= 2 && tail[0] === "logs" && (method === "GET" || method === "HEAD")) {
      const logPath = decoded(tail[1]!);
      const sessionId = String(url.searchParams.get("session") || "");
      const allowedPaths = new Set(["logs", "wire", "srvlogs", "httplogs", "cclogs"]);
      if (!allowedPaths.has(logPath)) return error(res, 404, "log_stream_not_found", "Runtime log stream not found") ?? true;
      if (logPath !== "logs") return error(res, 409, "log_stream_unsupported", "This inference worker exposes Docker stdout/stderr only; wire/HTTP/Claude SDK log streams are not produced") ?? true;
      if (sessionId !== sessionIdentity) return error(res, 400, "session_required", "A runtime session belonging to this account is required") ?? true;
      const cursor = tail.length > 2 ? decoded(tail.slice(2).join("/")) : null;
      try {
        const query = new URLSearchParams(url.search);
        query.delete("session");
        query.set("tail", "1000");
        if (cursor !== null) query.set("cursor", cursor);
        const rows = await runtimeRequest("logs", "GET", `?${query.toString()}`);
        const entries = rows.available ? rows.entries! : [];
        if (cursor !== null) {
          const entry = entries.find(row => String(row.id) === cursor);
          return entry ? json(res, 200, entry) ?? true : error(res, 404, "log_entry_not_found", "Runtime log entry not found") ?? true;
        }
        return json(res, 200, entries.map(row => ({ ...row, stream: logPath, session_id: sessionId }))) ?? true;
      } catch (cause) { return runtimeFailure(cause) ?? true; }
    }
    return error(res, 405, "method_not_allowed", "Unsupported docker-console transition") ?? true;
  }

  // -------------------------------------------------------------------------
  // Claude/OpenAI model mappings: writes are refused, never simulated.
  // -------------------------------------------------------------------------
  const mappings = split(p, "/admin/claude-openai-model-mappings");
  if (mappings && mappings.rest.length === 0 && ["POST", "PUT"].includes(method)) {
    await readJson(req);
    return error(res, 409, "feature_unavailable", OPENAI_REASON) ?? true;
  }
  if (mappings && mappings.rest.length === 1 && ["PATCH", "DELETE", "PUT"].includes(method)) {
    await readJson(req);
    return error(res, 409, "feature_unavailable", OPENAI_REASON) ?? true;
  }

  // -------------------------------------------------------------------------
  // Proxy error events (inspection only; nothing is recorded offline).
  // -------------------------------------------------------------------------
  const proxyErrors = split(p, "/admin/proxy-error-events");
  if (proxyErrors) {
    if (proxyErrors.rest.length === 1 && proxyErrors.rest[0] === "settings") {
      if (method === "GET" || method === "HEAD") {
        return json(res, 200, await settingsValue(store, "proxy_error_events", { level: "error", retention_days: 30 })) ?? true;
      }
      if (method === "PUT" || method === "PATCH") {
        const body = await readJson(req);
        const level = String(body.level ?? "error").toLowerCase();
        const retention = Number(body.retention_days ?? 30);
        if (!LEVELS.has(level)) return error(res, 400, "invalid_request", `level must be one of ${[...LEVELS].join(", ")}`) ?? true;
        if (!Number.isInteger(retention) || retention < 1 || retention > 365) return error(res, 400, "invalid_request", "retention_days must be an integer between 1 and 365") ?? true;
        const row = await writeSettingsValue(store, "proxy_error_events", { level, retention_days: retention });
        return json(res, 200, row.value) ?? true;
      }
      return error(res, 405, "method_not_allowed", "Unsupported proxy-error settings transition") ?? true;
    }
    if (proxyErrors.rest.length === 1 && proxyErrors.rest[0] === "summary" && (method === "GET" || method === "HEAD")) {
      return json(res, 200, {
        total: 0, rows: 0, by_level: {}, by_kind: {}, by_status: {},
        window: url.searchParams.get("window") ?? null,
        since: url.searchParams.get("since") ?? null,
        until: url.searchParams.get("until") ?? null,
        recorded: false, generated_at: nowIso(),
      }) ?? true;
    }
    if (proxyErrors.rest.length === 0 && (method === "GET" || method === "HEAD")) {
      const { page, limit } = paginate([], url);
      return json(res, 200, { rows: [], total: 0, page, page_size: limit, recorded: false, generated_at: nowIso() }) ?? true;
    }
    if (proxyErrors.rest.length === 0) return error(res, 405, "method_not_allowed", "Proxy error events are read-only") ?? true;
    return error(res, 404, "not_found", "Unknown proxy-error-events resource") ?? true;
  }

  // -------------------------------------------------------------------------
  // Outbound proxy test runs: start, resume, poll and cancel persistent work.
  // -------------------------------------------------------------------------
  const testRuns = split(p, "/admin/outbound-proxies/test-runs");
  if (testRuns) {
    // Target parity (probed 2026-10-25): a vendor may read /latest and start a
    // run, but the bare run list and DELETE are supplier-forbidden.
    if (u?.role === "vendor" && ((testRuns.rest.length === 0 && method === "GET") || method === "DELETE")) {
      return json(res, 403, { error: "Not available for vendor accounts" }) ?? true;
    }
    return (await handleProxyTestRuns({ req, res, url, store, u, json, error, readJson } as unknown as ProxyContext, testRuns.rest)) ?? true;
  }

  // -------------------------------------------------------------------------
  // Vendor queries persist their inputs and paginated aggregate results.
  const vendorQueries = split(p, "/admin/vendor-usage/queries");
  if (vendorQueries) {
    return (await handleVendorUsageQueries({ req, res, url, store, u, json, error, readJson }, vendorQueries.rest)) ?? true;
  }

  // -------------------------------------------------------------------------
  // OAuth reauthorization run (`/reauthorize/:runId`, observed 2026-10-17).
  // No run is ever started by this deployment, so every run id is unknown.  The
  // historical adapter answered this three-segment path with a credential-field
  // rejection because it only matched the two-segment `/reauthorize`; a missing
  // run is the accurate answer.
  // -------------------------------------------------------------------------
  const reauthorizeRun = split(p, "/admin/oauth-accounts");
  const reauthorizeCredentialActions = new Set(["exchange", "import", "si", "session_key", "session_key_si"]);
  if (reauthorizeRun && reauthorizeRun.rest.length === 3 && reauthorizeRun.rest[1] === "reauthorize"
      && !reauthorizeCredentialActions.has(decoded(reauthorizeRun.rest[2]!)) && method === "POST") {
    const runId = decoded(reauthorizeRun.rest[2]!);
    // Target parity (probed 2026-10-25): vendor accounts never see the run
    // lookup; the supplier gate answers before the unknown-run 404.
    if (u?.role === "vendor") return json(res, 403, { error: "Not available for vendor accounts" }) ?? true;
    return error(res, 404, "not_found", `Reauthorization run not found: ${runId}`) ?? true;
  }

  // -------------------------------------------------------------------------
  // Client source IPs (read-only observation).
  // -------------------------------------------------------------------------
  const clientIps = split(p, "/clients");
  if (clientIps && clientIps.rest.length === 2 && clientIps.rest[1] === "ips" && (method === "GET" || method === "HEAD")) {
    const id = decoded(clientIps.rest[0]!);
    const client = await store.get("clients", id);
    if (!client) return error(res, 404, "not_found", "Client not found") ?? true;
    if (client.owner_user_id !== u.id && u.role !== "admin") return error(res, 403, "forbidden", "Client belongs to another user") ?? true;
    const requestedDays = Number(url.searchParams.get("days") || 30);
    const days = Number.isFinite(requestedDays) ? Math.min(90, Math.max(1, Math.trunc(requestedDays))) : 30;
    const logs = await store.find("logs", (row) => row.client_id === client.id);
    const ips = summarizeClientIpLogs(logs, {
      days,
      allowedIps: Array.isArray(client.allowed_ips) ? client.allowed_ips : [],
    });
    return json(res, 200, {
      client_id: client.id,
      days,
      ips,
      total: ips.length,
      recorded: ips.length > 0,
      generated_at: nowIso(),
    }) ?? true;
  }

  return false;
}

export default handleNewBuildApi;
