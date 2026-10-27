import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { handleMonitoringApi, hydrateKafkaRuntime } from "../../backend/monitoring-api.mjs";
import { openSecret, sealSecret } from "../../backend/integrations.mjs";
import { resetKafkaRuntimeForTests } from "../../backend/kafka-runtime.mjs";

test("Kafka encryption readiness reflects mounted secrets, not stale flags or disabled SASL", async t => {
  const savedEnv = { ...process.env };
  const dir = await mkdtemp(path.join(tmpdir(), "kafka-encryption-test-"));
  t.after(async () => {
    for (const key of Object.keys(process.env)) if (!(key in savedEnv)) delete process.env[key];
    Object.assign(process.env, savedEnv); resetKafkaRuntimeForTests(); await rm(dir, { recursive: true, force: true });
  });
  delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  process.env.SECRET_FILES_DIR = dir;
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY_FILE = path.join(dir, "key");
  process.env.KAFKA_ENABLED = "true"; process.env.KAFKA_BROKERS = "redpanda:9092";
  process.env.KAFKA_TOPIC = "events"; process.env.KAFKA_TLS_ENABLED = "false";
  process.env.KAFKA_SASL_ENABLED = "false"; process.env.KAFKA_SASL_PASSWORD = ""; process.env.KAFKA_SASL_USERNAME = "";
  const state = { settings: [] };
  const store = { async collection(name) { return structuredClone(state[name] || []); }, async transact(fn) { return structuredClone(await fn(state)); } };
  async function call(method = "GET", body, route = "/api/admin/log-export/kafka", role = "admin") {
    let result;
    await handleMonitoringApi({ store, req: { method }, res: {}, u: { role }, url: new URL(`http://test${route}`),
      readJson: async () => body, json: (_, status, data) => { result = { status, data }; },
      error: (_, status, code, message) => { result = { status, data: { code, message } }; } });
    return result;
  }
  assert.equal((await call()).data.encryption_ready, false);
  await writeFile(path.join(dir, "key"), "stable-test-key");
  assert.equal((await hydrateKafkaRuntime(store)).encryption_ready, true);
  assert.equal((await call()).data.encryption_ready, true, "fresh env bootstrap must report working crypto without saving");
  assert.equal(state.settings.length, 0, "readiness read must not write config");

  state.settings.push({ id: "kafka", key: "monitoring_kafka_config", value: { enabled: true, brokers: ["redpanda:9092"], topic: "events", tls_enabled: false, encryption_ready: false, generation: 7 } });
  assert.equal((await call()).data.encryption_ready, true, "legacy false flag is not authoritative");
  let result = await call("PATCH", { sasl: { enabled: true, mechanism: "scram-sha-256", username: "fixture-user", password: "fixture-password" } });
  assert.equal(result.status, 200); assert.equal(result.data.encryption_ready, true); assert.equal(result.data.sasl.credentials_readable, true);
  const encrypted = state.settings[0].value.sasl.password_enc;
  assert.equal(openSecret(encrypted), "fixture-password");
  assert.equal(JSON.stringify(result.data).includes(encrypted), false);
  assert.equal(JSON.stringify(result.data).includes("fixture-password"), false);
  assert.equal((await call("GET", undefined, "/api/admin/settings")).data[0].value.sasl.password_enc, undefined);
  assert.equal((await call("GET", undefined, "/api/admin/settings/monitoring_kafka_config")).data.value.sasl.password_enc, undefined);
  assert.equal((await call("PUT", { value: { encryption_ready: true } }, "/api/admin/settings/monitoring_kafka_config")).status, 400);
  result = await call("PATCH", { sasl: { mechanism: "plain" } });
  assert.equal(result.status, 400, "omitted TLS field cannot bypass existing disabled TLS");
  assert.equal(result.data.code, "kafka_plain_requires_tls");

  const snapshot = JSON.stringify(state);
  await writeFile(path.join(dir, "key"), "different-test-key");
  result = await call();
  assert.equal(result.data.encryption_ready, true, "new encryption works while existing ciphertext is unreadable");
  assert.equal(result.data.sasl.credentials_readable, false);
  assert.equal((await call("PATCH", { topic: "unchanged-on-failure" })).status, 409);
  assert.equal(JSON.stringify(state), snapshot);
  await rm(path.join(dir, "key"));
  assert.equal((await call()).data.encryption_ready, false, "stale saved true cannot hide missing secret");
  result = await call("PATCH", { sasl: { password: "replacement" } });
  assert.equal(result.status, 503); assert.equal(JSON.stringify(state), snapshot);
  await writeFile(path.join(dir, "key"), "stable-test-key");
  result = await call(); assert.equal(result.data.encryption_ready, true); assert.equal(result.data.sasl.credentials_readable, true);
  assert.equal(sealSecret("roundtrip")?.startsWith("v1."), true);
  assert.equal((await call("GET", undefined, "/api/admin/log-export/kafka", "vendor")).status, 403);
});
