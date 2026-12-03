/**
 * System monitor views for the two shipped pages under /admin/system-monitor.
 *
 * The target console exposes exactly two contracts:
 *   GET /admin/system-monitor/cache?hours=N
 *     -> { hours, buckets, hourly, waste, topClients, topAccounts }
 *   GET /admin/system-monitor/network?windowMinutes=N
 *     -> { enabled, tcpIntervalMs, clientPorts, tcp, tcpSeries,
 *          probes, probeSeries, probeIntervalMs, probeUrl }
 *
 * Cache aggregation is computed from persisted request logs. TCP/probe
 * sampling is performed by the deployment's tcp-stats-agent; without that
 * collector the endpoint reports `available:false` instead of inventing
 * samples. The page gates the network tab on SYSTEM_MONITOR_ENABLED, exactly
 * like the target build ("需要在部署时叠加 docker-compose.system-monitor.yml
 * 并设置 SYSTEM_MONITOR_ENABLED=true").
 */
import { nowIso } from "./schema.js";
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';

type MonitorStore = (Partial<Pick<BackendRepository, 'collection' | 'accountDirectory' | 'cacheMonitorSummary'>> & { historyWindow?(name: 'logs' | 'usage', query?: { since?: string | null; until?: string | null }): Promise<BackendRecord[]> }) | null | undefined;
interface CacheOptions { hours?: unknown; clients?: BackendRecord[]; accounts?: BackendRecord[]; now?: number }
interface CacheBucket { bucket: string; requests: number; fullMisses: number; read: number; write: number; write1h: number; input: number }
interface CacheHour { hour: string; requests: number; staleMisses: number; freshMisses: number; writes: number; writes1h: number }
interface CacheOwner { id: unknown; name: unknown; requests: number; staleMissRequests: number; staleMissWriteTokens: number; staleMissCost: number }

const num = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const int = (value: unknown) => Math.max(0, Math.trunc(num(value)));
const bool = (value: unknown) => value === true || value === "true" || value === 1 || value === "1";
const HOUR = 3_600_000;

function collection(store: MonitorStore, name: string): Promise<BackendRecord[]> {
  return typeof store?.collection === "function" ? store.collection(name) : Promise.resolve([]);
}

export function systemMonitorEnabled(env = process.env) {
  return bool(env.SYSTEM_MONITOR_ENABLED);
}

function monitorConfig(env = process.env) {
  const positive = (raw: unknown, fallback: number) => {
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback;
  };
  return {
    tcpIntervalMs: positive(env.SYSTEM_MONITOR_TCP_INTERVAL_MS, 15_000),
    probeIntervalMs: positive(env.SYSTEM_MONITOR_PROBE_INTERVAL_MS, 30_000),
    probeUrl: String(env.SYSTEM_MONITOR_PROBE_URL ?? "").trim(),
    clientPorts: String(env.SYSTEM_MONITOR_CLIENT_PORTS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  };
}

const SESSION_GAP = 60 * 60_000;
const BUCKETS = [
  { bucket: "first", min: null },
  { bucket: "lt5m", min: 5 * 60_000 },
  { bucket: "5-10m", min: 10 * 60_000 },
  { bucket: "10-30m", min: 30 * 60_000 },
  { bucket: "30-60m", min: 60 * 60_000 },
  { bucket: "gt60m", min: Infinity },
];

function bucketFor(gapMs: number, first: boolean) {
  if (first) return "first";
  if (gapMs < 5 * 60_000) return "lt5m";
  if (gapMs < 10 * 60_000) return "5-10m";
  if (gapMs < 30 * 60_000) return "10-30m";
  if (gapMs < 60 * 60_000) return "30-60m";
  return "gt60m";
}

function sessionKey(row: BackendRecord) {
  const explicit = row.session_id ?? row.derived_session_id ?? row.session_key;
  if (explicit) return `s:${explicit}`;
  // The gateway has no session identifier on its own logs. The closest
  // observable outbound-session identity is the client/account/model triple;
  // gaps inside it are split at SESSION_GAP below.
  return `d:${row.client_id ?? ""}|${row.oauth_account_id ?? row.account_id ?? ""}|${row.request_model ?? row.model ?? ""}`;
}

function rowTime(row: BackendRecord) {
  const parsed = Date.parse((row.created_at ?? row.createdAt ?? "") as string);
  return Number.isFinite(parsed) ? parsed : null;
}

function logFlags(row: BackendRecord) {
  const cacheRead = int(row.cache_read_input_tokens ?? row.cache_read);
  const cacheWrite = int(row.cache_creation_input_tokens ?? row.cache_write);
  const cacheWrite1h = Math.min(cacheWrite, int(row.cache_creation_1h_input_tokens));
  const input = int(row.input_tokens);
  return {
    cacheRead,
    cacheWrite,
    cacheWrite1h,
    input,
    fullMiss: cacheRead === 0 && cacheWrite > 0,
    cost: num(row.spend_usd ?? row.cost_usd ?? row.total_cost ?? row.cost),
  };
}

function ratio(numerator: number, denominator: number) {
  return denominator > 0 ? numerator / denominator : null;
}

/** Aggregate one window of request rows into the target's cache contract. */
export function cacheMonitorView(rows: BackendRecord[], { hours = 3, clients = [], accounts = [], now = Date.now() }: CacheOptions = {}) {
  const windowHours = Math.min(24 * 7, Math.max(1, Math.trunc(Number(hours) || 3)));
  const since = now - windowHours * HOUR;
  const scoped = rows
    .map((row) => ({ row, at: rowTime(row) }))
    .filter((item): item is { row: BackendRecord; at: number } => item.at != null && item.at >= since && item.at <= now)
    .sort((a, b) => a.at - b.at);

  const buckets = new Map<string, CacheBucket>(BUCKETS.map(({ bucket }) => [bucket, {
    bucket,
    requests: 0,
    fullMisses: 0,
    read: 0,
    write: 0,
    write1h: 0,
    input: 0,
  }]));
  const hourly = new Map<string, CacheHour>();
  const byClient = new Map<unknown, CacheOwner>();
  const byAccount = new Map<unknown, CacheOwner>();
  const lastSeen = new Map<string, number>();
  const waste = { staleMissRequests: 0, staleMissWriteTokens: 0, staleMissCost: 0, totalWriteTokens: 0, totalCost: 0 };

  for (const { row, at } of scoped) {
    const key = sessionKey(row);
    const previous = lastSeen.get(key);
    const first = previous == null || at - previous > SESSION_GAP;
    const bucket = bucketFor(first ? 0 : at - previous!, first);
    lastSeen.set(key, at);

    const flags = logFlags(row);
    const target = buckets.get(bucket)!;
    target.requests += 1;
    target.fullMisses += flags.fullMiss ? 1 : 0;
    target.read += flags.cacheRead;
    target.write += flags.cacheWrite;
    target.write1h += flags.cacheWrite1h;
    target.input += flags.input;

    const hour = new Date(at);
    hour.setMinutes(0, 0, 0);
    const hourKey = hour.toISOString();
    const hourRow = hourly.get(hourKey) ?? { hour: hourKey, requests: 0, staleMisses: 0, freshMisses: 0, writes: 0, writes1h: 0 };
    hourRow.requests += 1;
    if (flags.fullMiss) {
      if (bucket === "first" || bucket === "lt5m") hourRow.freshMisses += 1;
      else hourRow.staleMisses += 1;
    }
    hourRow.writes += flags.cacheWrite;
    hourRow.writes1h += flags.cacheWrite1h;
    hourly.set(hourKey, hourRow);

    const stale = bucket !== "first" && bucket !== "lt5m";
    if (stale && flags.fullMiss) {
      waste.staleMissRequests += 1;
      waste.staleMissWriteTokens += flags.cacheWrite;
      waste.staleMissCost += flags.cost;
    }
    waste.totalWriteTokens += flags.cacheWrite;
    waste.totalCost += flags.cost;

    const clientId = row.client_id ?? "";
    const clientRow = byClient.get(clientId) ?? { id: clientId, name: null, requests: 0, staleMissRequests: 0, staleMissWriteTokens: 0, staleMissCost: 0 };
    clientRow.requests += 1;
    if (stale && flags.fullMiss) {
      clientRow.staleMissRequests += 1;
      clientRow.staleMissWriteTokens += flags.cacheWrite;
      clientRow.staleMissCost += flags.cost;
    }
    byClient.set(clientId, clientRow);

    const accountId = row.oauth_account_id ?? row.account_id ?? "";
    const accountRow = byAccount.get(accountId) ?? { id: accountId, name: null, requests: 0, staleMissRequests: 0, staleMissWriteTokens: 0, staleMissCost: 0 };
    accountRow.requests += 1;
    if (stale && flags.fullMiss) {
      accountRow.staleMissRequests += 1;
      accountRow.staleMissWriteTokens += flags.cacheWrite;
      accountRow.staleMissCost += flags.cost;
    }
    byAccount.set(accountId, accountRow);
  }

  const clientNames = new Map(clients.map((row) => [row.id, row.name ?? row.email ?? null]));
  const accountNames = new Map(accounts.map((row) => [row.id, row.name ?? row.email ?? null]));
  const decorate = (map: Map<unknown, CacheOwner>, names: Map<unknown, unknown>) => [...map.values()]
    .map((row) => ({ ...row, name: row.name ?? names.get(row.id) ?? null }))
    .sort((a, b) => b.staleMissCost - a.staleMissCost)
    .slice(0, 10);

  return {
    hours: windowHours,
    buckets: [...buckets.values()].map((row) => ({
      bucket: row.bucket,
      requests: row.requests,
      fullMisses: row.fullMisses,
      fullMissRate: ratio(row.fullMisses, row.requests),
      readPct: ratio(row.read, row.read + row.write + row.input),
      write1hShare: ratio(row.write1h, row.write),
    })),
    hourly: [...hourly.values()]
      .sort((a, b) => a.hour.localeCompare(b.hour))
      .map((row) => ({
        hour: row.hour,
        requests: row.requests,
        staleMissRate: ratio(row.staleMisses, row.requests),
        freshMissRate: ratio(row.freshMisses, row.requests),
        write1hShare: ratio(row.writes1h, row.writes),
      })),
    waste,
    topClients: decorate(byClient, clientNames),
    topAccounts: decorate(byAccount, accountNames),
    generated_at: nowIso(),
  };
}

/** Static deployment view; sampling is performed by tcp-stats-agent. */
export function networkMonitorView(env = process.env) {
  const enabled = systemMonitorEnabled(env);
  const config = monitorConfig(env);
  if (!enabled) return { enabled: false, generated_at: nowIso() };
  const unavailable = {
    available: false,
    reason: "tcp-stats-agent 尚未上报采样",
  };
  return {
    enabled: true,
    tcpIntervalMs: config.tcpIntervalMs,
    probeIntervalMs: config.probeIntervalMs,
    probeUrl: config.probeUrl,
    clientPorts: config.clientPorts,
    tcp: { client: unavailable, upstream: { ...unavailable } },
    tcpSeries: [],
    probes: [],
    probeSeries: [],
    generated_at: nowIso(),
  };
}

export async function readCacheMonitor(store: MonitorStore, { hours = 3, now = Date.now() }: Pick<CacheOptions, 'hours' | 'now'> = {}) {
  const windowHours = Math.min(24 * 7, Math.max(1, Math.trunc(Number(hours) || 3)));
  const sinceIso = new Date(now - windowHours * HOUR).toISOString();
  const untilIso = new Date(now).toISOString();
  if (store?.cacheMonitorSummary) {
    const summary = await store.cacheMonitorSummary(sinceIso, untilIso);
    if (summary) {
      return {
        hours: windowHours,
        buckets: BUCKETS.map(({ bucket }) => {
          const row = summary.buckets[bucket] ?? { requests: 0, fullMisses: 0, read: 0, write: 0, write1h: 0, input: 0 };
          return {
            bucket,
            requests: row.requests,
            fullMisses: row.fullMisses,
            fullMissRate: ratio(row.fullMisses, row.requests),
            readPct: ratio(row.read, row.read + row.write + row.input),
            write1hShare: ratio(row.write1h, row.write),
          };
        }),
        hourly: summary.hourly.map((row) => ({
          hour: row.hour,
          requests: row.requests,
          staleMissRate: ratio(row.staleMisses, row.requests),
          freshMissRate: ratio(row.freshMisses, row.requests),
          write1hShare: ratio(row.writes1h, row.writes),
        })),
        waste: summary.waste,
        topClients: summary.topClients,
        topAccounts: summary.topAccounts,
        generated_at: nowIso(),
      };
    }
  }
  const [logs, clients, accounts] = await Promise.all([
    store?.historyWindow ? store.historyWindow("logs", { since: sinceIso, until: untilIso }) : collection(store, "logs"),
    collection(store, "clients"),
    store?.accountDirectory ? store.accountDirectory() : collection(store, "oauthAccounts"),
  ]);
  return cacheMonitorView(logs, { hours, clients, accounts, now });
}
