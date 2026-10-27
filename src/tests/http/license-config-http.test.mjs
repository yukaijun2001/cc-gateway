import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import http from "node:http";
import net from "node:net";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { DEVELOPMENT_ACCOUNT_PROFILES } from "../../backend/development-accounts.mjs";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
test("real HTTP license configuration, five-role ACL, encrypted persistence, restart and endpoint credential binding", { timeout: 45000 }, async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "license-config-http-"));
  const file = path.join(dir, "state.json");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const payload = { iss: "fixture-issuer", aud: "fixture-app", exp: Math.floor(Date.now() / 1000) + 3600, application_id: "claude-gateway" };
  const signedLicense = claims => {
    const input = [{ alg: "RS256" }, claims].map(v => Buffer.from(JSON.stringify(v)).toString("base64url")).join(".");
    return `${input}.${sign("RSA-SHA256", Buffer.from(input), privateKey).toString("base64url")}`;
  };
  let signed = "";
  const requests = [];
  const issuer = http.createServer(async (req, res) => {
    let raw = ""; for await (const part of req) raw += part;
    requests.push({ url: req.url, authorization: req.headers.authorization, body: JSON.parse(raw) });
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ license: signed, refresh_token: "fixture-renewal-secret" }));
  });
  await new Promise(resolve => issuer.listen(0, "127.0.0.1", resolve));
  const serverUrl = `http://127.0.0.1:${issuer.address().port}/license`;
  const socket = net.createServer(); await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port; await new Promise(resolve => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const env = { PATH: process.env.PATH, HOME: dir, NODE_ENV: "test", HOST: "127.0.0.1", PORT: String(port),
    DATA_FILE: file, STORAGE_BACKEND: "json", DATABASE_URL: "", REDIS_URL: "", SECRET_FILES_DIR: path.join(dir, "secrets"),
    OAUTH_TOKEN_ENCRYPTION_KEY: "license-http-test-encryption", ENABLE_DEVELOPMENT_ACCOUNTS: "true", LOCAL_AUTH_METHODS: "password_login",
    HTTP_ACCESS_LOG: "false", COOKIE_SECURE: "false", ALERT_EVALUATION_ENABLED: "false", KAFKA_ENABLED: "false" };
  let child, auth;
  async function stop() {
    if (!child || child.exitCode !== null) return;
    await new Promise(resolve => { const timer = setTimeout(() => child.kill("SIGKILL"), 3000); child.once("exit", () => { clearTimeout(timer); resolve(); }); child.kill("SIGTERM"); });
  }
  t.after(async () => { await stop(); issuer.closeAllConnections(); await new Promise(resolve => issuer.close(resolve)); await rm(dir, { recursive: true, force: true }); });
  async function start() {
    child = spawn(process.execPath, [path.join(appRoot, "server.mjs")], { cwd: appRoot, env, stdio: ["ignore", "ignore", "ignore"] });
    for (let i = 0; i < 150; i++) {
      if (child.exitCode !== null) throw Error("Isolated license HTTP process failed to start");
      try { if ((await fetch(`${base}/readyz`, { signal: AbortSignal.timeout(200) })).ok) return; } catch {}
      await delay(50);
    }
    throw Error("Isolated license HTTP readiness timed out");
  }
  async function call(route, method = "GET", body, token = auth) {
    const response = await fetch(`${base}/api${route}`, { method, signal: AbortSignal.timeout(8000), headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const value = await response.json();
    for (const secret of [signed, "fixture-api-key", "fixture-renewal-secret"].filter(Boolean)) assert.equal(JSON.stringify(value).includes(secret), false, "public response leaked fixture credential");
    return { status: response.status, body: value };
  }
  const state = async () => JSON.parse(await readFile(file, "utf8"));
  const config = { public_key: publicPem, issuer: payload.iss, audience: payload.aud, api_key: "fixture-api-key", server_url: serverUrl, timeout_ms: 1000, clock_skew_sec: 0 };
  await start();
  const endpoints = [["/admin/license/config", "GET"], ["/admin/license/config", "PUT", config], ["/admin/license/config", "PATCH", { issuer: "x" }], ["/admin/settings/monitoring_license_config", "GET"]];
  for (const [route, method, body] of endpoints) assert.equal((await call(route, method, body, "")).status, 401);
  for (const profile of DEVELOPMENT_ACCOUNT_PROFILES) {
    const login = await call(`/auth/${profile.login_kind === "admin" ? "admin-login" : "login"}`, "POST", { identifier: profile.identifier, password: profile.password }, "");
    assert.equal(login.status, 200);
    if (profile.key === "admin") auth = login.body.accessToken;
    else for (const [route, method, body] of endpoints) assert.equal((await call(route, method, body, login.body.accessToken)).status, 403);
  }
  const statusBeforeActivation = await call("/admin/license/status");
  assert.match(statusBeforeActivation.body.instanceId, /^[0-9a-f-]{36}$/i);
  payload.instance_id = statusBeforeActivation.body.instanceId;
  signed = signedLicense(payload);
  assert.equal((await call("/admin/license/config")).body.source, "environment");
  assert.equal((await call("/admin/license/config", "POST", config)).status, 405);
  let result = await call("/admin/license/config", "PUT", config);
  assert.equal(result.status, 200); assert.equal(result.body.api_key_configured, true); assert.equal(result.body.source, "database");
  const canonical = result.body;
  assert.equal((await call("/admin/license/status")).body.ok, false, "saving verifier must not activate");
  result = await call("/admin/license/online", "POST", { authorization_code: "fixture-code" });
  assert.equal(result.body.ok, true); assert.equal(requests.length, 1); assert.equal(requests[0].authorization, "Bearer fixture-api-key");
  const stored = await state();
  assert.ok(stored.settings.find(row => row.key === "monitoring_license_config").value.api_key_enc);
  assert.equal(JSON.stringify(stored).includes("fixture-api-key"), false); assert.equal(JSON.stringify(stored).includes("fixture-renewal-secret"), false);
  await stop(); await start();
  assert.deepEqual((await call("/admin/license/config")).body, canonical);
  assert.equal((await call("/admin/license/status")).body.ok, true);
  assert.equal((await call("/admin/license/refresh", "POST", {})).body.ok, true);
  assert.deepEqual(requests[1].body, { refresh_token: "fixture-renewal-secret" });
  for (const body of [[], { public_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString() }, { timeout_ms: -1 }]) assert.equal((await call("/admin/license/config", "PUT", body)).status, 400);
  assert.deepEqual((await call("/admin/license/config")).body, canonical);
  for (const route of ["/admin/settings", "/admin/settings/monitoring_license_config", "/admin/settings/%6donitoring_license_config"]) {
    const settings = await call(route); assert.equal(settings.status, 200); assert.equal(JSON.stringify(settings.body).includes("api_key_enc"), false);
  }
  for (const method of ["PUT", "PATCH", "POST", "DELETE"]) assert.equal((await call("/admin/settings/monitoring_license_config", method, { value: {} })).status, 400);
  result = await call("/admin/license/online", "POST", { authorization_code: "fixture-code", license_server_url: serverUrl + "/other" });
  assert.equal(result.body.ok, false); assert.equal(result.body.code, "license_api_key_reentry_required"); assert.equal(requests.length, 2);
  result = await call("/admin/license/config", "PATCH", { server_url: serverUrl + "/other" }); assert.equal(result.status, 409);
  result = await call("/admin/license/config", "PATCH", { server_url: serverUrl + "/other", clear_api_key: true }); assert.equal(result.status, 200);
  result = await call("/admin/license/refresh", "POST", {}); assert.equal(result.body.ok, false); assert.equal(result.body.code, "license_server_reactivation_required"); assert.equal(requests.length, 2);
  assert.equal((await call("/admin/license/status")).body.ok, true, "URL change must preserve still-valid signed license");
  result = await call("/admin/license/online", "POST", { authorization_code: "new-fixture-code" }); assert.equal(result.body.ok, true);
  assert.equal(requests[2].url, "/license/other"); assert.equal(requests[2].authorization, undefined); assert.equal(requests[2].body.refresh_token, undefined);
});
