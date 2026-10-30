import type { ResourceTransport, MutationResult, ItemsResult } from './resource-transport.ts';
export interface GroupRecord {
  id: string; name: string; description?: string | null; color?: string | null; cost_multiplier?: string | number;
  vendor_assignable?: boolean; is_default?: boolean; account_count?: number; client_count?: number; [field: string]: unknown;
}
export function createGroupsApi({ requestJson }: ResourceTransport) {
  return {
    list: () => requestJson<ItemsResult<GroupRecord>>('/admin/groups'),
    // The existing form serializes once before choosing create vs update.
    // Preserve that exact body (including unknown legacy extension fields).
    createSerialized: (body: string) => requestJson<GroupRecord>('/admin/groups', { method: 'POST', body }),
    updateSerialized: (id: string, body: string) => requestJson<GroupRecord>(`/admin/groups/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => requestJson<MutationResult>(`/admin/groups/${id}`, { method: 'DELETE' }),
    setVendorAssignable: (id: string, body: { vendor_assignable: boolean }) => requestJson<GroupRecord>(`/admin/groups/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    // groupId is the established request contract, not silently renamed here.
    bindClient: (id: string, body: { groupId: string | null }) => requestJson<MutationResult>(`/admin/groups/clients/${id}`, { method: 'POST', body: JSON.stringify(body) }),
  };
}
