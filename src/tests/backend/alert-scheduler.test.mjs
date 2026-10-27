import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { JsonStore } from "../../backend/store.mjs";
import { evaluateAlertRules, handleMonitoringApi } from "../../backend/monitoring-api.mjs";
import { startAlertScheduler } from "../../backend/alert-scheduler.mjs";

const RULES = "monitoring_alert_rules";
const CHANNELS = "monitoring_alert_channels";
const DELIVERIES = "monitoring_alert_deliveries";

async function until(check, description, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(10);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

async function fixture(t) {
  const oldKey = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  const oldTimeout = process.env.ALERT_WEBHOOK_TIMEOUT_MS;
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "alert-scheduler-test-only-key-32-byte";
  process.env.ALERT_WEBHOOK_TIMEOUT_MS = "120";
  const directory = await mkdtemp(path.join(os.tmpdir(), "gateway-alert-scheduler-"));
  const statePath = path.join(directory, "state.json");
  const store = new JsonStore(statePath);
  await store.init();
  const received = [];
  const server = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    received.push({ path: req.url, headers: req.headers, body: JSON.parse(raw) });
    if (req.url === "/timeout") return;
    res.writeHead(204).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const schedulers = [];
  t.after(async () => {
    await Promise.all(schedulers.map((scheduler) => scheduler.stop()));
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
    if (oldKey === undefined) delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
    else process.env.OAUTH_TOKEN_ENCRYPTION_KEY = oldKey;
    if (oldTimeout === undefined) delete process.env.ALERT_WEBHOOK_TIMEOUT_MS;
    else process.env.ALERT_WEBHOOK_TIMEOUT_MS = oldTimeout;
  });
  const start = (options = {}) => {
    const scheduler = startAlertScheduler({ store, env: {}, firstDelayMs: 60_000, ...options });
    schedulers.push(scheduler);
    return scheduler;
  };
  async function call(method, pathname, body) {
    let result;
    const handled = await handleMonitoringApi({
      store, req: { method, body }, res: {},
      u: { id: "admin-test", role: "admin" }, url: new URL(pathname, "http://localhost"),
      readJson: async () => body,
      json: (_res, status, value) => { result = { status, body: value }; return value; },
      error: (_res, status, code, message) => { result = { status, body: { error: code, message } }; return result.body; },
    });
    assert.equal(handled, true);
    assert.ok(result);
    assert.ok(result.status >= 200 && result.status < 300, `unexpected API status ${result.status}`);
    return result.body;
  }
  async function addRule({ endpoint = "/ok", duration_seconds = 0, enabled = true, channelEnabled = true } = {}) {
    const channel = await call("POST", "/admin/alerts/channels", {
      name: "scheduler-test", type: "webhook", preset: "custom", enabled: channelEnabled,
      url: `${origin}${endpoint}`, headers: { "x-scheduler-test": "actual-http" },
      body_template: JSON.stringify({ id: "{{event_id}}", event: "{{event_type}}", rule: "{{rule_name}}", value: "{{current_value}}" }),
    });
    const rule = await call("POST", "/admin/alerts/rules", {
      name: "available pool", metric: "available_accounts", scope_type: "all", operator: "lt", threshold: 1,
      duration_seconds, severity: "warning", enabled, channel_ids: [channel.id],
    });
    return { rule, channel };
  }
  return { store, statePath, received, start, call, addRule };
}

test("background timer sends a real webhook without a page read and persists its result", async (t) => {
  const f = await fixture(t);
  const { rule } = await f.addRule();
  const scheduler = f.start({ intervalMs: 30, firstDelayMs: 10 });
  await until(async () => (await f.store.read())[DELIVERIES]?.[0]?.status === "sent", "background delivery");
  assert.equal(f.received.length, 1);
  assert.equal(f.received[0].headers["x-scheduler-test"], "actual-http");
  assert.deepEqual({ event: f.received[0].body.event, rule: f.received[0].body.rule, value: f.received[0].body.value }, {
    event: "firing", rule: "available pool", value: "0",
  });
  const saved = await new JsonStore(f.statePath).read();
  assert.equal(saved[RULES][0].current_state, "firing");
  assert.equal(saved[DELIVERIES][0].id, f.received[0].body.id);
  assert.equal(saved[DELIVERIES][0].attempts, 1);
  assert.equal(saved[DELIVERIES][0].http_status, 204);
  assert.match(saved[DELIVERIES][0].channel_config_enc, /^v1\./);
  await delay(110);
  assert.equal(f.received.length, 1, "ongoing breach must not resend on each timer");
  await scheduler.stop();
  await f.call("PATCH", `/admin/alerts/rules/${rule.id}`, { current_state: "normal", firing_since: null });
  const lastEvaluation = (await f.store.read())[RULES][0].last_evaluated_at;
  await delay(80);
  assert.equal(f.received.length, 1, "stop must cancel future evaluations");
  assert.equal((await f.store.read())[RULES][0].last_evaluated_at, lastEvaluation);
  assert.deepEqual(await scheduler.tick(), { skipped: true });
});

test("duration, acknowledgement, recovery, rule/channel enablement do not cause duplicate incidents", async (t) => {
  const f = await fixture(t);
  const { rule, channel } = await f.addRule({ duration_seconds: 1 });
  const scheduler = f.start();
  await scheduler.tick();
  assert.equal((await f.store.read())[RULES][0].current_state, "pending");
  assert.equal(f.received.length, 0);
  await f.store.transact((state) => { state[RULES][0].pending_since = new Date(Date.now() - 1500).toISOString(); });
  await scheduler.tick();
  await Promise.all([scheduler.tick(), evaluateAlertRules(f.store), evaluateAlertRules(f.store)]);
  assert.equal(f.received.length, 1);
  assert.equal((await f.store.read())[RULES][0].current_state, "firing");
  await f.call("POST", `/admin/alerts/rules/${rule.id}/ack`, {});
  await scheduler.tick();
  assert.equal(f.received.length, 1, "acknowledgement must not resolve/re-fire an ongoing incident");
  assert.ok((await f.store.read())[RULES][0].ack_at);
  await f.store.transact((state) => { state.oauthAccounts.push({ id: "test-account", status: "active" }); });
  await scheduler.tick();
  assert.equal((await f.store.read())[RULES][0].current_state, "normal");
  assert.equal((await f.store.read())[RULES][0].ack_at, null);
  await f.call("PATCH", `/admin/alerts/rules/${rule.id}`, { enabled: false, duration_seconds: 0 });
  await f.store.transact((state) => { state.oauthAccounts = []; });
  await scheduler.tick();
  assert.equal(f.received.length, 1, "disabled rule must not send");
  await f.call("PATCH", `/admin/alerts/channels/${channel.id}`, { enabled: false });
  await f.call("PATCH", `/admin/alerts/rules/${rule.id}`, { enabled: true });
  await scheduler.tick();
  assert.equal(f.received.length, 1, "disabled channel must not send");
  await f.call("PATCH", `/admin/alerts/rules/${rule.id}`, { enabled: false });
  await scheduler.tick();
  await f.call("PATCH", `/admin/alerts/channels/${channel.id}`, { enabled: true });
  await f.call("PATCH", `/admin/alerts/rules/${rule.id}`, { enabled: true });
  await scheduler.tick();
  assert.equal(f.received.length, 2, "new incident after re-enablement sends once");
});

test("real HTTP timeout is persisted as a failed delivery without hidden automatic retries", async (t) => {
  const f = await fixture(t);
  await f.addRule({ endpoint: "/timeout" });
  const scheduler = f.start();
  await scheduler.tick();
  const state = await new JsonStore(f.statePath).read();
  const delivery = state[DELIVERIES][0];
  assert.equal(f.received.length, 1);
  assert.equal(delivery.status, "failed");
  assert.equal(delivery.last_error, "webhook_timeout");
  assert.equal(delivery.http_status, null);
  assert.equal(delivery.retryable, true);
  assert.equal(delivery.attempts, 1);
  assert.ok(delivery.latency_ms >= 100 && delivery.latency_ms < 1500);
  await scheduler.tick();
  assert.equal(f.received.length, 1);
  assert.equal((await f.store.read())[DELIVERIES][0].attempts, 1);
});

test("timer and concurrent page evaluations share persisted transitions and send once", async (t) => {
  const f = await fixture(t);
  await f.addRule();
  const scheduler = f.start();
  await Promise.all([scheduler.tick(), evaluateAlertRules(f.store), evaluateAlertRules(f.store), scheduler.tick()]);
  assert.equal(f.received.length, 1);
  assert.equal((await f.store.read())[DELIVERIES].length, 1);
});

test("deleted rules are not resurrected while metric reads are in flight", async (t) => {
  const f = await fixture(t);
  await f.addRule();
  let release;
  let entered;
  const blocked = new Promise((resolve) => { release = resolve; });
  const started = new Promise((resolve) => { entered = resolve; });
  const slowStore = {
    read: f.store.read.bind(f.store), transact: f.store.transact.bind(f.store),
    async collection(name) {
      if (name === "oauthAccounts") { entered(); await blocked; }
      return f.store.collection(name);
    },
  };
  const evaluation = evaluateAlertRules(slowStore);
  await started;
  await f.store.transact((state) => { state[RULES] = []; });
  release();
  await evaluation;
  const state = await f.store.read();
  assert.equal(state[RULES].length, 0);
  assert.equal(state[DELIVERIES].length, 0);
  assert.equal(f.received.length, 0);
});

test("metric storage failures are reported, never converted into a zero-account alert", async (t) => {
  const f = await fixture(t);
  await f.addRule();
  const logs = [];
  const brokenStore = {
    read: f.store.read.bind(f.store), transact: f.store.transact.bind(f.store),
    async collection() { throw new Error("database secret=DO_NOT_PRINT"); },
  };
  const scheduler = f.start({ store: brokenStore, log: (row) => logs.push(row) });
  assert.deepEqual(await scheduler.tick(), { ok: false, error: "alert_evaluation_failed" });
  assert.equal(f.received.length, 0);
  assert.equal((await f.store.read())[RULES][0].current_state, "normal");
  assert.equal(logs.length, 1);
  assert.doesNotMatch(JSON.stringify(logs), /DO_NOT_PRINT|database secret/);
});

test("global disable, single-flight evaluation, stop draining and failure recovery", async () => {
  let calls = 0;
  const disabled = startAlertScheduler({ env: { ALERT_EVALUATION_ENABLED: "false" }, intervalMs: 10, evaluate: async () => { calls += 1; return []; } });
  assert.equal(disabled.enabled, false);
  assert.deepEqual(await disabled.tick(), { skipped: true });
  await delay(25);
  await disabled.stop();
  assert.equal(calls, 0);
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  const scheduler = startAlertScheduler({ env: {}, firstDelayMs: 60_000, evaluate: async () => { calls += 1; await waiting; return []; } });
  assert.equal(scheduler.intervalMs, 10_000);
  const first = scheduler.tick();
  assert.equal(scheduler.tick(), first);
  await delay(10);
  let stopped = false;
  const stop = scheduler.stop().then(() => { stopped = true; });
  await delay(10);
  assert.equal(stopped, false);
  release();
  await stop;
  assert.equal(calls, 1);
  assert.equal(stopped, true);
  let attempts = 0;
  const recovering = startAlertScheduler({ env: {}, firstDelayMs: 60_000, evaluate: async () => { if (++attempts === 1) throw new Error("temporary"); return []; } });
  try {
    assert.equal((await recovering.tick()).ok, false);
    assert.equal((await recovering.tick()).ok, true);
  } finally { await recovering.stop(); }
});
