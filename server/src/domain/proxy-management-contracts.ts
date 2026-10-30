import type { IncomingMessage, ServerResponse } from 'node:http';
export interface ProxyActor { id?: unknown; role?: string; username?: unknown }
export interface ManagedProxy extends Record<string, unknown> {
  id: string; owner_user_id?: unknown; vendor_ids?: unknown[]; name?: unknown; status?: string;
  health_status?: string; url_enc?: unknown; last_test?: { latency_ms?: unknown } | null;
}
export interface ProxyAccount extends Record<string, unknown> { id?: unknown; outbound_proxy_id?: string; status?: string }
export interface ProxyRunItem extends Record<string, unknown> { proxy_id: string; state: string }
export interface ProxyRun extends Record<string, unknown> {
  id: string; mode: string; scope: string; concurrency: number; status: string; owner_user_id?: unknown;
  disable_failed: boolean; mark_slow_unhealthy: boolean; items: ProxyRunItem[];
  total: number; done: number; ok: number; failed: number; slow: number; disabled: number; running: number;
  completed_at?: string | null;
}
export interface ProxyState { outboundProxies: ManagedProxy[]; oauthAccounts: ProxyAccount[]; proxyTestRuns: ProxyRun[] }
export interface ProxyCollections extends ProxyState { settings: Record<string, unknown>[] }
export interface ProxyStore {
  collection<K extends keyof ProxyCollections>(name: K): Promise<ProxyCollections[K]>;
  get<K extends keyof ProxyCollections>(name: K, id: unknown): Promise<ProxyCollections[K][number] | null>;
  insert<T extends Record<string, unknown>>(name: string, record: T): Promise<T>;
  update<K extends keyof ProxyCollections>(name: K, id: unknown, update: (record: ProxyCollections[K][number]) => ProxyCollections[K][number]): Promise<ProxyCollections[K][number]>;
  transact<T>(operation: (state: ProxyState) => T | Promise<T>): Promise<T>;
}
/** Existing HTTP body semantics: properties remain untrusted until interpreted. */
export type ProxyInput = Record<string, unknown>;
export interface ProxyContext {
  req: IncomingMessage; res: ServerResponse; url: URL; store: ProxyStore; u: ProxyActor;
  json(res: ServerResponse, status: number, body: unknown): unknown;
  error(res: ServerResponse, status: number, code: string, message?: string): unknown;
  readJson(req: IncomingMessage): Promise<ProxyInput>;
}
