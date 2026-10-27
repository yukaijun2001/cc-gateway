import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { Readable } from "node:stream";
import { emptyState } from "../../backend/schema.mjs";
import { BackendService } from "../../backend/service.mjs";
import { ClaudeGateway } from "../../backend/claude-gateway.mjs";
import { handleMonitoringApi } from "../../backend/monitoring-api.mjs";
import { sealSecret } from "../../backend/integrations.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "monitoring-real-flow-test-key";
process.env.CLAUDE_UPSTREAM_RETRIES = "0";

const state = emptyState();
const store = {
  async read() { return structuredClone(state); },
  async collection(name) { return structuredClone(state[name] || []); },
  async find(name, predicate = () => true) { return (state[name] || []).filter(predicate).map((row) => structuredClone(row)); },
  async get(name, id) { return structuredClone((state[name] || []).find((row) => row.id === id) || null); },
  async insert(name, record) { state[name].push(structuredClone(record)); return structuredClone(record); },
  async update(name, id, updater) {
    const index = state[name].findIndex((row) => row.id === id);
    if (index < 0) throw new Error(`missing ${name}/${id}`);
    const next = typeof updater === "function" ? updater(structuredClone(state[name][index])) : { ...state[name][index], ...updater };
    state[name][index] = structuredClone(next);
    return structuredClone(next);
  },
  async transact(mutator) { return structuredClone(await mutator(state)); },
};

async function adminCall(method, pathname, body) {
  let result;
  const json = (_res, status, value) => { result = { status, body: value }; return value; };
  const error = (_res, status, code, message, details) => { result = { status, body: { error: code, message, ...(details === undefined ? {} : { details }) } }; return result.body; };
  await handleMonitoringApi({ req: { method, body }, res: {}, u: { id: "admin", role: "admin" }, url: new URL(`http://localhost${pathname}`), store, json, error, readJson: async () => body, text: null });
  return result;
}

function response(body, status = 200) { return new Response(Readable.from([Buffer.from(body)]), { status, headers: { "content-type": "application/json" } }); }
function request(body) { const stream = Readable.from([Buffer.from(JSON.stringify(body))]); stream.method = "POST"; stream.headers = { authorization: "Bearer client-token" }; stream.once = () => {}; return stream; }
function output() { const chunks = []; const out = { statusCode: 0, headersSent: false, writableEnded: false, body: "", once() {}, setHeader() {}, writeHead(status) { out.statusCode = status; out.headersSent = true; }, write(chunk) { chunks.push(Buffer.from(chunk)); return true; }, end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); out.body = Buffer.concat(chunks).toString(); out.writableEnded = true; }, destroy() { out.writableEnded = true; } }; return out; }

const requests = [];
const moderationServer = http.createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  requests.push({ headers: req.headers, body: JSON.parse(raw) });
  const flagged = raw.includes("block-me");
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ results: [{ flagged, categories: { harassment: flagged }, category_scores: { harassment: flagged ? 0.99 : 0.01 } }] }));
});
moderationServer.listen(0, "127.0.0.1");
await once(moderationServer, "listening");
const moderationBase = `http://127.0.0.1:${moderationServer.address().port}`;

try {
  let result = await adminCall("GET", "/admin/settings/request-log-categories");
  assert.deepEqual(result.body, { record_derived_requests: true, record_moderation_requests: true, record_message_requests: true });

  result = await adminCall("PUT", "/admin/log-export/kafka", { enabled: true, brokers: [], topic: "events" });
  assert.equal(result.status, 400);
  assert.equal(result.body.error, "kafka_brokers_required");
  result = await adminCall("PUT", "/admin/log-export/kafka", { enabled: true, brokers: ["kafka:9092"], topic: "events", sasl: { enabled: true, username: "operator" }, scopes: { business: true } });
  assert.equal(result.status, 400);
  assert.equal(result.body.error, "kafka_sasl_password_required");
  result = await adminCall("PUT", "/admin/log-export/kafka", { enabled: true, brokers: ["kafka:9092"], topic: "events", sasl: { enabled: true, username: "operator", password: "secret" }, scopes: { business: true } });
  assert.equal(result.status, 200);
  assert.equal(result.body.sasl.password_configured, true);
  assert.equal("password_enc" in result.body.sasl, false);
  assert.match(state.settings.find((row) => row.key === "monitoring_kafka_config").value.sasl.password_enc, /^v1\./);
  assert.equal(JSON.stringify(state.settings).includes("secret"), false);

  state.oauthAccounts.push({ id: "oa_monitoring", provider: "anthropic", auth_kind: "oauth", inference_backend: "native", status: "active", access_token_enc: sealSecret("upstream-token"), usage: {} });
  const service = new BackendService(store, { env: { NODE_ENV: "test" } });
  const gateway = new ClaudeGateway({
    store,
    backend: { async authenticateClientToken() { return { id: "client", owner_user_id: "user", name: "monitoring client" }; }, appendRequest: service.appendRequest.bind(service) },
    env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.invalid/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" },
    fetchImpl: async () => response(JSON.stringify({ type: "message", role: "assistant", content: [{ type: "text", text: "ok" }], usage: { input_tokens: 2, output_tokens: 1 } })),
  });

  result = await adminCall("PUT", "/admin/settings/inbound-moderation", { enabled: true, api_base_url: moderationBase, endpoint: "/v1/moderations", model: "omni-moderation-latest", api_key: "moderation-secret", policy_mode: "category_rules", category_rules: { harassment: { action: "block", threshold: 0.8 } } });
  assert.equal(result.status, 200);
  assert.equal(result.body.has_api_key, true);
  assert.equal("api_key" in result.body, false);
  assert.equal(JSON.stringify(state.settings).includes("moderation-secret"), false);

  let out = output();
  await gateway.handle(request({ model: "claude-sonnet-4", max_tokens: 8, messages: [{ role: "user", content: "block-me" }] }), out);
  assert.equal(out.statusCode, 403);
  assert.equal(state.moderationLogs.length, 1);
  assert.equal(state.moderationLogs[0].decision, "block");
  assert.equal(state.oauthAccounts[0].usage?.requests || 0, 0);
  assert.equal(requests[0].headers.authorization, "Bearer moderation-secret");

  out = output();
  await gateway.handle(request({ model: "claude-sonnet-4", max_tokens: 8, messages: [{ role: "user", content: "allow-me" }] }), out);
  assert.equal(out.statusCode, 200);
  assert.equal(state.moderationLogs.length, 2);
  assert.equal(state.moderationLogs[1].decision, "allow");
  assert.equal(state.logs.length, 2);

  await adminCall("PUT", "/admin/settings/request-log-categories", { record_message_requests: false, record_moderation_requests: true, record_derived_requests: true });
  out = output();
  await gateway.handle(request({ model: "claude-sonnet-4", max_tokens: 8, messages: [{ role: "user", content: "allow-no-message-log" }] }), out);
  assert.equal(out.statusCode, 200);
  assert.equal(state.logs.length, 2);

  await adminCall("PUT", "/admin/settings/request-log-categories", { record_message_requests: true, record_moderation_requests: true, record_derived_requests: false });
  const count = new ClaudeGateway({
    store,
    backend: { async authenticateClientToken() { return { id: "client", owner_user_id: "user" }; }, appendRequest: service.appendRequest.bind(service) },
    env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.invalid/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" },
    fetchImpl: async (url) => { assert.match(String(url), /count_tokens$/); return response(JSON.stringify({ input_tokens: 7 })); },
  });
  out = output();
  await count.handle(request({ model: "claude-sonnet-4", messages: [{ role: "user", content: "count" }] }), out, { countTokens: true });
  assert.equal(out.statusCode, 200);
  assert.equal(state.logs.length, 2);
  await adminCall("PUT", "/admin/settings/request-log-categories", { record_message_requests: true, record_moderation_requests: true, record_derived_requests: true });
  out = output();
  await count.handle(request({ model: "claude-sonnet-4", messages: [{ role: "user", content: "count" }] }), out, { countTokens: true });
  assert.equal(out.statusCode, 200);
  assert.equal(state.logs.length, 3);
  assert.equal(state.logs.at(-1).derived_request, true);

  await adminCall("PUT", "/admin/settings/request-log-categories", { record_message_requests: true, record_moderation_requests: false, record_derived_requests: true });
  const beforeModerationRequests = requests.length;
  out = output();
  await gateway.handle(request({ model: "claude-sonnet-4", max_tokens: 8, messages: [{ role: "user", content: "block-me" }] }), out);
  assert.equal(out.statusCode, 200, "disabled moderation logging switch also disables the moderation upstream call");
  assert.equal(requests.length, beforeModerationRequests);

  console.log("monitoring real flows: PASS (Kafka validation/secrets, moderation allow/block, persisted metadata, log switches and count_tokens logging)");
} finally {
  await new Promise((resolve) => moderationServer.close(resolve));
}
