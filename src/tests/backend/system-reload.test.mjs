import test from "node:test";
import assert from "node:assert/strict";
import { reloadSystemConfiguration } from "../../backend/monitoring-api.mjs";
import { getKafkaRuntimeConfig, setKafkaRuntimeConfig } from "../../backend/kafka-runtime.mjs";

test("reload applies persisted Kafka desired config and does not pretend to start worker processes", async () => {
  setKafkaRuntimeConfig({ enabled: false, topic: "old", generation: 1 });
  const rows = [{ key: "monitoring_gateway_workers", value: 4 }, { key: "monitoring_kafka_config", value: { enabled: false, topic: "reloaded", generation: 8 } }];
  const store = { async collection(name) { assert.equal(name, "settings"); return structuredClone(rows); } };
  const result = await reloadSystemConfiguration(store);
  assert.equal(result.ok, true);
  assert.equal(getKafkaRuntimeConfig().topic, "reloaded");
  assert.equal(getKafkaRuntimeConfig().generation, 8);
  assert.deepEqual(result.applied, ["kafka_runtime"]);
  assert.equal(result.configuredWorkers, 4);
  assert.equal(result.activeWorkers, 1);
  assert.equal(result.workersApplied, false);
  assert.ok(result.process_restart_required_for.includes("environment"));
});

test("read failure or invalid saved worker configuration cannot produce successful reload", async () => {
  await assert.rejects(reloadSystemConfiguration({ collection() { throw Error("database unavailable"); } }), /database unavailable/);
  await assert.rejects(reloadSystemConfiguration({ async collection() { return [{ key: "monitoring_gateway_workers", value: { invalid: true } }]; } }), /invalid_gateway_worker_configuration/);
});
