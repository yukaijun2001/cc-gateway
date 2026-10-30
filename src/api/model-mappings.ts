import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** ModelMappings endpoints; caller-owned DTO/query serialization is preserved. */
export function createModelMappingsApi({ requestJson }: ResourceTransport) {
  return {
    list: <T=JsonValue>() => requestJson<T>("/admin/claude-openai-model-mappings"),
    updateByIdSerialized: (id1: ResourceSegment, body: string) => requestJson<JsonValue>(`/admin/claude-openai-model-mappings/${id1}`, { method: 'PATCH', body }),
    createSerialized: (body: string) => requestJson<JsonValue>("/admin/claude-openai-model-mappings", { method: 'POST', body }),
    removeById: (id1: ResourceSegment) => requestJson<JsonValue>(`/admin/claude-openai-model-mappings/${id1}`, { method: 'DELETE' }),
  };
}
