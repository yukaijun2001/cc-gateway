import type {ComponentType} from 'react';
import type {SupplierOption} from '../../components/supplier-options.ts';
import type {LogCursor,RequestLog} from '../request-log-types.ts';
export type UsageWindow = 'today' | '24h' | '7d' | '30d' | 'all';
export type UsageMetric = 'count' | 'tokens';
export interface UsageRange {since: Date;until: Date;granularity: 'hour' | 'day'}
export interface UsageClient {id: string;name: string}
export interface UsageBucket {
  t: string;model: string;client_id: string;client_name: string;
  count: number;tokens: number;cost?: number | string | null;
  input_tokens?: number;output_tokens?: number;cache_read?: number;cache_write?: number;
}
export interface UsageResponse {buckets?: UsageBucket[]}
export interface UsagePricing {
  input_tokens?: unknown;output_tokens?: unknown;cache_read?: unknown;cache_write?: unknown;
  input_mtok?: unknown;output_mtok?: unknown;cache_read_mtok?: unknown;cache_write_mtok?: unknown;
  cache_write_1h?: unknown;cache_write_1h_mtok?: unknown;cost?: unknown;billing_multiplier?: unknown;
}
export interface UsageLog extends RequestLog,UsagePricing {
  id?: string;client_ip?: string | null;billed_model?: string | null;model_pattern?: string | null;
  account_route_summary?: string | null;account_switch_count?: number | null;
  outbound_session_id?: string | null;session_slot?: Record<string,unknown> | null;
  consumed_subscription_id?: string | null;consumed_plan_type?: string | null;consumed_plan_name?: string | null;
  consumed_balance_after?: unknown;current_balance?: unknown;
}
export interface UsageLogResponse {items?: UsageLog[];cursor?: LogCursor | null}
export interface UsageLogQuery {
  range: UsageRange;clientId: string;model: string;timeSearch: string;
  timeSearchEnd?: string;ownerUserId?: string;cursor?: LogCursor | null;
}
export interface UsageDependencies {
  Components: {
    $B: ComponentType<{value: string;options: SupplierOption[];onChange(value: string): void;emptyLabel: string;searchPlaceholder: string;'aria-label': string}>;
    f4: ComponentType<{slices: {label: string;value: number;color: string}[];size: number;layout: 'vertical';centerLabel: string;centerValue: string;formatValue(value: number): string}>;
  };
}
