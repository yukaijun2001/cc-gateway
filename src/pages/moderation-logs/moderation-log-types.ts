export interface ModerationFilter {
  dateFrom: string; dateTo: string; traceId: string; clientId: string; decision: string; flagged: string;
  model: string; errorCode: string; upstreamStatus: string;
}
export interface ModerationCursor { at: string; id: string; }
export interface ModerationLog {
  id: string; created_at: string; decision: string; flagged?: boolean; client_name?: string | null;
  client_id?: string | null; model: string; matched_categories: string[]; categories: string[];
  policy_reason?: string | null; latency_ms: number; upstream_status?: number | null; cache_hit?: boolean;
  error_code?: string | null; trace_id: string;
}
export interface ModerationLogsResult { items: ModerationLog[]; limit: number; has_more: boolean; next_cursor: ModerationCursor | null; }
