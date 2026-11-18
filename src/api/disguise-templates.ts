import type { CreateDisguiseTemplate } from '../pages/accounts/create-account-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** DisguiseTemplates endpoints; caller-owned DTO/query serialization is preserved. */
export function createDisguiseTemplatesApi({ requestJson }: ResourceTransport) {
  return {
    list: <T = {items?: CreateDisguiseTemplate[]}>(signal?: AbortSignal) => signal ? requestJson<T>("/admin/cc-disguise-templates", { signal }) : requestJson<T>("/admin/cc-disguise-templates"),
    listSystemDefault: <T = JsonValue>() => requestJson<T>("/admin/cc-disguise-templates/system/default"),
    getById: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/cc-disguise-templates/${id1}`),
    updateById: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/cc-disguise-templates/${id1}`, { method: 'PATCH', body: JSON.stringify(body) }),
    create: (body: JsonObject) => requestJson<JsonValue>("/admin/cc-disguise-templates", { method: 'POST', body: JSON.stringify(body) }),
    createByIdClone: (id1: ResourceSegment, body: JsonObject) => requestJson<JsonValue>(`/admin/cc-disguise-templates/${id1}/clone`, { method: 'POST', body: JSON.stringify(body) }),
    createByIdSetDefault: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/cc-disguise-templates/${id1}/set-default`, { method: 'POST' }),
    removeById: <T = JsonValue>(id1: ResourceSegment) => requestJson<T>(`/admin/cc-disguise-templates/${id1}`, { method: 'DELETE' }),
  };
}
