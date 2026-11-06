import type { ResourceTransport, MutationResult, ItemsResult } from './resource-transport.ts';
export interface ClientRecord {
  id: string; name: string; status?: string; owner_user_id?: string | null; group_id?: string | null; group_name?: string | null; token_preview?: string | null;
  quota_usd?: number | string | null; quota_5h_usd?: number | string; quota_7d_usd?: number | string;
  used_usd?: number | string; spend_usd?: number | string; allowed_ips?: string[]; ip_allowlist_mode?: string;
  created_at?: string; token?: string; [field: string]: unknown;
}
export interface ClientPatch {
  name?: string; group_id?: string | null; quota_usd?: number | null; quota_5h_usd?: number; quota_7d_usd?: number;
  allowed_ips?: string[]; ip_allowlist_mode?: string;
}
export interface ClientIp { ip: string; last_seen_at?: string; request_count: number; blocked_count: number; would_block_count: number; in_allowlist: boolean }
export function createClientsApi({ requestJson }: ResourceTransport) {
  return {
    list: () => requestJson<ClientRecord[] | ItemsResult<ClientRecord>>('/clients'),
    page: (page = 1, limit = 100, signal?: AbortSignal) => requestJson<ItemsResult<ClientRecord> & { page: number; limit: number }>(`/clients?page_mode=1&page=${page}&limit=${limit}`, { signal }),
    listIncludingDeleted: () => requestJson<ClientRecord[] | ItemsResult<ClientRecord>>('/clients?include_deleted=1'),
    pending: () => requestJson<ClientRecord[] | ItemsResult<ClientRecord>>('/admin/clients/pending'),
    ips: (id: string) => requestJson<{ ips?: ClientIp[] }>(`/clients/${id}/ips?days=30`),
    create: (body: { name: string }) => requestJson<ClientRecord>('/clients', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: ClientPatch) => requestJson<ClientRecord>(`/clients/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => requestJson<MutationResult>(`/clients/${id}`, { method: 'DELETE' }),
    setEnabled: (id: string, enabled: boolean) => requestJson<ClientRecord>(`/clients/${id}/${enabled ? 'enable' : 'disable'}`, { method: 'POST' }),
    rotate: (id: string) => requestJson<ClientRecord>(`/clients/${id}/rotate`, { method: 'POST' }),
    approve: (id: string) => requestJson<ClientRecord>(`/admin/clients/${id}/approve`, { method: 'POST' }),
    reject: (id: string) => requestJson<ClientRecord>(`/admin/clients/${id}/reject`, { method: 'POST' }),
    suspend: (id: string) => requestJson<ClientRecord>(`/clients/${id}/suspend`, { method: 'POST' }),
    activate: (id: string) => requestJson<ClientRecord>(`/clients/${id}/activate`, { method: 'POST' }),
  };
}
