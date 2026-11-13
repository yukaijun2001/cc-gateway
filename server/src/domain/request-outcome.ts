type RequestRecord = Record<string, unknown>;
const cancellationCodes = new Set(['client_cancelled', 'client_disconnected']);
const code = (value: unknown) => typeof value === 'string' ? value.trim().toLowerCase() : '';

/** A downstream disconnect is not a policy rejection or an upstream failure.
 * Old releases wrote both uppercase reasons and the misleading source "up". */
export function isClientCancellation(row: RequestRecord): boolean {
  return code(row.status) === 'cancelled'
    || code(row.stream_terminal_state) === 'client_cancelled'
    || [row.block_reason, row.error_code, row.error_message].some(value => cancellationCodes.has(code(value)))
    || Number(row.status_code ?? row.response_status) === 499;
}

export function isBlockedRequest(row: RequestRecord): boolean {
  return !isClientCancellation(row) && Boolean(row.blocked || row.block_reason);
}

/** Historical rows can carry more than one status field. An empty, malformed
 * or stale success alias must not hide a failure saved in another field. */
export function requestStatusCode(row: RequestRecord): number | null {
  const statuses: number[] = [];
  for (const value of [row.status_code, row.response_status, row.statusCode]) {
    if (typeof value !== 'number' && typeof value !== 'string') continue;
    if (!/^[1-9][0-9]{2}$/.test(String(value).trim())) continue;
    statuses.push(Number(value));
  }
  return statuses.find(status => status >= 400) ?? statuses[0] ?? null;
}

/** Failed account-bound requests include semantic SSE failures and caller
 * cancellation; an HTTP 200 stream can still have failed after its headers. */
export function isFailedAccountRequest(row: RequestRecord): boolean {
  return isClientCancellation(row)
    || (requestStatusCode(row) ?? 0) >= 400
    || Boolean(row.blocked || row.block_reason)
    || ['error', 'failed', 'cancelled', 'blocked'].includes(code(row.status))
    || ['failed', 'upstream_error', 'adapter_error', 'incomplete', 'client_cancelled'].includes(code(row.stream_terminal_state));
}

/** Read projection only: preserve historical rows and amounts in storage. */
export function normalizeRequestOutcome<T extends RequestRecord>(row: T): T {
  if (!isClientCancellation(row)) return row;
  return { ...row, status: 'cancelled', status_code: 499, response_status: 499,
    blocked: false, block_reason: null, block_source: 'client',
    error_message: row.error_message || 'client_cancelled',
    stream_client_disconnected: true,
    ...(row.streaming ? { stream_terminal_state: 'client_cancelled' } : {}) };
}
