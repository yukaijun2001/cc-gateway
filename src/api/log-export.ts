import type { KafkaConfigInput, KafkaTestResult } from '../pages/log-export/log-export-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** LogExport endpoints; caller-owned DTO/query serialization is preserved. */
export function createLogExportApi({ requestJson }: ResourceTransport) {
  return {
    listKafka: () => requestJson<JsonValue>("/admin/log-export/kafka"),
    listKafkaStatus: () => requestJson<JsonValue>("/admin/log-export/kafka/status"),
    setKafka: (body: JsonObject | KafkaConfigInput) => requestJson<JsonValue>("/admin/log-export/kafka", { method: 'PUT', body: JSON.stringify(body) }),
    createKafkaTest: (body: JsonObject) => requestJson<KafkaTestResult>("/admin/log-export/kafka/test", { method: 'POST', body: JSON.stringify(body) }),
  };
}
