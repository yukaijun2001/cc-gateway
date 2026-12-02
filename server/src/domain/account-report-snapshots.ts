import { emptyAccountUsageAggregate } from '../db/account-usage-aggregates.js';
import type { AccountUsageAggregate, AccountUsageAggregateOptions, AccountUsageAggregates } from '../db/account-usage-aggregates.js';
import { accountReportHash, accountReportScope, validateAccountUsageReport } from './account-report-cache.js';
import type { AccountReportCache } from './account-report-cache.js';
import { usageSummary } from './console-data.js';
import type { ConsoleRecord } from './console-data-contracts.js';

export interface AccountReportSnapshotVersion { namespace: string; revision: string }
export interface AccountReportSnapshotSource {
  readVersion(): Promise<AccountReportSnapshotVersion>;
  /** The identity, revision and all-history report must share one database snapshot. */
  load(now: number): Promise<AccountReportSnapshotVersion & { report: AccountUsageAggregates | null }>;
}
export interface AccountReportSnapshotStatus {
  version: string | null; capturedAt: number | null; running: boolean; refreshing: boolean; lastError?: string;
}
export interface AccountReportSnapshotResult {
  report: AccountUsageAggregates; revision: string; stale: boolean; refreshing: boolean;
}
interface Snapshot extends AccountReportSnapshotVersion { version: 1; day: string; report: AccountUsageAggregates }
interface SnapshotOptions {
  cache?: AccountReportCache | null; clock?: () => number;
  pollIntervalMs?: number; refreshIntervalMs?: number; maxAgeMs?: number;
}
const THIRTY_DAYS = 30 * 86400000;
const MAX_REPORT_BYTES = 2 * 1024 * 1024;
const CACHE_TIMEOUT_MS = 100;
const CACHE_FAILURE_BACKOFF_MS = 5000;
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const interval = (value: number | undefined, fallback: number) => Number.isFinite(value) && value! > 0 ? value! : fallback;
const day = (now: number) => {
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  return accountReportHash([midnight.getTime(), new Date(now).getTimezoneOffset(), Intl.DateTimeFormat().resolvedOptions().timeZone]);
};
const windows = ['all', 'today', 'fiveHour', 'sevenDay', 'thirtyDay', 'recent24h', 'recent60s', 'calendar7', 'calendar30'] as const;
const number = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0;

/** Legacy compatibility after the established normalizer and identity deduplication. */
export function aggregateNormalizedAccountReports(rows: ConsoleRecord[], now: number): AccountUsageAggregates | null {
  if (!Number.isFinite(now) || !Number.isFinite(new Date(now).getTime())) throw new TypeError('Invalid account usage window');
  // Detail cost windows sum the explicit official amount, while usageSummary falls
  // back to spend when it is absent; explicitOfficialCost carries the former, so
  // legacy rows without an official amount aggregate exactly as well.
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  const starts = [Number.NEGATIVE_INFINITY, midnight.getTime(), now - 5 * 3600000, now - 7 * 86400000,
    now - THIRTY_DAYS, now - 86400000, now - 60000, midnight.getTime() - 6 * 86400000, midnight.getTime() - 29 * 86400000];
  const aggregate = (selected: ConsoleRecord[]): AccountUsageAggregate => {
    const result = emptyAccountUsageAggregate();
    const times = selected.map(row => Date.parse(String(row.created_at)));
    const hasUsage = (row: ConsoleRecord) => Boolean(number(row.cost) || number(row.request_count ?? 1));
    result.rowCount = selected.length;
    result.hasUsage = selected.some(hasUsage);
    for (const [index, window] of windows.entries()) {
      const entries = window === 'all' ? selected : selected.filter((_, at) => window === 'recent60s' ? times[at]! > starts[index]! : times[at]! >= starts[index]!);
      result[window] = usageSummary(entries);
      result.cacheCreditLoss[window] = entries.reduce((sum, row) => sum + number(row.cache_credit_loss), 0);
      result.explicitOfficialCost[window] = entries.reduce((sum, row) => sum + number(row.cost_official), 0);
      if (window === 'thirtyDay') { result.thirtyDayRowCount = entries.length; result.hasThirtyDayUsage = entries.some(hasUsage); }
      if (window === 'recent60s') result.recent60sCount = entries.length;
      if (window === 'recent24h') {
        result.ok24h = entries.filter(row => number(row.status_code) >= 200 && number(row.status_code) < 400).length;
        result.limited24h = entries.filter(row => row.status_code === 429).length;
      }
    }
    return result;
  };
  const accounts = new Map<string, ConsoleRecord[]>(), users = new Map<string, ConsoleRecord[]>(), unassigned: ConsoleRecord[] = [];
  for (const row of rows) {
    const account = row.account_id || row.oauth_account_id;
    const target = account ? accounts : users, id = String(account || row.user_id || '');
    const selected = target.get(id) ?? [];
    selected.push(row); target.set(id, selected);
    if (!account) unassigned.push(row);
  }
  return { capturedAt: now, accounts: Object.fromEntries([...accounts].map(([id, selected]) => [id, aggregate(selected)])),
    unassigned: aggregate(unassigned), unassignedByUser: Object.fromEntries([...users].map(([id, selected]) => [id, aggregate(selected)])) };
}

/** Projects an all-history report onto a request: `since` (exactly the last 30 days
 * when set) and `accountIds`. Callers must only pass since === null or now - 30d. */
export function projectAccountReport(report: AccountUsageAggregates, options: AccountUsageAggregateOptions): AccountUsageAggregates {
  const thirtyDays = options.since !== null;
  const bucket = (value: AccountUsageAggregate): AccountUsageAggregate => thirtyDays ? { ...value,
    rowCount: value.thirtyDayRowCount, all: value.thirtyDay, hasUsage: value.hasThirtyDayUsage,
    cacheCreditLoss: { ...value.cacheCreditLoss, all: value.cacheCreditLoss.thirtyDay },
    explicitOfficialCost: { ...value.explicitOfficialCost, all: value.explicitOfficialCost.thirtyDay } } : value;
  const ids = options.accountIds ? new Set(options.accountIds.map(id => id.toLowerCase())) : null;
  return structuredClone({ capturedAt: report.capturedAt,
    accounts: Object.fromEntries(Object.entries(report.accounts).filter(([id, value]) => (!ids || ids.has(id)) && (!thirtyDays || value.thirtyDayRowCount > 0)).map(([id, value]) => [id, bucket(value)])),
    unassigned: ids ? emptyAccountUsageAggregate() : bucket(report.unassigned),
    unassignedByUser: ids ? {} : Object.fromEntries(Object.entries(report.unassignedByUser).filter(([, value]) => !thirtyDays || value.thirtyDayRowCount > 0).map(([id, value]) => [id, bucket(value)])),
  });
}

/** Display-only snapshots. Neither settlement nor permissions may depend on these results. */
export class AccountReportSnapshots {
  private readonly clock: () => number;
  private readonly pollIntervalMs: number;
  private readonly refreshIntervalMs: number;
  private readonly maxAgeMs: number;
  private readonly cache: AccountReportCache | null;
  private current: Snapshot | null = null;
  private identity: AccountReportSnapshotVersion | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private task: Promise<void> | null = null;
  private cacheUnavailableUntil = 0;
  private slowLoadUntil = 0;
  private lastError?: string;
  private epoch = 0;
  private listeners = new Set<(status: AccountReportSnapshotStatus) => void>();

  constructor(private readonly source: AccountReportSnapshotSource, options: SnapshotOptions = {}) {
    this.clock = options.clock ?? Date.now;
    this.pollIntervalMs = interval(options.pollIntervalMs, 2000);
    this.refreshIntervalMs = interval(options.refreshIntervalMs, 5000);
    this.maxAgeMs = interval(options.maxAgeMs, 5 * 60000);
    this.cache = options.cache ?? null;
  }

  start(): void {
    if (this.timer) return;
    this.epoch++;
    this.timer = setInterval(() => { void this.tick(); }, this.pollIntervalMs);
    this.timer.unref();
    void this.refresh();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.epoch++;
    this.listeners.clear();
    await this.task;
  }

  subscribe(listener: (status: AccountReportSnapshotStatus) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  status(): AccountReportSnapshotStatus {
    const current = this.current;
    return { version: current ? accountReportHash([current.namespace, current.revision, current.report.capturedAt]) : null,
      capturedAt: current?.report.capturedAt ?? null, running: this.timer !== null, refreshing: this.task !== null,
      ...(this.lastError ? { lastError: this.lastError } : {}) };
  }

  private emit(): void {
    const status = this.status();
    for (const listener of this.listeners) { try { listener(status); } catch {} }
  }

  private usable(snapshot: Snapshot | null, now: number, queryNow = now): snapshot is Snapshot {
    return !!snapshot && snapshot.day === day(now) && snapshot.day === day(queryNow)
      && snapshot.report.capturedAt <= now && snapshot.report.capturedAt <= queryNow
      && now - snapshot.report.capturedAt < this.maxAgeMs && queryNow - snapshot.report.capturedAt < this.maxAgeMs;
  }

  private key(identity: AccountReportSnapshotVersion, now: number): string {
    return `account-snapshot:v1:${accountReportHash(identity.namespace)}:${day(now)}`;
  }

  private async bounded<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (this.cacheUnavailableUntil > this.clock()) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([operation(), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Account snapshot cache timed out')), CACHE_TIMEOUT_MS);
      })]);
    } catch {
      this.cacheUnavailableUntil = this.clock() + CACHE_FAILURE_BACKOFF_MS;
      return undefined;
    } finally { if (timer) clearTimeout(timer); }
  }

  private async readShared(identity: AccountReportSnapshotVersion, now: number): Promise<Snapshot | null> {
    if (!this.cache) return null;
    const value = await this.bounded(() => this.cache!.get(this.key(identity, now)));
    if (!record(value) || Object.keys(value).length !== 4 || value.version !== 1 || value.namespace !== identity.namespace
      || typeof value.revision !== 'string') return null;
    const report = validateAccountUsageReport(value.report);
    const snapshot: Snapshot | null = report ? { version: 1, namespace: identity.namespace, revision: value.revision, day: day(report.capturedAt), report } : null;
    return this.usable(snapshot, this.clock(), now) ? snapshot : null;
  }

  private adopt(snapshot: Snapshot, identity: AccountReportSnapshotVersion): void {
    if (snapshot.namespace !== identity.namespace || !this.usable(snapshot, this.clock())) return;
    const current = this.current;
    if (current && current.namespace === snapshot.namespace && current.day === snapshot.day) {
      if (current.report.capturedAt > snapshot.report.capturedAt) return;
      if (current.revision === identity.revision && snapshot.revision !== identity.revision) return;
      if ((current.revision === snapshot.revision || snapshot.revision !== identity.revision) && current.report.capturedAt >= snapshot.report.capturedAt) return;
    }
    this.current = snapshot;
    this.emit();
  }

  private observe(identity: AccountReportSnapshotVersion): void {
    if (this.identity && this.identity.namespace !== identity.namespace) this.current = null;
    this.identity = identity;
  }

  /** Never waits for aggregation. A cold miss leaves the caller's original SQL fallback available. */
  async latest(options: AccountUsageAggregateOptions): Promise<AccountReportSnapshotResult | null> {
    if (accountReportScope(options) === null || options.userId != null) return null;
    if (options.since !== null && options.now - Date.parse(options.since) !== THIRTY_DAYS) return null;
    let identity: AccountReportSnapshotVersion;
    let versionFailed = false;
    try { identity = await this.source.readVersion(); this.observe(identity); }
    catch { this.lastError = 'Account snapshot revision is unavailable'; versionFailed = true; if (!this.identity) return null; identity = this.identity; }
    const now = this.clock();
    if (!this.usable(this.current, now, options.now)) {
      const shared = await this.readShared(identity, now);
      if (shared) this.adopt(shared, identity);
    }
    const current = this.current;
    const usable = this.usable(current, this.clock(), options.now);
    const stale = versionFailed || !usable || current.revision !== identity.revision || this.clock() - current.report.capturedAt >= this.refreshIntervalMs;
    if (stale) void this.refresh();
    if (!usable) return null;
    return { report: this.project(current.report, options), revision: current.revision, stale, refreshing: stale && this.task !== null };
  }

  private project(report: AccountUsageAggregates, options: AccountUsageAggregateOptions): AccountUsageAggregates {
    return projectAccountReport(report, options);
  }

  tick(): Promise<void> { return this.refresh(); }

  refresh(force = false): Promise<void> {
    if (this.task) return this.task;
    if (!force && this.slowLoadUntil > this.clock()) return Promise.resolve();
    const epoch = this.epoch;
    const run = async () => {
      try {
        const identity = await this.source.readVersion();
        if (epoch !== this.epoch) return;
        this.observe(identity);
        const now = this.clock();
        let current = this.current;
        if (!force && this.usable(current, now) && current.revision === identity.revision
          && now - current.report.capturedAt < this.refreshIntervalMs) { this.lastError = undefined; return; }
        if (!this.usable(current, now)) {
          const shared = await this.readShared(identity, now);
          if (epoch !== this.epoch) return;
          if (shared) this.adopt(shared, identity);
          current = this.current;
          if (this.usable(current, this.clock()) && current.revision === identity.revision
            && this.clock() - current.report.capturedAt < this.refreshIntervalMs) { this.lastError = undefined; return; }
        }
        const loadStarted = this.clock();
        const loaded = await this.source.load(this.clock());
        if (this.clock() - loadStarted >= 2000) this.slowLoadUntil = this.clock() + 60_000;
        if (epoch !== this.epoch) return;
        const latest = await this.source.readVersion();
        if (epoch !== this.epoch) return;
        this.observe(latest);
        if (loaded.namespace !== latest.namespace) return;
        const report = validateAccountUsageReport(loaded.report);
        if (!report) { this.lastError = 'Account snapshot requires the original usage normalizer'; this.slowLoadUntil = this.clock() + 60_000; return; }
        const snapshot: Snapshot = { version: 1, namespace: loaded.namespace, revision: loaded.revision, day: day(report.capturedAt), report };
        this.adopt(snapshot, latest);
        this.lastError = undefined;
        const remaining = Math.floor(report.capturedAt + this.maxAgeMs - this.clock());
        const envelope = { version: 1, namespace: snapshot.namespace, revision: snapshot.revision, report };
        if (this.cache && remaining > 0 && this.usable(snapshot, this.clock()) && loaded.revision === latest.revision
          && Buffer.byteLength(JSON.stringify(envelope)) <= MAX_REPORT_BYTES) {
          await this.bounded(() => this.cache!.setIfNewer
            ? this.cache!.setIfNewer(this.key(latest, report.capturedAt), envelope, remaining, report.capturedAt)
            : this.cache!.set(this.key(latest, report.capturedAt), envelope, remaining));
        }
      } catch { this.lastError = 'Account snapshot refresh failed'; this.slowLoadUntil = this.clock() + 5000; }
    };
    const task = run();
    this.task = task;
    void task.finally(() => { if (this.task === task) this.task = null; });
    return task;
  }
}
