export interface AuditRecord {
  id: string; created_at: string; actor_email?: string | null; action: string; resource_type?: string | null;
  resource_id?: string | null; summary?: string | null; ip?: string | null; user_agent?: string | null;
  before?: unknown; after?: unknown;
}
export interface AuditResult { total: number; items: AuditRecord[]; }
export interface AuditFilter { actor: string; action: string; resource_type: string; since: string; until: string; }
