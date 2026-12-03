// Incremental hourly rollup for the admin overview and the user dashboard
// (migration 013). Same design as account-usage-rollup.ts (migration 012):
//   - points are produced by the same JavaScript builders as the row-by-row path
//     (console-overview-report.ts), grouped per UTC hour and dimension;
//   - statement triggers mark dirty hours in the writer's transaction;
//   - readers take settled hours from SQL and "live" hours (dirty, plus the
//     hours that straddle a window boundary) from the source tables.
// source: 0 = overview, 1 = dashboard usage, 2 = dashboard logs.
//
// Any doubt returns null and the caller keeps the original row-by-row path.
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { ConsoleRecord } from '../domain/console-data-contracts.js';
import { consoleClientMultipliers, consoleUsageRows } from '../domain/console-data.js';
import {
  DASHBOARD_MEASURES, OVERVIEW_MEASURES, UnsupportedRollupValue,
  dashboardMultipliers, dashboardPoint, dashboardRow, overviewPoint, recentBlocksFrom,
} from '../domain/console-overview-report.js';
import type { DashboardPoint, DashboardWindow, OverviewPoint } from '../domain/console-overview-report.js';
import { readCollection, readHistoryWindow } from './repository.js';
import { compiledModuleGraphHash } from './rollup-code-hash.js';

const ROLLUP_VERSION = 'console-usage-rollup:v1';
const H = 3600000;
const LOCK_KEY = 0x0c0e_0b0b;
const REBUILD_CHUNK_HOURS = 168;
const MAINTAIN_BUDGET_MS = 10_000;
const DIRTY_BATCH = 5000;
const MAX_LIVE_DIRTY_HOURS = 2000;
const RECENT_BLOCK_CHUNK_HOURS = 24;
const LEGACY_PREDICATE = `created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt'`;
const CONFLICT_PREDICATE = `extras ? 'user_id' AND user_id IS NOT NULL AND (extras->>'user_id') IS DISTINCT FROM user_id::text`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DIMS = ['d_user', 'd_account', 'd_oauth', 'd_group', 'd_client', 'd_client_name', 'd_model', 'd_block'] as const;
const MEASURES = ['req', 'req_b', 'ok', 'blocked', 'tokens', 'tokens_z', 'cost', 'official', 'weighted', 'cache_read', 'cache_write', 'input_tokens'] as const;

// ---------------------------------------------------------------- fingerprint

let codeHash: string | null = null;
/** Hash of the compiled transitive modules used by this rollup (builders,
 * normalizer, pricing, repository, and rollup itself). */
function compiledCodeHash(): string {
  if (codeHash) return codeHash;
  codeHash = compiledModuleGraphHash(import.meta.url);
  return codeHash;
}

const nonUnit = (map: Map<unknown, number>) => [...map].filter(([, value]) => value !== 1).map(([id, value]) => `${String(id)}=${value}`).sort();
function fingerprintFor(source: Source): string {
  return createHash('sha256').update(JSON.stringify([
    ROLLUP_VERSION, compiledCodeHash(),
    nonUnit(consoleClientMultipliers(source.clients, source.groups)),
    nonUnit(source.dashboard),
  ])).digest('hex');
}

// ---------------------------------------------------------------- shared reads

interface Source { clients: ConsoleRecord[]; groups: ConsoleRecord[]; dashboard: Map<unknown, number> }
async function readSource(client: PoolClient): Promise<Source> {
  const clients: ConsoleRecord[] = await readCollection(client, 'clients').catch(() => []);
  const groups: ConsoleRecord[] = await readCollection(client, 'groups').catch(() => []);
  return { clients, groups, dashboard: dashboardMultipliers(clients, groups) };
}

const hourOf = (row: ConsoleRecord) => Math.floor(Date.parse(String(row.created_at)) / H);
const inHours = (from: number, to: number) => (row: ConsoleRecord) => { const hour = hourOf(row); return hour >= from && hour <= to; };

/** Normalized, deduplicated overview rows whose UTC hour lies in [from, to]. */
async function overviewRowsForHours(client: PoolClient, source: Source, from: number, to: number): Promise<ConsoleRecord[]> {
  const rows = await consoleUsageRows({
    collection: async name => name === 'clients' ? source.clients : name === 'groups' ? source.groups : readCollection(client, name),
    historyWindow: (name, options = {}) => readHistoryWindow(client, name, options),
  }, { since: new Date(from * H).toISOString(), until: new Date((to + 1) * H).toISOString() });
  return rows.filter(inHours(from, to));
}

/** dashboardRow()-normalized rows of one history table whose UTC hour lies in [from, to]. */
async function dashboardRowsForHours(client: PoolClient, source: Source, name: 'usage' | 'logs', from: number, to: number, userId?: string): Promise<ConsoleRecord[]> {
  const rows = await readHistoryWindow(client, name, { since: new Date(from * H).toISOString(), until: new Date((to + 1) * H).toISOString(), userId: userId ?? null, limit: null });
  return rows.filter(inHours(from, to)).map(row => dashboardRow(row, source.dashboard));
}

function ranges(hours: Iterable<number>): Array<[number, number]> {
  const sorted = [...new Set(hours)].sort((a, b) => a - b), result: Array<[number, number]> = [];
  for (const hour of sorted) {
    const last = result[result.length - 1];
    if (last && hour === last[1] + 1) last[1] = hour; else result.push([hour, hour]);
  }
  return result;
}

async function hasLegacyRows(client: PoolClient): Promise<boolean> {
  const result = await client.query(`SELECT EXISTS (SELECT 1 FROM request_logs WHERE ${LEGACY_PREDICATE})
    OR EXISTS (SELECT 1 FROM usage_records WHERE ${LEGACY_PREDICATE}) AS legacy`);
  return result.rows[0]?.legacy === true;
}

async function hasUserConflicts(client: PoolClient): Promise<boolean> {
  const result = await client.query(`SELECT EXISTS (SELECT 1 FROM request_logs WHERE ${CONFLICT_PREDICATE})
    OR EXISTS (SELECT 1 FROM usage_records WHERE ${CONFLICT_PREDICATE}) AS conflict`);
  return result.rows[0]?.conflict === true;
}

/** Day and hour labels are computed in server-local time; an aggregated hour
 * stands in for its rows only when every instant of it shares one local hour. */
const wholeHourZone = (hour: number) => new Date(hour * H).getTimezoneOffset() % 60 === 0;

// ---------------------------------------------------------------- maintainer

type RollupRecord = { hour: number; source: number; n: number } & Record<typeof DIMS[number], string> & Record<typeof MEASURES[number], number>;
const text = (value: unknown) => value === undefined ? '' : String(value);

function emptyRecord(hour: number, source: number, dims: Partial<Record<typeof DIMS[number], string>>): RollupRecord {
  const record = { hour, source, n: 0 } as RollupRecord;
  for (const dim of DIMS) record[dim] = dims[dim] ?? '';
  for (const measure of MEASURES) record[measure] = 0;
  return record;
}

class Records {
  readonly map = new Map<string, RollupRecord>();
  add(hour: number, source: number, dims: Partial<Record<typeof DIMS[number], string>>, measures: Partial<Record<typeof MEASURES[number], number>>, n = 1) {
    const key = JSON.stringify([hour, source, ...DIMS.map(dim => dims[dim] ?? '')]);
    let record = this.map.get(key);
    if (!record) this.map.set(key, record = emptyRecord(hour, source, dims));
    record.n += n;
    for (const [measure, value] of Object.entries(measures)) record[measure as typeof MEASURES[number]] += value as number;
  }
}

function addOverview(records: Records, rows: ConsoleRecord[]) {
  for (const row of rows) {
    const p = overviewPoint(row, true);
    records.add(Math.floor(p.t / H), 0, {
      d_user: text(p.user_id), d_account: text(p.account_id), d_oauth: text(p.oauth_account_id), d_group: text(p.group_id),
      d_client: text(p.client_id), d_client_name: text(p.client_name), d_model: text(p.model), d_block: text(p.block),
    }, Object.fromEntries(OVERVIEW_MEASURES.map(key => [key, p[key]])));
  }
}
function addDashboard(records: Records, rows: ConsoleRecord[], log: boolean) {
  for (const row of rows) {
    const p = dashboardPoint(row, log, true);
    const { n, ...measures } = Object.fromEntries(DASHBOARD_MEASURES.map(key => [key, p[key]])) as Record<typeof DASHBOARD_MEASURES[number], number>;
    records.add(Math.floor(p.t / H), log ? 2 : 1, { d_user: text(p.user), d_client_name: text(p.client), d_model: text(p.model) }, measures, n);
  }
}

async function computeHours(client: PoolClient, source: Source, hourRanges: Array<[number, number]>): Promise<RollupRecord[]> {
  const records = new Records();
  for (const [from, to] of hourRanges) {
    addOverview(records, await overviewRowsForHours(client, source, from, to));
    addDashboard(records, await dashboardRowsForHours(client, source, 'usage', from, to), false);
    addDashboard(records, await dashboardRowsForHours(client, source, 'logs', from, to), true);
  }
  const out = [...records.map.values()];
  if (out.some(record => MEASURES.some(key => !Number.isFinite(record[key])))) throw new UnsupportedRollupValue('non-finite sum');
  return out;
}

async function writeHours(client: PoolClient, hours: number[], records: RollupRecord[]): Promise<void> {
  await client.query('DELETE FROM console_usage_rollup WHERE hour = ANY($1::bigint[])', [hours]);
  if (!records.length) return;
  await client.query(`INSERT INTO console_usage_rollup (hour, source, ${DIMS.join(', ')}, n, ${MEASURES.join(', ')})
    SELECT hour, source, ${DIMS.join(', ')}, n, ${MEASURES.join(', ')} FROM jsonb_to_recordset($1::jsonb) AS x(
    hour bigint, source smallint, ${DIMS.map(dim => `${dim} text`).join(', ')}, n bigint, ${MEASURES.map(key => `${key} float8`).join(', ')})`,
  [JSON.stringify(records)]);
}

async function sourceHourBounds(client: PoolClient): Promise<{ min: number | null; max: number | null }> {
  const result = await client.query(`SELECT floor(extract(epoch FROM min(t)) / 3600)::bigint AS min_hour, floor(extract(epoch FROM max(t)) / 3600)::bigint AS max_hour
    FROM (SELECT min(created_at) AS t FROM request_logs WHERE created_at IS NOT NULL AND isfinite(created_at)
      UNION ALL SELECT max(created_at) FROM request_logs WHERE created_at IS NOT NULL AND isfinite(created_at)
      UNION ALL SELECT min(created_at) FROM usage_records WHERE created_at IS NOT NULL AND isfinite(created_at)
      UNION ALL SELECT max(created_at) FROM usage_records WHERE created_at IS NOT NULL AND isfinite(created_at)) bounds`);
  const row = result.rows[0];
  return { min: row?.min_hour == null ? null : Number(row.min_hour), max: row?.max_hour == null ? null : Number(row.max_hour) };
}

let retriedUnsupported = false;
/** One bounded maintenance step. Runs its own READ COMMITTED transactions, so it
 * must not be called inside the caller's snapshot transaction. Safe to call
 * concurrently from several processes (advisory lock, skip when busy). */
export async function maintainConsoleUsageRollup(client: PoolClient, budgetMs = MAINTAIN_BUDGET_MS): Promise<void> {
  const started = Date.now();
  for (;;) {
    let more = false;
    await client.query('BEGIN');
    try {
      const locked = await client.query('SELECT pg_try_advisory_xact_lock($1) AS ok', [LOCK_KEY]);
      if (locked.rows[0]?.ok !== true) { await client.query('ROLLBACK'); return; }
      const state = (await client.query('SELECT fingerprint, status, cursor_hour FROM console_usage_rollup_state WHERE singleton')).rows[0];
      if (!state) { await client.query('ROLLBACK'); return; }
      if (await hasLegacyRows(client)) {
        if (state.fingerprint !== '') await client.query(`UPDATE console_usage_rollup_state SET fingerprint = '', status = 'building'`);
        await client.query('COMMIT');
        return;
      }
      const source = await readSource(client);
      const fingerprint = fingerprintFor(source);
      if (state.status === 'unsupported' && state.fingerprint === fingerprint) {
        // A value the rollup cannot represent was seen. Retry once per process
        // (the row may have been fixed since); otherwise stay on the fallback.
        if (retriedUnsupported) { await client.query('COMMIT'); return; }
        retriedUnsupported = true;
        await client.query(`UPDATE console_usage_rollup_state SET fingerprint = ''`);
        more = true;
      } else if (state.fingerprint !== fingerprint) {
        await client.query('DELETE FROM console_usage_rollup');
        await client.query('DELETE FROM console_usage_rollup_dirty');
        const { min } = await sourceHourBounds(client);
        await client.query(`UPDATE console_usage_rollup_state SET fingerprint = $1, status = 'building', cursor_hour = $2`, [fingerprint, min]);
        more = true;
      } else if (state.status !== 'ready') {
        const { max } = await sourceHourBounds(client);
        const cursor = state.cursor_hour == null ? null : Number(state.cursor_hour);
        if (cursor === null || max === null || cursor > max) {
          await client.query(`UPDATE console_usage_rollup_state SET status = 'ready'`);
          more = true;
        } else {
          const to = cursor + REBUILD_CHUNK_HOURS - 1;
          const hours = Array.from({ length: REBUILD_CHUNK_HOURS }, (_, index) => cursor + index);
          await writeHours(client, hours, await computeHours(client, source, [[cursor, to]]));
          await client.query('UPDATE console_usage_rollup_state SET cursor_hour = $1', [to + 1]);
          more = true;
        }
      } else {
        const dirty = await client.query(`DELETE FROM console_usage_rollup_dirty WHERE id IN (
          SELECT id FROM console_usage_rollup_dirty ORDER BY id LIMIT ${DIRTY_BATCH}) RETURNING hour`);
        const hours = [...new Set(dirty.rows.map(row => Number(row.hour)))];
        if (hours.length) await writeHours(client, hours, await computeHours(client, source, ranges(hours)));
        more = dirty.rows.length === DIRTY_BATCH;
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      if (!(error instanceof UnsupportedRollupValue)) throw error;
      await client.query(`UPDATE console_usage_rollup_state SET status = 'unsupported'`).catch(() => undefined);
      return;
    }
    if (!more || Date.now() - started >= budgetMs) return;
  }
}

// ---------------------------------------------------------------- reader

/** Shared preconditions; returns the source and the (bounded) dirty hours. */
async function readyState(client: PoolClient): Promise<{ source: Source; dirty: number[] } | null> {
  const state = (await client.query('SELECT fingerprint, status FROM console_usage_rollup_state WHERE singleton')).rows[0];
  if (!state || state.status !== 'ready' || !state.fingerprint) return null;
  const source = await readSource(client);
  if (state.fingerprint !== fingerprintFor(source)) return null;
  if (await hasLegacyRows(client)) return null;
  const dirty = await client.query(`SELECT DISTINCT hour FROM console_usage_rollup_dirty LIMIT ${MAX_LIVE_DIRTY_HOURS + 1}`);
  if (dirty.rows.length > MAX_LIVE_DIRTY_HOURS) return null;
  return { source, dirty: dirty.rows.map(row => Number(row.hour)) };
}

const orUndefined = (value: unknown) => value === '' || value == null ? undefined : String(value);

export interface ConsoleOverviewRollup { points: OverviewPoint[] }
/** Overview points for [sinceMs, untilMs], inside the caller's snapshot transaction.
 * extraLiveHours lets callers (such as vendor 1d/7d/30d rollups) keep interior
 * boundary hours at per-row timestamp granularity without scanning settled hours. */
export async function readConsoleOverviewRollup(
  client: PoolClient,
  options: { sinceMs: number; untilMs: number; extraLiveHours?: number[] },
): Promise<ConsoleOverviewRollup | null> {
  const { sinceMs, untilMs, extraLiveHours = [] } = options;
  if (!Number.isFinite(sinceMs) || !Number.isFinite(untilMs) || sinceMs > untilMs) return null;
  const ready = await readyState(client);
  if (!ready) return null;
  const first = Math.floor(sinceMs / H), last = Math.floor(untilMs / H);
  for (let hour = first; hour <= last; hour += 1) if (!wholeHourZone(hour)) return null;
  const live = new Set<number>([
    first,
    last,
    ...extraLiveHours.filter(hour => Number.isInteger(hour) && hour >= first && hour <= last),
    ...ready.dirty.filter(hour => hour >= first && hour <= last),
  ]);

  const points: OverviewPoint[] = [];
  try {
    for (const [from, to] of ranges(live)) for (const row of await overviewRowsForHours(client, ready.source, from, to)) points.push(overviewPoint(row, true));
  } catch (error) {
    if (error instanceof UnsupportedRollupValue) return null;
    throw error;
  }
  const settled = await client.query(`SELECT hour, ${DIMS.join(', ')}, ${OVERVIEW_MEASURES.join(', ')} FROM console_usage_rollup
    WHERE source = 0 AND hour >= $2 AND hour <= $3 AND NOT (hour = ANY($1::bigint[]))`, [[...live], Math.ceil(sinceMs / H), last]);
  for (const row of settled.rows) {
    const t = Number(row.hour) * H;
    const point = {
      t, at: new Date(t).toISOString(),
      user_id: orUndefined(row.d_user), account_id: orUndefined(row.d_account), oauth_account_id: orUndefined(row.d_oauth),
      group_id: orUndefined(row.d_group), client_id: orUndefined(row.d_client), client_name: orUndefined(row.d_client_name),
      model: orUndefined(row.d_model) ?? 'unknown', block: orUndefined(row.d_block),
    } as OverviewPoint;
    for (const key of OVERVIEW_MEASURES) point[key] = Number(row[key]);
    points.push(point);
  }
  return { points };
}

export interface ConsoleDashboardRollup { usage: DashboardPoint[]; logs: DashboardPoint[]; recentBlocks: ConsoleRecord[] }
/** One user's dashboard points, inside the caller's snapshot transaction. */
export async function readConsoleDashboardRollup(client: PoolClient, options: { userId: string; window: DashboardWindow }): Promise<ConsoleDashboardRollup | null> {
  const { userId, window: w } = options;
  if (typeof userId !== 'string' || !UUID.test(userId)) return null;
  if (![w.sinceMs, w.untilMs, w.rowsStart].every(Number.isFinite)) return null;
  const ready = await readyState(client);
  if (!ready) return null;
  if (await hasUserConflicts(client)) return null;
  const lowStart = Math.min(w.rowsStart, w.sinceMs);
  const first = Math.floor(lowStart / H);
  const live = new Set<number>([Math.floor(w.rowsStart / H), Math.floor(w.sinceMs / H), Math.floor(w.untilMs / H), ...ready.dirty.filter(hour => hour >= first)]);

  const usage: DashboardPoint[] = [], logs: DashboardPoint[] = [];
  const liveLogs = new Map<number, ConsoleRecord[]>();
  try {
    for (const [from, to] of ranges(live)) {
      for (const row of await dashboardRowsForHours(client, ready.source, 'usage', from, to, userId)) usage.push(dashboardPoint(row, false, true));
      for (const row of await dashboardRowsForHours(client, ready.source, 'logs', from, to, userId)) {
        logs.push(dashboardPoint(row, true, true));
        const hour = hourOf(row);
        liveLogs.set(hour, [...(liveLogs.get(hour) ?? []), row]);
      }
    }
  } catch (error) {
    if (error instanceof UnsupportedRollupValue) return null;
    throw error;
  }
  const settled = await client.query(`SELECT hour, source, d_client_name, d_model, n, ${DASHBOARD_MEASURES.filter(key => key !== 'n').join(', ')}
    FROM console_usage_rollup WHERE source IN (1, 2) AND d_user = $2 AND hour >= $3 AND NOT (hour = ANY($1::bigint[]))`,
  [[...live], userId, Math.ceil(lowStart / H)]);
  const blockedHours = new Set<number>(live);
  for (const row of settled.rows) {
    const hour = Number(row.hour);
    if (!wholeHourZone(hour)) return null;
    const t = hour * H;
    const point = { t, at: new Date(t).toISOString(), user: userId, client: orUndefined(row.d_client_name) ?? 'unknown', model: orUndefined(row.d_model) ?? 'unknown' } as DashboardPoint;
    for (const key of DASHBOARD_MEASURES) point[key] = Number(row[key]);
    if (Number(row.source) === 2) { logs.push(point); if (point.blocked > 0) blockedHours.add(hour); } else usage.push(point);
  }
  for (const hour of live) if (!wholeHourZone(hour)) return null;

  // recentBlocks lists raw rows: read the newest candidate hours until 20 are found.
  const scopeFirst = Math.floor(w.sinceMs / H), scopeLast = Math.floor(w.untilMs / H);
  const candidates = [...blockedHours].filter(hour => hour >= scopeFirst && hour <= scopeLast).sort((a, b) => b - a);
  const collected: ConsoleRecord[] = [];
  let recentBlocks: ConsoleRecord[] = [];
  for (let index = 0; index < candidates.length; index += RECENT_BLOCK_CHUNK_HOURS) {
    const chunk = candidates.slice(index, index + RECENT_BLOCK_CHUNK_HOURS);
    const fetch = chunk.filter(hour => !liveLogs.has(hour) && !live.has(hour));
    for (const hour of chunk) collected.push(...(liveLogs.get(hour) ?? []));
    for (const [from, to] of ranges(fetch).reverse()) collected.push(...await dashboardRowsForHours(client, ready.source, 'logs', from, to, userId));
    recentBlocks = recentBlocksFrom(collected, w);
    if (recentBlocks.length >= 20) break;
  }
  return { usage, logs, recentBlocks };
}

/** All-time non-blocked spend per client_id from console_usage_rollup (source = 0),
 * plus live rows for dirty hours. Returns null on any ambiguity so clientUsageAmounts
 * falls back to the exact row-by-row path. */
export async function readConsoleClientSpend(client: PoolClient, clientIds: string[]): Promise<Map<string, number> | null> {
  const requested = [...new Set(clientIds.filter(id => typeof id === 'string' && id.length > 0))];
  if (!requested.length) return new Map();
  const ready = await readyState(client);
  if (!ready) return null;

  const requestedSet = new Set(requested);
  const amounts = new Map<string, number>();
  const settled = await client.query(
    `SELECT d_client AS client_id,
            COALESCE(SUM(cost) FILTER (WHERE d_block = ''), 0) AS spend,
            COALESCE(SUM(ABS(cost)) FILTER (WHERE d_block <> ''), 0) AS blocked_cost
     FROM console_usage_rollup
     WHERE source = 0
       AND d_client = ANY($1::text[])
       AND NOT (hour = ANY($2::bigint[]))
     GROUP BY d_client`,
    [requested, ready.dirty],
  );
  for (const row of settled.rows) {
    const spend = Number(row.spend);
    const blockedCost = Number(row.blocked_cost);
    if (!Number.isFinite(spend) || !Number.isFinite(blockedCost) || blockedCost > 0) return null;
    if (spend !== 0) amounts.set(String(row.client_id), spend);
  }

  try {
    for (const [from, to] of ranges(ready.dirty)) {
      for (const row of await overviewRowsForHours(client, ready.source, from, to)) {
        const clientId = typeof row?.client_id === 'string' ? row.client_id : '';
        if (!clientId || !requestedSet.has(clientId)) continue;
        const point = overviewPoint(row, true);
        if (point.block !== undefined) {
          if (point.cost !== 0) return null;
          continue;
        }
        if (row.blocked) {
          if (point.cost !== 0) return null;
          continue;
        }
        amounts.set(clientId, (amounts.get(clientId) ?? 0) + point.cost);
      }
    }
  } catch (error) {
    if (error instanceof UnsupportedRollupValue) return null;
    throw error;
  }
  return amounts;
}

async function behindSavepoint<T>(client: PoolClient, read: () => Promise<T | null>): Promise<T | null> {
  try { await client.query('SAVEPOINT console_usage_rollup_read'); } catch { return null; }
  try {
    const value = await read();
    await client.query('RELEASE SAVEPOINT console_usage_rollup_read');
    return value;
  } catch {
    await client.query('ROLLBACK TO SAVEPOINT console_usage_rollup_read').catch(() => undefined);
    await client.query('RELEASE SAVEPOINT console_usage_rollup_read').catch(() => undefined);
    return null;
  }
}
/** Readers behind a savepoint: any error (for example migration 013 not yet
 * applied) yields null without aborting the caller's snapshot transaction. */
export function tryReadConsoleOverviewRollup(client: PoolClient, options: { sinceMs: number; untilMs: number; extraLiveHours?: number[] }) {
  return behindSavepoint(client, () => readConsoleOverviewRollup(client, options));
}
export function tryReadConsoleDashboardRollup(client: PoolClient, options: { userId: string; window: DashboardWindow }) {
  return behindSavepoint(client, () => readConsoleDashboardRollup(client, options));
}
export function tryReadConsoleClientSpend(client: PoolClient, clientIds: string[]) {
  return behindSavepoint(client, () => readConsoleClientSpend(client, clientIds));
}
