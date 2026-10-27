import assert from "node:assert/strict";
import test from "node:test";
import { accountRuntimeIdentity, proxyAccountInference, accountRuntimeRequest } from "../../backend/account-runtime-client.mjs";

const key = "runtime-client-secret-key-0123456789-abcdef";

test("account identity is deterministic and never includes raw identifier", () => {
  assert.match(accountRuntimeIdentity("oauth_01234567-89ab-cdef-0123-456789abcdef"), /^[a-f0-9]{64}$/);
  assert.equal(accountRuntimeIdentity("account-1"), accountRuntimeIdentity("account-1"));
  assert.throws(() => accountRuntimeIdentity("../../etc/passwd"), /account_runtime_account_id_invalid/);
});

test("inference uses opaque account route, forwards only the current credentials and proxy, and doesn't persist them", async () => {
  let captured;
  const response = new Response("ok", { status: 200 });
  const result = await proxyAccountInference({
    accountId: "acct-42",
    endpoint: "https://api.anthropic.com/v1/messages",
    payload: { model: "claude-test", messages: [{ role: "user", content: "hello" }] },
    headers: { authorization: "Bearer one-shot-oauth-token", "anthropic-version": "2023-06-01", "anthropic-beta": "oauth-2025-04-20", accept: "application/json" },
    proxyUrl: "http://proxy-user:proxy-password@example.test:8080",
    env: { ACCOUNT_RUNTIME_CONTROLLER_URL: "http://runtime:2376", ACCOUNT_RUNTIME_CONTROL_TOKEN: key },
    fetchImpl: async (url, options) => { captured = { url, options }; return response; },
  });
  assert.equal(result, response);
  assert.match(captured.url, /^http:\/\/runtime:2376\/v1\/accounts\/[a-f0-9]{64}\/messages$/);
  assert.doesNotMatch(captured.url, /acct-42|oauth|token/i);
  assert.equal(captured.options.headers.authorization, "Bearer one-shot-oauth-token");
  assert.equal(captured.options.headers["x-runtime-proxy"], "http://proxy-user:proxy-password@example.test:8080");
  assert.equal(captured.options.headers["x-account-runtime-control-token"], key);
  assert.equal(typeof captured.options.body, "string");
  assert.doesNotMatch(JSON.stringify(captured), /refresh_token/);
});

test("runtime client fails closed when controller is not configured or rejects the request", async () => {
  await assert.rejects(() => proxyAccountInference({ accountId: "acct", payload: {}, env: {}, fetchImpl: fetch }), error => error.code === "account_runtime_unavailable");
  await assert.rejects(() => accountRuntimeRequest({ accountId: "acct", env: { ACCOUNT_RUNTIME_CONTROLLER_URL: "http://runtime:2376", ACCOUNT_RUNTIME_CONTROL_TOKEN: key }, fetchImpl: async () => new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }) }), error => error.status === 401 && error.code === "unauthorized");
});
