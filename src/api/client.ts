/** Console HTTP transport. Data-plane sk keys never enter this auth client. */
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
const publicAuthPaths = new Set(['/auth/admin-login', '/auth/login', '/auth/register-password', '/auth/send-code', '/auth/verify-code', '/auth/complete-register', '/auth/methods']);
export const browserClientEnvironment: ClientEnvironment = {
  fetch: (input, options) => globalThis.fetch(input, options),
  storage: () => typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage,
  decodeBase64: value => globalThis.atob(value),
  now: () => Date.now(),
  schedule: (callback, delay) => setTimeout(callback, delay),
  cancel: timer => clearTimeout(timer),
  redirectToLogin: () => { if (typeof window !== 'undefined') window.location.href = '/login'; },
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
    refreshTimer = environment.schedule(() => {
      refreshTimer = null;
      void refresh().then(ok => { if (!ok) { setToken(null); environment.redirectToLogin(); } });
    }, Math.max(0, expiry - environment.now() - 120_000));
  }
  function setToken(value: string | null | undefined) {
    token = value;
    const storage = environment.storage();
    if (value) { storage?.setItem('access_token', value); scheduleRefresh(value); }
    else { storage?.removeItem('access_token'); cancelRefresh(); }
  }
  async function refresh(): Promise<boolean> {
    try {
      const response = await environment.fetch('/api/auth/refresh', {
        method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: 'include',
      });
      if (response.ok) {
        const body = await response.json() as TokenResponse;
        setToken(body.access_token);
        return true;
      }
    } catch { return false; }
    return false;
  }
  async function request<T>(path: string, options: RequestOptions, parse: (response: Response) => Promise<T>): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await environment.fetch(`/api${path}`, { ...options, headers, credentials: 'include' });
    if (response.status === 401) {
      if (publicAuthPaths.has(path)) throw await responseError(response);
      if (await refresh()) {
        headers.Authorization = `Bearer ${token}`;
        const retry = await environment.fetch(`/api${path}`, { ...options, headers, credentials: 'include' });
        if (!retry.ok) throw await responseError(retry);
        return parse(retry);
      }
      setToken(null);
      if (!path.includes('/auth/')) environment.redirectToLogin();
      throw new ApiError(401, 'session_expired', 'Session expired');
    }
    if (!response.ok) throw await responseError(response);
    return parse(response);
  }
  if (token) scheduleRefresh(token);
  return {
    setToken, getToken: () => token, refresh, dispose: cancelRefresh,
    requestJson: <T = unknown>(path: string, options: RequestOptions = {}): Promise<T> => request(path, options, response => response.json() as Promise<T>),
    requestText: (path: string, options: RequestOptions = {}): Promise<string> => request(path, options, response => response.text()),
  };
}
export type ConsoleApiClient = ReturnType<typeof createConsoleApiClient>;
export const consoleApi = createConsoleApiClient();
export const setAccessToken = consoleApi.setToken;
