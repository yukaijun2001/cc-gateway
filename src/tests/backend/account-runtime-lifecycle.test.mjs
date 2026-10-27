import assert from "node:assert/strict";
import test from "node:test";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createBackend } from "../../backend/index.mjs";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";
import { accountRuntimeIdentity } from "../../backend/account-runtime-client.mjs";

test("runtime transitions clean up actual controller state before persisting account changes", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "runtime-transitions-"));
  const keys = ["ACCOUNT_RUNTIME_CONTROLLER_URL", "ACCOUNT_RUNTIME_CONTROL_TOKEN"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "test-runtime-control-0123456789-abcdef";
  const calls = [];
  let unavailable = false;
  const server = http.createServer((req, res) => {
    calls.push({ method: req.method, path: req.url, token: req.headers["x-account-runtime-control-token"] });
    res.writeHead(unavailable ? 503 : 200, { "content-type": "application/json" });
    res.end(JSON.stringify(unavailable ? { error: "docker_runtime_unavailable" } : { ok: true, state: "missing", running: false }));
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
  const backend = await createBackend({ dataFile: path.join(root, "state.json"), env: { NODE_ENV: "test", OFFLINE_ADMIN_IDENTIFIER: "runtime-admin", OFFLINE_ADMIN_PASSWORD: "fixture-password", OFFLINE_ADMIN_ROLE: "admin", OAUTH_TOKEN_ENCRYPTION_KEY: "runtime-fixture-encryption-key" } });
  const store = backend.store;
  const admin = { id: "runtime-admin", role: "admin" };
  async function account(extra = {}) {
    const row = { id: randomUUID(), provider: "anthropic", auth_kind: "oauth", status: "active", inference_backend: "docker", name: "runtime fixture", created_at: new Date().toISOString(), ...extra };
    await store.insert("oauthAccounts", row);
    return row;
  }
  async function call(method, route, body = {}, u = admin) {
    return handleExtendedAdminApi({ req: { method }, res: {}, url: new URL(`http://local/api/admin/oauth-accounts/${route}`), store, u,
      readJson: async () => body, json: (_r, status, value) => ({ status, body: value }), error: (_r, status, code, message) => ({ status, body: { error: code, message } }) });
  }
  for (const mode of ["switch", "patch", "archive", "bulk-switch", "bulk-archive", "bulk-patch", "disable"]) {
    const row = await account();
    const before = calls.length;
    const result = mode === "switch" ? await call("POST", `${row.id}/inference-backend`, { inference_backend: "native" })
      : mode === "patch" ? await call("PATCH", row.id, { inference_backend: "native" })
      : mode === "archive" ? await call("DELETE", row.id)
      : mode === "bulk-switch" ? await call("POST", "bulk-inference-backend", { ids: [row.id], target_backend: "native" })
      : mode === "bulk-archive" ? await call("POST", "bulk-delete", { ids: [row.id] })
      : mode === "bulk-patch" ? await call("POST", "bulk-update", { ids: [row.id], updates: { inference_backend: "native" } })
      : await call("PATCH", row.id, { status: "disabled" });
    assert.equal(result.status, 200, mode);
    assert.equal(calls.length, before + 1, `${mode} must invoke controller, not just update a UI flag`);
    assert.deepEqual(calls.at(-1), { method: "POST", path: `/v1/accounts/${accountRuntimeIdentity(row.id)}/${mode === "disable" ? "stop" : "remove"}`, token });
    const saved = await store.get("oauthAccounts", row.id);
    if (mode.includes("archive")) { assert.equal(saved.status, "archived"); assert.ok(saved.deleted_at); }
    else if (mode === "disable") assert.equal(saved.status, "disabled");
    else assert.equal(saved.inference_backend, "native");
  }
  const row = await account();
  unavailable = true;
  for (const [method, route, body] of [["POST", `${row.id}/inference-backend`, { inference_backend: "native" }], ["DELETE", row.id, {}]]) {
    const result = await call(method, route, body);
    assert.equal(result.status, 503);
    assert.equal(result.body.error, "account_runtime_transition_failed");
    assert.deepEqual(await store.get("oauthAccounts", row.id), row, "failed cleanup must not change stored account");
  }
  unavailable = false;
  const busy = await account({ gateway_leases: [{ id: "live", expires_at: Date.now() + 60_000 }] });
  const before = calls.length;
  const blocked = await call("POST", `${busy.id}/inference-backend`, { inference_backend: "native" });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.error, "account_runtime_busy");
  assert.equal(calls.length, before);
  assert.equal((await call("POST", `${row.id}/inference-backend`, { inference_backend: "native" }, { id: "viewer", role: "account_viewer" })).status, 403);
  assert.equal(calls.length, before, "denied role must not control Docker");
  const native = await account({ inference_backend: "native" });
  assert.equal((await call("DELETE", native.id)).status, 200);
  assert.equal(calls.length, before, "native archive must not touch Docker");
});
