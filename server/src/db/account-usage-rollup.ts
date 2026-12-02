// Incremental hourly rollup for the account-pool report (migration 012).
//
// The full-history report (aggregateNormalizedAccountReports over consoleUsageRows)
// re-reads every request log on every revision bump. This module stores the same
// per-row sums, grouped by UTC hour and bucket, produced by the very same
// JavaScript normalizer and identity dedup. A report then reads:
//   - settled hours from account_usage_rollup with one GROUP BY, and
//   - "live" hours (dirty hours not yet recomputed, plus the hours that straddle
//     a window boundary) from the source tables through the original path.
// Statement triggers record dirty hours in the same transaction as the source
// write, so a reader's snapshot either sees the dirty mark (and reads the hour
// live) or sees the recomputed rollup; never a stale mixture.
//
// Any doubt returns null and the caller keeps the original full-history path.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PoolClient } from 'pg';
import type { UsageSummary } from '../domain/console-data-contracts.js';
import type { ConsoleRecord } from '../domain/console-data-contracts.js';
import { consoleClientMultipliers, consoleUsageRows, usageSummary } from '../domain/console-data.js';
import { aggregateNormalizedAccountReports } from '../domain/account-report-snapshots.js';
import { emptyAccountUsageAggregate } from './account-usage-aggregates.js';
import type { AccountUsageAggregate, AccountUsageAggregates } from './account-usage-aggregates.js';
import { readCollection, readHistoryWindow } from './repository.js';

const ROLLUP_VERSION = 'account-usage-rollup:v2';
const H = 3600000;
const LOCK_KEY = 0x0acc_0b0b;
const REBUILD_CHUNK_HOURS = 168;
const MAINTAIN_BUDGET_MS = 10_000;
const DIRTY_BATCH = 5000;
const MAX_LIVE_DIRTY_HOURS = 2000;
const summaryKeys = ['requests', 'tokens', 'input_tokens', 'output_tokens', 'cache_read', 'cache_write', 'cost', 'official_cost', 'weighted_multiplier', 'opus', 'fable'] as const;
const windows = ['all', 'today', 'fiveHour', 'sevenDay', 'thirtyDay', 'recent24h', 'recent60s', 'calendar7', 'calendar30'] as const;
const number = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;
const LEGACY_PREDICATE = `created_at IS NULL OR NOT isfinite(created_at) OR extras ? 'created_at' OR extras ? 'createdAt'`;

// ---------------------------------------------------------------- fingerprint

let codeHash: string | null = null;
/** Hash of the compiled normalizer, pricing and repository code. A deploy that
 * changes any of it invalidates the rollup, which is then rebuilt. */
function compiledCodeHash(): string {
  if (codeHash) return codeHash;
  const root = fileURLToPath(new URL('../', import.meta.url));
  const hash = createHash('sha256');
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.js')) hash.update(path.slice(root.length)).update('\0').update(readFileSync(path)).update('\0');
    }
  };
  walk(join(root, 'domain'));
  walk(join(root, 'db'));
  codeHash = hash.digest('hex');
  return codeHash;
}

function fingerprintFor(clients: unknown, groups: unknown): string {
  // consoleLog treats a missing client multiplier exactly like 1.
  const multipliers = [...consoleClientMultipliers(clients, groups)]
    .filter(([, value]) => value !== 1).map(([id, value]) => `${String(id)}=${value}`).sort();
  return createHash('sha256').update(JSON.stringify([ROLLUP_VERSION, compiledCodeHash(), multipliers])).digest('hex');
}

// ---------------------------------------------------------------- shared reads

interface Source { clients: ConsoleRecord[]; groups: ConsoleRecord[] }
async function readSource(client: PoolClient): Promise<Source> {
  const clients: ConsoleRecord[] = await readCollection(client, 'clients').catch(() => []);
  const groups: ConsoleRecord[] = await readCollection(client, 'groups').catch(() => []);
  return { clients, groups };
}

/** Normalized, deduplicated rows whose UTC hour lies in [from, to]. */
async function rowsForHours(client: PoolClient, source: Source, from: number, to: number): Promise<ConsoleRecord[]> {
  const rows = await consoleUsageRows({
    collection: async name => name === 'clients' ? source.clients : name === 'groups' ? source.groups : readCollection(client, name),
    historyWindow: (name, options = {}) => readHistoryWindow(client, name, options),
  }, { since: new Date(from * H).toISOString(), until: new Date((to + 1) * H).toISOString() });
  return rows.filter(row => { const hour = Math.floor(Date.parse(String(row.created_at)) / H); return hour >= from && hour <= to; });
}

function ranges(hours: number[]): Array<[number, number]> {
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

// ---------------------------------------------------------------- maintainer

interface RollupRecord {
  hour: number; bucket_kind: number; bucket_id: string;
  requests: number; tokens: number; input_tokens: number; output_tokens: number; cache_read: number; cache_write: number;
  cost: number; official_cost: number; weighted_multiplier: number; opus: number; fable: number; cache_credit_loss: number;
  row_count: number; usage_rows: number; ok_count: number; limited_count: number; explicit_official_cost: number;
}

function rollupRecords(rows: ConsoleRecord[]): RollupRecord[] {
  const groups = new Map<string, { hour: number; kind: number; id: string; rows: ConsoleRecord[] }>();
  for (const row of rows) {
    const hour = Math.floor(Date.parse(String(row.created_at)) / H);
    const account = row.account_id || row.oauth_account_id;
    const kind = account ? 0 : 1, id = String(account || row.user_id || '');
    const key = `${hour}\u0000${kind}\u0000${id}`;
    let group = groups.get(key);
    if (!group) groups.set(key, group = { hour, kind, id, rows: [] });
    group.rows.push(row);
  }
  return [...groups.values()].map(({ hour, kind, id, rows: selected }) => {
    const summary = usageSummary(selected);
    return { hour, bucket_kind: kind, bucket_id: id, ...summary,
      cache_credit_loss: selected.reduce((sum, row) => sum + number(row.cache_credit_loss), 0),
      row_count: selected.length,
      usage_rows: selected.filter(row => Boolean(number(row.cost) || number(row.request_count ?? 1))).length,
      ok_count: selected.filter(row => number(row.status_code) >= 200 && number(row.status_code) < 400).length,
      limited_count: selected.filter(row => row.status_code === 429).length,
      // Explicit cost_official only: usageSummary's official_cost falls back to spend
      // for legacy rows, the account detail's cost_official_* windows must not.
      explicit_official_cost: selected.reduce((sum, row) => sum + number(row.cost_official), 0) };
  });
}

async function writeHours(client: PoolClient, hours: number[], records: RollupRecord[]): Promise<void> {
  if (records.some(record => [...summaryKeys, 'cache_credit_loss', 'explicit_official_cost'].some(key => !Number.isFinite(record[key as keyof RollupRecord] as number)))) {
    throw new Error('Account usage rollup produced a non-finite sum');
  }
  await client.query('DELETE FROM account_usage_rollup WHERE hour = ANY($1::bigint[])', [hours]);
  if (!records.length) return;
  await client.query(`INSERT INTO account_usage_rollup SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(
    hour bigint, bucket_kind smallint, bucket_id text, requests float8, tokens float8, input_tokens float8, output_tokens float8,
    cache_read float8, cache_write float8, cost float8, official_cost float8, weighted_multiplier float8, opus float8, fable float8,
    cache_credit_loss float8, row_count bigint, usage_rows bigint, ok_count bigint, limited_count bigint, explicit_official_cost float8)`,
  [JSON.stringify(records)]);
}

async function recompute(client: PoolClient, source: Source, hours: number[]): Promise<void> {
  if (!hours.length) return;
  const rows: ConsoleRecord[] = [];
  for (const [from, to] of ranges(hours)) rows.push(...await rowsForHours(client, source, from, to));
  await writeHours(client, [...new Set(hours)], rollupRecords(rows));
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

/** One bounded maintenance step. Runs its own READ COMMITTED transactions, so it
 * must not be called inside the caller's snapshot transaction. Safe to call
 * concurrently from several processes (advisory lock, skip when busy). */
export async function maintainAccountUsageRollup(client: PoolClient, budgetMs = MAINTAIN_BUDGET_MS): Promise<void> {
  const started = Date.now();
  for (;;) {
    let more = false;
    await client.query('BEGIN');
    try {
      const locked = await client.query('SELECT pg_try_advisory_xact_lock($1) AS ok', [LOCK_KEY]);
      if (locked.rows[0]?.ok !== true) { await client.query('ROLLBACK'); return; }
      const state = (await client.query('SELECT fingerprint, status, cursor_hour FROM account_usage_rollup_state WHERE singleton')).rows[0];
      if (!state) { await client.query('ROLLBACK'); return; }
      if (await hasLegacyRows(client)) {
        if (state.fingerprint !== '') await client.query(`UPDATE account_usage_rollup_state SET fingerprint = '', status = 'building'`);
        await client.query('COMMIT');
        return;
      }
      const source = await readSource(client);
      const fingerprint = fingerprintFor(source.clients, source.groups);
      if (state.fingerprint !== fingerprint) {
        await client.query('DELETE FROM account_usage_rollup');
        await client.query('DELETE FROM account_usage_rollup_dirty');
        const { min } = await sourceHourBounds(client);
        await client.query(`UPDATE account_usage_rollup_state SET fingerprint = $1, status = 'building', cursor_hour = $2`, [fingerprint, min]);
        more = true;
      } else if (state.status !== 'ready') {
        const { max } = await sourceHourBounds(client);
        const cursor = state.cursor_hour == null ? null : Number(state.cursor_hour);
        if (cursor === null || max === null || cursor > max) {
          await client.query(`UPDATE account_usage_rollup_state SET status = 'ready'`);
          more = true;
        } else {
          const hours = Array.from({ length: REBUILD_CHUNK_HOURS }, (_, index) => cursor + index);
          const rows = await rowsForHours(client, source, cursor, cursor + REBUILD_CHUNK_HOURS - 1);
          await writeHours(client, hours, rollupRecords(rows));
          await client.query('UPDATE account_usage_rollup_state SET cursor_hour = $1', [cursor + REBUILD_CHUNK_HOURS]);
          more = true;
        }
      } else {
        const dirty = await client.query(`DELETE FROM account_usage_rollup_dirty WHERE id IN (
          SELECT id FROM account_usage_rollup_dirty ORDER BY id LIMIT ${DIRTY_BATCH}) RETURNING hour`);
        const hours = [...new Set(dirty.rows.map(row => Number(row.hour)))];
        await recompute(client, source, hours);
        more = dirty.rows.length === DIRTY_BATCH;
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    }
    if (!more || Date.now() - started >= budgetMs) return;
  }
}

// ---------------------------------------------------------------- reader

function addSummary(target: UsageSummary, source: UsageSummary) { for (const key of summaryKeys) target[key] += source[key]; }
function addAggregate(target: AccountUsageAggregate, source: AccountUsageAggregate) {
  target.rowCount += source.rowCount; target.thirtyDayRowCount += source.thirtyDayRowCount; target.recent60sCount += source.recent60sCount;
  target.hasUsage ||= source.hasUsage; target.hasThirtyDayUsage ||= source.hasThirtyDayUsage;
  target.ok24h += source.ok24h; target.limited24h += source.limited24h;
  for (const window of windows) { addSummary(target[window], source[window]); target.cacheCreditLoss[window] += source.cacheCreditLoss[window];
    target.explicitOfficialCost[window] += source.explicitOfficialCost[window]; }
}

/** The all-history report from the rollup, inside the caller's snapshot
 * transaction. Returns null whenever the rollup cannot stand in exactly. */
export async function readAccountUsageRollupReport(client: PoolClient, now: number): Promise<AccountUsageAggregates | null> {
  if (!Number.isFinite(now) || !Number.isFinite(new Date(now).getTime())) return null;
  const state = (await client.query('SELECT fingerprint, status FROM account_usage_rollup_state WHERE singleton')).rows[0];
  if (!state || state.status !== 'ready' || !state.fingerprint) return null;
  const source = await readSource(client);
  if (state.fingerprint !== fingerprintFor(source.clients, source.groups)) return null;
  if (await hasLegacyRows(client)) return null;
  const dirty = await client.query(`SELECT DISTINCT hour FROM account_usage_rollup_dirty LIMIT ${MAX_LIVE_DIRTY_HOURS + 1}`);
  if (dirty.rows.length > MAX_LIVE_DIRTY_HOURS) return null;

  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  const starts = [Number.NEGATIVE_INFINITY, midnight.getTime(), now - 5 * H, now - 7 * 86400000,
    now - 30 * 86400000, now - 86400000, now - 60000, midnight.getTime() - 6 * 86400000, midnight.getTime() - 29 * 86400000];
  const live = new Set<number>(dirty.rows.map(row => Number(row.hour)));
  // First hour that lies entirely inside each window; the straddling hour is read live.
  const firstHour = windows.map((window, index) => {
    if (index === 0) return null;
    const start = starts[index]!;
    if (window === 'recent60s') { live.add(Math.floor(start / H)); return Math.floor(start / H) + 1; }
    if (start % H !== 0) live.add(Math.floor(start / H));
    return Math.ceil(start / H);
  });
  const liveHours = [...live];

  // Live part: the exact original computation over the live hours only.
  const liveRows: ConsoleRecord[] = [];
  for (const [from, to] of ranges(liveHours)) liveRows.push(...await rowsForHours(client, source, from, to));
  const livePart = aggregateNormalizedAccountReports(liveRows, now);
  if (!livePart) return null;

  // Settled part: one GROUP BY over the stored hourly sums.
  const parameters: unknown[] = [liveHours];
  const marker = (hour: number) => { parameters.push(hour); return `$${parameters.length}::bigint`; };
  const columns: string[] = [];
  windows.forEach((window, index) => {
    const hour = firstHour[index];
    const filter = hour == null ? '' : ` FILTER (WHERE hour >= ${marker(hour)})`;
    for (const key of [...summaryKeys, 'cache_credit_loss', 'explicit_official_cost']) columns.push(`COALESCE(sum(${key})${filter}, 0) AS "${window}_${key}"`);
    if (window === 'thirtyDay') columns.push(`COALESCE(sum(row_count)${filter}, 0) AS thirty_rows`, `COALESCE(sum(usage_rows)${filter}, 0) AS thirty_usage`);
    if (window === 'recent60s') columns.push(`COALESCE(sum(row_count)${filter}, 0) AS recent_rows`);
    if (window === 'recent24h') columns.push(`COALESCE(sum(ok_count)${filter}, 0) AS ok`, `COALESCE(sum(limited_count)${filter}, 0) AS limited`);
  });
  const grouped = await client.query(`SELECT bucket_kind, bucket_id, sum(row_count) AS rows, sum(usage_rows) AS usage, ${columns.join(', ')}
    FROM account_usage_rollup WHERE NOT (hour = ANY($1::bigint[])) GROUP BY bucket_kind, bucket_id`, parameters);

  const report: AccountUsageAggregates = { capturedAt: now, accounts: {}, unassigned: emptyAccountUsageAggregate(), unassignedByUser: {} };
  for (const row of grouped.rows) {
    const aggregate = emptyAccountUsageAggregate();
    aggregate.rowCount = Number(row.rows); aggregate.hasUsage = Number(row.usage) > 0;
    aggregate.thirtyDayRowCount = Number(row.thirty_rows); aggregate.hasThirtyDayUsage = Number(row.thirty_usage) > 0;
    aggregate.recent60sCount = Number(row.recent_rows); aggregate.ok24h = Number(row.ok); aggregate.limited24h = Number(row.limited);
    for (const window of windows) {
      for (const key of summaryKeys) aggregate[window][key] = Number(row[`${window}_${key}`]);
      aggregate.cacheCreditLoss[window] = Number(row[`${window}_cache_credit_loss`]);
      aggregate.explicitOfficialCost[window] = Number(row[`${window}_explicit_official_cost`]);
    }
    const target = Number(row.bucket_kind) === 0 ? report.accounts : report.unassignedByUser;
    target[String(row.bucket_id)] = aggregate;
  }
  for (const [id, aggregate] of Object.entries(livePart.accounts)) addAggregate(report.accounts[id] ??= emptyAccountUsageAggregate(), aggregate);
  for (const [id, aggregate] of Object.entries(livePart.unassignedByUser)) addAggregate(report.unassignedByUser[id] ??= emptyAccountUsageAggregate(), aggregate);
  // Drop buckets that only exist as empty settled rows (never produced: every stored row has row_count > 0).
  for (const aggregate of Object.values(report.unassignedByUser)) addAggregate(report.unassigned, aggregate);
  return report;
}

/** readAccountUsageRollupReport behind a savepoint: any error (for example the
 * rollup tables missing on a database that has not run migration 012) yields null
 * without aborting the caller's snapshot transaction, so its fallback still runs. */
export async function tryReadAccountUsageRollupReport(client: PoolClient, now: number): Promise<AccountUsageAggregates | null> {
  try { await client.query('SAVEPOINT account_usage_rollup_read'); } catch { return null; }
  try {
    const report = await readAccountUsageRollupReport(client, now);
    await client.query('RELEASE SAVEPOINT account_usage_rollup_read');
    return report;
  } catch {
    await client.query('ROLLBACK TO SAVEPOINT account_usage_rollup_read').catch(() => undefined);
    await client.query('RELEASE SAVEPOINT account_usage_rollup_read').catch(() => undefined);
    return null;
  }
}
