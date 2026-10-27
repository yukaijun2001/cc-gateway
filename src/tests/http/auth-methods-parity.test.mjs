import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const root = await mkdtemp(path.join(tmpdir(), "claude-auth-methods-parity-"));
const dataFile = path.join(root, "state.json");
const listener = net.createServer();
await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
const port = listener.address().port;
await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  HOST: "127.0.0.1",
  PORT: String(port),
  DATA_FILE: dataFile,
  NODE_ENV: "test",
  STORAGE_BACKEND: "json",
  REDIS_URL: "",
  REPLICA_SNAPSHOT_DIR: "",
  HTTP_ACCESS_LOG: "false",
  COOKIE_SECURE: "false",
  TRUST_PROXY: "false",
  CORS_ORIGINS: "",
  SECRET_FILES_DIR: path.join(root, "unused-secrets"),
  VAULT_ADDR: "",
  VAULT_KV_PATH: "",
  ENABLE_DEVELOPMENT_ACCOUNTS: "false",
  OFFLINE_ADMIN_ID: "auth-parity-admin",
  OFFLINE_ADMIN_IDENTIFIER: "auth-parity-admin",
  OFFLINE_ADMIN_PASSWORD: "AuthParityAdmin@2026",
  OFFLINE_ADMIN_ROLE: "admin",
  OAUTH_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64url"),
};
// Inherited shell settings must not turn a test of defaults into an override.
delete env.LOCAL_AUTH_METHODS;
let child;
let output = "";

async function call(pathname, { method = "GET", cookie, body } = {}) {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      connection: "close",
      ...(cookie ? { cookie } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(3_000),
  });
  const raw = await response.text();
  return { response, body: raw ? JSON.parse(raw) : null };
}

async function start(overrides = {}) {
  output = "";
  child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs")], {
    cwd: APP_ROOT,
    env: { ...env, ...overrides },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const collect = (chunk) => { output = `${output}${chunk}`.slice(-16_000); };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);
  let spawnError;
  child.once("error", (error) => { spawnError = error; });
  for (let attempt = 0; attempt < 150; attempt++) {
    if (spawnError) throw spawnError;
    if (child.exitCode !== null || child.signalCode !== null) break;
    try {
      if ((await call("/readyz")).response.status === 200) return;
    } catch { /* startup has not finished */ }
    await delay(50);
  }
  throw new Error(`auth-methods server did not become ready:\n${output}`);
}

async function stop() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const stopped = new Promise((resolve) => child.once("exit", resolve));
  const timer = setTimeout(() => child.kill("SIGKILL"), 2_000);
  child.kill("SIGTERM");
  try { await stopped; } finally { clearTimeout(timer); }
}

async function methods(expected, label) {
  const result = await call("/api/auth/methods");
  assert.equal(result.response.status, 200, label);
  assert.deepEqual(result.body, { methods: expected }, label);
}

async function state() {
  return JSON.parse(await readFile(dataFile, "utf8"));
}

async function adminLogin() {
  const login = await call("/api/auth/admin-login", {
    method: "POST", body: { identifier: env.OFFLINE_ADMIN_IDENTIFIER, password: env.OFFLINE_ADMIN_PASSWORD },
  });
  assert.equal(login.response.status, 200);
  const cookie = login.response.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie, "administrator settings require a real local session");
  return cookie;
}

async function settingsMethods(expected, cookie, { persisted = false } = {}) {
  const list = await call("/api/admin/settings", { cookie });
  assert.equal(list.response.status, 200);
  const rows = list.body.filter((row) => row.key === "auth_enabled_methods");
  assert.equal(rows.length, 1, "system page list includes exactly one effective auth row");
  assert.deepEqual(JSON.parse(rows[0].value), expected, "system page controls match effective login methods");
  const detail = await call("/api/admin/settings/auth_enabled_methods", { cookie });
  assert.equal(detail.response.status, 200);
  assert.deepEqual(detail.body, rows[0], "list and single setting use the same projection");
  assert.equal((await state()).settings.some((row) => row.key === "auth_enabled_methods"), persisted, "reading defaults must not create or overwrite stored configuration");
  if (!persisted) assert.equal(rows[0].updated_at, null, "bootstrap projection is not represented as a saved setting");
}

try {
  await start();
  await methods(["magic_code"], "direct node startup uses the target's email-code-only login");
  await settingsMethods(["magic_code"], await adminLogin());
  assert.equal((await state()).settings.some((row) => row.key === "auth_enabled_methods"), false);
  await stop();

  await start({ ENABLE_DEVELOPMENT_ACCOUNTS: "true" });
  await methods(["magic_code"], "local development fixtures must not enable extra login tabs");
  const fixtures = (await state()).users.filter((row) => row.development_account_profile);
  assert.equal(fixtures.length, 5, "exercise actual development-account initialization");
  assert.equal((await state()).settings.some((row) => row.key === "auth_enabled_methods"), false);
  await stop();

  await start({ ENABLE_DEVELOPMENT_ACCOUNTS: "true" });
  await methods(["magic_code"], "restart must preserve the target's default login layout");
  assert.equal((await state()).users.filter((row) => row.development_account_profile).length, 5);
  await stop();

  await start({ LOCAL_AUTH_METHODS: "password_login" });
  await methods(["password_login"], "container password-only bootstrap is effective without a stored setting");
  await settingsMethods(["password_login"], await adminLogin());
  const unauthenticated = await call("/api/admin/settings");
  assert.equal(unauthenticated.response.status, 401, "projecting auth defaults must not bypass settings authentication");
  const vendorLogin = await call("/api/auth/admin-login", {
    method: "POST", body: { identifier: "vendor-admin@local.test", password: "LocalVendorAdmin@2026" },
  });
  assert.equal(vendorLogin.response.status, 200);
  const vendorCookie = vendorLogin.response.headers.get("set-cookie")?.split(";")[0];
  assert.equal((await call("/api/admin/settings", { cookie: vendorCookie })).response.status, 403);
  assert.equal((await call("/api/admin/settings/auth_enabled_methods", { method: "PUT", cookie: vendorCookie, body: { value: '["magic_code"]' } })).response.status, 403);
  await methods(["password_login"], "non-platform role cannot modify effective methods");
  await stop();

  await start({ LOCAL_AUTH_METHODS: "password_login,magic_code,password_login" });
  await methods(["magic_code", "password_login"], "explicit local modes remain supported and are canonicalized");
  const cookie = await adminLogin();
  await settingsMethods(["magic_code", "password_login"], cookie);

  const saved = await call("/api/admin/settings/auth_enabled_methods", {
    method: "PUT", cookie, body: { value: JSON.stringify(["magic_code"]) },
  });
  assert.equal(saved.response.status, 200);
  assert.equal(saved.body.value, '["magic_code"]');
  await methods(["magic_code"], "saved administrator setting takes precedence over the explicit fallback");
  await settingsMethods(["magic_code"], cookie, { persisted: true });

  const passwordOnly = await call("/api/admin/settings/auth_enabled_methods", {
    method: "PATCH", cookie, body: { value: '["password_login"]' },
  });
  assert.equal(passwordOnly.response.status, 200);
  await methods(["password_login"], "explicit save applies immediately without service restart");
  await settingsMethods(["password_login"], cookie, { persisted: true });
  const restored = await call("/api/admin/settings/auth_enabled_methods", {
    method: "PUT", cookie, body: { value: '["magic_code"]' },
  });
  assert.equal(restored.response.status, 200);

  for (const value of ["[]", '["unsupported"]', "not-json"]) {
    const invalid = await call("/api/admin/settings/auth_enabled_methods", {
      method: "PUT", cookie, body: { value },
    });
    assert.equal(invalid.response.status, 400);
    assert.equal(invalid.body.error, "invalid_auth_methods");
  }
  await methods(["magic_code"], "rejected settings must not corrupt the public login methods");
  await settingsMethods(["magic_code"], cookie, { persisted: true });
  await stop();

  await start({ LOCAL_AUTH_METHODS: "password_login", ENABLE_DEVELOPMENT_ACCOUNTS: "true" });
  await methods(["magic_code"], "saved administrator setting survives restart and fixture initialization");
  await settingsMethods(["magic_code"], await adminLogin(), { persisted: true });
  const persisted = (await state()).settings.filter((row) => row.key === "auth_enabled_methods");
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].value, '["magic_code"]');

  console.log("auth methods parity: PASS (system settings list/detail/public methods agree, container bootstrap, immediate save, ACL, restart, local defaults and invalid input)");
} finally {
  await stop();
  await rm(root, { recursive: true, force: true });
}
