export interface AdminKeyUsageRow {
 id: string;name: string;token_mask: string;email: string | null;username: string | null;
 status: string;request_count: number;total_tokens: number;total_cost: number;
 last_used_at: string | null;created_at: string;
}
export interface AdminKeyUsageSummary {total_keys: number;total_requests: number;total_tokens: number;total_cost: number}
export interface AdminKeyUsageResult {items: AdminKeyUsageRow[];summary: AdminKeyUsageSummary;total: number;pages: number}
