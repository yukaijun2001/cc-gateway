import type { PolicyTemplateList } from '../pages/accounts/create-account-types.ts';
import type { PolicyTemplate } from '../pages/templates/template-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** PolicyTemplates endpoints; caller-owned DTO/query serialization is preserved. */
export function createPolicyTemplatesApi({ requestJson }: ResourceTransport) {
  return {
    save: (id: string | null, method: "POST" | "PATCH", body: JsonObject) => requestJson<PolicyTemplate>(id === null ? "/admin/account-policy-templates" : `/admin/account-policy-templates/${id}`, { method, body: JSON.stringify(body) }),
    list: <T = PolicyTemplateList>() => requestJson<T>("/admin/account-policy-templates"),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/account-policy-templates/${id1}`, { method: 'DELETE' }),
    createByIdSetDefault: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/account-policy-templates/${id1}/set-default`, { method: 'POST' }),
  };
}
