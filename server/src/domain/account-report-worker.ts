// Worker thread entry for AccountReportWorker (account-report-load.ts).
import { parentPort, workerData } from 'node:worker_threads';
import { createDatabasePool } from '../db/pool.js';
import { loadAccountReport } from './account-report-load.js';
import { maintainAccountUsageRollup } from '../db/account-usage-rollup.js';

const { connectionString, connectionTimeoutMillis, idleTimeoutMillis } = workerData as { connectionString: string; connectionTimeoutMillis?: number; idleTimeoutMillis?: number };
const pool = createDatabasePool(connectionString, { max: 1,
  ...(Number.isFinite(connectionTimeoutMillis) ? { connectionTimeoutMillis } : {}),
  ...(Number.isFinite(idleTimeoutMillis) ? { idleTimeoutMillis } : {}) });

parentPort!.on('message', async ({ id, now }: { id: number; now: number }) => {
  let client;
  try {
    client = await pool.connect();
    // Bring the hourly rollup up to date first (own short transactions, bounded time).
    await maintainAccountUsageRollup(client).catch(() => undefined);
    // Same isolation as PostgresStore's snapshot reads: one committed version of the history.
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await loadAccountReport(client, now);
    await client.query('COMMIT');
    parentPort!.postMessage({ id, result });
  } catch (error) {
    await client?.query('ROLLBACK').catch(() => undefined);
    parentPort!.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  } finally { client?.release(); }
});
