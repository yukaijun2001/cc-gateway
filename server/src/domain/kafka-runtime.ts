type JsonRecord = Record<string, unknown>;
// Property reads on primitives/arrays retain JS semantics; this is not validation.
const record = (value: unknown): JsonRecord => value && typeof value === 'object' ? value as JsonRecord : {};
export interface KafkaRuntimeConfig {
  enabled: boolean; brokers: string[]; rest_url: string; topic: string; tls_enabled: boolean;
  sasl: { enabled: boolean; mechanism: string; username: string; username_configured: boolean; password_configured: boolean; password_enc: string | null };
  scopes: { business: boolean; auxiliary: boolean; moderation: boolean };
  capture: { profile: string; fields: { headers: boolean; request_parameters: boolean; system: boolean; tools: boolean; messages: boolean; response_headers: boolean; response_body: boolean }; mandatory_fields: string[] };
  generation: number; updated_at: unknown; encryption_ready: boolean;
}
export interface KafkaRuntimeStats {
  sent_count: number; failed_count: number; dropped_count: number; truncated_count: number;
  last_success_at: string | null; last_failure_at: string | null; last_error: unknown; ack_latency_ms: number | null;
}
/**
 * Process-local desired/effective Kafka configuration.
 *
 * The console persists the desired configuration in the shared store.  The
 * network adapters must not read that file on every request (and must not
 * silently fall back to stale environment-only values), so startup and PUT
 * handlers install a sanitized runtime snapshot here.  Secrets stay encrypted
 * in the store and are only materialized for the short duration of a publish.
 */

const DEFAULT: Readonly<KafkaRuntimeConfig> = Object.freeze({
  enabled: false,
  brokers: [],
  rest_url: "",
  topic: "",
  tls_enabled: true,
  sasl: {
    enabled: false,
    mechanism: "scram-sha-256",
    username: "",
    username_configured: false,
    password_configured: false,
    password_enc: null,
  },
  scopes: { business: true, auxiliary: false, moderation: false },
  capture: {
    profile: "key_fields",
    fields: {
      headers: true,
      request_parameters: true,
      system: true,
      tools: true,
      messages: false,
      response_headers: true,
      response_body: true,
    },
    mandatory_fields: [],
  },
  generation: 0,
  updated_at: null,
  encryption_ready: false,
});

let desired = structuredClone(DEFAULT);
let initialized = false;
const stats: KafkaRuntimeStats = {
  sent_count: 0,
  failed_count: 0,
  dropped_count: 0,
  truncated_count: 0,
  last_success_at: null,
  last_failure_at: null,
  last_error: null,
  ack_latency_ms: null,
};

function bool(value: unknown, fallback = false) {
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

function integer(value: unknown, fallback = 0) {
  const parsed = Number.parseInt(value as string, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function normalizeKafkaRuntime(value: unknown = {}): KafkaRuntimeConfig {
  const source = record(value);
  const sasl = record(source.sasl);
  const scopes = record(source.scopes);
  const capture = record(source.capture);
  const fields = record(capture.fields);
  return {
    enabled: bool(source.enabled),
    brokers: Array.isArray(source.brokers) ? source.brokers.map((item) => String(item).trim()).filter(Boolean) : [],
    rest_url: typeof source.rest_url === "string" ? source.rest_url.trim().replace(/\/$/, "") : "",
    topic: typeof source.topic === "string" ? source.topic.trim() : "",
    tls_enabled: source.tls_enabled !== false,
    sasl: {
      enabled: bool(sasl.enabled),
      mechanism: ["plain", "scram-sha-256", "scram-sha-512"].includes(sasl.mechanism as string) ? sasl.mechanism as string : "scram-sha-256",
      username: typeof sasl.username === "string" ? sasl.username.trim() : "",
      username_configured: bool(sasl.username_configured) || Boolean(sasl.username),
      password_configured: bool(sasl.password_configured) || Boolean(sasl.password) || Boolean(sasl.password_enc),
      password_enc: typeof sasl.password_enc === "string" && sasl.password_enc.startsWith("v1.") ? sasl.password_enc : null,
    },
    scopes: {
      business: scopes.business !== false,
      auxiliary: bool(scopes.auxiliary),
      moderation: bool(scopes.moderation),
    },
    capture: {
      profile: ["key_fields", "full", "custom"].includes(capture.profile as string) ? capture.profile as string : "key_fields",
      fields: {
        headers: fields.headers !== false,
        request_parameters: fields.request_parameters !== false,
        system: fields.system !== false,
        tools: fields.tools !== false,
        messages: bool(fields.messages),
        response_headers: fields.response_headers !== false,
        response_body: fields.response_body !== false,
      },
      mandatory_fields: Array.isArray(capture.mandatory_fields) ? capture.mandatory_fields.map(String) : [],
    },
    generation: Math.max(0, integer(source.generation, 0)),
    updated_at: source.updated_at || null,
    encryption_ready: bool(source.encryption_ready),
  };
}

export function setKafkaRuntimeConfig(value: unknown = {}) {
  desired = normalizeKafkaRuntime(value);
  initialized = true;
  return getKafkaRuntimeConfig();
}

export function isKafkaRuntimeInitialized() {
  return initialized;
}

export function getKafkaRuntimeConfig() {
  return structuredClone(desired);
}

export function kafkaRuntimeStats() {
  return { ...stats };
}

export function recordKafkaPublish(result: { ok?: unknown; error?: unknown; message?: unknown; code?: unknown } | null | undefined, latencyMs: unknown = null) {
  const at = new Date().toISOString();
  if (result?.ok) {
    stats.sent_count += 1;
    stats.last_success_at = at;
    stats.last_error = null;
    stats.ack_latency_ms = Number.isFinite(Number(latencyMs)) ? Number(latencyMs) : null;
  } else {
    stats.failed_count += 1;
    stats.last_failure_at = at;
    stats.last_error = result?.error || result?.message || result?.code || "kafka_publish_failed";
  }
}

export function recordKafkaDrop() {
  stats.dropped_count += 1;
}

export function resetKafkaRuntimeForTests() {
  desired = structuredClone(DEFAULT);
  initialized = false;
  for (const key of Object.keys(stats) as Array<keyof KafkaRuntimeStats>) {
    // The runtime branch assigns exactly the original counter/timestamp values.
    Object.assign(stats, { [key]: key.endsWith("_count") ? 0 : null });
  }
}

