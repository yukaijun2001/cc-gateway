import { ApiError, consoleApi } from './client.ts';
import type { ConsoleApiClient } from './client.ts';

export interface AccountReportUpdate { version: string; capturedAt?: number | null }
type Listener = (event: AccountReportUpdate) => void;

/** Parse only report invalidations. Account data still comes from authorized GETs. */
export async function readAccountReportEvents(response: Response, signal: AbortSignal, notify: Listener, eventName = 'account-report-update'): Promise<void> {
  if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) throw new Error('Account report event stream is unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '', event = '', data: string[] = [], dataSize = 0;
  const line = (value: string) => {
    if (value.length + dataSize > 65_536) throw new Error('Account report event frame is too large');
    if (!value) {
      if (event === eventName && data.length) {
        try {
          const payload: unknown = JSON.parse(data.join('\n'));
          if (payload && typeof payload === 'object' && 'version' in payload && typeof payload.version === 'string') {
            const capturedAt = 'capturedAt' in payload && typeof payload.capturedAt === 'number' ? payload.capturedAt : null;
            notify({ version: payload.version, capturedAt });
          }
        } catch { /* A malformed event must not discard subsequent valid frames. */ }
      }
      event = ''; data = []; dataSize = 0;
      return;
    }
    if (value.startsWith(':')) return;
    const colon = value.indexOf(':');
    const field = colon < 0 ? value : value.slice(0, colon);
    let content = colon < 0 ? '' : value.slice(colon + 1);
    if (content.startsWith(' ')) content = content.slice(1);
    if (field === 'event') event = content;
    if (field === 'data') { data.push(content); dataSize += content.length; }
  };
  const drain = (final = false) => {
    let index: number;
    while ((index = buffer.search(/[\r\n]/)) >= 0) {
      if (!final && buffer[index] === '\r' && index === buffer.length - 1) break;
      const value = buffer.slice(0, index);
      buffer = buffer.slice(index + (buffer[index] === '\r' && buffer[index + 1] === '\n' ? 2 : 1));
      line(value);
    }
    if (buffer.length + dataSize > 65_536) throw new Error('Account report event frame is too large');
  };
  const abort = () => { void reader.cancel().catch(() => undefined); };
  // The server sends a heartbeat every 15 seconds. A silent half-open
  // connection should reconnect instead of leaving the view stale forever.
  let idleTimer = setTimeout(abort, 45_000);
  signal.addEventListener('abort', abort, { once: true });
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (signal.aborted) return;
      if (done) { buffer += decoder.decode(); drain(true); return; }
      clearTimeout(idleTimer); idleTimer = setTimeout(abort, 45_000);
      buffer += decoder.decode(value, { stream: true });
      drain();
    }
  } finally {
    clearTimeout(idleTimer);
    signal.removeEventListener('abort', abort);
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

/** One authenticated connection shared by the pool page and every open drawer. */
export function createAccountReportEvents(client: Pick<ConsoleApiClient, 'consumeStream' | 'getIdentityRevision' | 'subscribeIdentity'>, path = '/admin/oauth-accounts/events', eventName = 'account-report-update') {
  const listeners = new Set<Listener>();
  let connection: AbortController | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let failures = 0, denied = false, lastVersion: string | null = null;
  const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';
  const stop = () => {
    if (retry !== null) clearTimeout(retry);
    retry = null;
    const previous = connection; connection = null; previous?.abort();
  };
  const connect = () => {
    if (!listeners.size || !visible() || denied || connection || retry !== null) return;
    const controller = new AbortController(), identity = client.getIdentityRevision();
    lastVersion = null;
    connection = controller;
    const handshakeTimer = setTimeout(() => controller.abort(), 30_000);
    void client.consumeStream(path, {
      headers: { Accept: 'text/event-stream' }, signal: controller.signal,
    }, response => {
      clearTimeout(handshakeTimer);
      return readAccountReportEvents(response, controller.signal, update => {
      if (identity !== client.getIdentityRevision() || controller.signal.aborted) return;
      failures = 0;
      if (lastVersion === update.version) return;
      lastVersion = update.version;
      for (const listener of listeners) listener(update);
      }, eventName);
    }).catch(cause => {
      if (connection === controller && identity === client.getIdentityRevision() && cause instanceof ApiError && [401, 403, 404, 405].includes(cause.status)) denied = true;
    }).finally(() => {
      clearTimeout(handshakeTimer);
      if (connection !== controller) return;
      connection = null;
      if (!listeners.size || !visible() || denied || identity !== client.getIdentityRevision()) return;
      const delay = Math.min(30_000, 1000 * 2 ** Math.min(failures++, 5));
      retry = setTimeout(() => { retry = null; connect(); }, delay + Math.floor(Math.random() * delay / 5));
    });
  };
  const visibilityChanged = () => { if (visible()) { failures = 0; lastVersion = null; connect(); } else stop(); };
  client.subscribeIdentity(() => {
    stop(); listeners.clear(); denied = false; failures = 0; lastVersion = null;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibilityChanged);
  });
  return {
    subscribe(listener: Listener) {
      if (!listeners.size && typeof document !== 'undefined') document.addEventListener('visibilitychange', visibilityChanged);
      listeners.add(listener); connect();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          stop(); denied = false; failures = 0; lastVersion = null;
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibilityChanged);
        }
      };
    },
  };
}
export const accountReportEvents = createAccountReportEvents(consoleApi);
