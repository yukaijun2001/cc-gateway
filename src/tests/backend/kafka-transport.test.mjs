import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { kafkaPublish, buildNativeKafkaOptions, closeKafkaTransport, sealSecret } from "../../backend/integrations.mjs";
import { resetKafkaRuntimeForTests, setKafkaRuntimeConfig } from "../../backend/kafka-runtime.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "kafka-transport-test-key";
process.env.KAFKA_REST_AUTH_MODE = "basic";

const restRequests = [];
let restBody = { offsets: [{ partition: 0, offset: 1 }] };
const rest = http.createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  restRequests.push({ headers: req.headers, body });
  res.writeHead(200, { "content-type": "application/vnd.kafka.v2+json" });
  res.end(JSON.stringify(restBody));
});
rest.listen(0, "127.0.0.1");
await once(rest, "listening");

try {
  const passwordEnc = sealSecret("sasl-secret");
  const runtime = {
    enabled: true,
    brokers: ["broker.example.test:9093"],
    rest_url: `http://127.0.0.1:${rest.address().port}/kafka`,
    topic: "events",
    tls_enabled: true,
    sasl: {
      enabled: true,
      mechanism: "plain",
      username: "operator",
      password_enc: passwordEnc,
      password_configured: true,
    },
    scopes: { business: true, auxiliary: false, moderation: false },
  };
  setKafkaRuntimeConfig(runtime);
  const sent = await kafkaPublish("events", { type: "test" }, "key");
  assert.equal(sent.ok, true, JSON.stringify(sent));
  assert.equal(sent.transport, "rest_proxy");
  assert.equal(restRequests.length, 1);
  assert.equal(restRequests[0].headers.authorization, `Basic ${Buffer.from("operator:sasl-secret").toString("base64")}`);
  assert.equal(restRequests[0].body.includes("sasl-secret"), false);

  for (const body of [{ offsets: [{ partition: 0, offset: -1, error_code: 3 }] }, { offsets: [] }, { ok: true }]) {
    restBody = body;
    const rejected = await kafkaPublish("events", { type: "test" });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.queued, false);
    assert.equal(rejected.code, "kafka_record_not_acknowledged");
  }

  const native = buildNativeKafkaOptions({
    brokers: ["broker.example.test:9093"],
    tlsEnabled: true,
    timeoutMs: 1234,
    sasl: { enabled: true, mechanism: "scram-sha-512", username: "u", password: "p" },
  });
  assert.equal(native.ssl, true);
  assert.deepEqual(native.brokers, ["broker.example.test:9093"]);
  assert.deepEqual(native.sasl, { mechanism: "scram-sha-512", username: "u", password: "p" });
  assert.equal(native.connectionTimeout, 1234);

  const missingCredentials = buildNativeKafkaOptions({
    brokers: ["broker.example.test:9093"],
    sasl: { enabled: true, mechanism: "plain", username: "u" },
  });
  assert.equal(missingCredentials.credentialsError, "kafka_sasl_credentials_unavailable");

  await closeKafkaTransport();
  resetKafkaRuntimeForTests();
  console.log("kafka transport: PASS (REST SASL decryption, native TLS/SASL mapping, missing-credential failure)");
} finally {
  await closeKafkaTransport();
  await new Promise((resolve) => rest.close(resolve));
  delete process.env.KAFKA_REST_AUTH_MODE;
}
