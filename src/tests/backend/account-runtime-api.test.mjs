import assert from "node:assert/strict";
import test from "node:test";
import { handleNewBuildApi } from "../../backend/new-build-api.mjs";
import { accountRuntimeIdentity } from "../../backend/account-runtime-client.mjs";

const previous = { url: process.env.ACCOUNT_RUNTIME_CONTROLLER_URL, token: process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN };
const account = { id: "acct-runtime-test", provider: "anthropic", inference_backend: "docker", status: "active" };
const store = { get: async (collection, id) => collection === "oauthAccounts" && id === account.id ? account : null };
const json = (_res, status, body) => ({ status, body });
const error = (_res, status, code, message) => ({ status, body: { code, message } });
const admin = { id: "root", role: "admin" };
const other = { id: "viewer", role: "account_viewer" };
const call = (route, { method = "GET", user = admin } = {}) => handleNewBuildApi({
  req: { method }, res: {}, url: new URL(`http://local/api/admin/docker-console/${account.id}/${route}`), store, u: user, json, error, readJson: async () => ({}),
});

test("docker-console routes proxy actual runtime operations and reject unsupported interactive exec", async t => {
  t.after(() => {
    if (previous.url === undefined) delete process.env.ACCOUNT_RUNTIME_CONTROLLER_URL; else process.env.ACCOUNT_RUNTIME_CONTROLLER_URL = previous.url;
    if (previous.token === undefined) delete process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN; else process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN = previous.token;
  });
  process.env.ACCOUNT_RUNTIME_CONTROLLER_URL = "http://runtime.test:2376";
  process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN = "runtime-control-test-token-0123456789-ABC";
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify({ ok: true, running: true, ready: false, restart_count: 3, state: "running", account_id_hash: accountRuntimeIdentity(account.id), entries: [] }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const { accountRuntimeRequest } = await import("../../backend/account-runtime-client.mjs");
  // Inject the deterministic adapter response through the module's documented
  // fetch seam by temporarily replacing global fetch for route dispatch.
  const oldFetch = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    const sessions = await call("sessions");
    assert.equal(sessions.status, 200);
    assert.equal(sessions.body.available, true);
    assert.equal(sessions.body.sessions[0].index, 0);
    assert.equal(sessions.body.sessions[0].state, "starting");
    assert.equal(sessions.body.sessions[0].ready, false);
    assert.equal(sessions.body.sessions[0].generation, 4);
    const restart = await call("container/restart", { method: "POST" });
    assert.equal(restart.status, 200);
    const sessionRestart = await call("sessions/0/restart", { method: "POST" });
    assert.equal(sessionRestart.status, 200);
    const logs = await call(`logs/logs?session=account-${accountRuntimeIdentity(account.id).slice(0, 24)}`);
    assert.equal(logs.status, 200);
    assert.equal(calls.length, 4);
    assert.equal((await call("logs/wire?session=account-session-1")).status, 409);
    assert.equal((await call("logs/logs?session=account-other-account")).status, 400);
    assert.match(calls[0].url, /\/v1\/accounts\/[a-f0-9]{64}$/);
    assert.match(calls[1].url, /\/restart$/);
    assert.match(calls[2].url, /\/restart$/);
    assert.match(calls[3].url, /\/logs\?tail=/);
    assert.ok(calls.every(entry => entry.options.headers["x-account-runtime-control-token"]));
    const ticket = await call("ws-ticket", { method: "POST" });
    assert.equal(ticket.status, 409);
    assert.equal(calls.length, 4);
    const forbidden = await call("sessions", { user: other });
    assert.equal(forbidden.status, 403);
    assert.equal(calls.length, 4);
  } finally { globalThis.fetch = oldFetch; }
});

test("native accounts and missing account cannot control a per-account Docker runtime", async () => {
  const nativeStore = { get: async () => ({ ...account, inference_backend: "native" }) };
  const response = await handleNewBuildApi({ req: { method: "GET" }, res: {}, url: new URL(`http://local/api/admin/docker-console/${account.id}/sessions`), store: nativeStore, u: admin, json, error, readJson: async () => ({}) });
  assert.equal(response.status, 409);
  const missingStore = { get: async () => null };
  const missing = await handleNewBuildApi({ req: { method: "GET" }, res: {}, url: new URL(`http://local/api/admin/docker-console/${account.id}/sessions`), store: missingStore, u: admin, json, error, readJson: async () => ({}) });
  assert.equal(missing.status, 404);
});
