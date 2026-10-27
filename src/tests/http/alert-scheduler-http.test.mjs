import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

async function until(check, description, timeoutMs = 6000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(25);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

test("server startup enables background rule delivery through real authenticated APIs and preserves incidents across restart", { timeout: 20_000 }, async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "gateway-alert-http-"));
  const dataFile = path.join(directory, "state.json");
  const received = [];
  const webhook = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    received.push(JSON.parse(body));
    res.writeHead(204).end();
  });
  webhook.listen(0, "127.0.0.1");
  await once(webhook, "listening");
  const webhookUrl = `http://127.0.0.1:${webhook.address().port}/alerts`;
  let child = null;
  let base = null;
  let token = null;
  let startupLogs = "";

  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const target = child;
    const exited = once(target, "exit");
    const timer = setTimeout(() => target.kill("SIGKILL"), 3000);
    target.kill("SIGTERM");
    const [code, signal] = await exited;
    clearTimeout(timer);
    child = null;
    assert.equal(signal, null, "server should drain and exit without forced termination");
    assert.equal(code, 0);
  }

  t.after(async () => {
    await stop();
    webhook.closeAllConnections();
    await new Promise((resolve) => webhook.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  async function start(enabled = true) {
    const reservation = http.createServer();
    reservation.listen(0, "127.0.0.1");
    await once(reservation, "listening");
    const port = reservation.address().port;
    await new Promise((resolve) => reservation.close(resolve));
    base = `http://127.0.0.1:${port}`;
    const env = { ...process.env };
    for (const key of Object.keys(env)) {
      if (/^(DATABASE|POSTGRES|REDIS|VAULT|SECRET_FILES|KAFKA|KIBANA|REPLICA_SNAPSHOT|OAUTH_TOKEN_ENCRYPTION_KEY|OFFLINE_|ENABLE_DEVELOPMENT_ACCOUNTS|CORS_ORIGINS|HTTP_ACCESS_LOG_FILE)/.test(key)) delete env[key];
    }
    Object.assign(env, {
      NODE_ENV: "test", HOST: "127.0.0.1", PORT: String(port), DATA_FILE: dataFile,
      STORAGE_BACKEND: "json", SECRET_FILES_DIR: path.join(directory, "no-secrets"),
      OAUTH_TOKEN_ENCRYPTION_KEY: "http-scheduler-test-only-32-byte-key",
      OFFLINE_ADMIN_IDENTIFIER: "scheduler-admin@example.test", OFFLINE_ADMIN_PASSWORD: "SchedulerTest@2026",
      OFFLINE_ADMIN_ROLE: "admin", LOCAL_AUTH_METHODS: "password_login", ENABLE_DEVELOPMENT_ACCOUNTS: "false",
      CLAUDE_USAGE_REFRESH_ENABLED: "false", ALERT_EVALUATION_ENABLED: String(enabled),
      ALERT_EVALUATION_INTERVAL_MS: "50", HTTP_ACCESS_LOG: "false",
    });
    child = spawn(process.execPath, [path.join(appRoot, "server.mjs")], { cwd: appRoot, env, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (chunk) => { startupLogs = (startupLogs + chunk).slice(-6000); });
    child.stderr.on("data", (chunk) => { startupLogs = (startupLogs + chunk).slice(-6000); });
    await until(async () => {
      assert.equal(child.exitCode, null, "test server exited before readiness");
      try { return (await fetch(`${base}/readyz`, { signal: AbortSignal.timeout(300) })).ok; } catch { return false; }
    }, "server readiness");
    const loggedIn = await api("POST", "/api/auth/admin-login", { identifier: "scheduler-admin@example.test", password: "SchedulerTest@2026" }, false);
    assert.equal(loggedIn.status, 200);
    token = loggedIn.body.accessToken;
    assert.equal(typeof token, "string");
  }

  async function api(method, pathname, body, authenticated = true) {
    const response = await fetch(`${base}${pathname}`, {
      method,
      headers: { ...(authenticated ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(2000),
    });
    return { status: response.status, body: await response.json() };
  }

  const state = async () => JSON.parse(await readFile(dataFile, "utf8"));
  await start();
  const channel = await api("POST", "/api/admin/alerts/channels", {
    name: "http-scheduler", type: "webhook", preset: "custom", enabled: true, url: webhookUrl,
    headers: {}, body_template: JSON.stringify({ event: "{{event_type}}", id: "{{event_id}}", value: "{{current_value}}" }),
  });
  assert.equal(channel.status, 201);
  const rule = await api("POST", "/api/admin/alerts/rules", {
    name: "empty pool", metric: "available_accounts", scope_type: "all", operator: "lt", threshold: 1,
    duration_seconds: 0, enabled: true, channel_ids: [channel.body.id],
  });
  assert.equal(rule.status, 201);
  // No GET /rules or /summary: only the server's timer may trigger delivery.
  await until(async () => (await state()).monitoring_alert_deliveries?.[0]?.status === "sent", "background webhook persistence");
  assert.equal(received.length, 1);
  assert.equal(received[0].event, "firing");
  await stop();
  await start();
  await delay(180);
  assert.equal(received.length, 1, "restarting must not resend a persisted firing incident");
  const ack = await api("POST", `/api/admin/alerts/rules/${rule.body.id}/ack`, {});
  assert.equal(ack.status, 200);
  await delay(180);
  assert.equal(received.length, 1, "ack must not re-trigger on the background timer");
  await stop();
  await start(false);
  const disabledRule = await api("POST", "/api/admin/alerts/rules", {
    name: "globally-disabled", metric: "available_accounts", operator: "lt", threshold: 1, enabled: true, channel_ids: [channel.body.id],
  });
  assert.equal(disabledRule.status, 201);
  await delay(180);
  assert.equal(received.length, 1, "disabled scheduler must not deliver newly-created rules");
  assert.doesNotMatch(startupLogs, /SchedulerTest@2026|http-scheduler-test-only-32-byte-key/);
});
