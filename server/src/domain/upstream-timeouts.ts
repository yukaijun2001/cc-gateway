import type { IncomingMessage, ServerResponse } from 'node:http';

export interface UpstreamTimeouts {
  connectMs: number;
  headerMs: number;
  idleMs: number;
  totalMs: number;
}

const TIMEOUT_CODES = new Set(['upstream_connect_timeout', 'upstream_header_timeout', 'upstream_idle_timeout', 'upstream_total_timeout']);
export function upstreamTimeouts(env: NodeJS.ProcessEnv = process.env): UpstreamTimeouts {
  const value = (name: string, fallback: number, unlimited = false) => {
    const n = Number(env[name]);
    return env[name]?.trim() && Number.isSafeInteger(n) && n >= (unlimited ? 0 : 1) && n <= (unlimited ? 2_147_483_000 : 900000) ? n : fallback;
  };
  return {
    connectMs: value('CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS', 30000),
    headerMs: value('CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS', 600000),
    idleMs: value('CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS', 600000),
    totalMs: value('CLAUDE_UPSTREAM_TIMEOUT_MS', 0, true),
  };
}

export function upstreamError(code: string) {
  return Object.assign(new Error(code), { code, status: code === 'client_cancelled' ? 499 : TIMEOUT_CODES.has(code) ? 504 : 502 });
}

function knownFailure(cause: unknown): cause is ReturnType<typeof upstreamError> {
  const code = (cause as { code?: unknown } | null)?.code;
  return typeof code === 'string' && (TIMEOUT_CODES.has(code) || code === 'client_cancelled' || code === 'upstream_aborted');
}

/** Preserve our explicit reason through fetch and subprocess AbortErrors. */
export function inferenceFailure(cause: unknown, signal?: AbortSignal): Error {
  if (signal?.aborted && knownFailure(signal.reason)) return signal.reason;
  if (knownFailure(cause)) return cause;
  // Node fetch wraps undici's phase code in `cause`; preserve the phase
  // through Native and Worker hops without returning private endpoints.
  let current: unknown = cause; const seen = new Set<unknown>();
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current);
    if (knownFailure(current)) return current;
    const value = current as { code?: unknown; message?: unknown; cause?: unknown };
    const code = String(value.code || '');
    if (code === 'UND_ERR_CONNECT_TIMEOUT') return upstreamError('upstream_connect_timeout');
    if (code === 'UND_ERR_HEADERS_TIMEOUT') return upstreamError('upstream_header_timeout');
    if (code === 'UND_ERR_BODY_TIMEOUT') return upstreamError('upstream_idle_timeout');
    current = value.cause;
  }
  if ((cause as { name?: string } | null)?.name === 'AbortError') return upstreamError('upstream_aborted');
  return cause instanceof Error ? cause : new Error('upstream_request_failed');
}

export function transportAbortError(signal?: AbortSignal | null): Error {
  return signal?.aborted && knownFailure(signal.reason) ? signal.reason : new DOMException('aborted', 'AbortError');
}

/** One total budget across retries, and a separate reason for downstream loss. */
export function inferenceAbort(req: IncomingMessage, res: ServerResponse, totalMs: number): { signal: AbortSignal; abort(reason: Error): void; disconnectEvent(): string | null; cleanup(): void } {
  const controller = new AbortController();
  let disconnect: string | null = null;
  const cancel = (event: string) => {
    if (controller.signal.aborted) return;
    disconnect = event;
    controller.abort(upstreamError('client_cancelled'));
  };
  const aborted = () => cancel('request_aborted');
  const close = () => { if (!res.writableEnded) cancel('response_closed'); };
  const timer = totalMs > 0 ? setTimeout(() => controller.abort(upstreamError('upstream_total_timeout')), totalMs) : undefined;
  req.once('aborted', aborted);
  res.once('close', close);
  if (req.aborted || res.destroyed) cancel('connection_already_closed');
  return {
    signal: controller.signal,
    abort: reason => controller.abort(reason),
    disconnectEvent: () => disconnect,
    cleanup() { clearTimeout(timer); req.off('aborted', aborted); res.off('close', close); },
  };
}

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) { void promise.catch(() => {}); return Promise.reject(transportAbortError(signal)); }
  return new Promise((resolve, reject) => {
    const abort = () => { signal.removeEventListener('abort', abort); reject(transportAbortError(signal)); };
    signal.addEventListener('abort', abort, { once: true });
    promise.then(value => { signal.removeEventListener('abort', abort); resolve(value); }, cause => { signal.removeEventListener('abort', abort); reject(cause); });
  });
}

export type TimedFetchOptions = RequestInit & { timeouts?: UpstreamTimeouts; proxyUrl?: string; tlsProfile?: unknown };
type Fetcher = (url: string, options: TimedFetchOptions) => Promise<Response>;

/** Header wait ends at headers; only time spent waiting for body data is idle.
 * No prefetch: downstream backpressure must not count as upstream inactivity.
 * The total budget is never renewed by keepalives or response chunks. */
export async function fetchWithTimeouts(fetcher: Fetcher, url: string, options: TimedFetchOptions, policy: UpstreamTimeouts): Promise<Response> {
  const controller = new AbortController();
  const parent = options.signal;
  const abort = () => controller.abort(transportAbortError(parent));
  parent?.addEventListener('abort', abort, { once: true });
  if (parent?.aborted) abort();
  const total = policy.totalMs > 0 ? setTimeout(() => controller.abort(upstreamError('upstream_total_timeout')), policy.totalMs) : undefined;
  const header = setTimeout(() => controller.abort(upstreamError('upstream_header_timeout')), policy.headerMs);
  let idle: ReturnType<typeof setTimeout> | undefined;
  const cleanup = () => { clearTimeout(total); clearTimeout(header); clearTimeout(idle); parent?.removeEventListener('abort', abort); };
  try {
    controller.signal.throwIfAborted();
    const pending = fetcher(url, { ...options, timeouts: policy, signal: controller.signal });
    // A fetch implementation that resolves after cancellation must not leak its body.
    void pending.then(response => { if (controller.signal.aborted) void response.body?.cancel().catch(() => {}); }, () => {});
    const response = await abortable(pending, controller.signal);
    clearTimeout(header);
    if (!response.body) { cleanup(); return response; }
    const reader = response.body.getReader();
    const body = new ReadableStream<Uint8Array>({
      async pull(output) {
        idle = setTimeout(() => controller.abort(upstreamError('upstream_idle_timeout')), policy.idleMs);
        try {
          const chunk = await abortable(reader.read(), controller.signal);
          clearTimeout(idle);
          if (chunk.done) { cleanup(); reader.releaseLock(); output.close(); }
          else output.enqueue(chunk.value);
        } catch (cause) {
          const error = inferenceFailure(cause, controller.signal);
          void reader.cancel(error).catch(() => {});
          cleanup();
          output.error(error);
        }
      },
      cancel(reason) {
        controller.abort(upstreamError('client_cancelled'));
        cleanup();
        return reader.cancel(reason);
      },
    }, { highWaterMark: 0 });
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  } catch (cause) {
    cleanup();
    throw inferenceFailure(cause, controller.signal);
  }
}
