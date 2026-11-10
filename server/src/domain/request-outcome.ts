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

/** Read projection only: preserve historical rows and amounts in storage. */
export function normalizeRequestOutcome<T extends RequestRecord>(row: T): T {
  if (!isClientCancellation(row)) return row;
  return { ...row, status: 'cancelled', status_code: 499, response_status: 499,
    blocked: false, block_reason: null, block_source: 'client',
    error_message: row.error_message || 'client_cancelled',
    stream_client_disconnected: true,
    ...(row.streaming ? { stream_terminal_state: 'client_cancelled' } : {}) };
}
