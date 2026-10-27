import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { emptyState } from "../../backend/schema.mjs";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";

const previousKey = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
const previousTimeout = process.env.ALERT_WEBHOOK_TIMEOUT_MS;
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "webhook-test-encryption-key-32-byte";
process.env.ALERT_WEBHOOK_TIMEOUT_MS = "200";

const received = [];
let failingRequests = 0;
const server = http.createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  received.push({ url: req.url, method: req.method, headers: req.headers, body });
  if (req.url === "/slow") return;
  if (req.url === "/fail" && failingRequests++ === 0) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "temporary" }));
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;

const state = emptyState();
const store = {
  async read() { return structuredClone(state); },
  async collection(name) { return structuredClone(state[name] || []); },
  async transact(mutator) { return mutator(state); },
};

async function call(method, pathname, body = undefined, principal = { id: "admin", role: "admin" }) {
  let response;
  const req = { method, body };
  const url = new URL(`http://localhost${pathname}`);
  const json = (_res, status, value) => { response = { status, body: value }; return value; };
  const error = (_res, status, code, message) => {
    response = { status, body: { error: code, message } };
    return response.body;
  };
  await handleMonitoringApi({
    req,
    res: {},
    u: principal,
    url,
    store,
    json,
    error,
    readJson: async () => body,
    text: null,
  });
  return response;
}

try {
  const created = await call("POST", "/admin/alerts/channels", {
    name: "Primary webhook",
    type: "webhook",
    preset: "custom",
    enabled: true,
    url: `${base}/ok`,
    headers: { "x-test": "yes" },
    body_template: JSON.stringify({ title: "{{alert_title}}", event: "{{event_type}}" }),
  });
  assert.equal(created.status, 201);
  assert.match(created.body.url_masked, /^http:\/\/127\.0\.0\.1:\d+\/…$/);
  assert.equal("url_enc" in created.body, false);
  assert.equal("headers_enc" in created.body, false);
  assert.equal("body_template_enc" in created.body, false);
  const channelId = created.body.id;

  const list = await call("GET", "/admin/alerts/channels");
  assert.equal(list.status, 200);
  assert.equal(list.body.items.length, 1);
  assert.equal("url_enc" in list.body.items[0], false);
  assert.equal("url" in list.body.items[0], false);
  assert.equal("headers" in list.body.items[0], false);
  assert.equal("body_template" in list.body.items[0], false);

  const stored = state.monitoring_alert_channels[0];
  assert.match(stored.url_enc, /^v1\./);
  assert.match(stored.headers_enc, /^v1\./);
  assert.match(stored.body_template_enc, /^v1\./);
  assert.equal("url" in stored, false);
  assert.equal("headers" in stored, false);
  assert.equal("body_template" in stored, false);

  const sent = await call("POST", `/admin/alerts/channels/${channelId}/test`, {});
  assert.equal(sent.status, 200);
  assert.equal(sent.body.ok, true);
  assert.equal(sent.body.delivery.status, "sent");
  assert.equal(received.length, 1);
  assert.equal(received[0].headers["x-test"], "yes");
  assert.equal(JSON.parse(received[0].body).event, "test");

  const failedChannel = await call("POST", "/admin/alerts/channels", {
    name: "Retry webhook",
    type: "webhook",
    preset: "custom",
    url: `${base}/fail`,
    headers: {},
    body_template: JSON.stringify({ title: "{{alert_title}}" }),
  });
  const failed = await call("POST", `/admin/alerts/channels/${failedChannel.body.id}/test`, {});
  assert.equal(failed.status, 200);
  assert.equal(failed.body.ok, false);
  assert.equal(failed.body.http_status, 500);
  assert.equal(failed.body.delivery.retryable, true);
  const retried = await call("POST", `/admin/alerts/deliveries/${failed.body.delivery.id}/retry`, {});
  assert.equal(retried.status, 200);
  assert.equal(retried.body.ok, true);
  assert.equal(retried.body.delivery.status, "sent");
  assert.equal(retried.body.delivery.attempts, 2);
  assert.equal(failingRequests, 2);

  const slowChannel = await call("POST", "/admin/alerts/channels", {
    name: "Timeout webhook",
    type: "webhook",
    preset: "custom",
    url: `${base}/slow`,
    headers: {},
    body_template: JSON.stringify({ title: "{{alert_title}}" }),
  });
  const slow = await call("POST", `/admin/alerts/channels/${slowChannel.body.id}/test`, {});
  assert.equal(slow.status, 200);
  assert.equal(slow.body.ok, false);
  assert.equal(slow.body.delivery.last_error, "webhook_timeout");
  assert.equal(slow.body.delivery.retryable, true);

  const changed = await call("PATCH", `/admin/alerts/channels/${channelId}`, {
    url: `${base}/ok?changed=1`,
  });
  assert.equal(changed.status, 400);
  assert.equal(changed.body.error, "invalid_channel");

  const deliveries = await call("GET", "/admin/alerts/deliveries");
  assert.equal(deliveries.status, 200);
  assert.ok(deliveries.body.items.length >= 3);
  for (const delivery of deliveries.body.items) {
    assert.equal("channel_config_enc" in delivery, false);
  }
  const storedDelivery = state.monitoring_alert_deliveries.find((delivery) => delivery.status === "failed");
  assert.match(storedDelivery.channel_config_enc, /^v1\./);
  assert.equal("channel_config" in storedDelivery, false);

  console.log("alert webhook delivery: PASS (sealed config, real 2xx/5xx/timeout, retry and secret redaction)");
} finally {
  if (previousKey === undefined) delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  else process.env.OAUTH_TOKEN_ENCRYPTION_KEY = previousKey;
  if (previousTimeout === undefined) delete process.env.ALERT_WEBHOOK_TIMEOUT_MS;
  else process.env.ALERT_WEBHOOK_TIMEOUT_MS = previousTimeout;
  await new Promise((resolve) => server.close(resolve));
}
