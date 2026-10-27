import assert from "node:assert/strict";
import test from "node:test";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createBackend, JsonStore } from "../../backend/index.mjs";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";
import { accountRuntimeIdentity } from "../../backend/account-runtime-client.mjs";

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "runtime-bulk-outcomes-"));
  const keys = ["ACCOUNT_RUNTIME_CONTROLLER_URL", "ACCOUNT_RUNTIME_CONTROL_TOKEN"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "bulk-outcomes-control-fixture-0123456789";
  const failures = new Set();
  const calls = [];
  const server = http.createServer((req, res) => {
    const hash = req.url.split("/")[3];
    const authenticated = req.headers["x-account-runtime-control-token"] === token;
    const status = !authenticated ? 401 : failures.has(hash) ? 503 : 200;
    calls.push({ path: req.url, method: req.method, authenticated, status });
    req.resume();
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(status === 200 ? { ok: true, state: "missing", running: false }
      : { error: "fixture-controller-failure-must-not-leak" }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    for (const key of keys) previous[key] === undefined ? delete process.env[key] : process.env[key] = previous[key];
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(root, { recursive: true, force: true });
  });
  process.env.ACCOUNT_RUNTIME_CONTROLLER_URL = `http://127.0.0.1:${server.address().port}`;
  process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN = token;
  const dataFile = path.join(root, "state.json");
  const backend = await createBackend({ dataFile, env: { NODE_ENV: "test", STORAGE_BACKEND: "json",
    OFFLINE_ADMIN_IDENTIFIER: "bulk-admin", OFFLINE_ADMIN_PASSWORD: "fixture-password", OFFLINE_ADMIN_ROLE: "admin" } });
  const store = backend.store;
  const admin = { id: "bulk-admin", role: "admin" };
  async function account(extra = {}) {
    const row = { id: randomUUID(), provider: "anthropic", auth_kind: "oauth", status: "active",
      inference_backend: "docker", name: "bulk outcomes fixture", created_at: new Date().toISOString(), ...extra };
    await store.insert("oauthAccounts", row);
    return row;
  }
  const call = (method, route, body = {}, user = admin) => handleExtendedAdminApi({
    req: { method }, res: {}, url: new URL(`http://local/api/admin/oauth-accounts/${route}`), store, u: user,
    readJson: async () => body, json: (_res, status, body) => ({ status, body }),
    error: (_res, status, error, message) => ({ status, body: { error, message } }),
  });
  return { store, dataFile, account, call, calls, failures };
}

async function httpApplication(dataFile) {
  const reserve = http.createServer();
  reserve.listen(0, "127.0.0.1");
  await once(reserve, "listening");
  const port = reserve.address().port;
  await new Promise(resolve => reserve.close(resolve));
  const child = spawn(process.execPath, [fileURLToPath(new URL("../../server.mjs", import.meta.url))], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), DATA_FILE: dataFile,
      NODE_ENV: "test", STORAGE_BACKEND: "json", DATABASE_URL: "", REDIS_URL: "", HTTP_ACCESS_LOG_FILE: "",
      OFFLINE_ADMIN_IDENTIFIER: "bulk-admin", OFFLINE_ADMIN_PASSWORD: "fixture-password", OFFLINE_ADMIN_ROLE: "admin" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr += chunk; });
  const close = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 3000);
    try { await exited; } finally { clearTimeout(timer); }
  };
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) break;
      try {
        if ((await fetch(`${base}/healthz`, { signal: AbortSignal.timeout(200) })).ok) return {
          close,
          request: async (route, body, token = null) => {
            const response = await fetch(`${base}${route}`, { method: "POST", signal: AbortSignal.timeout(5000),
              headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
              body: JSON.stringify(body) });
            return { status: response.status, body: await response.json() };
          },
        };
      } catch { /* application startup */ }
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    throw new Error(`Bulk outcome HTTP fixture startup failed: ${stderr}`);
  } catch (cause) { await close(); throw cause; }
}

test("bulk runtime mutation records partial failure and continues after the failed middle account", async t => {
  const f = await fixture(t);
  const rows = await Promise.all([f.account(), f.account(), f.account()]);
  f.failures.add(accountRuntimeIdentity(rows[1].id));
  const result = await f.call("POST", "bulk-delete", { ids: rows.map(row => row.id) });
  assert.equal(result.status, 503);
  assert.equal(result.body.error, "bulk_operation_partially_failed");
  assert.equal(result.body.ok, false);
  assert.equal(result.body.status, "partial");
  assert.equal(result.body.deleted, 2);
  assert.equal(result.body.failed_count, 1);
  assert.deepEqual(result.body.results.map(row => [row.account_id, row.ok]), rows.map((row, index) => [row.id, index !== 1]));
  assert.deepEqual(result.body.ids, [rows[0].id, rows[2].id]);
  assert.equal(f.calls.length, 3);
  assert.ok(f.calls.every(row => row.method === "POST" && row.authenticated && row.path.endsWith("/remove")));
  assert.doesNotMatch(JSON.stringify(result.body), /fixture-controller-failure-must-not-leak/);
  const reloaded = await new JsonStore(f.dataFile).init();
  const run = await reloaded.get("bulkRuns", result.body.run_id);
  assert.equal(run.status, "partial");
  assert.deepEqual(run.results, result.body.results);
  assert.equal(run.deleted, 2);
  for (const [index, row] of rows.entries()) {
    const stored = await reloaded.get("oauthAccounts", row.id);
    if (index === 1) assert.deepEqual(stored, row, "failed account must stay unchanged");
    else { assert.equal(stored.status, "archived"); assert.ok(stored.deleted_at); }
  }
});

test("all failed runtime changes preserve accounts and record a failed run accessible by its ID", async t => {
  const f = await fixture(t);
  const rows = await Promise.all([f.account(), f.account()]);
  for (const row of rows) f.failures.add(accountRuntimeIdentity(row.id));
  const result = await f.call("POST", "bulk-inference-backend", { ids: rows.map(row => row.id), target_backend: "native" });
  assert.equal(result.status, 503);
  assert.equal(result.body.error, "bulk_operation_failed");
  assert.equal(result.body.ok, false);
  assert.equal(result.body.status, "failed");
  assert.equal(result.body.updated, 0);
  assert.equal(result.body.deleted, 0);
  assert.equal(result.body.failed_count, 2);
  assert.deepEqual(result.body.ids, []);
  assert.equal(result.body.results.length, 2);
  assert.ok(result.body.results.every(row => row.error === "account_runtime_transition_failed" && row.http_status === 503 && row.ok === false));
  assert.equal(f.calls.length, 2);
  const query = await f.call("GET", `bulk-inference-backend/${result.body.run_id}`);
  assert.equal(query.status, 200);
  assert.equal(query.body.status, "failed");
  assert.deepEqual(query.body.results, result.body.results);
  const reloaded = await new JsonStore(f.dataFile).init();
  assert.deepEqual((await reloaded.get("bulkRuns", result.body.run_id)).results, result.body.results);
  for (const row of rows) assert.deepEqual(await reloaded.get("oauthAccounts", row.id), row);
});

test("bulk patch continues after a busy account without stopping its active request", async t => {
  const f = await fixture(t);
  const first = await f.account();
  const busy = await f.account({ gateway_leases: [{ id: "active-fixture-request", expires_at: Date.now() + 60_000 }] });
  const last = await f.account();
  const result = await f.call("POST", "bulk-update", { ids: [first.id, busy.id, last.id], updates: { status: "disabled" } });
  assert.equal(result.status, 409);
  assert.equal(result.body.status, "partial");
  assert.equal(result.body.updated, 2);
  assert.equal(result.body.deleted, 0);
  assert.equal(result.body.failed_count, 1);
  assert.equal(result.body.results[1].error, "account_runtime_busy");
  assert.equal(f.calls.length, 2);
  assert.ok(f.calls.every(row => row.path.endsWith("/stop")));
  assert.equal((await f.store.get("oauthAccounts", first.id)).status, "disabled");
  assert.equal((await f.store.get("oauthAccounts", last.id)).status, "disabled");
  assert.deepEqual(await f.store.get("oauthAccounts", busy.id), busy);
  assert.equal((await f.store.get("bulkRuns", result.body.run_id)).status, "partial");
});

test("complete bulk success retains the existing response DTO", async t => {
  const f = await fixture(t);
  for (const operation of ["bulk-delete", "bulk-inference-backend", "bulk-update"]) {
    const rows = await Promise.all([f.account(), f.account(), f.account()]);
    const body = { ids: rows.map(row => row.id), ...(operation === "bulk-inference-backend" ? { target_backend: "native" }
      : operation === "bulk-update" ? { updates: { inference_backend: "native" } } : {}) };
    const beforeCalls = f.calls.length;
    const result = await f.call("POST", operation, body);
    assert.equal(result.status, 200, operation);
    assert.deepEqual(result.body, { ok: true, run_id: result.body.run_id, status: "completed",
      updated: operation === "bulk-delete" ? 0 : 3, deleted: operation === "bulk-delete" ? 3 : 0, ids: rows.map(row => row.id) });
    assert.equal(f.calls.length, beforeCalls + 3);
    const run = await f.store.get("bulkRuns", result.body.run_id);
    assert.equal(run.failed_count, 0);
    assert.ok(run.results.every(row => row.ok === true));
    for (const row of rows) {
      const saved = await f.store.get("oauthAccounts", row.id);
      if (operation === "bulk-delete") { assert.equal(saved.status, "archived"); assert.ok(saved.deleted_at); }
      else assert.equal(saved.inference_backend, "native");
    }
  }
});

test("batch permissions and validation reject before controller or account mutations", async t => {
  const f = await fixture(t);
  const rows = await Promise.all([f.account(), f.account()]);
  const ids = rows.map(row => row.id);
  const initialRuns = (await f.store.collection("bulkRuns")).length;
  // Ordinary-user /admin rejection belongs to server.mjs, before this
  // handler. Use the complete HTTP boundary, not a caller-supplied user DTO.
  const app = await httpApplication(f.dataFile);
  try {
    for (const role of ["account_viewer", "user", "vendor"]) {
      const email = `${randomUUID()}@example.test`;
      const registered = await app.request("/api/auth/register-password", { email, username: `permission_${role}`, password: "fixture-password" });
      assert.equal(registered.status, 201);
      assert.ok(registered.body.accessToken);
      assert.ok(registered.body.user.id);
      await f.store.update("users", registered.body.user.id, row => ({ ...row, role, ...(role === "vendor" ? { vendor_role: "admin" } : {}) }));
      const route = role === "vendor" ? "bulk-inference-backend" : "bulk-delete";
      const body = role === "vendor" ? { ids, target_backend: "native" } : { ids };
      const denied = await app.request(`/api/admin/oauth-accounts/${route}`, body, registered.body.accessToken);
      assert.equal(denied.status, 403, role);
      // Existing server-level observer ACL returns boolean false; ordinary
      // user and vendor gates have their own established error payloads.
      assert.equal(denied.body.error, role === "account_viewer" ? false
        : role === "user" ? "forbidden" : "Not available for vendor accounts", role);
    }
  } finally { await app.close(); }
  const invalid = await f.call("POST", "bulk-update", { ids, updates: { inference_backend: "invalid-runtime" } });
  assert.equal(invalid.status, 400);
  const credential = await f.call("POST", "bulk-update", { ids, updates: { access_token: "not-a-real-token" } });
  assert.equal(credential.status, 400);
  assert.equal(f.calls.length, 0);
  assert.equal((await f.store.collection("bulkRuns")).length, initialRuns);
  for (const row of rows) assert.deepEqual(await f.store.get("oauthAccounts", row.id), row);
});
