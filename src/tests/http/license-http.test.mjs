import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { DEVELOPMENT_ACCOUNT_PROFILES } from "../../backend/development-accounts.mjs";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("HTTP license activation/renewal is verified, persisted, secret-safe and restricted to platform administrators", { timeout: 40000 }, async t => {
  const root = await mkdtemp(path.join(tmpdir(), "gateway-license-http-"));
  const stateFile = path.join(root, "state.json");
  const keyFile = path.join(root, "public.pem");
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  await writeFile(keyFile, keys.publicKey.export({ type: "spki", format: "pem" }));
  const now = Math.floor(Date.now() / 1000);
  let claims = { iss: "isolated-http-issuer", aud: "isolated-gateway", sub: "http-customer", iat: now - 10, exp: now + 600, limits: { users: 100, accounts: 30 }, ver: 2, application_id: "claude-gateway" };
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  function compact(payload = claims) {
    const input = `${encode({ alg: "RS256", kid: "temporary-http-key" })}.${encode(payload)}`;
    return `${input}.${sign("sha256", Buffer.from(input), keys.privateKey).toString("base64url")}`;
  }
  let offline = compact();
  let issuerMode = "activate";
  const issuerRequests = [];
  const issuer = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    issuerRequests.push({ url: req.url, body: JSON.parse(raw) });
    res.setHeader("content-type", "application/json");
    if (issuerMode === "unavailable") { res.writeHead(503); return res.end(JSON.stringify({ error: "PRIVATE_ISSUER_DIAGNOSTIC" })); }
    res.end(JSON.stringify({ signed_license: compact({ ...claims, sub: `http-${issuerMode}` }), ...(issuerMode === "no-token" ? {} : { refresh_token: issuerMode === "activate" ? "http-private-renewal-one" : "http-private-renewal-two" }) }));
  });
  issuer.listen(0, "127.0.0.1"); await once(issuer, "listening");
  const socket = net.createServer();
  await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^(LICENSE_|KAFKA_|OAUTH_TOKEN_ENCRYPTION_KEY|OFFLINE_ADMIN_|OFFLINE_USER_)/.test(key)) delete env[key];
  Object.assign(env, {
    NODE_ENV: "test", HOST: "127.0.0.1", PORT: String(port), STORAGE_BACKEND: "json", PERSISTENCE_BACKEND: "json", DATA_FILE: stateFile,
    DATABASE_URL: "", REDIS_URL: "", REPLICA_SNAPSHOT_DIR: "", SECRET_FILES_DIR: path.join(root, "secrets"), VAULT_ADDR: "", VAULT_KV_PATH: "",
    HTTP_ACCESS_LOG: "false", COOKIE_SECURE: "false", TRUST_PROXY: "false", CORS_ORIGINS: "", ENABLE_DEVELOPMENT_ACCOUNTS: "true",
    LOCAL_AUTH_METHODS: "password_login", OAUTH_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 17).toString("base64url"), ALERT_EVALUATION_ENABLED: "false",
    LICENSE_PUBLIC_KEY_FILE: keyFile, LICENSE_ISSUER: claims.iss, LICENSE_AUDIENCE: claims.aud, LICENSE_CLOCK_SKEW_SEC: "0",
    LICENSE_SERVER_URL: `http://127.0.0.1:${issuer.address().port}/license`, LICENSE_TIMEOUT_MS: "2000",
  });
  let child, stderr = "";
  async function stop() {
    if (!child || child.exitCode !== null) return;
    const current = child;
    await new Promise(resolve => {
      const timer = setTimeout(() => current.kill("SIGKILL"), 3000);
      current.once("exit", () => { clearTimeout(timer); resolve(); });
      current.kill("SIGTERM");
    });
  }
  t.after(async () => {
    await stop(); issuer.closeAllConnections(); await new Promise(resolve => issuer.close(resolve));
    await rm(root, { recursive: true, force: true });
  });
  async function start() {
    child = spawn(process.execPath, [path.join(appRoot, "server.mjs")], { cwd: appRoot, env, stdio: ["ignore", "ignore", "pipe"] });
    child.stderr.on("data", chunk => { stderr += chunk; });
    for (let attempt = 0; attempt < 150; attempt++) {
      if (child.exitCode !== null) throw new Error(`Isolated server exited: ${stderr}`);
      try { if ((await fetch(`${base}/readyz`, { signal: AbortSignal.timeout(200) })).ok) return; } catch {}
      await delay(50);
    }
    throw new Error("Isolated server startup timed out");
  }
  async function call(method, route, token, body) {
    const response = await fetch(`${base}/api${route}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { "content-type": "application/json" } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    return { status: response.status, body: await response.json() };
  }
  const persisted = async () => JSON.parse(await readFile(stateFile, "utf8"));
  const savedLicense = async () => (await persisted()).settings.find(row => row.key === "monitoring_license")?.value;
  const assertPrivate = (value, extra = []) => {
    const serialized = JSON.stringify(value);
    for (const secret of [offline, "http-private-renewal-one", "http-private-renewal-two", "http-private-activation", "PRIVATE_ISSUER_DIAGNOSTIC", ...extra]) assert.equal(serialized.includes(secret), false, "public response must not expose license credentials");
    assert.doesNotMatch(serialized, /"(?:refresh_token(?:_enc)?|signed_license)"\s*:/);
  };

  await start();
  const endpoints = [["GET", "/admin/license/status"], ["POST", "/admin/license/status"], ["POST", "/admin/license/offline", { license_code: offline }], ["POST", "/admin/license/online", { authorization_code: "http-private-activation" }], ["POST", "/admin/license/refresh"], ["GET", "/admin/settings"], ["GET", "/admin/settings/monitoring_license"], ["PUT", "/admin/settings/monitoring_license", { value: { signature: offline } }]];
  for (const [method, route, body] of endpoints) assert.equal((await call(method, route, null, body)).status, 401, `unauthenticated ${route}`);
  const tokens = new Map();
  for (const profile of DEVELOPMENT_ACCOUNT_PROFILES) {
    const result = await call("POST", `/auth/${profile.login_kind === "admin" ? "admin-login" : "login"}`, null, { identifier: profile.identifier, password: profile.password });
    assert.equal(result.status, 200, `login ${profile.key}`);
    assert.ok(result.body.accessToken);
    tokens.set(profile.key, result.body.accessToken);
  }
  for (const [role, token] of tokens) if (role !== "admin") {
    for (const [method, route, body] of endpoints) assert.equal((await call(method, route, token, body)).status, 403, `${role} denied ${method} ${route}`);
  }
  assert.equal(issuerRequests.length, 0, "denied operations must not reach issuer");
  const admin = tokens.get("admin");
  let result = await call("GET", "/admin/license/status", admin);
  assert.equal(result.status, 200); assert.equal(result.body.ok, false); assert.equal(result.body.status, "not_configured"); assert.equal(result.body.lease.status, "not_configured");
  assert.equal(result.body.lease.customer_id, null); assert.equal(result.body.lease.instance_id, null);
  claims = { ...claims, instance_id: result.body.instanceId };
  offline = compact();
  const actual = await persisted(); assert.deepEqual(result.body.counts, { users: actual.users.length, accounts: actual.oauthAccounts.length });
  for (const route of ["/admin/license/offline", "/admin/license/online"]) assert.equal((await call("POST", route, admin, [])).status, 400);

  result = await call("POST", "/admin/license/offline", admin, { license_code: offline });
  assert.equal(result.status, 200); assert.equal(result.body.ok, true); assert.equal(result.body.status, "active");
  assert.equal(result.body.licenseVersion, "2"); assert.equal(result.body.lease.expires_at, new Date(claims.exp * 1000).toISOString());
  assert.deepEqual(result.body.gatewayReload, { ok: true, required: false, applied: false }); assertPrivate(result.body);
  assert.equal((await savedLicense()).signature, offline);
  await stop(); await start();
  result = await call("GET", "/admin/license/status", admin); assert.equal(result.body.status, "active"); assert.equal(result.body.enforcement, "status_only");

  const beforeInvalid = await savedLicense();
  result = await call("POST", "/admin/license/offline", admin, { license_code: compact({ ...claims, exp: now - 100 }) });
  assert.equal(result.body.ok, false); assert.equal(result.body.status, "expired"); assert.deepEqual(await savedLicense(), beforeInvalid);
  result = await call("POST", "/admin/license/offline", admin, { license_code: `${offline.slice(0, -10)}AAAAAAAAAA` });
  assert.equal(result.body.ok, false); assert.deepEqual(await savedLicense(), beforeInvalid);
  result = await call("POST", "/admin/license/online", admin, { license_server_url: "http://private-user:private-pass@127.0.0.1/", authorization_code: "http-private-activation" });
  assert.equal(result.body.ok, false); assert.equal(result.body.code, "license_server_url_invalid"); assert.deepEqual(await savedLicense(), beforeInvalid);
  result = await call("POST", "/admin/license/online", admin, { licenseServerUrl: `${env.LICENSE_SERVER_URL}?api_key=private-query`, authorization_code: "http-private-activation" });
  assert.equal(result.body.ok, false); assert.equal(result.body.code, "license_server_url_invalid"); assert.deepEqual(await savedLicense(), beforeInvalid);
  assert.equal(issuerRequests.length, 0, "invalid online URLs must not initiate a credential-bearing request");

  // URL comes from server configuration; the same frontend payload only sends the authorization code.
  result = await call("POST", "/admin/license/online", admin, { authorization_code: "http-private-activation" });
  assert.equal(result.body.ok, true); assert.equal(result.body.mode, "online"); assert.equal(result.body.capabilities.can_refresh, true); assertPrivate(result.body);
  assert.deepEqual(issuerRequests[0], { url: "/license", body: { authorization_code: "http-private-activation" } });
  const activation = await savedLicense(); assert.match(activation.refresh_token_enc, /^v1\./); assert.equal(Object.hasOwn(activation, "refresh_token"), false);
  assert.equal((await readFile(stateFile, "utf8")).includes("http-private-renewal-one"), false);

  async function checkSettings() {
    const stored = await savedLicense();
    for (const route of ["/admin/settings", "/admin/settings/monitoring_license", "/admin/settings/%6donitoring_license"]) {
      const view = await call("GET", route, admin); assert.equal(view.status, 200); assertPrivate(view.body, [stored.signature, stored.refresh_token_enc]);
      const row = Array.isArray(view.body) ? view.body.find(item => item.key === "monitoring_license") : view.body;
      assert.deepEqual(row.value, { managed_by: "/admin/license", configured: true, mode: "online" });
    }
    for (const method of ["PUT", "PATCH", "POST", "DELETE"]) for (const route of ["/admin/settings/monitoring_license", "/admin/settings/%6donitoring_license"]) {
      const blocked = await call(method, route, admin, { value: { signature: "unverified", refresh_token: "not-to-save" } });
      assert.equal(blocked.status, 400); assert.equal(blocked.body.error, "license_settings_managed");
      assert.deepEqual(await savedLicense(), stored, "generic settings must not bypass verification or destroy secrets");
    }
  }
  await checkSettings();
  await stop(); await start(); issuerMode = "rotated";
  result = await call("POST", "/admin/license/refresh", admin); assert.equal(result.body.ok, true); assertPrivate(result.body);
  assert.deepEqual(issuerRequests[1].body, { refresh_token: "http-private-renewal-one" });
  assert.notEqual((await savedLicense()).refresh_token_enc, activation.refresh_token_enc);
  await stop(); await start(); issuerMode = "no-token";
  result = await call("POST", "/admin/license/refresh", admin); assert.equal(result.body.ok, true); assertPrivate(result.body);
  assert.deepEqual(issuerRequests[2].body, { refresh_token: "http-private-renewal-two" });

  issuerMode = "unavailable"; const beforeFailure = await savedLicense();
  result = await call("POST", "/admin/license/refresh", admin); assert.equal(result.body.ok, false); assert.equal(result.body.status, "upstream_error"); assertPrivate(result.body);
  const failed = await savedLicense(); assert.equal(failed.signature, beforeFailure.signature); assert.equal(failed.refresh_token_enc, beforeFailure.refresh_token_enc); assert.ok(failed.lastRefreshError);
  result = await call("GET", "/admin/license/status", admin); assert.equal(result.body.ok, true); assert.equal(result.body.status, "active"); assert.ok(result.body.lastRefreshError); assertPrivate(result.body);
  await checkSettings();
  result = await call("POST", "/admin/license/offline", admin, { license_code: compact({ iss: claims.iss, aud: claims.aud, application_id: claims.application_id, instance_id: claims.instance_id, exp: now + 600 }) });
  assert.equal(result.body.ok, true); assert.equal(result.body.lease.customer_id, null); assert.equal(result.body.lease.instance_id, claims.instance_id); assert.equal(result.body.licenseVersion, null); assert.equal(result.body.capabilities.refresh_configured, false);
  assert.equal(Object.hasOwn(await savedLicense(), "refresh_token_enc"), false);
});
