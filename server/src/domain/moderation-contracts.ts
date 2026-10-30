import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
export type ModerationRecord = Record<string, unknown>;
export interface CategoryRule { action: string; threshold: number | null }
export interface ModerationConfig {
  enabled: boolean; api_base_url: string; endpoint: string; model: string;
  api_key_enc: string | null; api_key?: never; has_api_key: boolean; api_key_mask: string | null;
  policy_mode: string; contextual_relaxation_enabled: boolean;
  category_rules: Record<string, CategoryRule>; updated_at: unknown;
}
export interface ModerationStore {
  insert?: BackendRepository['insert'];
  transact?<T>(fn: (state: { moderationLogs?: BackendRecord[] }) => T | Promise<T>): Promise<T>;
}
export interface ModerationRunOptions {
  store?: ModerationStore | null; config?: unknown; payload?: unknown; traceId?: unknown;
  client?: BackendRecord | null; model?: unknown; timeoutMs?: number; recordLogs?: boolean;
  fetchImpl?: ((url: string, options: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'text'>>) | null;
}
export interface RewriteRule extends ModerationRecord {
  find: string; replace: string; name?: string; flags: string; regex?: boolean; enabled?: boolean;
}
