import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import { preserveClearedFailureUsage } from './account-failure-history.js';
import { readRequestLogRetentionDays } from './request-log-settings.js';

const DAY_MS = 24 * 60 * 60_000;
const BATCH_SIZE = 500;
const CHECK_INTERVAL_MS = 60 * 60_000;
const FIRST_CHECK_MS = 30_000;
const BACKLOG_DELAY_MS = 1000;
type PruneResult = { deleted: number; hasMore: boolean };
const emptyResult = (): PruneResult => ({ deleted: 0, hasMore: false });

export async function pruneExpiredRequestLogs(store: BackendRepository, now = Date.now()): Promise<PruneResult> {
  const days = readRequestLogRetentionDays(await store.collection('settings'));
  if (days === 0) return emptyResult();
  const cutoff = now - days * DAY_MS;
  const before = new Date(cutoff).toISOString();
  if (store.pruneRequestLogs) return store.pruneRequestLogs({ before, batchSize: BATCH_SIZE, expectedRetentionDays: days });

  return store.transact(state => {
    if (readRequestLogRetentionDays(state.settings) !== days) return emptyResult();
    const expired: BackendRecord[] = [];
    for (const row of state.logs) {
      const timestamp = Date.parse(String(row.created_at || row.createdAt || ''));
      if (!Number.isFinite(timestamp) || timestamp >= cutoff) continue;
      expired.push(row);
      if (expired.length > BATCH_SIZE) break;
    }
    if (!expired.length) return emptyResult();
    const deleted = new Set(expired.slice(0, BATCH_SIZE));
    preserveClearedFailureUsage({ logs: [...deleted], usage: state.usage, settings: state.settings }, new Date(now).toISOString());
    state.logs = state.logs.filter(row => !deleted.has(row));
    return { deleted: deleted.size, hasMore: expired.length > BATCH_SIZE };
  });
}

export function startRequestLogRetention({ store, onPruned, log }: {
  store: BackendRepository;
  onPruned?: (deleted: number) => void;
  log?: (entry: { event: string; level: 'info' | 'warn'; deleted?: number }) => void;
}) {
  let timer: NodeJS.Timeout | null = null;
  let pending: Promise<PruneResult> | null = null;
  let stopped = false;

  function tick(): Promise<PruneResult> {
    if (stopped) return Promise.resolve(emptyResult());
    if (pending) return pending;
    pending = pruneExpiredRequestLogs(store).then(result => {
      if (result.deleted) {
        onPruned?.(result.deleted);
        log?.({ event: 'request_log_retention_pruned', level: 'info', deleted: result.deleted });
      }
      return result;
    }).catch(() => {
      log?.({ event: 'request_log_retention_failed', level: 'warn' });
      return emptyResult();
    }).finally(() => { pending = null; });
    return pending;
  }

  function schedule(delay: number) {
    if (stopped) return;
    timer = setTimeout(async () => {
      timer = null;
      const result = await tick();
      schedule(result.hasMore ? BACKLOG_DELAY_MS : CHECK_INTERVAL_MS);
    }, delay);
    timer.unref();
  }

  schedule(FIRST_CHECK_MS);
  return {
    tick,
    async stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      timer = null;
      await pending;
    },
  };
}
