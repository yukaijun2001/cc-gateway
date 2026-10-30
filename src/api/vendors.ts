import type {VendorList,VendorRecord} from '../pages/vendors/vendor-types.ts';
import type { AccountOwner } from '../pages/accounts/page-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Vendors endpoints; caller-owned DTO/query serialization is preserved. */
export function createVendorsApi({ requestJson }: ResourceTransport) {
  return {
    list: <Result = { items?: AccountOwner[] }>() => requestJson<Result>("/admin/vendors"),
    listIncludeUsageTrueValue: (query: ResourceSegment) => requestJson<VendorList>(`/admin/vendors?include_usage=true${query}`),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<VendorRecord>(`/admin/vendors/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    create: (body: JsonObject) => requestJson<JsonValue>("/admin/vendors", { method: 'POST', body: JSON.stringify(body) }),
    createByIdPassword: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/vendors/${id1}/password`, { method: 'POST', body: JSON.stringify(body) }),
    createAgentAssignment: (body: JsonObject) => requestJson<{changed:number;children_followed:number}>("/admin/vendors/agent-assignment", { method: 'POST', body: JSON.stringify(body) }),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/vendors/${id1}`, { method: 'DELETE' }),
    getById: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/vendors/${id1}`),
  };
}
