#!/usr/bin/env node
/**
 * Process-level contract coverage for the twelve monitoring/system menus.
 *
 * The fixture is an isolated local state file.  It contains ordinary request,
 * usage, moderation and audit records so the assertions prove that the HTTP
 * DTOs are backed by persisted rows rather than hard-coded empty responses.
 * Kafka, webhook and proxy checks use local HTTP adapters and therefore still
 * exercise the real transport code without contacting an external service.
 */
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defaultClient, defaultGroup, defaultLog, defaultUsage, defaultUser, emptyState, withTimestamps } from "../../backend/schema.mjs";
import { hashPassword } from "../../backend/service.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 36000 + Math.floor(Math.random() * 800);
const DATA_FILE = path.join(tmpdir(), `claude-gateway-monitoring-menu-${process.pid}-${Date.now()}.json`);
const BASE = `http://${HOST}:${PORT}`;
const ENCRYPTION_KEY = `monitoring-menu-${process.pid}-${Date.now()}`;

const requestEvents = [];
let alertFailures = 0;
const adapter = http.createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  requestEvents.push({ url: req.url, method: req.method, headers: req.headers, body: raw });
  if (req.url?.startsWith("/kafka/topics/")) {
    res.writeHead(200, { "content-type": "application/vnd.kafka.v2+json" });
    res.end(JSON.stringify({ offsets: [{ partition: 0, offset: requestEvents.length }] }));
    return;
  }
  if (req.url === "/alert" && alertFailures++ === 0) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "temporary" }));
    return;
  }
  if (req.url === "/proxy-target") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ip=127.0.0.1\ncolo=LOCAL\n");
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
});
adapter.listen(0, HOST);
await once(adapter, "listening");
const adapterPort = adapter.address().port;

// A minimal explicit HTTP proxy: probeProxy sends absolute-form requests to
// this listener, so returning a Cloudflare-style trace is enough to validate
// the complete proxy test path and persisted health fields.
const proxy = http.createServer((req, res) => {
  if (!/^https?:\/\//i.test(req.url || "")) {
    res.writeHead(400);
    res.end("absolute URL required");
    return;
  }
  res.writeHead(200, { "content-type": "text/plain" });
  res.end("ip=127.0.0.1\ncolo=LOCAL\n");
});
proxy.listen(0, HOST);
await once(proxy, "listening");
const proxyPort = proxy.address().port;

const adminHash = await hashPassword("00000000", { allowShort: true });
const group = defaultGroup({ id: "grp_monitoring", name: "监控测试组", is_default: true });
const admin = defaultUser({
  id: "admin-monitoring",
  username: "wt000",
  email: "wt000@example.test",
  role: "admin",
  login_kinds: ["admin"],
  password_hash: adminHash,
});
const client = defaultClient({
  id: "client-monitoring",
  owner_user_id: admin.id,
  name: "监控测试 Key",
  email: admin.email,
  username: admin.username,
  status: "active",
  token_hash: "unused-in-admin-contract",
});
const now = Date.now();
const log = defaultLog({
  id: "log-monitoring-1",
  trace_id: "trace-monitoring-1",
  user_id: admin.id,
  client_id: client.id,
  client_name: client.name,
  oauth_account_id: "oauth-monitoring-1",
  oauth_account_name: "监控账号",
  selected_group_id: group.id,
  selected_group_name: group.name,
  request_model: "claude-opus-5-5",
  created_at: new Date(now - 10_000).toISOString(),
  status: "success",
  status_code: 200,
  response_status: 200,
  latency_ms: 120,
  first_token_ms: 80,
  input_tokens: 10,
  output_tokens: 20,
  total_tokens: 30,
  spend_usd: 0.12,
  cost_usd: 0.12,
  streaming: true,
});
const blockedLog = defaultLog({
  id: "log-monitoring-2",
  trace_id: "trace-monitoring-2",
  user_id: admin.id,
  client_id: client.id,
  client_name: client.name,
  request_model: "claude-opus-5-5",
  created_at: new Date(now - 5_000).toISOString(),
  status: "blocked",
  status_code: 403,
  response_status: 403,
  blocked: true,
  block_source: "gw",
  block_reason: "policy_block",
  total_tokens: 0,
});
const usage = defaultUsage({
  id: "usage-monitoring-1",
  user_id: admin.id,
  client_id: client.id,
  model: "claude-opus-5-5",
  created_at: log.created_at,
  input_tokens: 10,
  output_tokens: 20,
  request_count: 1,
  spend_usd: 0.12,
});
const moderation = withTimestamps({
  id: "moderation-monitoring-1",
  trace_id: log.trace_id,
  client_id: client.id,
  client_name: client.name,
  model: log.request_model,
  decision: "allow",
  flagged: false,
  categories: [],
  matched_categories: [],
  latency_ms: 12,
  upstream_status: 200,
});
const moderationSecond = withTimestamps({
  id: "moderation-monitoring-2",
  trace_id: blockedLog.trace_id,
  client_id: client.id,
  client_name: client.name,
  model: log.request_model,
  decision: "block",
  flagged: true,
  categories: ["harassment"],
  matched_categories: ["harassment"],
  latency_ms: 15,
  upstream_status: 200,
});
const audit = withTimestamps({
  id: "audit-monitoring-1",
  actor_user_id: admin.id,
  actor_email: admin.email,
  action: "create_client",
  resource_type: "clients",
  resource_id: client.id,
  summary: "监控测试 Key 已创建",
  ip: "127.0.0.1",
});
const oauthAccount = withTimestamps({
  id: "oauth-monitoring-1",
  provider: "anthropic",
  auth_kind: "oauth",
  inference_backend: "native",
  status: "active",
  name: "监控账号",
  email: "account@example.test",
  group_id: group.id,
  group_ids: [group.id],
});

const state = emptyState();
state.users.push(admin);
state.groups.push(group);
state.clients.push(client);
state.logs.push(log, blockedLog);
state.usage.push(usage);
state.moderationLogs.push(moderation, moderationSecond);
state.auditLogs.push(audit);
state.oauthAccounts.push(oauthAccount);
await writeFile(DATA_FILE, `${JSON.stringify(state, null, 2)}\n`, "utf8");

const child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs"), "--host", HOST, "--port", String(PORT)], {
  cwd: APP_ROOT,
  env: {
    ...process.env,
    HOST,
    PORT: String(PORT),
    DATA_FILE,
    NODE_ENV: "test",
    OAUTH_TOKEN_ENCRYPTION_KEY: ENCRYPTION_KEY,
    OFFLINE_ADMIN_IDENTIFIER: "wt000",
    OFFLINE_ADMIN_PASSWORD: "00000000",
    OFFLINE_ADMIN_ROLE: "admin",
    HOST_METRICS_ENABLED: "true",
    PROXY_TEST_URL: `${BASE}/proxy-target`,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let restarted = null;
let stderr = "";
child.stderr.on("data", (chunk) => { stderr += chunk; });

async function waitReady() {
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) break;
    try {
      if ((await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(300) })).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`monitoring contract server did not start: ${stderr}`);
}

async function stop() {
  if (child.exitCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 3_000);
    child.once("exit", () => { clearTimeout(timer); resolve(); });
    child.kill("SIGTERM");
  });
}

async function call(method, pathname, body, token = null) {
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: {
      accept: "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(8_000),
  });
  const text = await response.text();
  let parsed = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
  return { status: response.status, body: parsed };
}

await waitReady();
try {
  const unauth = await call("GET", "/api/admin/metrics");
  assert.equal(unauth.status, 401);

  const login = await call("POST", "/api/auth/admin-login", { identifier: "wt000", password: "00000000" });
  assert.equal(login.status, 200);
  const token = login.body.accessToken;
  assert.match(token, /^sess_/);

  // 1. 请求日志: real rows, filtering, cursor, detail moderation projection, clear.
  let result = await call("GET", "/api/admin/request-logs?limit=1&model=claude-opus-5-5", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.items.length, 1);
  assert.ok(result.body.cursor?.createdAt);
  const detail = await call("GET", `/api/admin/request-logs/${result.body.items[0].id}?created_at=${encodeURIComponent(result.body.items[0].created_at)}`, undefined, token);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.moderation_decisions.length, 1);
  assert.equal("authorization" in detail.body, false);
  const nextLogs = await call("GET", `/api/admin/request-logs?limit=50&cursor_at=${encodeURIComponent(result.body.cursor.createdAt)}&cursor_id=${encodeURIComponent(result.body.cursor.id)}`, undefined, token);
  assert.equal(nextLogs.body.items.length, 1);
  assert.equal(nextLogs.body.items[0].id, log.id);
  // Older clients may only persist the opaque id.  The endpoint must still
  // advance past that row in its time-descending ordering.
  const nextLogsIdOnly = await call("GET", `/api/admin/request-logs?limit=50&cursor_id=${encodeURIComponent(result.body.cursor.id)}`, undefined, token);
  assert.equal(nextLogsIdOnly.body.items.length, 1);
  assert.equal(nextLogsIdOnly.body.items[0].id, log.id);
  result = await call("DELETE", "/api/admin/request-logs", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.deleted, 2);
  assert.deepEqual((await call("GET", "/api/admin/request-logs", undefined, token)).body.items, []);

  // 2. 日志推送: validation, encrypted persistence, real local REST publish.
  result = await call("GET", "/api/admin/log-export/kafka", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.enabled, false);
  result = await call("PUT", "/api/admin/log-export/kafka", { enabled: true, brokers: [], topic: "events" }, token);
  assert.equal(result.status, 400);
  assert.equal(result.body.error, "kafka_brokers_required");
  result = await call("PUT", "/api/admin/log-export/kafka", {
    enabled: true,
    brokers: ["local-kafka:9092"],
    rest_url: `http://${HOST}:${adapterPort}/kafka`,
    topic: "events",
    sasl: { enabled: true, username: "operator", password: "super-secret" },
    scopes: { business: true, auxiliary: false, moderation: false },
  }, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.sasl.password_configured, true);
  assert.equal("password_enc" in result.body.sasl, false);
  result = await call("POST", "/api/admin/log-export/kafka/test", { generation: result.body.generation }, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true, JSON.stringify(result.body));
  assert.equal(result.body.queued, true);
  assert.ok(requestEvents.some((event) => event.url === "/kafka/topics/events"));

  // 3. 审核日志: filters and next cursor are sourced from persisted rows.
  result = await call("GET", "/api/admin/moderation-logs?limit=1&flagged=true", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.items.length, 1);
  assert.equal(result.body.items[0].decision, "block");
  assert.equal(result.body.has_more, false);
  result = await call("GET", "/api/admin/moderation-logs?limit=1", undefined, token);
  assert.equal(result.body.items.length, 1);
  assert.ok(result.body.next_cursor);

  // 4. Key 用量: persisted client/log usage and sorting/search.
  result = await call("GET", "/api/admin/usage/keys?range=all&q=监控&page=1&limit=50&sort=requests&direction=desc", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.summary.total_keys, 1);
  // The request-log clear above removes the log row, while the persisted
  // usage ledger remains authoritative for Key 用量.
  assert.equal(result.body.items[0].request_count, 1);
  assert.equal(result.body.items[0].name, client.name);
  assert.equal(result.body.items[0].total_tokens, 30);

  // 5. 指标: clear logs above, so verify the endpoint is honest about empty data.
  result = await call("GET", "/api/admin/metrics?window=24h", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.errorRate.total, 0);
  assert.equal(result.body.latency.byModel.length, 0);

  // 6. 账号生命周期: real account/group records and invalid range handling.
  result = await call("GET", `/api/admin/account-lifecycle?from=${encodeURIComponent(new Date(now - 86400000).toISOString())}&to=${encodeURIComponent(new Date(now + 1000).toISOString())}`, undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.groups[0].group_id, group.id);
  result = await call("GET", `/api/admin/account-lifecycle?from=${encodeURIComponent(new Date(now + 1000).toISOString())}&to=${encodeURIComponent(new Date(now - 86400000).toISOString())}`, undefined, token);
  assert.equal(result.status, 400);
  assert.equal(result.body.error, "invalid_time_range");

  // 7. 告警中心: local webhook test, persistence, failure and retry.
  const channel = await call("POST", "/api/admin/alerts/channels", {
    name: "本地告警渠道",
    type: "webhook",
    preset: "custom",
    url: `http://${HOST}:${adapterPort}/alert`,
    headers: {},
    body_template: JSON.stringify({ title: "{{alert_title}}" }),
  }, token);
  assert.equal(channel.status, 201);
  const channelId = channel.body.id;
  const tested = await call("POST", `/api/admin/alerts/channels/${channelId}/test`, {}, token);
  assert.equal(tested.status, 200);
  assert.equal(tested.body.ok, false);
  assert.equal(tested.body.delivery.status, "failed");
  assert.equal(tested.body.delivery.retryable, true, JSON.stringify(tested.body));
  const retried = await call("POST", `/api/admin/alerts/deliveries/${tested.body.delivery.id}/retry`, {}, token);
  assert.equal(retried.status, 200, JSON.stringify(retried.body));
  assert.equal(retried.body.ok, true);
  const rule = await call("POST", "/api/admin/alerts/rules", {
    name: "可用账号告警",
    metric: "available_accounts",
    scope_type: "all",
    operator: "lt",
    threshold: 0,
    duration_seconds: 0,
    severity: "warning",
    channel_ids: [channelId],
    enabled: true,
  }, token);
  assert.equal(rule.status, 201);
  result = await call("GET", "/api/admin/alerts/summary", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(typeof result.body.summary.normal, "number");
  const ack = await call("POST", `/api/admin/alerts/rules/${rule.body.id}/ack`, {}, token);
  assert.equal(ack.status, 200);

  // Delivery history is persisted and the console passes an explicit limit.
  // Create a few additional real test deliveries, then verify the server-side
  // bound rather than relying on the browser to truncate the response.
  await call("POST", `/api/admin/alerts/channels/${channelId}/test`, {}, token);
  await call("POST", `/api/admin/alerts/channels/${channelId}/test`, {}, token);
  result = await call("GET", "/api/admin/alerts/deliveries?limit=2", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.items.length, 2);
  result = await call("GET", "/api/admin/alerts/deliveries?limit=1", undefined, token);
  assert.equal(result.body.items.length, 1);

  // 8. 审计日志: persisted row, filters and offset pagination.
  result = await call("GET", `/api/admin/audit?limit=1&offset=0&actor=${encodeURIComponent(admin.email)}&action=create_client&resource_type=clients`, undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.total >= 1, true);
  assert.equal(result.body.items[0].resource_id, client.id);

  // 9. 代理配置: create/read/update and a real explicit proxy probe.
  const proxyRow = await call("POST", "/api/admin/outbound-proxies", { name: "本地测试代理", url: `http://${HOST}:${proxyPort}` }, token);
  assert.equal(proxyRow.status, 201);
  const proxyId = proxyRow.body.id;
  result = await call("PATCH", `/api/admin/outbound-proxies/${proxyId}`, { name: "本地测试代理（已修改）" }, token);
  assert.equal(result.status, 200);
  const proxyTest = await call("POST", `/api/admin/outbound-proxies/${proxyId}/test`, {}, token);
  assert.equal(proxyTest.status, 200);
  assert.equal(proxyTest.body.ok, true);
  result = await call("GET", "/api/admin/outbound-proxies", undefined, token);
  assert.equal(result.body.proxies[0].health_status, "healthy");

  // 10. 系统: scalar setting and gateway worker writes survive reload.
  result = await call("GET", "/api/admin/system/info", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(typeof result.body.nodeVersion, "string");
  result = await call("GET", "/api/admin/system/components", undefined, token);
  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.body.components));
  result = await call("PUT", "/api/admin/settings/prebill_usd", { value: "0.050" }, token);
  assert.equal(result.status, 200);
  result = await call("POST", "/api/admin/system/gateway/workers", { workers: 2 }, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.workers, 2);
  result = await call("POST", "/api/admin/system/reload", {}, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);

  // 11. 宿主机监控: enabled in the test process, values must be real numbers.
  result = await call("GET", "/api/admin/host-metrics?intervalMs=1000", undefined, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.current.host.available, true);
  assert.equal(typeof result.body.current.host.memory.totalBytes, "number");
  assert.equal(Array.isArray(result.body.series), true);

  // 12. 系统日志/Kibana: no adapter is configured, so the honest state is a
  // non-success integration DTO, not a fake iframe/session.
  result = await call("POST", "/api/admin/kibana/session", {}, token);
  assert.equal(result.status, 200);
  assert.equal(result.body.status, "not_configured");
  assert.equal(result.body.offline, true);

  // Confirm encrypted secrets and every write are persisted, then restart and
  // read the same values through the HTTP boundary.
  const persistedBeforeRestart = JSON.parse(await readFile(DATA_FILE, "utf8"));
  const kafkaSetting = persistedBeforeRestart.settings.find((row) => row.key === "monitoring_kafka_config");
  assert.ok(kafkaSetting);
  assert.match(kafkaSetting.value.sasl.password_enc, /^v1\./);
  assert.equal(JSON.stringify(persistedBeforeRestart).includes("super-secret"), false);
  await stop();
  restarted = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs"), "--host", HOST, "--port", String(PORT)], {
    cwd: APP_ROOT,
    env: {
      ...process.env,
      HOST,
      PORT: String(PORT),
      DATA_FILE,
      NODE_ENV: "test",
      OAUTH_TOKEN_ENCRYPTION_KEY: ENCRYPTION_KEY,
      OFFLINE_ADMIN_IDENTIFIER: "wt000",
      OFFLINE_ADMIN_PASSWORD: "00000000",
      OFFLINE_ADMIN_ROLE: "admin",
      HOST_METRICS_ENABLED: "true",
      PROXY_TEST_URL: `${BASE}/proxy-target`,
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let restartStderr = "";
  restarted.stderr.on("data", (chunk) => { restartStderr += chunk; });
  const restartDeadline = Date.now() + 12_000;
  while (Date.now() < restartDeadline) {
    try { if ((await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(300) })).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const loginAgain = await call("POST", "/api/auth/admin-login", { identifier: "wt000", password: "00000000" });
  assert.equal(loginAgain.status, 200, restartStderr);
  const tokenAgain = loginAgain.body.accessToken;
  const kafkaAgain = await call("GET", "/api/admin/log-export/kafka", undefined, tokenAgain);
  assert.equal(kafkaAgain.body.generation, kafkaSetting.value.generation);
  const workersAgain = await call("GET", "/api/admin/system/gateway/workers", undefined, tokenAgain);
  assert.equal(workersAgain.body.workers, 2);
  const settingAgain = await call("GET", "/api/admin/settings/prebill_usd", undefined, tokenAgain);
  assert.equal(settingAgain.body.value, "0.050");
  await new Promise((resolve) => {
    if (restarted.exitCode !== null) return resolve();
    restarted.once("exit", resolve);
    restarted.kill("SIGTERM");
  });
  restarted = null;

  console.log("monitoring menu contract: PASS (12 menus, real HTTP adapters, persistence/restart and redaction)");
} finally {
  await stop();
  if (restarted && restarted.exitCode === null) {
    await new Promise((resolve) => {
      const timer = setTimeout(() => { restarted.kill("SIGKILL"); resolve(); }, 3_000);
      restarted.once("exit", () => { clearTimeout(timer); resolve(); });
      restarted.kill("SIGTERM");
    });
  }
  await new Promise((resolve) => adapter.close(resolve));
  await new Promise((resolve) => proxy.close(resolve));
  await rm(DATA_FILE, { force: true });
  await rm(`${DATA_FILE}.bak`, { force: true });
  await rm(`${DATA_FILE}.lock`, { force: true });
}
