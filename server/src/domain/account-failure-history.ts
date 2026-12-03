import type { BackendRecord, BackendRepository, BackendState } from '../services/backend-contracts.js';
import { isFailedAccountRequest, normalizeRequestOutcome, requestStatusCode } from './request-outcome.js';
import { safeRequestDetail } from './request-detail.js';
import { isGenericUpstreamMessage, withRequestErrorDiagnostics } from './upstream-error-diagnostics.js';
import { makeId } from './schema.js';

const object = (value: unknown): value is BackendRecord => value !== null && typeof value === 'object' && !Array.isArray(value);
const belongs = (row: BackendRecord, accountId: unknown) => row.account_id === accountId || row.oauth_account_id === accountId;
const text = (...values: unknown[]) => values.find((value): value is string => typeof value === 'string' && value.trim().length > 0);
const clearingKey = (accountId: string) => `account_failure_history:${accountId}`;
const accountOf = (row: BackendRecord) => String(row.account_id || row.oauth_account_id || '');
const order = (a: BackendRecord, b: BackendRecord) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')) || String(b.id).localeCompare(String(a.id));

// A request and its accounting copy have different IDs and older usage rows
// may lack trace_id. Match the saved request identity, never just the model.
function identity(row: BackendRecord): string {
  const at = row.created_at || row.createdAt || '';
  const time = Date.parse(String(at));
  return JSON.stringify([accountOf(row), row.user_id || '', row.client_id || '', row.request_model || row.model || '',
    Number.isFinite(time) ? new Date(time).toISOString() : at,
    ...['input_tokens', 'output_tokens'].map(key => String(row[key] ?? '')),
    String(row.cache_read ?? row.cache_read_input_tokens ?? ''), String(row.cache_write ?? row.cache_creation_input_tokens ?? '')]);
}
function logIndex(rows: BackendRecord[]) {
  const ids = new Map<unknown, BackendRecord>(), traces = new Map<string, BackendRecord>(), identities = new Map<string, BackendRecord[]>();
  for (const row of rows) {
    ids.set(row.id, row);
    if (row.trace_id) traces.set(JSON.stringify([accountOf(row), row.trace_id]), row);
    const key = identity(row), matches = identities.get(key) ?? [];
    matches.push(row); identities.set(key, matches);
  }
  return (row: BackendRecord) => ids.get(row.request_log_id || row.id)
    || (row.trace_id ? traces.get(JSON.stringify([accountOf(row), row.trace_id])) : undefined)
    || identities.get(identity(row))?.find(log => !row.trace_id || !log.trace_id || row.trace_id === log.trace_id);
}
function hiddenUsage(settings: BackendRecord[], accountId: string): Set<string> {
  const value = settings.find(row => row.key === clearingKey(accountId))?.value;
  return new Set(object(value) && Array.isArray(value.usage_record_ids) ? value.usage_record_ids.filter((id): id is string => typeof id === 'string') : []);
}
function rememberUsage(state: Pick<BackendState, 'settings'>, accountId: string, ids: Set<string>, at: string) {
  if (!ids.size) return;
  const saved = state.settings.find(row => row.key === clearingKey(accountId));
  if (saved) { saved.value = { usage_record_ids: [...ids] }; saved.updated_at = at; }
  else state.settings.push({ id: makeId(), key: clearingKey(accountId), value: { usage_record_ids: [...ids] }, created_at: at, updated_at: at });
}

/** Preserve prior drawer clearing when the full request log is deleted later.
 * Only display bookkeeping changes; no usage/billing row is rewritten. */
export function preserveClearedFailureUsage(state: Pick<BackendState, 'logs' | 'usage' | 'settings'>, at: string) {
  const match = logIndex(state.logs), byAccount = new Map<string, Set<string>>();
  for (const row of state.usage) {
    const accountId = accountOf(row), paired = match(row);
    if (!accountId || !isFailedAccountRequest(row) || !paired?.account_failure_history_cleared_at) continue;
    const ids = byAccount.get(accountId) ?? hiddenUsage(state.settings, accountId);
    ids.add(String(row.id)); byAccount.set(accountId, ids);
  }
  for (const [accountId, ids] of byAccount) rememberUsage(state, accountId, ids, at);
}

function bodyMessage(value: unknown): string | undefined {
  if (typeof value === 'string') { try { return bodyMessage(JSON.parse(value)); } catch { return undefined; } }
  if (!object(value)) return undefined;
  return text(object(value.error) ? value.error.message : undefined, value.message, typeof value.error === 'string' ? value.error : undefined);
}

function message(row: BackendRecord): string | undefined {
  return text(row.error_message, row.errorMessage, bodyMessage(row.response_body), bodyMessage(row.error), typeof row.error === 'string' ? row.error : undefined);
}

export async function accountFailureHistory(store: BackendRepository, accountId: string) {
  const hidden = hiddenUsage(await store.collection('settings'), accountId);
  const query = { accountIds: [accountId], filters: { status: 'account_failure_history', excludeIds: [...hidden] }, limit: 101 };
  const [logs, usage] = store.historyWindow
    ? await Promise.all([store.historyWindow('logs', { ...query, filters: { status: 'account_failure_history' } }), store.historyWindow('usage', query)])
    : await Promise.all([store.collection('logs'), store.collection('usage')]);
  const match = logIndex(logs);
  const candidates: BackendRecord[] = [
    ...logs.filter(row => belongs(row, accountId) && !row.account_failure_history_cleared_at && isFailedAccountRequest(row)).map(row => ({ ...row, failure_history_source: 'request_logs' })),
    ...usage.filter(row => belongs(row, accountId) && !hidden.has(String(row.id)) && !row.account_failure_history_cleared_at && isFailedAccountRequest(row) && !match(row)).map(row => ({ ...row, failure_history_source: 'usage_records' })),
  ];
  const selected = candidates.sort(order);
  const rows = selected.slice(0, 100), errors: BackendRecord[] = [];
  // Legacy bodies live separately in PostgreSQL. Read only missing reasons,
  // with bounded concurrency instead of opening 100 database connections.
  for (let offset = 0; offset < rows.length; offset += 6) {
    errors.push(...await Promise.all(rows.slice(offset, offset + 6).map(async raw => {
      let row = normalizeRequestOutcome(raw);
      const historicalUsage = raw.failure_history_source === 'usage_records';
      let reason = message(historicalUsage ? raw : row);
      if ((!reason || isGenericUpstreamMessage(reason)) && !object(row.error_diagnostics) && !historicalUsage && store.requestLogDetail && typeof row.id === 'string') {
        const detail = await store.requestLogDetail(row.id);
        if (detail) {
          row = normalizeRequestOutcome({ ...row, ...detail });
          reason = message(row);
        }
      }
      reason ??= text(row.block_reason, row.error_code, row.stream_error_code);
      const status = requestStatusCode(row);
      const fallback = `${status ? `HTTP ${status}：` : ''}${historicalUsage ? '历史用量记录；原始请求日志未保留，详细原因无法恢复' : '历史记录未保存详细原因'}`;
      const source = row.block_source || (status === 499 ? 'client' : historicalUsage ? null : row.blocked ? 'gw' : status && status >= 400 ? 'up' : null);
      const diagnostic: BackendRecord = withRequestErrorDiagnostics({ ...row, block_source: source, error_message: reason ?? fallback });
      const safe = safeRequestDetail(diagnostic.error_message ?? reason ?? fallback, 16384).value;
      const savedMessage = typeof safe === 'string' ? safe : JSON.stringify(safe);
      return { id: row.id, trace_id: row.trace_id ?? null, created_at: row.created_at, request_model: row.request_model ?? row.model ?? null,
        response_status: status, block_source: source, block_reason: row.block_reason ?? row.error_code ?? null,
        upstream_error_message: diagnostic.upstream_error_message ?? null, error_diagnostics: diagnostic.error_diagnostics ?? null,
        reason: savedMessage, error_message: savedMessage, stream_terminal_state: row.stream_terminal_state ?? null, failure_history_source: raw.failure_history_source };
    })));
  }
  return { recent_errors: errors, recent_errors_has_more: selected.length > 100 };
}

/** Clear this drawer's historical entries, preserving request logs, detail
 * bodies, accounting and current account health. Mark actual committed rows
 * rather than timestamps so late/in-flight requests remain visible. */
export function clearAccountFailureHistory(state: BackendState, accountId: string, actorId: unknown, at: string) {
  const match = logIndex(state.logs), ids = hiddenUsage(state.settings, accountId);
  const orphanIds = new Set(state.usage.filter(row => belongs(row, accountId) && isFailedAccountRequest(row)
    && !row.account_failure_history_cleared_at && !ids.has(String(row.id)) && !match(row)).map(row => String(row.id)));
  let cleared = 0;
  for (const row of state.logs) {
    if (!belongs(row, accountId) || !isFailedAccountRequest(row) || row.account_failure_history_cleared_at) continue;
    row.account_failure_history_cleared_at = at;
    cleared++;
  }
  // Also remember accounting copies of marked logs so a later global log
  // deletion cannot resurrect previously cleared failures as legacy rows.
  for (const row of state.usage) if (belongs(row, accountId) && isFailedAccountRequest(row)
    && (orphanIds.has(String(row.id)) || match(row)?.account_failure_history_cleared_at)) ids.add(String(row.id));
  rememberUsage(state, accountId, ids, at);
  cleared += orphanIds.size;
  state.auditLogs.push({ id: makeId(), actor_user_id: actorId ?? null, action: 'clear_account_failure_history', resource: 'oauthAccounts', resource_id: accountId, details: { cleared, request_logs_retained: true, usage_records_retained: true }, created_at: at, updated_at: at });
  return { ok: true, cleared, account_id: accountId, cleared_at: at, request_logs_retained: true, usage_records_retained: true };
}

/** Bulk variant for the account list toolbar: same semantics as
 * clearAccountFailureHistory for every account in `accountIds`, but the log
 * index is built once (O(logs + usage)) instead of once per account. */
export function clearAllAccountsFailureHistory(state: BackendState, accountIds: Iterable<string>, actorId: unknown, at: string) {
  const scope = new Set([...accountIds].map(String).filter(Boolean));
  const match = logIndex(state.logs);
  // Mirror belongs(): a row counts for an account via account_id or oauth_account_id.
  const scoped = (row: BackendRecord) => [row.account_id, row.oauth_account_id].map(v => String(v ?? '')).find(v => v && scope.has(v)) ?? '';
  const hidden = new Map<string, Set<string>>();
  const hiddenFor = (accountId: string) => {
    let ids = hidden.get(accountId);
    if (!ids) { ids = hiddenUsage(state.settings, accountId); hidden.set(accountId, ids); }
    return ids;
  };
  const counts = new Map<string, number>();
  const bump = (accountId: string, n = 1) => counts.set(accountId, (counts.get(accountId) ?? 0) + n);
  // Orphans are evaluated before logs are marked, as in the single-account path.
  const orphanIds = new Set<string>();
  for (const row of state.usage) {
    const accountId = scoped(row);
    if (!accountId || !isFailedAccountRequest(row) || row.account_failure_history_cleared_at) continue;
    if (hiddenFor(accountId).has(String(row.id)) || match(row)) continue;
    orphanIds.add(String(row.id)); bump(accountId);
  }
  for (const row of state.logs) {
    const accountId = scoped(row);
    if (!accountId || !isFailedAccountRequest(row) || row.account_failure_history_cleared_at) continue;
    row.account_failure_history_cleared_at = at;
    bump(accountId);
  }
  const touched = new Set<string>();
  for (const row of state.usage) {
    const accountId = scoped(row);
    if (!accountId || !isFailedAccountRequest(row)) continue;
    if (orphanIds.has(String(row.id)) || match(row)?.account_failure_history_cleared_at) {
      const ids = hiddenFor(accountId), before = ids.size;
      ids.add(String(row.id));
      if (ids.size !== before) touched.add(accountId);
    }
  }
  for (const accountId of touched) rememberUsage(state, accountId, hiddenFor(accountId), at);
  const cleared = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const accounts = [...counts.entries()].filter(([, n]) => n > 0).map(([account_id, n]) => ({ account_id, cleared: n }));
  state.auditLogs.push({ id: makeId(), actor_user_id: actorId ?? null, action: 'clear_all_account_failure_history', resource: 'oauthAccounts', resource_id: null,
    details: { cleared, accounts_scanned: scope.size, accounts_cleared: accounts.length, request_logs_retained: true, usage_records_retained: true }, created_at: at, updated_at: at });
  return { ok: true, cleared, accounts_scanned: scope.size, accounts_cleared: accounts.length, accounts, cleared_at: at, request_logs_retained: true, usage_records_retained: true };
}
