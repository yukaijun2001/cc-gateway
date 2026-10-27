import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("HTTP system information uses unified runtime metadata, survives restart and keeps admin permissions", { timeout: 30000 }, async t => {
  const root = await mkdtemp(path.join(tmpdir(), "gateway-system-info-http-"));
  const socket = net.createServer();
  await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const deployedAt = new Date().toISOString();
  const env = {
    ...process.env, NODE_ENV: "test", HOST: "127.0.0.1", PORT: String(port),
    STORAGE_BACKEND: "json", PERSISTENCE_BACKEND: "json", DATA_FILE: path.join(root, "state.json"),
    DATABASE_URL: "", REDIS_URL: "", REPLICA_SNAPSHOT_DIR: "", SECRET_FILES_DIR: path.join(root, "secrets"),
    VAULT_ADDR: "", VAULT_KV_PATH: "", HTTP_ACCESS_LOG: "false", COOKIE_SECURE: "false",
    TRUST_PROXY: "false", CORS_ORIGINS: "", ENABLE_DEVELOPMENT_ACCOUNTS: "true",
    LOCAL_AUTH_METHODS: "password_login", OAUTH_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 9).toString("base64url"),
    ALERT_EVALUATION_ENABLED: "false", APP_DEPLOYMENT: "docker", APP_DEPLOYED_AT: deployedAt, APP_COMMIT: "a".repeat(40),
  };
  let child;
  let stderr = "";
  async function stop() {
    if (!child || child.exitCode !== null) return;
    const current = child;
    await new Promise(resolve => {
      const timer = setTimeout(() => current.kill("SIGKILL"), 3000);
      current.once("exit", () => { clearTimeout(timer); resolve(); });
      current.kill("SIGTERM");
    });
  }
  t.after(async () => { await stop(); await rm(root, { recursive: true, force: true }); });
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
  async function login(identifier, password) {
    const response = await fetch(`${base}/api/auth/admin-login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier, password }) });
    assert.equal(response.status, 200);
    return (await response.json()).accessToken;
  }
  const get = token => fetch(`${base}/api/admin/system/info`, { headers: token ? { authorization: `Bearer ${token}` } : {} });

  await start();
  assert.equal((await get()).status, 401);
  const adminToken = await login("admin@local.test", "LocalAdmin@2026");
  const vendorToken = await login("vendor-admin@local.test", "LocalVendorAdmin@2026");
  assert.equal((await get(vendorToken)).status, 403);
  const response = await get(adminToken);
  assert.equal(response.status, 200);
  const first = await response.json();
  const pkg = JSON.parse(await readFile(path.join(appRoot, "package.json"), "utf8"));
  assert.equal(first.deployment, "docker");
  assert.equal(first.version, pkg.version);
  assert.equal(first.commit, env.APP_COMMIT);
  assert.equal(first.deployedAt, deployedAt);
  assert.equal(first.nodeVersion, process.version);
  assert.equal(first.platform, process.platform);
  assert.equal(first.arch, process.arch);
  assert.ok(Number.isInteger(first.uptimeSec) && first.uptimeSec >= 0);
  assert.ok(Number.isFinite(Date.parse(first.startedAt)));
  assert.equal(Object.hasOwn(first, "workers"), false);
  await stop();
  await start();
  const next = await (await get(adminToken)).json();
  assert.equal(next.deployedAt, deployedAt);
  assert.equal(next.commit, first.commit);
  assert.ok(Date.parse(next.startedAt) > Date.parse(first.startedAt));
});
