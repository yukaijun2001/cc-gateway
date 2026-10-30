import { readClaudeObservation } from './claude-onboarding.js';
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';

type UsageRefreshStore = Pick<BackendRepository, 'collection' | 'get' | 'update'>;
export interface UsageRefreshSchedulerOptions {
  store?: UsageRefreshStore | null;
  intervalMs?: unknown;
  concurrency?: unknown;
  log?: (entry: { event: string; refreshed: number; failed: number; accounts: number }) => unknown;
  firstDelayMs?: unknown;
}
export interface UsageRefreshResult { id: unknown; skipped?: boolean; ok?: boolean; error?: string }
export interface UsageRefreshTick { refreshed: number; failed: number }
const DEFAULT_INTERVAL_MS = 10 * 60 * 1000;
const DEFAULT_CONCURRENCY = 3;
const ELIGIBLE_STATUS = new Set(['active', 'cooldown', 'exhausted', 'error']);
function positive(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
function eligible(account: BackendRecord | null | undefined): boolean {
  return Boolean(account)
    && !account!.deleted_at
    && !account!.archived_at
    && Boolean(account!.access_token_enc)
    && ELIGIBLE_STATUS.has(String(account!.status ?? 'active'));
}
function caughtMessage(cause: unknown): string {
  return String((cause as { message?: unknown } | null | undefined)?.message || 'usage_refresh_failed');
}

/**
 * The account card renders Anthropic's own quota percentages; refresh those
 * snapshots on the original cadence and preserve per-account failure isolation.
 */
export function startUsageRefreshScheduler({
  store, intervalMs = DEFAULT_INTERVAL_MS, concurrency = DEFAULT_CONCURRENCY,
  log = () => {}, firstDelayMs,
}: UsageRefreshSchedulerOptions = {}) {
  const period = positive(intervalMs, DEFAULT_INTERVAL_MS);
  const limit = Math.max(1, Math.trunc(positive(concurrency, DEFAULT_CONCURRENCY)));
  const running = new Set<unknown>();
  let timer: NodeJS.Timeout | null = null;
  let stopped = false;

  async function refreshAccount(account: BackendRecord): Promise<UsageRefreshResult> {
    const id = account.id;
    if (running.has(id)) return { id, skipped: true };
    running.add(id);
    try {
      await readClaudeObservation({ store: store!, account, kind: 'usage' });
      return { id, ok: true };
    } catch (cause) {
      try {
        await store!.update('oauthAccounts', id, (value) => ({ ...value, last_usage_error: caughtMessage(cause) }));
      } catch { /* A failed diagnostic write must not stop the remaining accounts. */ }
      return { id, ok: false, error: caughtMessage(cause) };
    } finally {
      running.delete(id);
    }
  }

  async function tick(): Promise<UsageRefreshTick> {
    if (stopped) return { refreshed: 0, failed: 0 };
    let accounts: BackendRecord[] = [];
    try {
      accounts = (await store!.collection('oauthAccounts')).filter(eligible);
    } catch {
      return { refreshed: 0, failed: 0 };
    }
    const now = Date.now();
    const due = accounts.filter((account) => {
      const stats = account.stats && typeof account.stats === 'object' ? account.stats as BackendRecord : undefined;
      const stamp = Date.parse(String(account.usage_updated_at || stats?.claude_utilization_updated_at || 0));
      return !Number.isFinite(stamp) || now - stamp >= period * 0.9;
    });
    let refreshed = 0;
    let failed = 0;
    for (let index = 0; index < due.length; index += limit) {
      const batch = due.slice(index, index + limit);
      const results = await Promise.all(batch.map(refreshAccount));
      for (const result of results) {
        if (result.ok) refreshed += 1;
        else if (!result.skipped) failed += 1;
      }
      if (stopped) break;
    }
    if (refreshed || failed) log({ event: 'usage_refresh', refreshed, failed, accounts: accounts.length });
    return { refreshed, failed };
  }

  function schedule(delay: number): void {
    if (stopped) return;
    timer = setTimeout(async () => {
      try { await tick(); } catch { /* A scheduled pass must not end the loop. */ }
      schedule(period);
    }, delay);
    timer.unref();
  }

  schedule(positive(firstDelayMs, period));
  return {
    tick,
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
