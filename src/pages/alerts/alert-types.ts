export interface AlertRule {
  id: string; name: string; metric: string; scope_type: string; scope_id?: string | null; scope_name?: string | null;
  operator: string; threshold: number; duration_seconds: number; severity: string; channel_ids: string[]; enabled: boolean;
  data_status: string; current_state: string; last_value?: number | null; firing_since?: string | null; ack_at?: string | null;
}
export interface AlertChannel {
  id: string; name: string; type: string; preset: string; enabled: boolean; recipient_count?: number;
  url_masked?: string | null; last_tested_at?: string | null; last_error?: string | null;
}
export interface AlertDelivery {
  id: string; created_at: string; rule_name?: string | null; event_type: string; channel_name?: string | null;
  status: string; attempts?: number; last_error?: string | null; http_status?: number | null; retryable?: boolean;
}
export interface AlertSummary {
  normal: number; pending: number; firing: number; unacknowledged: number; data_unavailable: number; failed_deliveries: number;
}
export interface AlertRuleDraft {
  name: string; metric: string; scope_type: string; scope_id: string; operator: string; threshold: string;
  duration_seconds: string; severity: string; channel_ids: string[]; enabled: boolean;
}
export interface AlertChannelDraft {
  name: string; preset: string; url: string; headers: string; body_template: string; enabled: boolean;
  type?: string; recipients?: string; subject?: string;
}
export interface AlertChannelPayload {
  name: string; type: string; preset: string; enabled: boolean; subject?: string; body_template?: string;
  recipients?: string; url?: string; headers?: Record<string, unknown>;
}
export interface AlertActionResult { ok: boolean; error?: string; }
export interface AlertToast { message: string; tone: 'ok' | 'err'; }
export type AlertRowsResult<Row, Key extends string> = Row[] | {items: Row[]} | {[Field in Key]: Row[]};
