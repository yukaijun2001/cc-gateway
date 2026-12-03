/**
 * Pure report builders for the admin overview (`/api/console/overview`) and the
 * user dashboard (`/api/console/dashboard`).
 *
 * Both reports used to normalize every raw row of a 7–30 day window on the main
 * thread per cache miss. They are now expressed as two steps:
 *
 *   rows  --(point builder)-->  points  --(*FromPoints)-->  report
 *
 * A "point" carries every per-row measure the report sums, plus the dimensions
 * it groups by. Points are additive, so many rows of one settled hour can be
 * pre-aggregated in SQL (console_usage_rollup) and fed to the same report code
 * as live rows. The fallback path builds points straight from rows (lax
 * builders) and therefore produces exactly the legacy output.
 *
 * Strict builders reject values whose legacy behaviour cannot be reproduced by
 * an aggregated text/float8 row (non-string labels, non-finite sums); callers
 * then fall back to the row-by-row path.
 */
import { isBlockedRequest, normalizeRequestOutcome } from './request-outcome.js';
import { consoleLog } from './console-data.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
const H = 3600000, DAY = 86400000, ZONE = 8 * H;

export class UnsupportedRollupValue extends Error {
  constructor(message: string) { super(message); this.name = 'UnsupportedRollupValue'; }
}

/** Identical to the legacy helper in gateway-runtime. */
export function dateKey(value: unknown, bucket = 'day', zoneOffsetMs?: number) { const d = new Date((value || Date.now()) as string | number); if (Number.isNaN(d.getTime())) return 'unknown'; if (bucket === 'hour') d.setMinutes(0, 0, 0); else if (zoneOffsetMs !== undefined) return new Date(Math.floor((d.getTime() + zoneOffsetMs) / DAY) * DAY - zoneOffsetMs).toISOString(); else d.setHours(0, 0, 0, 0); return d.toISOString(); }
export function numeric(value: unknown, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
const money = (value: number) => Math.round((value + Number.EPSILON) * 1e6) / 1e6;

/* ------------------------------------------------------------------ */
/* Dashboard row normalization (was inline in userDashboardSource)     */
/* ------------------------------------------------------------------ */

/** client_id -> multiplier, exactly as the user dashboard has always derived it. */
export function dashboardMultipliers(clients: unknown, groups: unknown): Map<unknown, number> {
  const multiplierByGroup = new Map((Array.isArray(groups) ? groups : []).map((group: Row) => [group?.id, Number(group?.cost_multiplier) > 0 ? Number(group.cost_multiplier) : 1]));
  return new Map((Array.isArray(clients) ? clients : []).map((client: Row) => [client?.id, multiplierByGroup.get(client?.group_id) ?? 1]));
}
export function dashboardRow(row: Row, multipliers: Map<unknown, number>): Row {
  const priced = consoleLog(row, multipliers.get(row.client_id)) as Row;
  return { ...priced, model: priced.model || priced.request_model, request_count: priced.request_count ?? 1, tokens: priced.total_tokens, spend_usd: priced.cost, cost_usd: priced.cost };
}

/* ------------------------------------------------------------------ */
/* Point shapes                                                        */
/* ------------------------------------------------------------------ */

export interface OverviewPoint {
  t: number; at: unknown;
  user_id: unknown; account_id: unknown; oauth_account_id: unknown; group_id: unknown; client_id: unknown; client_name: unknown;
  model: unknown; block: unknown;
  req: number; ok: number; blocked: number; tokens: number; cost: number; official: number; weighted: number;
  cache_read: number; cache_write: number; input_tokens: number;
}
export interface DashboardPoint {
  t: number; at: unknown; user: unknown; model: unknown; client: unknown;
  n: number; req: number; req_b: number; tokens: number; tokens_z: number; cost: number; ok: number; blocked: number;
}
export const OVERVIEW_DIMS = ['user_id', 'account_id', 'oauth_account_id', 'group_id', 'client_id', 'client_name', 'model', 'block'] as const;
export const OVERVIEW_MEASURES = ['req', 'ok', 'blocked', 'tokens', 'cost', 'official', 'weighted', 'cache_read', 'cache_write', 'input_tokens'] as const;
export const DASHBOARD_MEASURES = ['n', 'req', 'req_b', 'tokens', 'tokens_z', 'cost', 'ok', 'blocked'] as const;

function strictText(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') throw new UnsupportedRollupValue(`${field} is not a string`);
  return value;
}
function strictTime(row: Row): { t: number; at: string } {
  const at = row.created_at;
  if (typeof at !== 'string') throw new UnsupportedRollupValue('created_at is not a string');
  const t = Date.parse(at);
  if (!Number.isFinite(t)) throw new UnsupportedRollupValue('created_at is not a timestamp');
  return { t, at };
}

/** One overview point per normalized console row (output of consoleUsageRows). */
export function overviewPoint(row: Row, strict = false): OverviewPoint {
  const count = numeric(row.request_count, 1);
  const rowTokens = numeric(row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens) + numeric(row.cache_read) + numeric(row.cache_write));
  const rowCost = numeric(row.cost ?? row.spend_usd);
  const rowOfficial = numeric(row.cost_official) > 0 ? numeric(row.cost_official) : rowCost;
  const multiplier = numeric(row.billing_multiplier, rowOfficial > 0 ? rowCost / rowOfficial : 1);
  const status = numeric(row.status_code ?? row.response_status, 200);
  const isBlocked = isBlockedRequest(row);
  const point: OverviewPoint = {
    t: Date.parse((row.created_at || row.createdAt || '') as string), at: row.created_at,
    user_id: row.user_id, account_id: row.account_id, oauth_account_id: row.oauth_account_id, group_id: row.group_id,
    client_id: row.client_id, client_name: row.client_name,
    model: row.request_model || row.model || 'unknown',
    block: isBlocked ? (row.block_reason || 'blocked') : undefined,
    req: count, ok: !isBlocked && status < 400 ? count : 0, blocked: isBlocked ? count : 0,
    tokens: rowTokens, cost: rowCost, official: rowOfficial, weighted: rowOfficial * multiplier,
    cache_read: numeric(row.cache_read), cache_write: numeric(row.cache_write), input_tokens: numeric(row.input_tokens),
  };
  if (!strict) return point;
  Object.assign(point, strictTime(row));
  for (const field of OVERVIEW_DIMS) (point as unknown as Row)[field] = strictText((point as unknown as Row)[field], field);
  if (point.model === undefined) point.model = 'unknown';
  for (const field of OVERVIEW_MEASURES) if (!Number.isFinite(point[field])) throw new UnsupportedRollupValue(`${field} is not finite`);
  return point;
}

/** One dashboard point per dashboardRow()-normalized usage or log row. */
export function dashboardPoint(row: Row, log: boolean, strict = false): DashboardPoint {
  const outcome = log ? normalizeRequestOutcome(row) as Row : row;
  const point: DashboardPoint = {
    t: Date.parse((row.created_at || row.createdAt || '') as string), at: row.created_at || row.createdAt,
    user: row.user_id,
    model: row.model || row.request_model || 'unknown',
    client: row.client_name || row.client_id || 'unknown',
    n: 1,
    req: numeric(row.request_count ?? row.count, 1),
    req_b: numeric(row.count ?? row.request_count, 1),
    tokens: numeric(row.tokens ?? row.total_tokens, numeric(row.input_tokens) + numeric(row.output_tokens)),
    tokens_z: numeric(row.tokens ?? row.total_tokens, 0),
    cost: numeric(row.spend_usd ?? row.cost),
    ok: log && numeric(outcome.status_code ?? outcome.response_status, 200) < 400 && !outcome.blocked && !outcome.block_reason ? 1 : 0,
    blocked: log && isBlockedRequest(outcome) ? 1 : 0,
  };
  if (!strict) return point;
  Object.assign(point, strictTime(row));
  point.user = strictText(point.user, 'user_id');
  point.model = strictText(point.model, 'model') ?? 'unknown';
  point.client = strictText(point.client, 'client') ?? 'unknown';
  for (const field of DASHBOARD_MEASURES) if (!Number.isFinite(point[field])) throw new UnsupportedRollupValue(`${field} is not finite`);
  return point;
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export interface OverviewContext {
  slice: string; granularity: string; since: number; until: number;
  users: Row[]; clients: Row[]; accounts: Row[]; groups: Row[];
}
export function overviewSlice(url: URL | null | undefined) {
  const params = url?.searchParams;
  const slice = ['time', 'group', 'account', 'user', 'model'].includes(params?.get('slice') as string) ? params!.get('slice')! : 'time';
  const granularity = params?.get('granularity') === 'hour' ? 'hour' : 'day';
  return { slice, granularity, window: granularity === 'hour' ? '24h' : '7d', span: granularity === 'hour' ? 24 * H : 7 * DAY };
}
interface Ranked { label: unknown; v: number; cost: number }
const rank = (map: Map<unknown, Ranked>) => [...map.values()]
  .sort((a, b) => b.v - a.v || Math.round(b.cost * 1e6) - Math.round(a.cost * 1e6) || String(a.label).localeCompare(String(b.label)))
  .slice(0, 10).map((item) => ({ ...item, cost: money(item.cost) }));

export function overviewFromPoints(points: Iterable<OverviewPoint>, ctx: OverviewContext) {
  const { slice, granularity, since, until, users, clients, accounts, groups } = ctx;
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const userById = new Map(users.map((user) => [user.id, user]));
  const clientById = new Map(clients.map((client) => [client.id, client]));
  const labelFor = (p: OverviewPoint) => {
    const account = accountById.get(p.account_id || p.oauth_account_id);
    if (slice === 'model') return p.model;
    if (slice === 'user') { const user = userById.get(p.user_id); return user?.username || user?.email || p.user_id || 'unknown'; }
    if (slice === 'account') return account?.name || account?.email || p.account_id || 'unassigned';
    if (slice === 'group') {
      const groupId = p.group_id || account?.group_id || account?.group_ids?.[0] || clientById.get(p.client_id)?.group_id;
      return groupById.get(groupId)?.name || '未分组';
    }
    return granularity === 'hour' ? '请求' : dateKey(p.at, 'day').slice(0, 10);
  };
  const seriesMap = new Map<string, { t: string; label: unknown; v: number; cost: number; tokens: number }>();
  const tops = { users: new Map<unknown, Ranked>(), models: new Map<unknown, Ranked>(), clients: new Map<unknown, Ranked>(), blocks: new Map<unknown, Ranked>() };
  let requests = 0, successful = 0, blocked = 0, tokens = 0, cost = 0, official = 0, weighted = 0, cacheRead = 0, cacheWrite = 0, inputTokens = 0;
  for (const p of points) {
    if (!(Number.isFinite(p.t) && p.t >= since && p.t <= until)) continue;
    requests += p.req; tokens += p.tokens; cost += p.cost; official += p.official; weighted += p.weighted;
    cacheRead += p.cache_read; cacheWrite += p.cache_write; inputTokens += p.input_tokens;
    blocked += p.blocked; successful += p.ok;
    const t = dateKey(p.at, granularity);
    const label = labelFor(p);
    const key = `${t}\0${label}`;
    const item = seriesMap.get(key) || { t, label, v: 0, cost: 0, tokens: 0 };
    item.v += p.req; item.cost += p.cost; item.tokens += p.tokens; seriesMap.set(key, item);
    const bump = (map: Map<unknown, Ranked>, name: unknown, amount: number) => {
      const current = map.get(name) || { label: name, v: 0, cost: 0 };
      current.v += amount; current.cost += p.cost; map.set(name, current);
    };
    const user = userById.get(p.user_id);
    bump(tops.users, user?.username || user?.email || p.user_id || 'unknown', p.req);
    bump(tops.models, p.model, p.req);
    bump(tops.clients, p.client_name || clientById.get(p.client_id)?.name || p.client_id || 'unknown', p.req);
    if (p.block !== undefined) bump(tops.blocks, p.block, p.blocked);
  }
  const denominator = inputTokens + cacheRead + cacheWrite;
  return {
    window: granularity === 'hour' ? '24h' : '7d', slice, granularity, since: new Date(since).toISOString(), until: new Date(until).toISOString(),
    kpis: {
      total: requests,
      successRate: requests ? successful / requests : 1,
      blocked,
      activeAccounts: accounts.filter((account) => account.status === 'active' && !account.deleted_at).length,
      activeUsers: users.filter((user) => user.status === 'active').length,
      totalTokens: tokens,
      total_cost: money(cost), totalCost: money(cost),
      official_cost: money(official), officialCost: money(official),
      avg_multiplier: official > 0 ? weighted / official : (requests ? 1 : null),
      avgMultiplier: official > 0 ? weighted / official : (requests ? 1 : null),
      cache_read: cacheRead, cache_write: cacheWrite, cacheRead, cacheWrite,
      cache_hit_rate: denominator ? cacheRead / denominator : null,
      cacheHitRate: denominator ? cacheRead / denominator : null,
    },
    series: [...seriesMap.values()].sort((a, b) => a.t.localeCompare(b.t) || (a.label as string).localeCompare(b.label as string)).map((item) => ({ ...item, cost: money(item.cost) })),
    top: { users: rank(tops.users), models: rank(tops.models), clients: rank(tops.clients), blocks: rank(tops.blocks) },
  };
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export function userWindowDays(window: string): number {
  return String(window).endsWith('d') ? numeric(String(window).slice(0, -1), 1) : String(window).endsWith('h') ? numeric(String(window).slice(0, -1), 24) / 24 : 1;
}
export interface DashboardWindow { window: string; bucket: 'hour' | 'day'; width: number; sinceMs: number; untilMs: number; rowsStart: number; days: number }
export function dashboardWindow(window = '24h', now = Date.now()): DashboardWindow {
  const hours = String(window).endsWith('h') ? Math.max(1, Math.min(168, numeric(String(window).slice(0, -1), 24))) : null;
  const days = String(window).endsWith('d') ? Math.max(1, Math.min(90, numeric(String(window).slice(0, -1), 7))) : null;
  const bucket = hours !== null && hours <= 48 ? 'hour' : 'day';
  const width = bucket === 'hour' ? H : DAY;
  const count = bucket === 'hour' ? (hours ?? 24) : (days ?? 7);
  const sourceDays = Math.max(1, userWindowDays(window));
  return { window, bucket, width, untilMs: now, sinceMs: now - count * width, rowsStart: now - sourceDays * DAY, days: sourceDays };
}

const inScope = (t: number, w: DashboardWindow) => !Number.isFinite(t) || (t >= w.sinceMs && t <= w.untilMs);
const inRows = (t: number, w: DashboardWindow) => !Number.isFinite(t) || t >= w.rowsStart;

/** Legacy `recentBlocks` over dashboardRow()-normalized log rows. */
export function recentBlocksFrom(logs: Iterable<Row>, w: DashboardWindow): Row[] {
  const out: Row[] = [];
  for (const row of logs) {
    if (!inScope(Date.parse((row.created_at || row.createdAt || '') as string), w)) continue;
    const normalized = normalizeRequestOutcome(row) as Row;
    if (isBlockedRequest(normalized)) out.push(normalized);
  }
  return out.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 20);
}

export function dashboardFromPoints(usage: DashboardPoint[], logs: DashboardPoint[], w: DashboardWindow, recentBlocks: Row[]) {
  const usageInWindow = usage.filter((p) => inRows(p.t, w));
  const rows = usageInWindow.some((p) => p.n > 0) ? usageInWindow : logs.filter((p) => inRows(p.t, w));
  const scoped = logs.filter((p) => inScope(p.t, w));
  let requestCount = 0, tokenCount = 0, totalCost = 0, scopedRows = 0, scopedOk = 0, blockedCount = 0;
  for (const p of rows) { requestCount += p.req; tokenCount += p.tokens; totalCost += p.cost; }
  for (const p of scoped) { scopedRows += p.n; scopedOk += p.ok; blockedCount += p.blocked; }
  const success = scopedRows ? scopedOk / scopedRows : 1;
  const { bucket, width, sinceMs, untilMs } = w;
  const bucketStart = (ms: number) => bucket === 'hour' ? Math.floor(ms / width) * width : Math.floor((ms + ZONE) / width) * width - ZONE;
  const labelFor = (ms: number) => new Date(bucketStart(ms)).toISOString();
  const trendMap = new Map<string, { bucket: string; success: number; blocked: number; total: number }>();
  for (let at = bucketStart(sinceMs); at <= untilMs; at += width) { const label = labelFor(at); trendMap.set(label, { bucket: label, success: 0, blocked: 0, total: 0 }); }
  for (const p of scoped) {
    if (!Number.isFinite(p.t)) continue;
    const item = trendMap.get(labelFor(p.t));
    if (!item) continue;
    item.total += p.n; item.success += p.ok; item.blocked += p.blocked;
  }
  const modelMap = new Map<unknown, { model: unknown; count: number; tokens: number }>();
  const clientMap = new Map<unknown, { name: unknown; count: number; tokens: number }>();
  const trendByModel = new Map<string, { t: string; model: unknown; count: number; tokens: number }>();
  for (const p of rows) {
    const modelItem = modelMap.get(p.model) || { model: p.model, count: 0, tokens: 0 };
    modelItem.count += p.req; modelItem.tokens += p.tokens_z; modelMap.set(p.model, modelItem);
    const clientItem = clientMap.get(p.client) || { name: p.client, count: 0, tokens: 0 };
    clientItem.count += p.req; clientItem.tokens += p.tokens_z; clientMap.set(p.client, clientItem);
    const t = dateKey(p.at, bucket, ZONE);
    const key = `${t}\0${p.model}`;
    const trendItem = trendByModel.get(key) || { t, model: p.model, count: 0, tokens: 0 };
    trendItem.count += p.req_b; trendItem.tokens += p.tokens; trendByModel.set(key, trendItem);
  }
  const top = <T extends { count: number }>(items: T[], name: (item: T) => unknown) => items
    .sort((a, b) => b.count - a.count || String(name(a)).localeCompare(String(name(b)))).slice(0, 10);
  return {
    window: w.window, bucket, since: new Date(sinceMs).toISOString(), until: new Date(untilMs).toISOString(),
    kpis: {
      requestCount, request_count: requestCount,
      successRate: success, success_rate: success,
      blockedCount, blocked_count: blockedCount,
      tokenCount, token_count: tokenCount,
      totalCost: money(totalCost),
    },
    trend: [...trendMap.values()],
    topClients: top([...clientMap.values()], (item) => item.name),
    topModels: top([...modelMap.values()], (item) => item.model),
    modelTrend: [...trendByModel.values()]
      .sort((a, b) => String(a.t).localeCompare(String(b.t)) || String(a.model).localeCompare(String(b.model)))
      .map((item) => ({ bucket: item.t, model: item.model, count: item.count, tokens: item.tokens })),
    recentBlocks,
  };
}
