import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { randomUUID } from "node:crypto";

const database = process.env.GATEWAY_HTTP_TEST_DATABASE_URL;
await test("PostgreSQL six-role HTTP lifecycle and real proxy accounting", { skip: !database }, async t => {
  const received = [];
  const upstream = http.createServer(async (req, res) => {
    let text = ""; for await (const chunk of req) text += chunk;
    const payload = JSON.parse(text);
    received.push({ url: req.url, payload, authorization: req.headers.authorization });
    const usage = { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 200, cache_read_input_tokens: 300 };
    if (payload.stream) {
      res.writeHead(200, { "content-type": "text/event-stream" });
      for (const event of [
        { type: "message_start", message: { id: "controlled-stream", type: "message", role: "assistant", model: payload.model, usage: { ...usage, output_tokens: 0 } } },
        { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "controlled-upstream-stream" } },
        { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 20 } },
        { type: "message_stop" },
      ]) { res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`); }
      res.end(); return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "controlled-json", type: "message", role: "assistant", model: payload.model,
      content: [{ type: "text", text: "controlled-upstream-json" }], stop_reason: "end_turn", usage }));
  });
  await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => upstream.close(resolve)));
  Object.assign(process.env, {
    NODE_ENV: "test", DATABASE_URL: database, BACKEND_STORE: "postgres", ENABLE_DEVELOPMENT_ACCOUNTS: "false",
    JWT_SECRET: "postgres-http-integration-jwt-secret-value-32bytes", LICENSE_ENFORCEMENT_ENABLED: "false",
    OAUTH_TOKEN_ENCRYPTION_KEY: "postgres-http-integration-encryption-key-32bytes", CLAUDE_UPSTREAM_TRANSPORT: "fetch",
    ANTHROPIC_MESSAGES_URL: `http://127.0.0.1:${upstream.address().port}/v1/messages`,
    CLAUDE_USAGE_REFRESH_ENABLED: "false", HTTP_ACCESS_LOG: "false", ONBOARDING_WORKER_ENABLED: "false",
  });
  delete process.env.OFFLINE_ADMIN_IDENTIFIER; delete process.env.REDIS_URL;
  const { createApp } = await import("../dist/app.js");
  const { hashPassword } = await import("../compat/backend/service.mjs");
  const { defaultUser } = await import("../compat/backend/schema.mjs");
  const { sealSecret } = await import("../compat/backend/integrations.mjs");
  const { app, runtime, close } = await createApp();
  const api = http.createServer(app);
  await new Promise(resolve => api.listen(0, "127.0.0.1", resolve));
  t.after(async () => { await new Promise(resolve => api.close(resolve)); await close(); });
  const base = `http://127.0.0.1:${api.address().port}`;
  const password = "role-test-password";
  const password_hash = await hashPassword(password);
  const names = ["admin", "agent", "vendor-admin", "vendor", "viewer", "user"];
  const prefix = randomUUID().slice(0, 8);
  const users = names.map((name, index) => defaultUser({ username: `${prefix}-${name}`, email: `${prefix}-${name}@unit.test`,
    role: index === 0 ? "admin" : index < 4 ? "vendor" : index === 4 ? "account_viewer" : "user",
    vendor_role: index === 1 ? "agent" : index === 2 ? "admin" : index === 3 ? "standard" : null,
    status: "active", password_hash, login_kinds: index < 4 ? ["admin", "user"] : ["user"] }));
  users[2].agent_id = users[1].id; users[3].agent_id = users[1].id; users[3].parent_vendor_id = users[2].id;
  for (const user of users) await runtime.store.insert("users", user);
  async function call(route, { method = "GET", token, body } = {}) {
    const response = await fetch(base + route, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const text = await response.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: response.status, data, headers: response.headers };
  }
  const tokens = [];
  for (let index = 0; index < users.length; index++) {
    const login = await call(`/api/auth/${index < 4 ? "admin-login" : "login"}`, { method: "POST", body: { identifier: users[index].username, password } });
    assert.equal(login.status, 200, `${names[index]} login ${JSON.stringify(login.data)}`);
    tokens.push(login.data.access_token);
    const me = await call("/api/auth/me", { token: tokens[index] });
    assert.equal(me.status, 200); assert.equal(me.data.id, users[index].id);
    const adminUsers = await call("/api/admin/users", { token: tokens[index] });
    assert.equal(adminUsers.status, index === 0 ? 200 : 403, `${names[index]} user permissions`);
    const pool = await call("/api/admin/oauth-accounts", { token: tokens[index] });
    assert.equal(pool.status, index === 5 ? 403 : 200, `${names[index]} account pool ${JSON.stringify(pool.data)}`);
    const clients = await call("/api/clients", { token: tokens[index] });
    assert.equal(clients.status, 200, `${names[index]} clients`);
  }
  const group = await call("/api/admin/groups", { method: "POST", token: tokens[0], body: { name: `${prefix}-admin-pool`, cost_multiplier: 0.5 } });
  assert.equal(group.status, 201, JSON.stringify(group.data));
  const groups = [group.data];
  const updated = await call(`/api/admin/groups/${group.data.id}`, { method: "PATCH", token: tokens[0], body: { cost_multiplier: 0.75 } });
  assert.equal(updated.status, 200);
  assert.equal(Number(updated.data.cost_multiplier), 0.75);
  // Preserve current HTTP policy: suppliers read the group catalog, while
  // administrative group mutations remain platform-only.
  for (let index = 1; index < 6; index++) {
    assert.equal((await call("/api/admin/groups", { method: "POST", token: tokens[index], body: { name: "forbidden" } })).status, 403);
    assert.equal((await call(`/api/admin/groups/${group.data.id}`, { method: "PATCH", token: tokens[index], body: { cost_multiplier: 2 } })).status, 403);
  }
  const key = await call("/api/clients", { method: "POST", token: tokens[5], body: { name: `${prefix}-api` } });
  assert.equal(key.status, 201); assert.match(key.data.token, /^sk-/);
  assert.equal(key.data.token_preview, `${key.data.token.slice(0, 10)}…`);
  const assigned = await call(`/api/clients/${key.data.id}`, { method: "PATCH", token: tokens[5], body: { group_id: groups[0].id } });
  assert.equal(assigned.status, 200);
  const ownKeys = await call("/api/clients", { token: tokens[5] });
  const listedKey = ownKeys.data.find(item => item.id === key.data.id);
  assert.equal(listedKey.group_name, groups[0].name);
  assert.equal(listedKey.token_preview, `${key.data.token.slice(0, 10)}…`);
  assert.equal(listedKey.token, undefined);
  assert.equal(listedKey.token_hash, undefined);
  const pending = await call("/api/admin/clients/pending", { token: tokens[0] });
  assert.equal(pending.data.find(item => item.id === key.data.id).group_name, groups[0].name);
  assert.equal(pending.data.find(item => item.id === key.data.id).token_preview, listedKey.token_preview);
  assert.equal((await call("/api/clients", { token: tokens[4] })).data.some(item => item.id === key.data.id), false);
  const dbKey = (await runtime.store.pool.query("SELECT token_prefix, token_hash, extras FROM api_keys WHERE id=$1", [key.data.id])).rows[0];
  assert.equal(dbKey.token_prefix, key.data.token.slice(0, 10));
  assert.notEqual(dbKey.token_hash, key.data.token);
  assert.equal(dbKey.extras.token, undefined);
  const approved = await call(`/api/admin/clients/${key.data.id}/approve`, { method: "POST", token: tokens[0], body: {} });
  assert.equal(approved.status, 200);
  await runtime.store.insert("oauthAccounts", { id: randomUUID(), provider: "anthropic", auth_kind: "oauth", inference_backend: "native", status: "active", enabled: true,
    name: "controlled HTTP upstream account", group_ids: [groups[0].id], group_id: groups[0].id, access_token_enc: sealSecret("controlled-upstream-token"), outbound_proxy_mode: "direct" });
  const models = await call("/v1/models", { token: key.data.token });
  assert.equal(models.status, 200); assert.ok(models.data.data.some(model => model.id === "claude-sonnet-4-5"));
  const payload = { model: "claude-sonnet-4-5", max_tokens: 64, messages: [{ role: "user", content: "integration billing test" }] };
  const nonstream = await call("/v1/messages", { method: "POST", token: key.data.token, body: payload });
  assert.equal(nonstream.status, 200, JSON.stringify(nonstream.data));
  assert.equal(nonstream.data.content[0].text, "controlled-upstream-json");
  const stream = await call("/v1/messages", { method: "POST", token: key.data.token, body: { ...payload, stream: true } });
  assert.equal(stream.status, 200); assert.match(stream.data, /controlled-upstream-stream/);
  assert.equal(received.length, 2); assert.equal(received[0].authorization, "Bearer controlled-upstream-token");
  let usage = [];
  for (let retry = 0; retry < 50; retry++) {
    usage = (await runtime.store.collection("usage")).filter(row => row.client_id === key.data.id);
    if (usage.length === 2) break;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.equal(usage.length, 2, JSON.stringify(usage));
  for (const row of usage) {
    assert.equal(row.input_tokens, 100); assert.equal(row.output_tokens, 20);
    assert.equal(row.cache_read_input_tokens, 300); assert.equal(row.cache_creation_input_tokens, 200);
    assert.equal(Number(row.billing_multiplier), 0.75);
    assert.ok(Number(row.spend_usd) > 0, JSON.stringify(row));
    assert.ok(Math.abs(Number(row.spend_usd) - Number(row.cost_official_usd) * 0.75) < 1e-8, JSON.stringify(row));
  }
  const detail = await call(`/api/clients/${key.data.id}`, { token: tokens[5] });
  assert.ok(Number(detail.data.used_usd) > 0);
  const dashboard = await call("/api/me/dashboard", { token: tokens[5] });
  assert.equal(dashboard.status, 200);
  const rotated = await call(`/api/clients/${key.data.id}/rotate`, { method: "POST", token: tokens[5] });
  assert.equal(rotated.status, 200);
  assert.equal(rotated.data.token_preview, `${rotated.data.token.slice(0, 10)}…`);
  assert.equal((await call("/v1/models", { token: key.data.token })).status, 401);
  assert.equal((await call("/v1/models", { token: rotated.data.token })).status, 200);
  const reloaded = await call("/api/clients", { token: tokens[5] });
  assert.equal(reloaded.data.find(item => item.id === key.data.id).token_preview, rotated.data.token_preview);
  assert.equal((await runtime.store.pool.query("SELECT token_prefix FROM api_keys WHERE id=$1", [key.data.id])).rows[0].token_prefix, rotated.data.token.slice(0, 10));
  console.log(JSON.stringify({ verified_roles: names, upstream_requests: received.length, usage_rows: usage.length,
    client_used_usd: detail.data.used_usd, postgres: true, controlled_upstream: true }));
});
