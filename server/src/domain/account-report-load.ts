import { Worker } from 'node:worker_threads';
import type { PoolClient } from 'pg';
import { readAccountUsageAggregates } from '../db/account-usage-aggregates.js';
import { tryReadAccountUsageRollupReport } from '../db/account-usage-rollup.js';
import { readCollection, readHistoryWindow } from '../db/repository.js';
import { accountReportHash } from './account-report-cache.js';
import { aggregateNormalizedAccountReports } from './account-report-snapshots.js';
import type { AccountReportSnapshotSource, AccountReportSnapshotVersion } from './account-report-snapshots.js';
import { consoleUsageRows } from './console-data.js';

export type LoadedAccountReport = Awaited<ReturnType<AccountReportSnapshotSource['load']>>;

export async function readAccountReportVersion(client: PoolClient): Promise<AccountReportSnapshotVersion> {
  const result = await client.query(`SELECT
    (SELECT COALESCE(string_agg(table_name || ':' || revision::text, ',' ORDER BY table_name), '') FROM history_read_revisions) AS revision,
    current_database() AS database_name, current_schemas(false) AS schemas,
    inet_server_addr()::text AS server_address, inet_server_port() AS server_port,
    (SELECT id::text FROM gateway_metadata WHERE singleton = true) AS dataset_id`);
  const value = result.rows[0];
  return { revision: String(value?.revision ?? ''), namespace: accountReportHash([value?.database_name, value?.schemas,
    value?.server_address, value?.server_port, value?.dataset_id]) };
}

/** One snapshot recompute, inside the caller's read-only transaction: the incremental hourly
 * rollup when it is ready (account-usage-rollup.ts), else SQL aggregates when every row allows
 * them, otherwise the exact JavaScript normalizer over the whole history. */
export async function loadAccountReport(client: PoolClient, now: number): Promise<LoadedAccountReport> {
  const identity = await readAccountReportVersion(client);
  let report = await tryReadAccountUsageRollupReport(client, now);
  if (!report) report = await readAccountUsageAggregates(client, { since: null, now });
  if (!report) {
    const rows = await consoleUsageRows({ collection: name => readCollection(client, name),
      historyWindow: (name, options = {}) => readHistoryWindow(client, name, options) });
    report = aggregateNormalizedAccountReports(rows, now);
  }
  return { ...identity, report };
}

export interface AccountReportWorkerOptions { connectionString: string; connectionTimeoutMillis?: number; idleTimeoutMillis?: number; timeoutMs?: number }

/**
 * Runs loadAccountReport in a worker thread with its own connection. The JavaScript
 * normalizer path reads and aggregates the whole history (~300ms of CPU at 20k
 * usage rows, more as history grows); on the main thread that stalled every
 * concurrent API request each time the snapshot refreshed. The result (per-account
 * totals) is small, so handing it back is cheap. A failed, crashed or stuck worker
 * rejects; the caller then computes inline, and the next load starts a new worker.
 */
export class AccountReportWorker {
  #worker: Worker | null = null;
  #pending = new Map<number, { resolve(value: LoadedAccountReport): void; reject(error: Error): void; timer: ReturnType<typeof setTimeout> }>();
  #sequence = 0;
  constructor(private readonly options: AccountReportWorkerOptions) {}

  #fail(worker: Worker, error: Error): void {
    if (this.#worker !== worker) return;
    this.#worker = null;
    for (const { reject, timer } of this.#pending.values()) { clearTimeout(timer); reject(error); }
    this.#pending.clear();
    void worker.terminate().catch(() => undefined);
  }

  #start(): Worker {
    if (this.#worker) return this.#worker;
    const { connectionString, connectionTimeoutMillis, idleTimeoutMillis } = this.options;
    const worker = new Worker(new URL('./account-report-worker.js', import.meta.url), {
      workerData: { connectionString, connectionTimeoutMillis, idleTimeoutMillis },
    });
    worker.unref();
    worker.on('message', (message: { id: number; result?: LoadedAccountReport; error?: string }) => {
      const pending = this.#pending.get(message.id);
      if (!pending) return;
      this.#pending.delete(message.id); clearTimeout(pending.timer);
      if (message.error !== undefined) pending.reject(new Error(message.error)); else pending.resolve(message.result!);
    });
    worker.on('error', error => this.#fail(worker, error));
    worker.on('exit', code => this.#fail(worker, new Error(`Account report worker exited (${code})`)));
    this.#worker = worker;
    return worker;
  }

  load(now: number): Promise<LoadedAccountReport> {
    const worker = this.#start(), id = ++this.#sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.#fail(worker, new Error('Account report worker timed out')), this.options.timeoutMs ?? 120_000);
      timer.unref();
      this.#pending.set(id, { resolve, reject, timer });
      worker.postMessage({ id, now });
    });
  }

  async close(): Promise<void> {
    const worker = this.#worker;
    if (worker) { this.#fail(worker, new Error('Account report worker closed')); await worker.terminate().catch(() => undefined); }
  }
}
