import type { IncomingMessage, ServerResponse } from 'node:http';
import type { SettlementInput } from '../services/request-billing.js';
import type { TimedFetchOptions } from './upstream-timeouts.js';
export type GatewayFetch = (url: string, options: TimedFetchOptions) => Promise<Response>;
export type GatewayRecord = Record<string, unknown>;
export interface GatewayLease { id?: string; expires_at?: number; derived_session_id?: string; created_at?: string; last_used_at?: string; reuse_count?: number; session_slot_id?: string; bound_clients?: string[] }
export interface GatewaySession {
  id: string; slot_index: number; session_key?: string; client_id?: string; client_name?: string;
  derived_session_id: string; created_at: string | null; last_used_at: string | null;
  reuse_count: number; bound_clients: string[]; expires_at: number;
}
export interface GatewaySessionEvent {
  slot_index: number; derived_session_id: string; created_at: string;
  action: 'bound' | 'reused' | 'idle' | 'evicted' | 'expired'; client_name: string | null;
  evicted_client?: string; reuse_number?: number; idle_duration_ms?: number;
}
/** Internal views preserve existing property operations on persisted rows.
 * They do not add validation or coerce JSON at the runtime boundary. */
export interface GatewayRow extends GatewayRecord {
  id: string; provider?: unknown; auth_kind?: unknown; inference_backend?: unknown; group_id?: string; owner_user_id?: string; group_ids?: unknown[];
  gateway_leases?: GatewayLease[]; gateway_sessions?: GatewaySession[]; session_history?: GatewaySessionEvent[]; active_concurrency?: number; last_used_at?: string;
  token_expires_at?: string; access_token_expires_at?: string;
  usage?: GatewayRecord; usage_windows?: Record<string, GatewayRecord>; key?: string;
}
export interface GatewayState { oauthAccounts?: GatewayRow[]; moderationLogs?: GatewayRecord[] }
export interface GatewayStore {
  collection(name: string): Promise<GatewayRow[]>;
  get(name: string, id: string): Promise<GatewayRow | null>;
  find(name: string, predicate: (row: GatewayRow) => boolean): Promise<GatewayRow[]>;
  update(name: string, id: string, fn: (row: GatewayRow) => GatewayRecord): Promise<GatewayRow>;
  insert(name: string, row: GatewayRecord): Promise<unknown>;
  transact?<T>(fn: (state: GatewayState) => T | Promise<T>): Promise<T>;
}
export interface GatewayBackend {
  authenticateClientToken?(token: string): Promise<GatewayRecord | null>;
  appendRequest?(input: GatewayRecord): Promise<unknown>;
  appendUsage?(input: GatewayRecord): Promise<unknown>;
}
export interface GatewayOptions {
  store?: unknown; backend?: GatewayBackend | null; fetchImpl?: GatewayFetch;
  runtimeFetchImpl?: typeof fetch; licenseAccess?: (() => Promise<GatewayRecord>) | null;
  env?: NodeJS.ProcessEnv;
}
export interface AccountSelection { account: GatewayRow | null; leaseId?: string; sessionId?: string; reason?: string; blockReason?: string; retryAfter?: number }
export interface UpstreamOptions { signal?: AbortSignal; forceRefresh?: boolean; endpoint?: string; headers?: Record<string, string>; onDispatch?: (headers: Record<string, string>, payload: GatewayRecord, endpoint: string) => void; method?: 'GET' | 'POST'; timeouts?: import('./upstream-timeouts.js').UpstreamTimeouts }
export interface UpstreamResult { response: Response | null; error?: string; status?: number; cancelled?: boolean; cleanup?: () => void }
export interface GatewayFailure { name?: string; message?: string; status?: number; code?: string }
export interface MetricOptions { statusCode?: number; error?: string | null; diagnostics?: import('./upstream-error-diagnostics.js').UpstreamErrorDiagnostics | null; latencyMs?: number; concurrent?: number | null }
export interface GatewayBody extends GatewayRecord { model: string; messages?: unknown[]; max_tokens?: number; stream?: boolean; usage?: GatewayUsage }
export interface GatewayUsage extends GatewayRecord { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number; cache_creation_1h_input_tokens?: number; cache_creation?: GatewayRecord; speed?: 'standard' | 'fast'; service_tier?: 'standard' | 'priority' | 'batch' }
export type GatewayRequest = IncomingMessage;
export type GatewayResponse = ServerResponse;
export type GatewaySettlement = Omit<SettlementInput, 'store'>;

export interface GatewayTlsProfile {
  id: string | null; cipher_suites: unknown[]; extensions: unknown[]; curves: unknown[];
  point_formats: unknown[]; signature_algorithms: unknown[]; alpn_protocols: unknown[];
  supported_versions: unknown[]; key_share_groups: unknown[]; psk_modes: unknown[];
}
