import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(os.tmpdir(), "gateway-express-test-"));
Object.assign(process.env, {
  NODE_ENV: "test", DATA_FILE: path.join(dir, "state.json"), BACKEND_STORE: "json",
  JWT_SECRET: "test-express-secret-32-bytes-long-not-production",
  OAUTH_TOKEN_ENCRYPTION_KEY: "test-oauth-secret-32-bytes-long-not-production",
  LICENSE_ENFORCEMENT: "false", HTTP_ACCESS_LOG: "false", ENABLE_DEVELOPMENT_ACCOUNTS: "false",
  CLAUDE_USAGE_REFRESH_ENABLED: "false", SK_ONBOARDING_WORKER_ENABLED: "false",
  OFFLINE_ADMIN_IDENTIFIER: "admin@unit.test", OFFLINE_ADMIN_ROLE: "admin", OFFLINE_ADMIN_PASSWORD: "unit-test-password",
  CORS_ORIGINS: "https://console.example.test", TRUST_PROXY: "false",
});
delete process.env.DATABASE_URL; delete process.env.REDIS_URL;
const { createApp } = await import("../dist/app.js");

await test("Express serves real console business APIs, JWT and sk remain separate", async t => {
  const { app, close } = await createApp();
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await close(); await rm(dir, { recursive: true, force: true }); });
  const request = (route, options = {}) => fetch(base + route, options);
  const health = await request("/healthz");
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);
  const unknownAnonymousApi = await request("/api/does-not-exist");
  assert.equal(unknownAnonymousApi.status, 404);
  assert.match(await unknownAnonymousApi.text(), /Cannot GET/);
  const missing = await request("/does-not-exist");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Cannot GET \/does-not-exist/);
  const unauthenticated = await request("/api/auth/me", { headers: { authorization: "Bearer sess_old" } });
  assert.equal(unauthenticated.status, 401);
  assert.deepEqual(await unauthenticated.json(), { error: "Invalid or expired token" });
  const login = await request("/api/auth/admin-login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: "admin@unit.test", password: "unit-test-password" }) });
  assert.equal(login.status, 200);
  const credentials = await login.json();
  assert.equal(typeof credentials.access_token, "string");
  assert.equal(credentials.access_token.split(".").length, 3);
  assert.equal(credentials.accessToken, undefined);
  const authorization = `Bearer ${credentials.access_token}`;
  const me = await request("/api/auth/me", { headers: { authorization } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).role, "admin");
  const groups = await request("/api/admin/groups", { headers: { authorization } });
  assert.equal(groups.status, 200);
  const unknownApi = await request("/api/unknown-resource", { headers: { authorization } });
  assert.equal(unknownApi.status, 404);
  assert.match(await unknownApi.text(), /Cannot GET \/api\/unknown-resource/);
  const modelJwt = await request("/v1/models", { headers: { authorization } });
  assert.equal(modelJwt.status, 401);
  const deniedOrigin = await request("/healthz", { headers: { origin: "https://denied.example.test" } });
  assert.equal(deniedOrigin.status, 403);
  assert.equal(deniedOrigin.headers.has("access-control-allow-origin"), false);
  const preflight = await request("/v1/messages", { method: "OPTIONS", headers: { origin: "https://console.example.test", "access-control-request-method": "POST", "access-control-request-headers": "x-api-key, anthropic-version, content-type" } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "https://console.example.test");
  assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
  const logout = await request("/api/auth/logout", { method: "POST", headers: { authorization } });
  assert.equal(logout.status, 200);
  assert.equal((await request("/api/auth/me", { headers: { authorization } })).status, 401);
});
