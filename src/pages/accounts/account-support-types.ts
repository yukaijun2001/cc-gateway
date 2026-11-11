import type {AccountPolicy} from './account-types.ts';
import type {ReactNode} from 'react';
export interface BoundProxyAccount {outbound_proxy_id?: string | null;outbound_proxy_name?: string | null;outbound_proxy_scheme?: string | null}
export interface ArchiveSelection {mode: string;ids: string[]}
export interface SubscriptionCheckResult {ok: boolean;error_code?: string | null;error?: string | null}
export interface AccountSupportDependencies {At: {alert(message: string, options: {title: string}): unknown}}
export interface AccountUsageDialProps {label: ReactNode;percentage: unknown;color: string;resetIn?: string | null;emptyLabel?: string}
export interface AccountDetailValueProps {label: ReactNode;value: ReactNode}
export interface AccountNoticeProps {notice?: {tone: string;message: ReactNode} | null;onClose(): void}

export type AccountPolicyInput = {[K in 'account_type'|'weight'|'max_rpm'|'max_tpm'|'max_concurrent'|'max_sessions'|'session_ttl_seconds'|'request_timeout_seconds'|'cooldown_seconds'|'max_retries'|'max_daily_req'|'max_daily_tok'|'max_daily_cost']?: AccountPolicy[K] | null};
