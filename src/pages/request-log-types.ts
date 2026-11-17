/** Display view of the established /me/logs DTO; no key rewriting or validation. */
export interface LogCursor {createdAt: string; id: string}
export interface StreamDiagnostics {
  last_upstream_event?: unknown; last_client_event?: unknown; bytes_from_upstream?: unknown;
  bytes_to_client?: unknown; first_chunk_ms?: unknown; last_chunk_ms?: unknown; first_content?: unknown;
}
export interface RequestLog {
  id?: string;
  trace_id: string; created_at: string; client_name?: string | null; request_model?: string | null;
  response_status?: number | null; latency_ms?: number | null; first_token_ms?: number | null;
  total_tokens?: number | string | null; streaming?: boolean; method?: string | null; path?: string | null;
  input_tokens?: unknown; output_tokens?: unknown; cache_write?: unknown; cache_read?: unknown;
  retry_count?: number | null; stream_terminal_state?: string | null; stream_error_code?: string | null;
  stream_saw_message_stop?: boolean | null; stream_client_disconnected?: boolean;
  stream_diagnostics?: StreamDiagnostics | null; block_reason?: string | null; error_message?: string | null;
  block_source?: unknown;
}
export interface RequestLogResult {items: RequestLog[]; cursor: LogCursor | null}
