import type { BackendRecord } from '../services/backend-contracts.js';

/** Clear the current error snapshot, not historical requests, counters or
 * credentials. Apply to the latest row so concurrent account edits survive. */
export function clearAccountErrors(account: BackendRecord, at: string): BackendRecord {
  const next: BackendRecord = { ...account, error: null, error_code: null, error_message: null, error_diagnostics: null, upstream_error_message: null,
    probe_error: null, last_error: null, last_usage_error: null,
    status: account.status === 'error' ? 'active' : account.status, updated_at: at };
  if (account.usage && typeof account.usage === 'object' && !Array.isArray(account.usage)
    && Object.hasOwn(account.usage, 'last_error')) {
    next.usage = { ...account.usage, last_error: null };
  }
  return next;
}
