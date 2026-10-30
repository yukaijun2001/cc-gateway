import type {ReactNode} from 'react';
import type {UsageDependencies} from '../usage/usage-types.ts';
export interface VendorUsageInput {range?: string;since: string;until: string;granularity: string;owner_user_id?: string | null}
export interface VendorUsageTask {id: string;status: string;input: VendorUsageInput;created_at: string;completed_at?: string | null;error?: string | null}
export interface VendorUsageTotals {requests: unknown;tokens: unknown;cost: unknown;model_usage: {opus?: unknown;fable?: unknown}}
export interface VendorUsageDay {day: string;requests: unknown;tokens: unknown;cost: unknown}
export interface VendorUsageAccount extends VendorUsageTotals {account_id: string;name?: string | null}
export interface VendorUsageResult {
 totals: VendorUsageTotals;days: VendorUsageDay[];accounts: VendorUsageAccount[];
 page: number;bucket_count: number;page_size: number;account_page: number;account_count: number;
}
export interface VendorUsageQueryResponse {task: VendorUsageTask;result?: VendorUsageResult}
export interface UsageStatisticProps {label: ReactNode;value: ReactNode;hint: ReactNode}
export interface UsagePaginationProps {page: number;count: number;size: number;loading: boolean;onChange(value: number): void}
export interface VendorUsageDependencies {Components: Pick<UsageDependencies['Components'],'$B'>;CK(query: string): string}
