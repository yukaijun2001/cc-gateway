import type {UsageDependencies,UsageRange,UsageBucket,UsageLog} from '../usage/usage-types.ts';
import type {LogCursor} from '../request-log-types.ts';
/** Existing anonymous lookup DTOs. API keys remain request-body tokens. */
export type KeyUsageWindowName = '5h' | '7d' | 'total';
export interface KeyUsageWindow {requests: unknown;tokens: unknown;cost: unknown;remaining_usd?: unknown}
export interface KeyUsageSummary {
  client: {name: string;status: string;created_at: string | null};
  windows: Record<KeyUsageWindowName,KeyUsageWindow>;
}
export type KeyUsageBucket = Omit<UsageBucket,'client_id' | 'client_name'>;
export interface KeyUsageTimelineResponse {buckets?: KeyUsageBucket[]}
export interface KeyUsageLogResponse {items?: UsageLog[];cursor?: LogCursor | null}
export interface KeyUsageTimeFilter {since?: string;until?: string;created_at?: string}
export interface KeyUsageQuery {
  token: string;range: UsageRange;model: string;timeSearch: string;timeSearchEnd?: string;cursor?: LogCursor | null;
}
export interface KeyUsageTimelineQuery extends KeyUsageTimeFilter {token: string;granularity: string;model?: string}
export interface KeyUsageLogsQuery extends KeyUsageTimeFilter {token: string;limit: number;model?: string;cursor_at?: string;cursor_id?: string}
export interface KeyUsageResponse<T> {status: number;json(): Promise<T>}
export interface KeyUsageDependencies {Components: Pick<UsageDependencies['Components'],'f4'>}
