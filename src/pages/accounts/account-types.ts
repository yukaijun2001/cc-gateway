import type { AccessSubject } from '../../permissions/console-access.ts';
export type AccountActor = AccessSubject;
export interface AccountWindow {utilization?: number | null; used_percent?: number | null; resets_at?: string | number | null; is_active?: boolean | null; extra_usage_enabled?: boolean | null}
export interface AccountLimit {kind?: string; percent?: unknown; resets_at?: unknown; is_active?: unknown; scope?: {model?: {display_name?: unknown} | null} | null}
export interface AccountUtilization {
  five_hour?: AccountWindow | null; seven_day?: AccountWindow | null; seven_day_sonnet?: AccountWindow | null;
  limits?: AccountLimit[] | null; extra_usage?: {is_enabled?: boolean | null} | null; updated_at?: string | null;
  [field: string]: unknown;
}
export interface AccountStats {
  rpm?: number; tpm?: number; concurrent?: number; daily_cost?: number; daily_req?: number; daily_tok?: number;
  active_sessions?: number; session_slots?: {used?: number; limit?: number; max?: number} | null;
  cooldown?: boolean; cooldown_until?: string | null; cooldown_remaining_seconds?: number;
  cooldown_reason?: string | null; fable5_available?: boolean; fable5_cooldown?: boolean;
  fable5_cooldown_until?: string | null; fable5_cooldown_remaining_seconds?: number;
  fable5_cooldown_reason?: string | null; disguise?: {learned?: boolean; tools_count?: number};
  claude_utilization?: AccountUtilization | null;
  official_quota_status?: { five_hour?: 'active' | 'disabled' | 'unknown'; checked_at?: string; source?: string } | null;
  openai_codex_usage?: {five_hour?: AccountWindow | null; seven_day?: AccountWindow | null; [key: string]: unknown} | null;
  [field: string]: unknown;
}
export interface AccountSubscription {plan: string; seat_tier?: string | null; fable_access?: string | null; extra_usage_enabled?: boolean | null; [field: string]: unknown}
export interface AccountUsageWindows { [window: string]: number | string | null | undefined }
export interface AccountRow {
  id: string; name: string; provider?: string; auth_kind?: string; email?: string | null;
  inference_backend?: string; status: string; can_manage?: boolean; owner_user_id?: string | null;
  group_ids?: string[]; group_id?: string | null; stats: AccountStats;
  health_status?: string; recovery_state?: string; next_recovery_at?: string | null;
  created_at?: string | null; last_used_at?: string | null; disabled_at?: string | null;
  req_24h?: number; ok_24h?: number; limited_24h?: number; account_type?: string | null;
  subscription_info?: AccountSubscription | null; account_policy_visible?: boolean;
  max_rpm?: number; max_tpm?: number; max_concurrent?: number; max_sessions?: number;
  last_error?: string | null; proxy_block_reason?: string | null; outbound_proxy_id?: string | null;
  proxy_generation?: number | null; token_revision?: number | null;
  usage_windows?: AccountUsageWindows; recovery_attempts?: number;
  [field: string]: unknown;
}
export interface AccountSort {key: string; direction: string}
export interface AccountFilter {query: string; statusFilter: string; recoveryWindow?: string; fableRecoveryWindow?: string}
export interface AccountVendor {id: string;username: string;email?: string | null;status?: string;vendor_role?: string;parent_vendor_name?: string | null}
export interface AccountPolicy {
  account_type: string; weight: number; max_rpm: number; max_tpm: number; max_concurrent: number; max_sessions: number;
  session_ttl_seconds: number; request_timeout_seconds: number; cooldown_seconds: number; max_retries: number; max_daily_req: number; max_daily_tok: number; max_daily_cost: number;
  [field: string]: unknown;
}
