/** Console HTTP transport. Data-plane sk keys never enter this auth client. */
import { createSessionBinding } from './session-binding.ts';
import { cacheableConsoleRead, canonicalConsolePath, consolePrincipalScope } from './console-read-paths.ts';
export interface TokenResponse { access_token?: string }
export type RequestOptions = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> };
export interface TokenStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
export interface ClientEnvironment {
  fetch(input: string, options: RequestInit): Promise<Response>;
  storage(): TokenStorage | null;
  decodeBase64(value: string): string;
  now(): number;
  schedule(callback: () => void, delay: number): ReturnType<typeof setTimeout>;
  cancel(timer: ReturnType<typeof setTimeout>): void;
  redirectToLogin(): void;
}
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: unknown;
  constructor(status: number, code: string, message: string, detail?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}
const publicAuthPaths = new Set(['/auth/admin-login', '/auth/login', '/auth/register-password', '/auth/send-code', '/auth/verify-code', '/auth/complete-register', '/auth/2fa/verify', '/auth/methods']);
export const browserClientEnvironment: ClientEnvironment = {
  fetch: (input, options) => globalThis.fetch(input, options),
  storage: () => typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage,
  decodeBase64: value => globalThis.atob(value),
  now: () => Date.now(),
  schedule: (callback, delay) => setTimeout(callback, delay),
  cancel: timer => clearTimeout(timer),
  redirectToLogin: () => {
    if (typeof window === 'undefined') return;
    const target = '/auth?mode=password-login';
    if (window.location.pathname !== '/auth' || window.location.search !== '?mode=password-login') window.location.replace(target);
  },
};
function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {};
}
export async function responseError(response: Response): Promise<ApiError> {
  const fallback = `HTTP ${response.status}`;
  const body: unknown = await response.json().catch(() => ({ error: fallback }));
  const fields = object(body);
  const code = typeof fields.error === 'string' && fields.error ? fields.error : fallback;
  const message = typeof fields.message === 'string' && fields.message || typeof fields.detail === 'string' && fields.detail || code;
  return new ApiError(response.status, code, message, body);
}
export function createConsoleApiClient(environment: ClientEnvironment = browserClientEnvironment) {
  let token: string | null | undefined = environment.storage()?.getItem('access_token') ?? null;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  let refreshing: Promise<boolean> | null = null;
  let generation = 0;
  let cacheRevision = 0;
  let uncachedId = 0;
  let readSequence = 0;
  let dataRevision = 0;
  const latestRead = new Map<string, number>();
  const sessionBinding = createSessionBinding(token);
  let verifiedPrincipal: { id: string; generation: number; scope: string } | null = null;
  const streams = new Set<AbortController>();
  const identityListeners = new Set<() => void>();
  const invalidationListeners = new Set<() => void>();
  const dataListeners = new Set<() => void>();
  const pending = new Map<string, { controller: AbortController; promise: Promise<unknown>; consumers: number; background: boolean }>();
  const cache = new Map<string, { expires: number; value: unknown; capturedAt: number; bytes: number }>();
  const publicConfig = new Set(['/auth/methods', '/auth/features', '/public/console-identifier']);
  const abortError = () => new DOMException('Request cancelled', 'AbortError');
  const dataKey = (kind: string, path: string) => `${generation}:${cacheRevision}:${kind}:${canonicalConsolePath(path)}`;
  const emitData = () => { dataRevision++; for (const listener of dataListeners) listener(); };
  function invalidate() { cacheRevision++; cache.clear(); latestRead.clear(); emitData(); for (const listener of invalidationListeners) listener(); }
  function saveRead(kind: string, path: string, value: unknown, capturedAt = environment.now()) {
    const bytes = JSON.stringify(value)?.length ?? 0;
    if (bytes > 1024 * 1024) return;
    while (cache.size >= 160 || [...cache.values()].reduce((sum, entry) => sum + entry.bytes, 0) + bytes > 4 * 1024 * 1024) cache.delete(cache.keys().next().value!);
    const key = dataKey(kind, path), previous = cache.get(key);
    if (previous && previous.capturedAt > capturedAt) return;
    const pathname = new URL(path, 'http://console.local').pathname;
    const ttl = publicConfig.has(path) ? 30_000 : ['/admin/host-metrics','/admin/request-logs','/me/logs'].includes(pathname) ? 1000 : 10_000;
    cache.set(key, { value: structuredClone(value), capturedAt, bytes, expires: environment.now() + ttl });
    emitData();
  }
  function cancelPageRequests() {
    for (const [key, entry] of pending) if (!entry.background) { pending.delete(key); entry.controller.abort(); }
  }
  function cancelRefresh() {
    if (refreshTimer !== null) environment.cancel(refreshTimer);
    refreshTimer = null;
  }
  function expiresAt(value: string): number | null {
    try {
      const segment = value.split('.')[1];
      if (segment === undefined) return null;
      const body: unknown = JSON.parse(environment.decodeBase64(segment));
      const expiry = object(body).exp;
      return typeof expiry === 'number' ? expiry * 1000 : null;
    } catch { return null; }
  }
  function scheduleRefresh(value: string) {
    cancelRefresh();
    const expiry = expiresAt(value);
    if (!expiry) return;
    const identity = generation;
    refreshTimer = environment.schedule(() => {
      refreshTimer = null;
      void refresh().then(ok => { if (!ok && identity === generation) { setToken(null); environment.redirectToLogin(); } });
    }, Math.max(0, expiry - environment.now() - 120_000));
  }
  function setToken(value: string | null | undefined) {
    const changed = value !== token;
    if (changed) {
      verifiedPrincipal = null; sessionBinding.replace(value);
      generation++; invalidate(); refreshing = null;
      for (const entry of pending.values()) entry.controller.abort();
      pending.clear();
      for (const controller of streams) controller.abort();
      streams.clear();
    }
    token = value;
    const storage = environment.storage();
    if (value) { storage?.setItem('access_token', value); scheduleRefresh(value); }
    else { storage?.removeItem('access_token'); cancelRefresh(); }
    if (changed) for (const listener of identityListeners) listener();
  }
  async function performRefresh(): Promise<boolean> {
    const identity = generation;
    try {
      const response = await environment.fetch('/api/auth/refresh', {
        method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include',
      });
      if (identity !== generation) return false;
      if (response.ok) {
        const body = await response.json() as TokenResponse;
        if (identity !== generation || !body.access_token) return false;
        // A refresh keeps the current identity; do not cancel its own request.
        token = body.access_token;
        sessionBinding.refresh(token);
        if (token) { environment.storage()?.setItem('access_token', token); scheduleRefresh(token); }
        cache.clear(); emitData();
        return true;
      }
    } catch { return false; }
    return false;
  }
  function refresh(): Promise<boolean> {
    if (!refreshing) {
      const current = performRefresh().finally(() => { if (refreshing === current) refreshing = null; });
      refreshing = current;
    }
    return refreshing;
  }
  async function request<T>(path: string, options: RequestOptions, parse: (response: Response) => Promise<T>): Promise<T> {
    const identity = generation;
    const checkActive = () => { if (options.signal?.aborted || identity !== generation) throw abortError(); };
    const parseActive = async (response: Response) => {
      const value = await parse(response);
      if (path === '/auth/me') {
        checkActive();
        const actor = object(value);
        if (typeof actor.id === 'string') {
          const scope = consolePrincipalScope(actor);
          if (verifiedPrincipal && verifiedPrincipal.scope !== scope) invalidate();
          verifiedPrincipal = { id: actor.id, generation: identity, scope };
        }
      }
      return value;
    };
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await environment.fetch(`/api${path}`, { ...options, headers, credentials: 'include' });
    checkActive();
    if (response.status === 401) {
      if (publicAuthPaths.has(path)) throw await responseError(response);
      const refreshed = await refresh();
      checkActive();
      if (refreshed) {
        headers.Authorization = `Bearer ${token}`;
        const retry = await environment.fetch(`/api${path}`, { ...options, headers, credentials: 'include' });
        checkActive();
        if (!retry.ok) { if ([401, 403].includes(retry.status)) invalidate(); throw await responseError(retry); }
        return parseActive(retry);
      }
      setToken(null);
      if (!path.includes('/auth/')) environment.redirectToLogin();
      throw new ApiError(401, 'session_expired', 'Session expired');
    }
    if (!response.ok) { if ([403].includes(response.status)) invalidate(); throw await responseError(response); }
    return parseActive(response);
  }
  function read<T>(kind: string, path: string, options: RequestOptions, parse: (response: Response) => Promise<T>): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    if (method !== 'GET' || options.body || options.headers) {
      if (method !== 'GET' && method !== 'HEAD') invalidate();
      return request(path, options, parse).finally(() => { if (method !== 'GET' && method !== 'HEAD') invalidate(); });
    }
    if (options.signal?.aborted) return Promise.reject(abortError());
    const epoch = generation;
    const version = cacheRevision;
    const bypass = options.cache === 'no-store' || options.cache === 'reload';
    const key = `${dataKey(kind, path)}${bypass ? `:uncached:${++uncachedId}` : ''}`;
    const handoff = !bypass ? primed.get(key) : undefined;
    if (handoff) {
      primed.delete(key);
      if (handoff.expires > environment.now()) return takePrimed<T>(handoff.promise as Promise<T>, () => read(kind, path, options, parse), options.signal);
    }
    const saved = !bypass && cache.get(key);
    if (saved && saved.expires > environment.now()) return Promise.resolve(structuredClone(saved.value) as T);
    let entry = !bypass ? pending.get(key) : undefined;
    if (!entry) {
      const controller = new AbortController();
      const sequence = ++readSequence, resourceKey = `${kind}:${canonicalConsolePath(path)}`;
      latestRead.set(resourceKey, sequence);
      entry = { controller, consumers: 0, background: path.startsWith('/auth/') || publicConfig.has(path) || path === '/admin/settings/console-identifier', promise: Promise.resolve() };
      const current = entry;
      entry.promise = request(path, { ...options, signal: controller.signal }, parse).then(value => {
        if (controller.signal.aborted || epoch !== generation) throw abortError();
        if (cacheableConsoleRead(path) && version !== cacheRevision) throw abortError();
        if ((publicConfig.has(path) || kind === 'json' && verifiedPrincipal?.generation === epoch && cacheableConsoleRead(path)) && options.cache !== 'no-store' && version === cacheRevision && latestRead.get(resourceKey) === sequence) {
          saveRead(kind, path, value);
        }
        return value;
      }).finally(() => { if (pending.get(key) === current) pending.delete(key); });
      pending.set(key, entry);
    }
    const active = entry;
    active.consumers++;
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const finish = (run: () => void) => {
        if (settled) return;
        settled = true;
        options.signal?.removeEventListener('abort', onAbort);
        active.consumers--;
        run();
      };
      const onAbort = () => finish(() => {
        if (active.consumers === 0) { if (pending.get(key) === active) pending.delete(key); active.controller.abort(); }
        reject(abortError());
      });
      options.signal?.addEventListener('abort', onAbort, { once: true });
      active.promise.then(value => finish(() => resolve(structuredClone(value) as T)), error => finish(() => reject(error)));
    });
  }
  if (token) scheduleRefresh(token);
  /**
   * Reads started at boot for the page the URL points to (see console-boot-reads.ts),
   * keyed like any read (identity generation + cache revision), so an identity
   * change makes them unusable. The first identical page read within 10s takes
   * the response over once; a failed boot read falls back to a normal request.
   */
  const primed = new Map<string, { promise: Promise<unknown>; expires: number }>();
  function takePrimed<T>(promise: Promise<T>, fallback: () => Promise<T>, signal?: AbortSignal | null): Promise<T> {
    const settled = promise.then(value => structuredClone(value) as T, fallback);
    if (!signal) return settled;
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => reject(abortError());
      signal.addEventListener('abort', onAbort, { once: true });
      settled.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
    });
  }
  function primeRead(path: string): void {
    if (!token) return;
    const key = dataKey('json', path);
    if (primed.has(key)) return;
    const promise = read('json', path, {}, response => response.json());
    promise.catch(() => undefined);
    primed.set(key, { promise, expires: environment.now() + 10_000 });
  }
  function consoleBootstrap() {
    const identity = generation, revision = cacheRevision;
    const watermark = readSequence;
    const controller = new AbortController();
    // Generous budget: on a 250ms link behind HTTP/1.1 connection limits 750ms aborted
    // it before the first byte. It no longer blocks the layout (see loadMe).
    const timer = environment.schedule(() => controller.abort(), 2500);
    const pending = request<{ principal_id?: string; entries?: { path: string; value: unknown; captured_at?: string | number }[] }>('/me/console-bootstrap', { signal: controller.signal, priority: 'low' }, response => response.json()).catch(() => null);
    return {
      apply: async (): Promise<void> => {
        try {
          const body = await pending;
          const principal = verifiedPrincipal;
          if (!body || !principal || principal.generation !== identity) return;
          if (identity !== generation || revision !== cacheRevision || body.principal_id !== principal.id || !Array.isArray(body.entries)) return;
          for (const entry of body.entries.slice(0, 100)) {
            if (typeof entry.path !== 'string' || !cacheableConsoleRead(entry.path)) continue;
            if ((latestRead.get(`json:${canonicalConsolePath(entry.path)}`) ?? 0) > watermark) continue;
            const stamp = typeof entry.captured_at === 'number' ? entry.captured_at : Date.parse(entry.captured_at ?? '');
            if (!Number.isFinite(stamp) || environment.now() - stamp >= 5 * 60_000) continue;
            saveRead('json', entry.path, entry.value, Math.min(stamp, environment.now()));
          }
        } finally { environment.cancel(timer); }
      },
    };
  }
  return {
    setToken, getToken: () => token, refresh, cancelPageRequests, invalidate,
    getCached: <T = unknown>(path: string): T | null => {
      if (!verifiedPrincipal || verifiedPrincipal.generation !== generation || !cacheableConsoleRead(path)) return null;
      const saved = cache.get(dataKey('json', path));
      return saved && environment.now() - saved.capturedAt < 5 * 60_000 ? saved.value as T : null;
    },
    subscribeData: (listener: () => void) => { dataListeners.add(listener); return () => { dataListeners.delete(listener); }; },
    getDataRevision: () => dataRevision,
    hydrateConsole: async (): Promise<void> => {
      if (!verifiedPrincipal || verifiedPrincipal.generation !== generation) return;
      await consoleBootstrap().apply();
    },
    /**
     * Starts `/me/console-bootstrap` now and returns `apply()`, which caches its
     * entries only if the principal verified by `/auth/me` (possibly still in
     * flight when this starts) is the one the bootstrap was prepared for. This
     * lets the session check and the warm-up run in parallel instead of in two
     * round trips.
     */
    startConsoleBootstrap: () => consoleBootstrap(),
    primeRead,

    getIdentityRevision: () => generation,
    getCacheRevision: () => cacheRevision,
    getSessionBinding: sessionBinding.current,
    isPrincipalVerified: (id: string | undefined) => !!id && verifiedPrincipal?.id === id && verifiedPrincipal.generation === generation,
    subscribeInvalidation: (listener: () => void) => { invalidationListeners.add(listener); return () => { invalidationListeners.delete(listener); }; },
    subscribeIdentity: (listener: () => void) => { identityListeners.add(listener); return () => { identityListeners.delete(listener); }; },
    // Streams retain the same auth/refresh checks as JSON, but never buffer or
    // clone a streaming response into the ordinary GET cache.
    consumeStream: async <T>(path: string, options: RequestOptions, consume: (response: Response) => Promise<T>): Promise<T> => {
      const controller = new AbortController();
      const abort = () => controller.abort();
      if (options.signal?.aborted) controller.abort();
      else options.signal?.addEventListener('abort', abort, { once: true });
      streams.add(controller);
      try {
        return await request(path, { ...options, cache: 'no-store', signal: controller.signal }, consume);
      } finally {
        options.signal?.removeEventListener('abort', abort);
        streams.delete(controller);
      }
    },
    dispose: () => { cancelRefresh(); for (const entry of pending.values()) entry.controller.abort(); pending.clear(); for (const controller of streams) controller.abort(); streams.clear(); cache.clear(); },
    requestJson: <T = unknown>(path: string, options: RequestOptions = {}): Promise<T> => read('json', path, options, response => response.json() as Promise<T>),
    requestText: (path: string, options: RequestOptions = {}): Promise<string> => read('text', path, options, response => response.text()),
  };
}
export type ConsoleApiClient = ReturnType<typeof createConsoleApiClient>;
export const consoleApi = createConsoleApiClient();
export const setAccessToken = consoleApi.setToken;
