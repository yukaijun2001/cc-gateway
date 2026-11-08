import type { ResourceTransport, MutationResult } from './resource-transport.ts';
export interface UserRecord { id: string; email?: string; username?: string; role?: string; vendor_role?: string | null; status?: string; permissions?: string[]; [field: string]: unknown }
export interface SubscriptionRecord { id: string; user_id?: string; plan_id?: string; status?: string; plan_type?: string; plan_name?: string | null; usable?: boolean; remaining_uses?: number | null; caps?: Record<string, {used: number; limit: number} | null> | null; created_at?: string | null; balance?: number | string | null; expires_at?: string | null; [field: string]: unknown }
export interface SubscriptionInput { plan_id: string; balance?: number; expires_at?: string }
export interface SubscriptionDecision { kind: string; summary: string; details: {label: string; value: string | number | null}[]; allowed?: boolean; action?: string; reason?: string; [field: string]: unknown }
export function createUsersApi({ requestJson }: ResourceTransport) {
  return {
    list: (query: string) => requestJson<{ users?: UserRecord[]; total?: number }>(`/admin/users?${query}`),
    ban: (id: string) => requestJson<UserRecord>(`/admin/users/${id}/ban`, { method: 'POST' }),
    unban: (id: string) => requestJson<UserRecord>(`/admin/users/${id}/unban`, { method: 'POST' }),
    deleteBanned: (id: string) => requestJson<{ ok?: boolean; id?: string }>(`/admin/users/${id}/delete-banned`, { method: 'DELETE' }),
    subscriptions: (id: string) => requestJson<{ subscriptions?: SubscriptionRecord[] }>(`/admin/users/${id}/subscriptions`),
    setRole: (id: string, body: { role: string }) => requestJson<UserRecord>(`/admin/users/${id}/role`, { method: 'POST', body: JSON.stringify(body) }),
    setPermissions: (id: string, body: { permissions: string[] }) => requestJson<UserRecord>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    previewSubscription: (id: string, body: SubscriptionInput) => requestJson<SubscriptionDecision>(`/admin/users/${id}/subscriptions/preview`, { method: 'POST', body: JSON.stringify(body) }),
    createSubscription: (id: string, body: SubscriptionInput) => requestJson<MutationResult>(`/admin/users/${id}/subscriptions`, { method: 'POST', body: JSON.stringify(body) }),
    adjustBalance: (id: string, body: { amount: number; note?: string }) => requestJson<MutationResult>(`/admin/users/${id}/balance/adjust`, { method: 'POST', body: JSON.stringify(body) }),
  };
}
