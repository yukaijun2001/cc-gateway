import type { BackendRecord, BackendRepository, BackendState } from '../services/backend-contracts.js';
import { isFailedAccountRequest, normalizeRequestOutcome } from './request-outcome.js';
import { safeRequestDetail } from './request-detail.js';
import { makeId } from './schema.js';

const object = (value: unknown): value is BackendRecord => value !== null && typeof value === 'object' && !Array.isArray(value);
const belongs = (row: BackendRecord, accountId: unknown) => row.account_id === accountId || row.oauth_account_id === accountId;
const text = (...values: unknown[]) => values.find((value): value is string => typeof value === 'string' && value.trim().length > 0);

function bodyMessage(value: unknown): string | undefined {
  if (typeof value === 'string') { try { return bodyMessage(JSON.parse(value)); } catch { return undefined; } }
  if (!object(value)) return undefined;
  return text(object(value.error) ? value.error.message : undefined, value.message, typeof value.error === 'string' ? value.error : undefined);
}

function message(row: BackendRecord): string | undefined {
  return text(row.error_message, row.errorMessage, bodyMessage(row.response_body), bodyMessage(row.error), typeof row.error === 'string' ? row.error : undefined);
}

export async function accountFailureHistory(store: BackendRepository, accountId: string) {
  const query = { accountIds: [accountId], filters: { status: 'account_failure_history' }, limit: 101 };
  const raw = store.historyWindow ? await store.historyWindow('logs', query) : await store.collection('logs');
  const selected = raw.filter(row => belongs(row, accountId) && !row.account_failure_history_cleared_at && isFailedAccountRequest(row))
    .sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')) || String(b.id).localeCompare(String(a.id)));
  const rows = selected.slice(0, 100), errors: BackendRecord[] = [];
  // Legacy bodies live separately in PostgreSQL. Read only missing reasons,
  // with bounded concurrency instead of opening 100 database connections.
  for (let offset = 0; offset < rows.length; offset += 6) {
    errors.push(...await Promise.all(rows.slice(offset, offset + 6).map(async raw => {
      const row = normalizeRequestOutcome(raw);
      let reason = message(row);
      if (!reason && store.requestLogDetail && typeof row.id === 'string') reason = message(await store.requestLogDetail(row.id) ?? row);
      reason ??= text(row.block_reason, row.error_code, row.stream_error_code);
      const status = Number(row.response_status ?? row.status_code ?? row.statusCode) || null;
      const fallback = `${status ? `HTTP ${status}：` : ''}历史记录未保存详细原因`;
      const safe = safeRequestDetail(reason ?? fallback, 16384).value;
      const savedMessage = typeof safe === 'string' ? safe : JSON.stringify(safe);
      const source = row.block_source || (status === 499 ? 'client' : row.blocked ? 'gw' : status && status >= 400 ? 'up' : null);
      return { id: row.id, trace_id: row.trace_id ?? null, created_at: row.created_at, request_model: row.request_model ?? row.model ?? null,
        response_status: status, block_source: source, block_reason: row.block_reason ?? row.error_code ?? null,
        reason: savedMessage, error_message: savedMessage, stream_terminal_state: row.stream_terminal_state ?? null };
    })));
  }
  return { recent_errors: errors, recent_errors_has_more: selected.length > 100 };
}

/** Clear this drawer's historical entries, preserving request logs, detail
 * bodies, accounting and current account health. Mark actual committed rows
 * rather than timestamps so late/in-flight requests remain visible. */
export function clearAccountFailureHistory(state: BackendState, accountId: string, actorId: unknown, at: string) {
  let cleared = 0;
  for (const row of state.logs) {
    if (!belongs(row, accountId) || !isFailedAccountRequest(row) || row.account_failure_history_cleared_at) continue;
    row.account_failure_history_cleared_at = at;
    cleared++;
  }
  state.auditLogs.push({ id: makeId(), actor_user_id: actorId ?? null, action: 'clear_account_failure_history', resource: 'oauthAccounts', resource_id: accountId, details: { cleared, request_logs_retained: true }, created_at: at, updated_at: at });
  return { ok: true, cleared, account_id: accountId, cleared_at: at, request_logs_retained: true };
}
