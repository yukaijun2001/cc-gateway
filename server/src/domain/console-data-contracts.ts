import type { IncomingMessage, ServerResponse } from 'node:http';
import type { VendorScopeIdentity, VendorScopeStore } from './vendor-scope.js';
export type ConsoleRecord = Record<string, unknown>;
/** Type-only view of nested records at operations performed by the original JS.
 * Public inputs remain extensible unknown-valued records; these views do not
 * coerce or validate them, including legacy values on which JS may throw. */
export interface ConsoleObjectView extends ConsoleRecord {
  stats?: ConsoleObjectView; policy?: ConsoleObjectView; usage?: ConsoleRecord;
  config?: ConsoleObjectView; claude_utilization?: ConsoleObjectView;
  scope?: ConsoleObjectView; model?: ConsoleObjectView; display_name?: string;
  limits?: ConsoleObjectView[]; seven_day_fable?: ConsoleObjectView;
  seven_day_opus?: ConsoleObjectView; seven_day_sonnet?: ConsoleObjectView;
  seven_day?: ConsoleObjectView; five_hour?: ConsoleObjectView;
  session_slots?: ConsoleObjectView; tools?: unknown[];
  gateway_leases?: ConsoleObjectView[]; gateway_sessions?: ConsoleObjectView[]; session_history?: unknown[]; group_ids?: unknown[];
  subscription_info?: ConsoleObjectView; canonical_identity?: ConsoleObjectView;
  value?: ConsoleRecord; buckets?: ConsoleRecord[];
}
export interface ConsoleStore {
  collection(name: string): Promise<ConsoleRecord[]>;
  accountDirectory?(): Promise<ConsoleRecord[]>;
  get?(name: string, id: string): Promise<ConsoleRecord | null>;
  find?(name: string, predicate: (row: ConsoleRecord) => boolean): Promise<ConsoleRecord[]>;
  historyWindow?(name: 'logs' | 'usage', query?: { since?: string | number | Date | null; until?: string | number | Date | null; userId?: string | null; clientId?: string | null; accountIds?: string[] | null; unassignedUserId?: string | null; filters?: Record<string, unknown> | null; limit?: number | null; cursorAt?: string | null; cursorId?: string | null }): Promise<ConsoleRecord[]>;
}
export type UsageNormalizer<T extends ConsoleRecord = ConsoleRecord> = (row: ConsoleRecord, multiplier?: number) => T;
export interface ConsoleApiContext {
  req: IncomingMessage; res: ServerResponse; url: URL; store: ConsoleStore;
  u?: VendorScopeIdentity & ConsoleRecord;
  json(res: ServerResponse, status: number, data: unknown): unknown;
  error(res: ServerResponse, status: number, code: string, message?: string): unknown;
  readJson?(req: IncomingMessage): Promise<ConsoleRecord | null | undefined>;
}
export interface ConsoleUsageApiContext extends ConsoleApiContext { u: VendorScopeIdentity & ConsoleRecord }
export interface PublicKeyUsageApiContext extends ConsoleApiContext { readJson(req: IncomingMessage): Promise<ConsoleRecord | null | undefined> }
export interface AccountDtoOptions { groups?: ConsoleRecord[]; templates?: ConsoleRecord[]; rows?: ConsoleRecord[] }
export type ScopeStore = VendorScopeStore;
export interface UsageSummary {
  requests: number; tokens: number; input_tokens: number; output_tokens: number;
  cache_read: number; cache_write: number; cost: number; official_cost: number;
  weighted_multiplier: number; opus: number; fable: number;
}
export interface TimelineBucket {
  t: string; model: string; count: number; tokens: number; input_tokens: number;
  output_tokens: number; cache_read: number; cache_write: number; cost: number;
}
export interface ConsoleUsageBucket extends Omit<TimelineBucket, 'model'> {
  timestamp: string; client_id: unknown; client_name: unknown; model: unknown;
  requests: number; request_count: number; total_tokens: number; spend_usd: number; blocked: number;
}

export interface NormalizedConsoleLog extends ConsoleRecord {
  created_at: unknown; status_code: unknown; response_status: unknown;
  cache_read: number; cache_write: number; total_tokens: number; cost: number;
  cost_official: number; billing_multiplier: number | null;
  request_model: unknown; billed_model: unknown; account_id: unknown;
}

/** Only fields assigned by accountConsoleView are narrowed. Persisted fields
 * copied with object spread remain unknown, including legacy nested values. */
export interface AccountConsoleStats extends ConsoleRecord {
  disguise: {
    learned: boolean; template_id: unknown; template_name: unknown;
    template_source: unknown; learned_at: number | null; tools_count: unknown;
  };
  claude_utilization: unknown; claude_utilization_updated_at: unknown;
  daily_req: number; daily_tok: number; daily_cost: number;
  tpm: number; rpm: number; concurrent: number; active_sessions: number;
  session_slots: { used: number; max: number };
  cooldown: boolean; cooldown_until: unknown; cooldown_remaining_seconds: number;
  fable5_available: boolean; input_tokens?: number; output_tokens?: number;
}
export interface AccountConsoleView extends ConsoleRecord {
  usage_windows: Record<string, number>; disguise_status: string;
  subscription_info: ConsoleRecord; req_24h: number; ok_24h: number;
  limited_24h: number; can_manage: boolean; credential_kind: unknown;
  oauth_credential_kind: unknown; stats: AccountConsoleStats;
}
export interface AccountListStats {
  concurrent: number; rpm: number; tpm: number; daily_req: number;
  daily_tok: number; daily_cost: number; active_sessions: number;
  cooldown: boolean; cooldown_reason: unknown; cooldown_until: unknown;
  cooldown_remaining_seconds: number; fable5_cooldown: boolean;
  fable5_cooldown_reason: unknown; fable5_cooldown_until: unknown;
  fable5_cooldown_remaining_seconds: number; fable5_available: unknown;
  errors: number; anthropic_limits: unknown; anthropic_limits_updated_at: unknown;
  claude_utilization: unknown; claude_utilization_updated_at: unknown;
  openai_codex_usage: unknown; openai_codex_usage_updated_at: unknown;
  disguise: unknown; session_slots: unknown;
}
