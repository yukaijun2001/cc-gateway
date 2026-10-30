export interface ProxyToastValue {message: string; tone: string}
export interface ProxyPanelProps {onToast?(toast: ProxyToastValue): void}
export interface ProxyRecord {
  id: string; name: string; status: string; scheme?: string; host?: string; port?: number;
  is_owner?: boolean; address_hidden?: boolean; bound_account_count: number; bound_account_limit?: number;
  at_bound_account_limit?: boolean; cooldown_until?: string | null; health_status?: string;
  last_health_latency_ms?: number | null; last_quality_checked_at?: string | null; last_quality_error?: string | null;
  last_quality_upload_kbps?: number | null; success_count?: number; fail_count?: number; last_used_at?: string | null;
}
export interface ProxyProblem {
  proxy_id: string; name?: string | null; state: string; display_url?: string | null;
  upload_kbps?: number | null; error?: string | null;
}
export interface ProxyTestRun {
  id: string; status: string; mode: string; ok: number; failed: number; slow: number; disabled: number;
  done: number; total: number; concurrency: number; running: number; disable_failed?: boolean; notice?: string | null;
}
export interface ProxyTestResult {
  health_status: string; ok: boolean; latency_ms: number | null; observed_ip?: string | null; cloudflare_ok?: boolean;
  cloudflare_colo?: string | null; upstream_latency_ms?: number | null; upload_kbps?: number | null;
  quality_error?: string | null; error?: string | null;
}
export interface ProxyVendorGrants {vendor_ids?: string[]; assignment_locked: boolean}
export interface ProxyImportError {line: number; input: string; error: string}
export interface ProxyTestConfiguration {mode: string; scope: string; concurrency: number; markSlow: boolean; cleanup: boolean}
export interface ProxyErrorSettings {level: string; retention_days: number; updated_at?: string | null; gateway_reload_notified?: boolean}
export interface ProxyErrorSummaryRow {
  id?: string; proxy_id: string; proxy_name?: string | null; proxy_host?: string | null; proxy_port?: number | null;
  proxy_exists?: boolean; total: number; account_count: number; categories: Record<string, number>;
  sources: Record<string, number>; last_at?: string | null; last_reason?: string | null;
}
export interface ProxyErrorSummary {total: number; categories: Record<string, number>; proxies?: ProxyErrorSummaryRow[]}
export interface DeleteProxiesDialogProps {open: boolean; count: number; busy: boolean; onClose(): void; onConfirm(action: string): Promise<unknown>}
export interface ProxyToastProps {toast: ProxyToastValue | null; onClose(): void}
export interface ProxyRunProgressProps {run: ProxyTestRun; stopping?: boolean; onStop?(): void; onDismiss?(): void; onShowProblems?(): void; compact?: boolean}
