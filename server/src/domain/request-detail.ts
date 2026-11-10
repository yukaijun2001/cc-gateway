import type { IncomingMessage } from 'node:http';
import type { GatewayRecord, GatewayRow, GatewayStore } from './claude-gateway-contracts.js';

export const REQUEST_DETAIL_FIELDS = ['request_headers_in', 'request_headers_out', 'request_body', 'request_body_out', 'response_headers', 'response_body', 'upstream_attempts'] as const;
export type RequestDetailMode = 'basic' | 'always' | 'errors_only' | 'errors_only_no_success' | 'full';
const MODES = new Set(['basic', 'always', 'errors_only', 'errors_only_no_success', 'full']);
const secretKey = /^(?:authorization|proxy[-_]authorization|cookie|set[-_]cookie|x[-_]api[-_]key|api[-_]key|access[-_]token|refresh[-_]token|session[-_]key|password|passwd|secret|client[-_]secret|token|.*_enc|x-account-runtime-.*token|x-runtime-proxy|x-runtime-tls-profile|x-csrf-token|x-auth-token)$/i;
const record = (value: unknown): value is GatewayRecord => !!value && typeof value === 'object' && !Array.isArray(value);

/** Credential-redacted, bounded snapshots. They never change the actual request. */
export function safeRequestDetail(value: unknown, maxBytes = 131072, privateValues: string[] = []): { value: unknown; truncated: boolean; original_bytes: number } {
  let remaining = maxBytes, original = 0, truncated = false, nodes = 0;
  const secrets = [...new Set(privateValues.filter(value => value.length >= 6))];
  const cleanText = (text: string) => {
    let result = text;
    for (const secret of secrets) result = result.split(secret).join('[REDACTED]');
    return result.replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
      .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|sess_[A-Za-z0-9_-]{12,})\b/g, '[REDACTED]')
      .replace(/(https?|socks5h?):\/\/[^\s/@]+:[^\s/@]+@/gi, '$1://[REDACTED]@');
  };
  const visit = (input: unknown, depth = 0): unknown => {
    if (++nodes > 12000 || depth > 32 || remaining <= 0) { truncated = true; return '[TRUNCATED]'; }
    if (typeof input === 'string') {
      const text = cleanText(input); const size = Buffer.byteLength(text); original += size;
      if (size > remaining) { const out = Buffer.from(text).subarray(0, Math.max(0, remaining - 40)).toString('utf8'); remaining = 0; truncated = true; return out + '\n[TRUNCATED]'; }
      remaining -= size; return text;
    }
    if (Array.isArray(input)) {
      const out: unknown[] = [];
      for (const item of input) { if (remaining <= 0 || nodes > 12000) { truncated = true; out.push('[TRUNCATED]'); break; } out.push(visit(item, depth + 1)); }
      return out;
    }
    if (record(input)) {
      const out: GatewayRecord = {};
      for (const [key, item] of Object.entries(input)) {
        if (remaining <= 0 || nodes > 12000) { truncated = true; out._truncated = true; break; }
        const keyBytes = Buffer.byteLength(key) + 4;
        if (keyBytes > remaining || key.length > 1024) { truncated = true; out._truncated = true; break; }
        remaining -= keyBytes;
        if (secretKey.test(key)) out[key] = '[REDACTED]';
        else if (key === 'data' && input.type === 'base64' || key === 'signature' || key === 'data' && input.type === 'redacted_thinking') out[key] = '[OMITTED binary/signature]';
        else out[key] = visit(item, depth + 1);
      }
      return out;
    }
    remaining -= 8; return input;
  };
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); }
    catch {
      // SSE JSON needs the same structural masking as a JSON response. Merely
      // masking Bearer strings would retain signature_delta or password keys.
      if (/(?:^|\n)data:/.test(value)) {
        const frames: string[] = [];
        for (const frame of value.split(/\r?\n\r?\n/)) {
          if (remaining <= 0 || nodes > 12000) { truncated = true; frames.push('[TRUNCATED]'); break; }
          const lines = frame.split(/\r?\n/), data = lines.filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
          let captured: string;
          try { captured = JSON.stringify(visit(JSON.parse(data))); }
          catch { captured = data === '[DONE]' ? '[DONE]' : '[OMITTED incomplete/non-JSON SSE data]'; if (data) truncated = true; }
          const metadata = lines.filter(line => !line.startsWith('data:')).map(line => String(visit(line))).join('\n');
          frames.push(metadata + (data ? `${metadata ? '\n' : ''}data: ${captured}` : ''));
        }
        return { value: frames.join('\n\n'), truncated, original_bytes: original };
      }
    }
  }
  return { value: visit(parsed), truncated, original_bytes: original };
}

export function withoutRequestDetail<T extends GatewayRecord>(row: T): T {
  const result = { ...row };
  for (const key of REQUEST_DETAIL_FIELDS) delete result[key];
  return result;
}
export function extractRequestDetail(row: GatewayRecord): GatewayRecord {
  return Object.fromEntries(REQUEST_DETAIL_FIELDS.filter(key => row[key] !== undefined).map(key => [key, row[key]]));
}
export function requestDetailState(row: GatewayRecord): GatewayRecord {
  if (record(row.detail_capture)) return row.detail_capture;
  return { version: 1, mode: null, state: REQUEST_DETAIL_FIELDS.some(key => row[key] != null) ? 'legacy_available' : 'legacy', truncated_fields: [] };
}

export class RequestDetailCapture {
  readonly mode: RequestDetailMode;
  private readonly limit: number;
  private readonly values: string[] = [];
  private readonly fields: GatewayRecord = {};
  private readonly metadata: GatewayRecord;
  private readonly truncated = new Set<string>();
  private readonly attempts: GatewayRecord[] = [];
  private chunks: Buffer[] = [];
  private capturedBytes = 0;
  private upstreamBytes = 0;
  private clientBytes = 0;
  private hasResponse = false;
  private firstChunkMs: number | null = null;
  private lastChunkMs: number | null = null;
  private readonly started = Date.now();
  private readonly collecting: boolean;
  constructor(mode: RequestDetailMode, req: IncomingMessage, payload: GatewayRecord, traceId: string, collecting = true) {
    this.mode = mode; this.collecting = collecting && mode !== 'basic'; this.limit = mode === 'full' ? 524288 : 131072;
    this.metadata = { method: req.method || 'POST', path: String(req.url || '/v1/messages').split('?')[0], operation_id: traceId, root_trace_id: traceId, parent_trace_id: null, is_root: true, request_family_in: 'anthropic_messages', request_family_out: 'anthropic_messages', shape_profile_in: 'anthropic_messages' };
    for (const [key, value] of Object.entries(req.headers)) if (secretKey.test(key)) for (const item of Array.isArray(value) ? value : [value]) if (typeof item === 'string') this.values.push(item, item.replace(/^Bearer\s+/i, ''));
    if (this.collecting) { this.put('request_headers_in', req.headers); this.put('request_body', payload); }
  }
  private put(key: string, value: unknown) {
    if (!this.collecting) return;
    const safe = safeRequestDetail(value, this.limit, this.values);
    this.fields[key] = safe.value;
    if (safe.truncated) this.truncated.add(key);
  }
  select(account: GatewayRow, groupId: unknown, sessionId: string, mode: string, rewritten: boolean) {
    Object.assign(this.metadata, { oauth_account_name: account.name || account.email || account.id, selected_group_id: groupId || account.group_id || (Array.isArray(account.group_ids) ? account.group_ids[0] : null), session_key: sessionId, shape_profile_out: mode, shape_reason: { rewrite_mode: mode, rewritten }, inference_backend: account.inference_backend || 'native' });
  }
  outbound(headers: Record<string, string>, body: GatewayRecord, endpoint: string) {
    for (const [key, value] of Object.entries(headers)) if (secretKey.test(key)) this.values.push(value, value.replace(/^Bearer\s+/i, ''));
    this.put('request_headers_out', headers); this.put('request_body_out', body);
    if (this.collecting && this.attempts.length < 10) this.attempts.push({ attempt: this.attempts.length + 1, account_name: this.metadata.oauth_account_name, endpoint: endpoint.split('?')[0], runtime: this.metadata.inference_backend, status: null });
    this.chunks = []; this.capturedBytes = 0; this.upstreamBytes = 0; this.clientBytes = 0; this.hasResponse = false;
    this.firstChunkMs = null; this.lastChunkMs = null;
    delete this.fields.response_headers; delete this.fields.response_body;
  }
  response(response: Response) {
    this.hasResponse = true; this.put('response_headers', Object.fromEntries(response.headers));
    const last = this.attempts.at(-1); if (last) { last.status = response.status; last.request_id = response.headers.get('request-id') || response.headers.get('x-request-id'); }
  }
  body(text: string) { this.upstreamBytes = Buffer.byteLength(text); this.put('response_body', text); }
  chunk(value: Uint8Array) {
    this.upstreamBytes += value.byteLength;
    this.lastChunkMs = Math.max(0, Date.now() - this.started); this.firstChunkMs ??= this.lastChunkMs;
    if (!this.collecting || this.capturedBytes >= this.limit) { if (this.collecting) this.truncated.add('response_body'); return; }
    const bounded = Buffer.from(value).subarray(0, this.limit - this.capturedBytes); this.chunks.push(bounded); this.capturedBytes += bounded.length;
    if (bounded.length < value.byteLength) this.truncated.add('response_body');
  }
  sent(value: string) { this.clientBytes += Buffer.byteLength(value); }
  gatewayResponse(body: unknown, headers: GatewayRecord = {}) { if (!this.hasResponse) { this.put('response_headers', { 'content-type': 'application/json; charset=utf-8', ...headers }); this.put('response_body', body); } }
  snapshot(input: GatewayRecord, stream?: { completed: boolean; sawMessageStop: boolean; lastEvent: string | null; lastEventMs: number | null } | null): GatewayRecord {
    const failed = Number(input.status_code || 0) >= 400 || input.status === 'cancelled' || Boolean(stream && !stream.completed);
    const include = this.collecting && (['always', 'full'].includes(this.mode) || failed);
    if (include && this.chunks.length) this.put('response_body', Buffer.concat(this.chunks).toString('utf8'));
    const terminal = input.stream_terminal_state || (input.status === 'cancelled' ? 'client_cancelled' : input.status === 'error' ? 'upstream_error' : stream?.completed ? 'completed' : 'incomplete');
    const streamFields = stream ? { stream_saw_message_stop: stream.sawMessageStop, stream_terminal_state: terminal, stream_error_code: input.status === 'error' ? input.block_reason || input.error_message || null : stream.completed ? null : input.status === 'cancelled' ? 'client_cancelled' : 'stream_missing_message_stop', stream_diagnostics: { terminal_state: terminal, last_upstream_event: stream.lastEvent, last_client_event: this.clientBytes ? stream.lastEvent : null, last_upstream_event_ms: stream.lastEventMs, bytes_from_upstream: this.upstreamBytes, bytes_to_client: this.clientBytes, first_chunk_ms: this.firstChunkMs, last_chunk_ms: this.lastChunkMs } } : { stream_saw_message_stop: null };
    const capturedFields: GatewayRecord = include ? { ...this.fields, upstream_attempts: this.attempts } : {};
    // Text/SSE can echo credentials. Apply the final known-secret set after
    // all attempts and before any snapshot is persisted or published.
    for (const [key, value] of Object.entries(capturedFields)) {
      const safe = safeRequestDetail(value, this.limit, this.values); capturedFields[key] = safe.value;
      if (safe.truncated) this.truncated.add(key);
    }
    const state = include ? this.truncated.size ? 'truncated' : 'captured' : this.mode === 'basic' ? 'basic' : 'errors_only_skipped';
    return { ...this.metadata, response_source: this.hasResponse ? 'upstream' : 'gateway', ...streamFields, detail_capture: { version: 1, mode: this.mode, state, truncated_fields: [...this.truncated], field_limit_bytes: this.limit, upstream_response_received: this.hasResponse }, ...capturedFields };
  }
}
export async function createRequestDetailCapture(store: GatewayStore, req: IncomingMessage, payload: GatewayRecord, traceId: string, category: string): Promise<RequestDetailCapture> {
  let mode: RequestDetailMode = 'basic', enabled = true;
  try {
    const rows = await store.collection('settings');
    const raw = rows.find(row => row.key === 'request_log_detail_mode')?.value;
    if (MODES.has(String(raw))) mode = raw as RequestDetailMode;
    const categories = rows.find(row => row.key === 'request_log_categories')?.value;
    const key = category === 'derived' ? 'record_derived_requests' : 'record_message_requests';
    if (record(categories) && [false, 'false', 0, '0'].includes(categories[key] as string | number | boolean)) enabled = false;
    if (!enabled) mode = 'basic';
  } catch { /* unavailable settings must never enable detailed content capture */ }
  return new RequestDetailCapture(mode, req, payload, traceId, enabled);
}
