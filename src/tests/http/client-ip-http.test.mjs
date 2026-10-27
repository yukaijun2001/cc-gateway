import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emptyState } from "../../backend/schema.mjs";
import { sealSecret } from "../../backend/integrations.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "client-ip-http-test-key";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 35500 + Math.floor(Math.random() * 300);
const BASE = `http://${HOST}:${PORT}`;
const DATA_FILE = path.join(tmpdir(), `claude-gateway-client-ip-${process.pid}-${Date.now()}.json`);

const upstream = http.createServer(async (req, res) => {
  for await (const _chunk of req) { /* consume */ }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ id: "msg_ip", type: "message", role: "assistant", content: [{ type: "text", text: "ok" }], usage: { input_tokens: 3, output_tokens: 2 } }));
});
upstream.listen(0, HOST);
await once(upstream, "listening");
const upstreamPort = upstream.address().port;

const state = emptyState();
state.oauthAccounts.push({
  id: "oa_ip_http",
  provider: "anthropic",
  auth_kind: "oauth",
  inference_backend: "native",
  status: "active",
  access_token_enc: sealSecret("ip-http-upstream-token"),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});
state.modelPricing.push({
  id: "price_ip_http",
  model_pattern: "claude-sonnet-4",
  input_mtok: 2,
  output_mtok: 10,
  cache_read_mtok: 0.2,
  cache_write_mtok: 2.5,
  cache_write_1h_mtok: 4,
  effective_from: "2026-01-01",
  enabled: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});
await writeFile(DATA_FILE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });

const child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs")], {
  cwd: APP_ROOT,
  env: {
    ...process.env,
    HOST,
    PORT: String(PORT),
    DATA_FILE,
    NODE_ENV: "test",
    TRUST_PROXY: "true",
    HTTP_ACCESS_LOG: "false",
    OFFLINE_ADMIN_IDENTIFIER: "wt000",
    OFFLINE_ADMIN_PASSWORD: "00000000",
    OFFLINE_ADMIN_ROLE: "admin",
    ANTHROPIC_MESSAGES_URL: `http://${HOST}:${upstreamPort}/v1/messages`,
    CLAUDE_UPSTREAM_RETRIES: "0",
    CLAUDE_UPSTREAM_TIMEOUT_MS: "3000",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let stderr = "";
child.stderr.on("data", (chunk) => { stderr += chunk; });

async function waitReady() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (child.exitCode !== null) break;
    try { if ((await fetch(`${BASE}/healthz`)).ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`client-ip server did not start: ${stderr}`);
}

async function jsonRequest(pathname, { method = "GET", cookie, token, forwardedFor, body } = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(forwardedFor ? { "x-forwarded-for": forwardedFor } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

try {
  await waitReady();
  const login = await jsonRequest("/api/auth/admin-login", {
    method: "POST",
    body: { identifier: "wt000", password: "00000000" },
  });
  assert.equal(login.status, 200);
  const cookie = login.body?.accessToken ? `offline_session=${encodeURIComponent(login.body.accessToken)}` : "";
  assert.ok(cookie);

  const created = await jsonRequest("/api/clients", {
    method: "POST",
    cookie,
    body: { name: `ip-http-${process.pid}` },
  });
  assert.equal(created.status, 201);
  assert.ok(created.body.token.startsWith("sk-"));
  const clientId = created.body.id;
  const clientToken = created.body.token;

  const configured = await jsonRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    cookie,
    body: { ip_allowlist_mode: "enforce", allowed_ips: ["203.0.113.0/24"] },
  });
  assert.equal(configured.status, 200);
  assert.equal(configured.body.ip_allowlist_mode, "enforce");
  assert.deepEqual(configured.body.allowed_ips, ["203.0.113.0/24"]);

  const message = {
    model: "claude-sonnet-4",
    max_tokens: 16,
    messages: [{ role: "user", content: "ip test" }],
  };
  const allowed = await jsonRequest("/v1/messages", {
    method: "POST",
    token: clientToken,
    forwardedFor: "203.0.113.7, 10.0.0.1",
    body: message,
  });
  assert.equal(allowed.status, 200);

  const denied = await jsonRequest("/v1/messages", {
    method: "POST",
    token: clientToken,
    forwardedFor: "198.51.100.8",
    body: message,
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.type, "permission_error");
  assert.equal(denied.body.block_reason, "ip_not_allowed");

  const observed = await jsonRequest(`/api/clients/${encodeURIComponent(clientId)}/ips?days=30`, { cookie });
  assert.equal(observed.status, 200);
  assert.equal(observed.body.recorded, true);
  assert.equal(observed.body.total, 2);
  const allowedRow = observed.body.ips.find((row) => row.ip === "203.0.113.7");
  const deniedRow = observed.body.ips.find((row) => row.ip === "198.51.100.8");
  assert.ok(allowedRow);
  assert.ok(deniedRow);
  assert.equal(allowedRow.in_allowlist, true);
  assert.equal(allowedRow.request_count, 1);
  assert.equal(deniedRow.in_allowlist, false);
  assert.equal(deniedRow.blocked_count, 1);

  const logs = await jsonRequest("/api/me/logs", { cookie });
  assert.equal(logs.status, 200);
  const successfulLog = logs.body.items.find((row) => row.client_id === clientId && row.status === "success" && row.request_model === "claude-sonnet-4");
  assert.ok(successfulLog);
  assert.equal(successfulLog.spend_usd, 0.000026);
  assert.equal(successfulLog.billing_multiplier, 1);
  assert.equal(successfulLog.billing_evaluation_failed, false);

  const monitor = await jsonRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    cookie,
    body: { ip_allowlist_mode: "monitor" },
  });
  assert.equal(monitor.status, 200);
  const monitored = await jsonRequest("/v1/messages", {
    method: "POST",
    token: clientToken,
    forwardedFor: "198.51.100.8",
    body: message,
  });
  assert.equal(monitored.status, 200);
  const observedAgain = await jsonRequest(`/api/clients/${encodeURIComponent(clientId)}/ips?days=30`, { cookie });
  const monitoredRow = observedAgain.body.ips.find((row) => row.ip === "198.51.100.8");
  assert.equal(monitoredRow.would_block_count, 1);

  const unpriced = await jsonRequest("/v1/messages", {
    method: "POST",
    token: clientToken,
    forwardedFor: "203.0.113.10",
    body: { ...message, model: "claude-unpriced" },
  });
  assert.equal(unpriced.status, 200);
  const failures = await jsonRequest("/api/admin/invoices/billing-evaluation-failures", { cookie });
  assert.equal(failures.status, 200);
  assert.equal(failures.body.failures.length, 1);
  assert.equal(failures.body.failures[0].usage_snapshot.model, "claude-unpriced");
  assert.equal(failures.body.failures[0].prebill_usd, "0.025");
  assert.match(failures.body.failures[0].error, /No effective model pricing/);

  console.log("client-ip HTTP: PASS (TRUST_PROXY, enforce, monitor, blocked log, aggregation API, billing settlement)");
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  upstream.close();
  await unlink(DATA_FILE).catch(() => {});
  if (stderr) process.stderr.write(stderr);
}
