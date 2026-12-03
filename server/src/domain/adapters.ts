import { migrateState, SCHEMA_VERSION, type DomainRecord, type DomainState } from "./schema.js";
import { ENTITIES } from "../db/entities.js";
import { JsonStore, StoreError } from "./store.js";
import { migrateDatabase, TRANSACTION_LOCK } from "../db/migrate.js";
import { entityFor, readCollection, readAccountPage, readClientPage, readClientUsage, readHistoryWindow, readRequestLogDetail, readSessionByTokenHash, readState, writeStateDiff, appendHistoryRows, pruneRequestLogBatch, clearAuditHistory, readAccountLifecycleLogs, readMetricsSummary, readCacheMonitorSummary } from "../db/repository.js";
import { readAccountUsageAggregates } from '../db/account-usage-aggregates.js';
import type { AccountUsageAggregateOptions, AccountUsageAggregates } from '../db/account-usage-aggregates.js';
import { ACCOUNT_REPORT_CACHE_TTL_MS, SharedAccountReportCache, accountReportFresh, accountReportHash, accountReportScope } from './account-report-cache.js';
import type { AccountReportCache } from './account-report-cache.js';
import { AccountReportSnapshots, projectAccountReport } from './account-report-snapshots.js';
import type { AccountReportSnapshotStatus, AccountReportSnapshotVersion } from './account-report-snapshots.js';
import { consoleUsageRows } from './console-data.js';
import { AccountReportWorker, loadAccountReport, readAccountReportVersion } from './account-report-load.js';
import { maintainAccountUsageRollup, tryReadAccountUsageRollupReport } from '../db/account-usage-rollup.js';
import { maintainConsoleUsageRollup, tryReadConsoleClientSpend, tryReadConsoleDashboardRollup, tryReadConsoleOverviewRollup } from '../db/console-usage-rollup.js';
import type { DashboardWindow } from './console-overview-report.js';
import type { HistoryQuery, PruneRequestLogsOptions } from '../db/repository.js';
import type { DomainRow } from '../db/repository.js';
import { createDatabasePool } from "../db/pool.js";

import type { Pool, PoolClient, PoolConfig } from 'pg';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
// Retain the existing optional Redis package under the runtime workspace;
// moving this file must not change dependency resolution or add a second copy.
const ACCOUNT_REPORT_CACHE_ENTRIES = 64;
/** How long after it started an in-flight all-accounts rollup report may be joined by
 * readers of a newer revision (writes change the revision on every request log). */
const ROLLUP_REPORT_JOIN_MS = 5000;
const runtimeRequire = createRequire(new URL('../../../src/package.json', import.meta.url));
type Seed = unknown;
export interface PostgresStoreOptions { seed?: Seed; pool?: Pool | null; poolOptions?: PoolConfig; accountReportCache?: AccountReportCache | null }
export interface RedisClient {
  eval?(script: string, options: { keys: string[]; arguments: string[] }): Promise<unknown>;
  isOpen: boolean;
  isReady?: boolean;
  connect(): Promise<unknown>;
  on?(event: 'error', handler: (error: unknown) => void): unknown;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, options?: { PX: number }): Promise<unknown>;
  del(key: string): Promise<number>;
  ping(): Promise<string>;
  quit(): Promise<unknown>;
}
export interface RedisCacheOptions { client?: RedisClient | null; keyPrefix?: string; socket?: Record<string, unknown> }
interface RedisDriver { createClient(options: { url: string | undefined; socket: Record<string, unknown> }): RedisClient }
function property(value: unknown, key: string): unknown { return (value as Record<string, unknown> | null | undefined)?.[key]; }
// Do not add validation to legacy record operations: null entries historically
// throw here. Unknown preserves that fact instead of declaring raw JSON a DTO.
function recordId(value: unknown): unknown { return (value as DomainRecord).id; }
function clone<T>(value: T): T {
  return value == null ? value : structuredClone(value);
}

/**
 * Pace of the display-only account report snapshot. Each recompute aggregates the
 * whole history; when any amount needs the exact JavaScript normalizer (more
 * than six decimals, which priced token costs usually have) it runs on the main
 * thread and stalls every concurrent request (~300ms per run measured at 20k
 * usage rows). Under steady traffic the revision changes constantly, so the
 * background timer recomputes on every poll: it polled every 3s, now every 10s.
 * Without traffic a snapshot is reused for ACCOUNT_REPORT_REFRESH_MS (default
 * 30s, minimum 5s). A stale read still triggers a background recompute, so a new
 * bill shows up within seconds; the browser limits how often it re-reads
 * (use-account-report-updates.ts), which breaks the read -> recompute -> notify loop.
 */
const ACCOUNT_REPORT_REFRESH_MS = Math.max(5000, Number(process.env.ACCOUNT_REPORT_REFRESH_MS) || 30_000);

/** Append-heavy history tables that `transact` does not read unless a mutator needs them. */
const DEFERRED_HISTORY = new Set(['logs', 'usage', 'auditLogs', 'moderationLogs', 'alertDeliveries', 'onboardingEvents']);

/**
 * Stand-in for an unloaded history collection: `push` collects new rows; any
 * other access (length, find, iteration, index …) marks it as read and throws,
 * so `transact` reloads it and re-runs the mutator. `Array.isArray` stays true.
 */
function appendOnlyHistory(name: string) {
  const rows: DomainRecord[] = [];
  let read = false;
  const touch = (): never => { read = true; throw new StoreError('history_not_loaded', `${name} is loaded on demand`); };
  const proxy = new Proxy(rows, {
    get(target, key) { return key === 'push' ? (...items: DomainRecord[]) => target.push(...items) : touch(); },
    set: touch, has: touch, ownKeys: touch, deleteProperty: touch, getOwnPropertyDescriptor: touch, defineProperty: touch,
  });
  return { proxy, rows, read: () => read };
}

// Queue local writers before checkout; the SQL lock still serializes replicas.
const DATABASE_WRITES = new WeakMap<Pool, Promise<unknown>>();
async function queueDatabaseWrite<T>(pool: Pool, operation: () => Promise<T>): Promise<T> {
  const previous = DATABASE_WRITES.get(pool) || Promise.resolve();
  const task = previous.then(operation, operation);
  const settled = task.then(() => undefined, () => undefined);
  DATABASE_WRITES.set(pool, settled);
  try { return await task; }
  finally { if (DATABASE_WRITES.get(pool) === settled) DATABASE_WRITES.delete(pool); }
}

/** PostgreSQL relational repository. Domain read/modify/write transactions are
 * serialized across replicas, with immutable snapshots and changed-row writes.
 * OAuth credentials and many-to-many bindings live in dedicated tables.
 */
/** The incremental rollup, projected onto the request (all history or exactly the last
 * 30 days; optionally some accounts). Null when the rollup cannot stand in, and the
 * caller keeps the original SQL aggregate / JavaScript path. Runs in the caller's
 * snapshot transaction. */
async function readRolledUpAccountUsage(client: PoolClient, options: AccountUsageAggregateOptions,
  shared: (client: PoolClient, now: number) => Promise<AccountUsageAggregates | null> = tryReadAccountUsageRollupReport): Promise<AccountUsageAggregates | null> {
  if (options.userId != null) return null;
  if (options.since !== null && options.now - Date.parse(options.since) !== 30 * 86400000) return null;
  const report = await shared(client, options.now);
  return report ? projectAccountReport(report, options) : null;
}

export class PostgresStore {
  connectionString: string | undefined | null;
  seed: Seed;
  pool: Pool | null;
  poolOptions: PoolConfig;
  loaded: boolean;
  initPromise: Promise<this> | null;
  private historyReads = new Map<string, { revision: string; expires: number; rows: Promise<DomainRow[]> }>();
  private accountReports = new Map<string, { revision: string; expires: number; value: Promise<AccountUsageAggregates | null> }>();
  private accountReportSharedCache: SharedAccountReportCache | null;
  /** One all-accounts rollup report per namespace, shared by every account scope. The
   * report covers all accounts, so the ~20 detail requests the console prefetches join
   * one computation instead of each re-aggregating the live hours on the main thread. */
  private rollupReports = new Map<string, { revision: string; capturedAt: number; done: boolean; value: Promise<AccountUsageAggregates | null> }>();
  private accountReportWorkerWarnedAt = 0;
  private accountSnapshots: AccountReportSnapshots;
  private accountReportWorker: AccountReportWorker | null;
  constructor(connectionString: string | undefined | null, {
    seed = null,
    pool = null,
    poolOptions = {},
    accountReportCache = null,
  }: PostgresStoreOptions = {}) {
    if (!connectionString && !pool) throw new StoreError("missing_database_url", "DATABASE_URL is required for PostgreSQL persistence");
    this.connectionString = connectionString;
    this.seed = seed;
    this.pool = pool;
    this.poolOptions = poolOptions;
    this.accountReportSharedCache = accountReportCache ? new SharedAccountReportCache(accountReportCache) : null;
    // ACCOUNT_REPORT_WORKER=off keeps the recompute on the main thread. An injected pool
    // (tests, embedded databases) has no connection settings to hand to a worker.
    this.accountReportWorker = connectionString && !pool && String(process.env.ACCOUNT_REPORT_WORKER ?? '').toLowerCase() !== 'off'
      ? new AccountReportWorker({ connectionString, connectionTimeoutMillis: poolOptions.connectionTimeoutMillis ?? undefined, idleTimeoutMillis: poolOptions.idleTimeoutMillis ?? undefined })
      : null;
    this.accountSnapshots = new AccountReportSnapshots({
      readVersion: () => this.#snapshot(client => this.#accountReportVersion(client)),
      // Recompute off the main thread when this store owns its connection settings;
      // fall back to the same computation inline if the worker is unavailable.
      // A worker failure (usually its timeout on a large history) must not rerun the
      // same full-history computation inline: that blocks the event loop and every
      // request times out. The snapshot keeps its previous value and reads fall back
      // to the per-request rollup path until the next refresh succeeds.
      load: now => this.accountReportWorker
        ? this.accountReportWorker.load(now).catch(error => {
          const time = Date.now();
          if (time - this.accountReportWorkerWarnedAt > 10 * 60000) {
            this.accountReportWorkerWarnedAt = time;
            console.warn(JSON.stringify({ level: 'warn', event: 'account_report_worker_failed', message: error instanceof Error ? error.message : String(error) }));
          }
          throw error;
        })
        : this.#loadAccountReportInline(now),
    }, { cache: accountReportCache, pollIntervalMs: Math.min(10_000, ACCOUNT_REPORT_REFRESH_MS), refreshIntervalMs: ACCOUNT_REPORT_REFRESH_MS, maxAgeMs: 15 * 60000 });
    this.loaded = false;
    this.initPromise = null;
  }

  async init(): Promise<this> {
    if (this.loaded) return this;
    if (!this.initPromise) {
      this.initPromise = this.#initialize().catch((error) => {
        this.initPromise = null;
        throw error;
      });
    }
    return this.initPromise;
  }

  async #initialize(): Promise<this> {
    if (!this.pool) {
      this.pool = createDatabasePool(this.connectionString ?? undefined, this.poolOptions);
    }
    await migrateDatabase(this.pool);
    const client = await this.#connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [TRANSACTION_LOCK]);
      const initialized = await client.query("SELECT id FROM gateway_metadata WHERE singleton = true");
      if (!initialized.rowCount) {
        // Never silently discard a prior deployment's single-document data.
        const legacy = await client.query("SELECT to_regclass('backend_state') AS name");
        if (legacy.rows[0].name) {
          const rows = await client.query('SELECT 1 FROM backend_state LIMIT 1');
          if (rows.rowCount) throw new StoreError('legacy_database_requires_reset', 'Legacy backend_state data exists. Back up the database and use a new empty database for this refactored deployment.');
        }
        const raw = typeof this.seed === "function" ? await this.seed() : this.seed;
        const state = migrateState(raw && typeof raw === "object" ? raw : {});
        await writeStateDiff(client, {}, state);
      }
      await client.query("COMMIT");
      this.loaded = true;
      return this;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw this.#normalizeError(error);
    } finally { client.release(); }
  }

  #normalizeError(error: unknown) {
    if (error instanceof StoreError) return error;
    if (String(property(error, 'message') || '') === 'timeout exceeded when trying to connect') return Object.assign(new StoreError('database_pool_timeout', 'PostgreSQL connection pool is busy; retry after pending database operations complete'), { status: 503 });
    if (property(error, "code") === "42P01") return new StoreError("missing_table", property(error, "message") as string);
    if (property(error, "code") === "28P01" || property(error, "code") === "3D000") return new StoreError("database_auth", "PostgreSQL authentication or database selection failed", { cause: property(error, "message") });
    if (property(error, "code") === "ECONNREFUSED" || property(error, "code") === "ENOTFOUND") return new StoreError("database_unavailable", "PostgreSQL is unavailable", { cause: property(error, "message") });
    return error;
  }

  async #connect(): Promise<PoolClient> {
    try { return await this.pool!.connect(); }
    catch (error) { throw this.#normalizeError(error); }
  }

  async #ready(): Promise<this> {
    return this.loaded ? this : this.init();
  }

  /** Inline recompute: a short rollup maintenance step (outside the snapshot), then the load. */
  async #loadAccountReportInline(now: number) {
    await this.#ready();
    const client = await this.#connect();
    try {
      await maintainAccountUsageRollup(client, 1000).catch(() => undefined);
      await maintainConsoleUsageRollup(client, 1000).catch(() => undefined);
    } finally { client.release(); }
    return this.#snapshot(client => loadAccountReport(client, now));
  }

  /** Reuse the all-accounts rollup report of the same revision, or join one still in
   * flight that started at most ROLLUP_REPORT_JOIN_MS ago (never one captured after
   * `now`). Otherwise compute it on the caller's snapshot client. Failures are not cached. */
  async #sharedRollupReport(namespace: string, revision: string, client: PoolClient, now: number): Promise<AccountUsageAggregates | null> {
    const current = this.rollupReports.get(namespace);
    if (current && current.capturedAt <= now && (current.done
      ? current.revision === revision && now - current.capturedAt <= ACCOUNT_REPORT_CACHE_TTL_MS
      : now - current.capturedAt <= ROLLUP_REPORT_JOIN_MS)) {
      const report = await current.value.catch(() => undefined);
      if (report !== undefined) return report;
    }
    const entry = { revision, capturedAt: now, done: false, value: tryReadAccountUsageRollupReport(client, now) };
    this.rollupReports.set(namespace, entry);
    try { const report = await entry.value; entry.done = true; return report; }
    catch (error) { if (this.rollupReports.get(namespace) === entry) this.rollupReports.delete(namespace); throw error; }
  }

  async #snapshot<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    await this.#ready();
    const client = await this.#connect();
    try {
      // Multi-table reads must see one committed version, not a mixture while a
      // worker is updating OAuth credentials, grants, balances or usage rows.
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const result = await operation(client);
      await client.query("COMMIT");
      return clone(result);
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw this.#normalizeError(error);
    } finally { client.release(); }
  }

  async #write<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    await this.#ready();
    return queueDatabaseWrite(this.pool!, async () => {
      const client = await this.#connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [TRANSACTION_LOCK]);
        const result = await operation(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw this.#normalizeError(error);
      } finally { client.release(); }
    });
  }

  async read() { return this.#snapshot(client => readState(client)); }

  async readCollections(names: string[]) { return this.#snapshot(client => readState(client, names)); }

  async sessionByTokenHash(hash: string) { return this.#snapshot(client => readSessionByTokenHash(client, hash)); }

  async touchSession(id: string, at: string): Promise<void> {
    await this.#ready();
    return queueDatabaseWrite(this.pool!, async () => {
      const client = await this.#connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock($1)', [TRANSACTION_LOCK]);
        const result = await client.query("UPDATE sessions SET extras = jsonb_set(extras, '{last_seen_at}', to_jsonb($2::text)) WHERE id = $1", [id, at]);
        if (!result.rowCount) throw new StoreError('not_found', `Record not found: ${id}`);
        await client.query('UPDATE gateway_metadata SET updated_at = now() WHERE singleton = true');
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw this.#normalizeError(error);
      } finally { client.release(); }
    });
  }

  async transact<T>(mutator: (state: DomainState) => T | Promise<T>): Promise<T> {
    const result = await this.#write(async client => {
      // History collections are not read up front: almost every mutator only
      // appends to them, and reading them made every small write cost O(total
      // history) under the global write lock. They start as append-only
      // placeholders; a mutator that reads one is re-run once with it loaded.
      const deferred = new Set(DEFERRED_HISTORY);
      const loaded = migrateState(await readState(client, Object.keys(ENTITIES).filter(name => !deferred.has(name))));
      for (;;) {
        const working = clone(loaded);
        const placeholders = new Map([...deferred].map(name => [name, appendOnlyHistory(name)] as const));
        for (const [name, placeholder] of placeholders) working[name] = placeholder.proxy;
        let result: T | undefined, failure: unknown, failed = false;
        try { result = await mutator(working); } catch (error) { failure = error; failed = true; }
        // Replacing a placeholder (e.g. `state.logs = []`) also needs the real collection to diff against.
        const read = [...placeholders].filter(([name, placeholder]) => placeholder.read() || working[name] !== placeholder.proxy).map(([name]) => name);
        if (read.length) {
          for (const name of read) {
            deferred.delete(name);
            loaded[name] = (await readState(client, [name]))[name];
          }
          continue;
        }
        if (failed) throw failure;
        const appended = [...placeholders].map(([name, placeholder]) => [name, placeholder.rows] as const);
        for (const [name] of appended) working[name] = [];
        await writeStateDiff(client, loaded, migrateState(working));
        for (const [name, rows] of appended) await appendHistoryRows(client, name, rows.map(row => clone(row) as DomainRow), loaded);
        return result as T;
      }
    });
    return clone(result);
  }

  async pruneRequestLogs(options: PruneRequestLogsOptions): Promise<{ deleted: number; hasMore: boolean }> {
    const result = await this.#write(client => pruneRequestLogBatch(client, options));
    if (result.deleted) this.historyReads.delete('logs');
    return result;
  }

  async clearAuditLogs(makeRecord: (deleted: number) => DomainRow): Promise<number> {
    return this.#write(client => clearAuditHistory(client, makeRecord));
  }

  async collection(name: string) {
    return this.#snapshot(async client => {
      if (name !== 'logs' && name !== 'usage') return readCollection(client, name);
      const table = entityFor(name).table;
      const result = await client.query('SELECT revision::text FROM history_read_revisions WHERE table_name = $1', [table]);
      const revision = result.rows[0]?.revision as string | undefined;
      if (revision === undefined) return readCollection(client, name);
      const existing = this.historyReads.get(name);
      if (existing?.revision === revision && existing.expires > Date.now()) return existing.rows;
      const entry = { revision, expires: Date.now() + 30_000, rows: readCollection(client, name) };
      this.historyReads.set(name, entry);
      try {
        const rows = await entry.rows;
        if (Buffer.byteLength(JSON.stringify(rows)) > 32 * 1024 * 1024 && this.historyReads.get(name) === entry) this.historyReads.delete(name);
        return rows;
      } catch (error) {
        if (this.historyReads.get(name) === entry) this.historyReads.delete(name);
        throw error;
      }
    });
  }

  async clientPage(options: { ownerId: string | null; includeDeleted: boolean; page: number; limit: number }) {
    return this.#snapshot(client => readClientPage(client, options));
  }

  consoleReadVersion() {
    return this.#snapshot(async client => {
      const result = await client.query(`SELECT m.id::text AS dataset_id, c.revision::text AS configuration,
        (SELECT string_agg(table_name || ':' || revision::text, ',' ORDER BY table_name) FROM history_read_revisions) AS history,
        current_database() AS database_name, current_schemas(false) AS schemas,
        inet_server_addr()::text AS address, inet_server_port() AS port
        FROM gateway_metadata m CROSS JOIN console_read_revision c WHERE m.singleton AND c.singleton`);
      const row = result.rows[0];
      if (!row) throw new Error('Console read revision is unavailable');
      return { namespace: accountReportHash([row.dataset_id, row.database_name, row.schemas, row.address, row.port]),
        configuration: String(row.configuration), history: String(row.history) };
    });
  }

  async accountDirectory() {
    return this.#snapshot(client => readCollection(client, 'oauthAccounts', null, false));
  }

  async accountPage(orderedIds: string[], offset: number, limit: number) {
    return this.#snapshot(client => readAccountPage(client, orderedIds, offset, limit));
  }

  #accountReportVersion(client: PoolClient): Promise<AccountReportSnapshotVersion> { return readAccountReportVersion(client); }

  accountUsageSnapshot(options: AccountUsageAggregateOptions) {
    const status = this.accountSnapshots.status();
    return status.running || status.capturedAt !== null ? this.accountSnapshots.latest(options) : Promise.resolve(null);
  }
  startAccountReportSnapshots(): void { this.accountSnapshots.start(); }
  async stopAccountReportSnapshots(): Promise<void> { await this.accountSnapshots.stop(); }
  refreshAccountReportSnapshots(force = false): Promise<void> { return this.accountSnapshots.refresh(force); }
  accountReportSnapshotStatus(): AccountReportSnapshotStatus { return this.accountSnapshots.status(); }
  subscribeAccountReportSnapshots(listener: (status: AccountReportSnapshotStatus) => void): () => void { return this.accountSnapshots.subscribe(listener); }

  async accountUsageAggregates(options: AccountUsageAggregateOptions): Promise<AccountUsageAggregates | null> {
    const scope = accountReportScope(options);
    if (scope === null) return null;
    return this.#snapshot(async client => {
      const { revision, namespace } = await this.#accountReportVersion(client);
      const time = Date.now();
      const key = `${namespace}:${scope}`;
      const cached = this.accountReports.get(key);
      if (cached && cached.revision === revision && cached.expires > time) {
        const pending = cached.expires === Number.POSITIVE_INFINITY;
        const report = await cached.value;
        if (report === null || pending && report.capturedAt <= options.now || accountReportFresh(report, options.now)) return report;
      }
      // The console prefetches ~20 account details, each its own scope. A bound
      // of 8 with clear() thrashed: every detail missed and lost single-flight.
      // Evict oldest-first instead, keeping in-flight entries where possible.
      this.accountReports.delete(key);
      while (this.accountReports.size >= ACCOUNT_REPORT_CACHE_ENTRIES) {
        const victim = [...this.accountReports].find(([, entry]) => entry.expires !== Number.POSITIVE_INFINITY)?.[0]
          ?? this.accountReports.keys().next().value;
        if (victim === undefined) break;
        this.accountReports.delete(victim);
      }
      const identity = { namespace, scope, revision };
      const value = async () => {
        const shared = await this.accountReportSharedCache?.read(identity, options.now);
        if (shared) return shared;
        const report = await readRolledUpAccountUsage(client, options, (rollupClient, now) => this.#sharedRollupReport(namespace, revision, rollupClient, now))
          ?? await readAccountUsageAggregates(client, options);
        if (report) await this.accountReportSharedCache?.write(identity, report);
        return report;
      };
      const entry = { revision, expires: Number.POSITIVE_INFINITY, value: value() };
      this.accountReports.set(key, entry);
      try { const report = await entry.value; entry.expires = (report?.capturedAt ?? options.now) + ACCOUNT_REPORT_CACHE_TTL_MS; return report; }
      catch (error) { if (this.accountReports.get(key) === entry) this.accountReports.delete(key); throw error; }
    });
  }

  async requestLogDetail(id: string) { return this.#snapshot(client => readRequestLogDetail(client, id)); }

  async clientUsage(ids: string[]) { return this.#snapshot(client => readClientUsage(client, ids)); }

  async historyWindow(name: 'logs' | 'usage', query: HistoryQuery = {}) {
    return this.#snapshot(client => readHistoryWindow(client, name, query));
  }

  /** Admin overview points from console_usage_rollup (migration 013), or null to use the row path. */
  async consoleOverviewRollup(options: { sinceMs: number; untilMs: number; extraLiveHours?: number[] }) {
    return this.#snapshot(client => tryReadConsoleOverviewRollup(client, options));
  }

  /** User dashboard points from console_usage_rollup, or null to use the row path. */
  async consoleDashboardRollup(options: { userId: string; window: DashboardWindow }) {
    return this.#snapshot(client => tryReadConsoleDashboardRollup(client, options));
  }

  /** All-time per-client spend from console_usage_rollup (migration 013), or null to fall back. */
  async consoleClientSpend(ids: string[]) {
    return this.#snapshot(client => tryReadConsoleClientSpend(client, ids));
  }

  /** Aggregated request_logs summary for /admin/account-lifecycle, or null to fall back. */
  async accountLifecycleLogs(fromIso: string, toIso: string) {
    return this.#snapshot(client => readAccountLifecycleLogs(client, fromIso, toIso));
  }

  /** Single-query PostgreSQL aggregation for /admin/metrics, or null to fall back. */
  async metricsSummary(fromIso: string, toIso: string) {
    return this.#snapshot(client => readMetricsSummary(client, fromIso, toIso));
  }

  /** Single-query PostgreSQL aggregation for /admin/system-monitor/cache, or null to fall back. */
  async cacheMonitorSummary(sinceIso: string, untilIso: string) {
    return this.#snapshot(client => readCacheMonitorSummary(client, sinceIso, untilIso));
  }

  async find(name: string, predicate: (row: DomainRecord) => boolean = () => true) {
    return (await this.collection(name)).filter(predicate);
  }

  async get(name: string, id: string) {
    return this.#snapshot(async client => (await readCollection(client, name, id))[0] || null);
  }

  async insert<T extends DomainRecord>(name: string, record: T): Promise<T> {
    if (DEFERRED_HISTORY.has(name)) {
      // Same checks as below, without loading the history to look for a duplicate id.
      if (!record?.id) throw new StoreError("invalid_record", "A record id is required");
      await this.#write(async client => {
        const metadata = await client.query('SELECT schema_version, created_at FROM gateway_metadata WHERE singleton = true');
        try { await appendHistoryRows(client, name, [clone(record) as unknown as DomainRow], metadata.rows[0] ?? { schema_version: SCHEMA_VERSION }); }
        catch (error) {
          if ((error as { code?: string })?.code === 'duplicate_id') throw new StoreError("duplicate_id", `Record already exists: ${record.id}`);
          throw error;
        }
      });
      return clone(record);
    }
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      if (!record?.id) throw new StoreError("invalid_record", "A record id is required");
      if (state[name].some((item) => recordId(item) === record.id)) throw new StoreError("duplicate_id", `Record already exists: ${record.id}`);
      state[name].push(clone(record));
      return clone(record);
    });
  }

  async update(name: string, id: unknown, updater: DomainRecord | ((row: unknown) => unknown)) {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => recordId(item) === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const before = state[name][index];
      const next = typeof updater === "function" ? updater(clone(before)) : { ...(before as object), ...updater };
      if (!next || typeof next !== "object") throw new StoreError("invalid_record", "Updater must return a record");
      state[name][index] = clone(next);
      return clone(next);
    });
  }

  async remove(name: string, id: unknown): Promise<unknown> {
    return this.transact((state) => {
      if (!Array.isArray(state[name])) throw new StoreError("unknown_collection", `Unknown collection: ${name}`);
      const index = state[name].findIndex((item) => recordId(item) === id);
      if (index < 0) throw new StoreError("not_found", `Record not found: ${id}`);
      const [removed] = state[name].splice(index, 1);
      return clone(removed);
    });
  }

  async close() {
    await this.stopAccountReportSnapshots();
    await this.accountReportWorker?.close();
    this.historyReads.clear();
    this.accountReports.clear();
    this.rollupReports.clear();
    if (this.pool && !this.pool.ending && typeof this.pool.end === "function") await this.pool.end();
    this.loaded = false;
  }
}

/** A tiny optional Redis cache seam. It is deliberately not required by domain logic. */
export class RedisCache {
  url: string | undefined;
  client: RedisClient | null;
  keyPrefix: string;
  socket: Record<string, unknown>;
  ready: boolean;
  constructor(url: string | undefined, { client = null, keyPrefix = "claude-console:", socket = {} }: RedisCacheOptions = {}) {
    if (!url && !client) throw new StoreError("missing_redis_url", "REDIS_URL is required for Redis caching");
    this.url = url;
    this.client = client;
    this.keyPrefix = keyPrefix;
    this.socket = socket;
    this.ready = false;
  }

  async init() {
    if (this.ready) return this;
    if (!this.client) {
      let redis;
      try { redis = await import(pathToFileURL(runtimeRequire.resolve("redis")).href) as RedisDriver; } catch (error) {
        throw new StoreError("missing_dependency", "Redis caching requires the optional 'redis' package; install dependencies before enabling REDIS_URL", { cause: property(error, "message") });
      }
      this.client = redis.createClient({ url: this.url, socket: this.socket });
      this.client.on?.("error", () => undefined);
    }
    if (!this.client.isOpen) await this.client.connect();
    this.ready = true;
    return this;
  }

  #key(key: unknown) { return `${this.keyPrefix}${String(key)}`; }

  async get(key: unknown): Promise<unknown> {
    await this.init();
    const value = await this.client!.get(this.#key(key));
    if (value == null) return null;
    try { return JSON.parse(value); } catch { return value; }
  }

  async set<T>(key: unknown, value: T, ttlMs = 0): Promise<T> {
    await this.init();
    const encoded = typeof value === "string" ? value : JSON.stringify(value);
    const options = ttlMs > 0 ? { PX: Math.max(1, Math.floor(ttlMs)) } : undefined;
    await this.client!.set(this.#key(key), encoded, options);
    return value;
  }

  async setIfNewer(key: string, value: unknown, ttlMs: number, capturedAt: number): Promise<unknown> {
    await this.init();
    if (!this.client?.eval || this.client.isReady === false) throw new Error('Redis snapshot writer is unavailable');
    // A slow prior producer cannot replace a more recent completed snapshot.
    return this.client.eval(`local old=redis.call('GET',KEYS[1]); if old then local ok,v=pcall(cjson.decode,old);
      if ok and type(v)=='table' and type(v.report)=='table' and type(v.report.capturedAt)=='number'
        and v.report.capturedAt>tonumber(ARGV[1]) then return 0 end end;
      redis.call('SET',KEYS[1],ARGV[2],'PX',ARGV[3]); return 1`, {
      keys: [this.#key(key)], arguments: [String(capturedAt), JSON.stringify(value), String(Math.max(1, Math.floor(ttlMs)))],
    });
  }

  async del(key: unknown) {
    await this.init();
    return this.client!.del(this.#key(key));
  }

  async incrementWindow(key: string, windowMs: number): Promise<{ count: number; ttlMs: number }> {
    await this.init();
    if (!this.client?.eval) throw new Error('Redis atomic counter is unavailable');
    if (this.client.isReady === false) throw new Error('Redis atomic counter is offline');
    const value = await this.client.eval('local n=redis.call("INCR",KEYS[1]); local ttl=redis.call("PTTL",KEYS[1]); if ttl<0 then redis.call("PEXPIRE",KEYS[1],ARGV[1]); ttl=tonumber(ARGV[1]); end; return {n,ttl}', { keys: [this.#key(key)], arguments: [String(windowMs)] });
    if (!Array.isArray(value) || !Number.isSafeInteger(Number(value[0])) || Number(value[0]) < 1 || !Number.isFinite(Number(value[1])) || Number(value[1]) < 0) throw new Error('Invalid Redis admission counter');
    return { count: Number(value[0]), ttlMs: Number(value[1]) };
  }

  async ping() {
    await this.init();
    return this.client!.ping();
  }

  async close() {
    if (this.client?.isOpen) await this.client.quit();
    this.ready = false;
  }
}

export class NullCache {
  async init() { return this; }
  async get() { return null; }
  async set<T>(_key: unknown, value: T): Promise<T> { return value; }
  async del() { return 0; }
  async ping() { return "PONG"; }
  async close() {}
}

export function createConfiguredStore({ dataFile, seed = null, env = process.env, cache = null }: { dataFile?: string; seed?: Seed; env?: NodeJS.ProcessEnv; cache?: AccountReportCache | null } = {}) {
  // File persistence is retained only for isolated development/regression tests.
  // Production always requires the relational PostgreSQL repository.
  const backend = String(env.STORAGE_BACKEND || env.PERSISTENCE_BACKEND || (env.DATABASE_URL ? "postgres" : "json")).toLowerCase();
  if (["postgres", "postgresql", "pg"].includes(backend)) {
    return new PostgresStore(env.DATABASE_URL || env.POSTGRES_URL, {
      seed,
      accountReportCache: cache,
      poolOptions: {
        max: Number(env.POSTGRES_POOL_MAX || 30),
        idleTimeoutMillis: Number(env.POSTGRES_IDLE_TIMEOUT_MS || 30_000),
        connectionTimeoutMillis: Number(env.POSTGRES_CONNECT_TIMEOUT_MS || 5_000),
      },
    });
  }
  if (env.NODE_ENV === "production") throw new StoreError("database_required", "Production requires PostgreSQL persistence and DATABASE_URL");
  return new JsonStore(dataFile!, { seed });
}

export function createConfiguredCache({ env = process.env }: { env?: NodeJS.ProcessEnv } = {}) {
  if (!env.REDIS_URL) return new NullCache();
  return new RedisCache(env.REDIS_URL, {
    keyPrefix: env.REDIS_KEY_PREFIX || "claude-console:",
  });
}
