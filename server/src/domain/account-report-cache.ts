import { createHash } from 'node:crypto';
import { emptyAccountUsageAggregate } from '../db/account-usage-aggregates.js';
import type { AccountUsageAggregate, AccountUsageAggregateOptions, AccountUsageAggregates } from '../db/account-usage-aggregates.js';

export interface AccountReportCache {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, ttlMs: number): Promise<unknown>;
  setIfNewer?(key: string, value: unknown, ttlMs: number, capturedAt: number): Promise<unknown>;
}

export const ACCOUNT_REPORT_CACHE_TTL_MS = 1000;
const OPERATION_TIMEOUT_MS = 100;
const FAILURE_BACKOFF_MS = 5000;
const MAX_REPORT_BYTES = 2 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const windows = ['all', 'today', 'fiveHour', 'sevenDay', 'thirtyDay', 'recent24h', 'recent60s', 'calendar7', 'calendar30'] as const;
const counts = ['rowCount', 'thirtyDayRowCount', 'recent60sCount', 'ok24h', 'limited24h'] as const;
const flags = ['hasUsage', 'hasThirtyDayUsage'] as const;
const summaryKeys = Object.keys(emptyAccountUsageAggregate().all) as (keyof AccountUsageAggregate['all'])[];
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const exactKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const accountReportHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Validate before looking in either cache; unsupported legacy scopes keep the SQL fallback. */
export function accountReportScope(options: AccountUsageAggregateOptions): string | null {
  if (!Number.isFinite(options.now) || options.since !== null && !Number.isFinite(Date.parse(options.since))) throw new TypeError('Invalid account usage window');
  if (options.accountIds?.some(id => !uuid.test(id)) || options.userId && !uuid.test(options.userId)) return null;
  const midnight = new Date(options.now); midnight.setHours(0, 0, 0, 0);
  if (!Number.isFinite(midnight.getTime())) throw new TypeError('Invalid account usage window');
  return accountReportHash([options.accountIds ? [...new Set(options.accountIds)].sort() : null, options.userId ?? null,
    options.since === null ? 'all-time' : options.now - Date.parse(options.since), midnight.getTime(),
    new Date(options.now).getTimezoneOffset(), Intl.DateTimeFormat().resolvedOptions().timeZone]);
}

export function accountReportFresh(value: AccountUsageAggregates, queryNow: number, clockNow = Date.now()): boolean {
  return finite(value.capturedAt) && value.capturedAt <= queryNow && value.capturedAt <= clockNow
    && queryNow - value.capturedAt < ACCOUNT_REPORT_CACHE_TTL_MS && clockNow - value.capturedAt < ACCOUNT_REPORT_CACHE_TTL_MS;
}

/** Only this numeric projection may cross the shared-cache boundary. */
function numericBucket(value: unknown): AccountUsageAggregate | null {
  if (!record(value) || !exactKeys(value, [...windows, ...counts, ...flags, 'cacheCreditLoss', 'explicitOfficialCost'])) return null;
  const result = emptyAccountUsageAggregate();
  for (const key of counts) {
    const count = value[key];
    if (!finite(count) || !Number.isSafeInteger(count) || count < 0) return null;
    result[key] = count;
  }
  for (const key of flags) { if (typeof value[key] !== 'boolean') return null; result[key] = value[key]; }
  if (!record(value.cacheCreditLoss) || !exactKeys(value.cacheCreditLoss, windows)) return null;
  if (!record(value.explicitOfficialCost) || !exactKeys(value.explicitOfficialCost, windows)) return null;
  for (const window of windows) {
    const summary = value[window], loss = value.cacheCreditLoss[window], official = value.explicitOfficialCost[window];
    if (!record(summary) || !exactKeys(summary, summaryKeys) || !finite(loss) || !finite(official)) return null;
    for (const key of summaryKeys) { const amount = summary[key]; if (!finite(amount)) return null; result[window][key] = amount; }
    result.cacheCreditLoss[window] = loss;
    result.explicitOfficialCost[window] = official;
  }
  return result;
}

export function validateAccountUsageReport(value: unknown): AccountUsageAggregates | null {
  if (!record(value) || !exactKeys(value, ['capturedAt', 'accounts', 'unassigned', 'unassignedByUser']) || !finite(value.capturedAt)
    || !record(value.accounts) || !record(value.unassignedByUser)) return null;
  const unassigned = numericBucket(value.unassigned);
  if (!unassigned) return null;
  const accounts: Array<[string, AccountUsageAggregate]> = [], users: Array<[string, AccountUsageAggregate]> = [];
  for (const [source, destination, allowEmpty] of [[value.accounts, accounts, false], [value.unassignedByUser, users, true]] as const) {
    for (const [id, item] of Object.entries(source)) {
      if (!uuid.test(id) && !(allowEmpty && id === '')) return null;
      const bucket = numericBucket(item); if (!bucket) return null;
      destination.push([id, bucket]);
    }
  }
  return { capturedAt: value.capturedAt, accounts: Object.fromEntries(accounts), unassigned, unassignedByUser: Object.fromEntries(users) };
}

export interface AccountReportIdentity { namespace: string; scope: string; revision: string }

/** Shared results are optional; an unavailable cache must not hold reporting reads. */
export class SharedAccountReportCache {
  private unavailableUntil = 0;
  constructor(private readonly cache: AccountReportCache) {}

  private key(identity: AccountReportIdentity): string {
    return `account-report:v2:${identity.namespace}:${identity.scope}:${accountReportHash(identity.revision)}`;
  }

  private async bounded<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (this.unavailableUntil > Date.now()) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([operation(), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Account report cache timed out')), OPERATION_TIMEOUT_MS);
      })]);
    } catch {
      this.unavailableUntil = Date.now() + FAILURE_BACKOFF_MS;
      return undefined;
    } finally { if (timer) clearTimeout(timer); }
  }

  async read(identity: AccountReportIdentity, queryNow: number): Promise<AccountUsageAggregates | undefined> {
    const saved = await this.bounded(() => this.cache.get(this.key(identity)));
    if (!record(saved) || !exactKeys(saved, ['version', 'namespace', 'scope', 'revision', 'value']) || saved.version !== 1
      || saved.namespace !== identity.namespace || saved.scope !== identity.scope || saved.revision !== identity.revision) return undefined;
    const report = validateAccountUsageReport(saved.value);
    return report && accountReportFresh(report, queryNow) ? report : undefined;
  }

  async write(identity: AccountReportIdentity, value: AccountUsageAggregates): Promise<void> {
    if (this.unavailableUntil > Date.now() || !accountReportFresh(value, Date.now())) return;
    const report = validateAccountUsageReport(value); if (!report) return;
    const envelope = { version: 1, ...identity, value: report };
    if (Buffer.byteLength(JSON.stringify(envelope)) > MAX_REPORT_BYTES) return;
    const remaining = Math.floor(report.capturedAt + ACCOUNT_REPORT_CACHE_TTL_MS - Date.now());
    if (remaining > 0) await this.bounded(() => this.cache.set(this.key(identity), envelope, remaining));
  }
}
