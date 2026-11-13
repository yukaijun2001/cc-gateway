import { safeRequestDetail } from './request-detail.js';
import { isClientCancellation, requestStatusCode } from './request-outcome.js';

type Row = Record<string, unknown>;
const object = (value: unknown): value is Row => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (...values: unknown[]) => values.find((value): value is string => typeof value === 'string' && value.trim().length > 0);
const statusCode = (value: unknown) => /^(?:[1-5][0-9]{2})$/.test(String(value ?? '')) ? Number(value) : null;
const retryCount = (value: unknown) => value !== null && value !== undefined && value !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
const errorType = (value: unknown) => typeof value === 'string' && /^[a-z][a-z0-9_]{0,99}$/.test(value) ? value : null;
const safeText = (value: unknown, limit = 16384): string | null => {
  if (typeof value !== 'string' || !value.trim()) return null;
  // Wrap text so a numeric Retry-After (or JSON-looking message) stays text.
  const safe = safeRequestDetail({ value }, limit).value;
  return object(safe) && typeof safe.value === 'string' ? safe.value : null;
};

export function isGenericUpstreamMessage(value: unknown): boolean {
  return typeof value !== 'string' || !value.trim() || /^(?:error|unknown(?:[ _-]error)?|request failed|upstream error|api_error|rate_limit_error|overloaded_error)[.!]?$/i.test(value.trim());
}

export interface UpstreamErrorDiagnostics {
  version: 1; source: 'upstream'; status: number | null; http_status: number | null;
  error_type: string | null; message: string | null; request_id: string | null;
  retry_count: number | null; retry_after: string | null; stream: boolean;
}

function header(headers: unknown, name: string): string | undefined {
  if (headers instanceof Headers) return headers.get(name) ?? undefined;
  if (!object(headers)) return undefined;
  return text(Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1]);
}
function responseError(value: unknown): Row {
  if (object(value)) return value;
  if (typeof value !== 'string') return {};
  try { const parsed: unknown = JSON.parse(value); return object(parsed) ? parsed : {}; } catch { /* saved SSE or non-JSON response */ }
  for (const frame of value.split(/\r?\n\r?\n/)) {
    const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
    try { const parsed: unknown = JSON.parse(data); if (object(parsed) && parsed.type === 'error') return parsed; } catch { /* partial/non-JSON frame */ }
  }
  return {};
}

/** A small allowlist of observed facts, independent of full-detail logging.
 * Do not infer quota exhaustion, account suspension or an egress ban from 429. */
export function createUpstreamErrorDiagnostics({ status, httpStatus = status, body, headers, retries, stream = false }: {
  status: unknown; httpStatus?: unknown; body?: unknown; headers?: unknown; retries?: unknown; stream?: boolean;
}): UpstreamErrorDiagnostics {
  const parsed = responseError(body), error = object(parsed.error) ? parsed.error : {};
  const requestId = text(header(headers, 'request-id'), header(headers, 'x-request-id'), parsed.request_id);
  return { version: 1, source: 'upstream', status: statusCode(status), http_status: statusCode(httpStatus),
    error_type: errorType(error.type), message: safeText(text(error.message, parsed.message, typeof parsed.error === 'string' ? parsed.error : undefined, parsed.raw)),
    request_id: requestId ? safeText(requestId.replace(/[\r\n\0]/g, '').slice(0, 200), 1024) : null,
    retry_count: retryCount(retries), retry_after: safeText(header(headers, 'retry-after')?.replace(/[\r\n\0]/g, '').slice(0, 160), 1024), stream };
}

export function formatUpstreamError(diagnostic: UpstreamErrorDiagnostics): string {
  const type = diagnostic.error_type ? `（${diagnostic.error_type}）` : '';
  const status = diagnostic.http_status ?? diagnostic.status;
  const summary = diagnostic.stream && status !== null && status < 400
    ? `上游流式响应中返回错误（HTTP ${status}）${type}`
    : status !== null ? `上游返回 HTTP ${status}${type}` : `上游返回错误${type}`;
  const generic = isGenericUpstreamMessage(diagnostic.message);
  const lines = [summary + (generic ? diagnostic.status === 429 ? '，未提供具体限制原因。' : '，未提供具体错误原因。' : '。')];
  if (diagnostic.message) lines.push(`原始消息：${diagnostic.message}`);
  else lines.push('原始消息：未保存或上游未提供');
  if (diagnostic.request_id) lines.push(`上游请求 ID：${diagnostic.request_id}`);
  if (diagnostic.retry_count !== null) lines.push(`重试次数：${diagnostic.retry_count}`);
  if (diagnostic.retry_after !== null) lines.push(`上游 Retry-After：${diagnostic.retry_after}`);
  return lines.join('\n');
}

/** Pure read projection: old raw rows and billing records are never rewritten.
 * Existing bodies may supplement generic messages, but list reads need no N+1. */
export function withRequestErrorDiagnostics<T extends Row>(row: T): T {
  if (isClientCancellation(row) || row.block_source === 'gw' || row.block_source === 'client' || row.response_source === 'gateway') return row;
  const saved = object(row.error_diagnostics) ? row.error_diagnostics : null;
  if (row.block_source !== 'up' && (row.blocked === true || !saved && row.block_reason && !row.block_source && row.response_source !== 'upstream')) return row;
  const status = requestStatusCode(row) ?? statusCode(saved?.status);
  const legacyStreamFailure = row.streaming === true && ['error', 'failed', 'upstream_error', 'adapter_error'].some(value => row.status === value || row.stream_terminal_state === value)
    && responseError(row.response_body).type === 'error';
  if (!saved && !legacyStreamFailure && (status === null || status < 400)) return row;
  const parsed = createUpstreamErrorDiagnostics({ status, httpStatus: row.upstream_http_status ?? status, body: row.response_body, headers: row.response_headers,
    retries: row.retry_count ?? (Array.isArray(row.upstream_attempts) && row.upstream_attempts.length ? row.upstream_attempts.length - 1 : undefined),
    stream: legacyStreamFailure || Boolean(row.upstream_http_status && Number(row.upstream_http_status) < 400 && row.streaming) });
  // A saved null means the upstream supplied no message. Do not reinterpret
  // the formatted display text as raw content on the next read projection.
  const original = saved && Object.hasOwn(saved, 'message') ? text(row.upstream_error_message, saved.message)
    : text(row.upstream_error_message, row.error_message);
  const message = !isGenericUpstreamMessage(original) ? original : parsed.message ?? original;
  const diagnostic: UpstreamErrorDiagnostics = { ...parsed,
    status: statusCode(saved?.status) ?? parsed.status, http_status: statusCode(saved?.http_status) ?? parsed.http_status,
    error_type: errorType(saved?.error_type) ?? errorType(row.upstream_error_type) ?? parsed.error_type,
    message: safeText(message), request_id: safeText(saved?.request_id, 1024) ?? parsed.request_id,
    retry_count: retryCount(saved?.retry_count) ?? parsed.retry_count, retry_after: safeText(saved?.retry_after, 1024) ?? parsed.retry_after, stream: saved?.stream === true || parsed.stream };
  // Preserve useful old free-text reasons if no new facts were retained.
  // New records always carry the explicit summary and request correlation.
  const enrich = !!saved || isGenericUpstreamMessage(original) || !!diagnostic.error_type || !!diagnostic.request_id || diagnostic.retry_after !== null;
  if (!enrich) return row;
  return { ...row, upstream_error_message: diagnostic.message, error_diagnostics: diagnostic, error_message: formatUpstreamError(diagnostic) };
}
