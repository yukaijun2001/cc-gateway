import type { AccountRequestOptions } from '../accounts/request-options-types.ts';
export interface SessionKeyEntry {sourceIndex: number; lineNumber: number; value: string; duplicate: boolean}
export interface AccountPolicy {account_type?: string; weight?: number; max_rpm?: number; max_tpm?: number; max_concurrent?: number; max_sessions?: number; session_ttl_seconds?: number; cooldown_seconds?: number; max_retries?: number; [key: string]: unknown}
export interface OnboardingConfig {proxy_mode: string; manual_proxy_id: string | null; assigned_proxy_id: string | null; test_proxies_before_run: boolean; cc_template_id: string | null; group_ids: string[]; account_policy: AccountPolicy; account_options: AccountRequestOptions}
export interface OnboardingRuleDraft {id: string | null; name: string; enabled: boolean; condition_mode: string; check_interval_seconds: string; available_accounts_operator: string; min_available_accounts: string; rpm_operator: string; min_rpm: string; request_concurrency_operator: string; request_concurrency: string; batch_size: string; proxy_mode: string; manual_proxy_id: string; test_proxies_before_run: boolean; cc_template_id: string; group_ids: string[]; account_policy: AccountPolicy; account_options: AccountRequestOptions}
export interface OnboardingRule {id: string; name: string; enabled: boolean; condition_mode?: string; check_interval_seconds?: number | null; available_accounts_operator?: string | null; min_available_accounts?: number | null; rpm_operator?: string | null; min_rpm?: number | null; request_concurrency_operator?: string | null; request_concurrency?: number | null; batch_size: number; proxy_mode: string; manual_proxy_id?: string | null; test_proxies_before_run: boolean; cc_template_id?: string | null; group_ids?: string[] | null; account_policy?: AccountPolicy; account_options?: AccountRequestOptions}

/** JSON payload submitted by the task editor; shares normalized account option DTOs. */
export interface OnboardingTaskPayload {
 name: string; enabled: boolean; condition_mode: string; check_interval_seconds: number;
 available_accounts_operator: string; min_available_accounts: number | null;
 rpm_operator: string; min_rpm: number | null;
 request_concurrency_operator: string; request_concurrency: number | null;
 batch_size: number; proxy_mode: string; manual_proxy_id: string | null;
 test_proxies_before_run: boolean; cc_template_id: string | null; group_ids: string[];
 account_policy: AccountPolicy; account_options: AccountRequestOptions;
}
