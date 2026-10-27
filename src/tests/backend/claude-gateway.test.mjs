import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { sealSecret } from "../../backend/integrations.mjs";
import { ClaudeGateway, resetClaudeGatewayState } from "../../backend/claude-gateway.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "gateway-test-key";

function storeFixture(account) {
  const state = { oauthAccounts: [].concat(account || []).map((x) => structuredClone(x)), updates: [], logs: [] };
  let queue = Promise.resolve();
  return {
    state,
    async transact(mutator) {
      const operation = queue.then(async () => {
        const draft = structuredClone(state);
        const result = await mutator(draft);
        Object.assign(state, draft);
        return structuredClone(result);
      });
      queue = operation.catch(() => undefined);
      return operation;
    },
    async collection(name) { return structuredClone(state[name] || []); },
    async update(name, id, updater) {
      const rows = state[name] || [];
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0) throw new Error("missing");
      const next = typeof updater === "function" ? updater(structuredClone(rows[index])) : { ...rows[index], ...updater };
      rows[index] = structuredClone(next); return structuredClone(next);
    },
  };
}
function response(body, { status = 200, headers = { "content-type": "application/json" } } = {}) {
  const stream = Readable.from([Buffer.from(body)]);
  return new Response(stream, { status, headers });
}
function req(body, headers = {}) {
  const stream = Readable.from([Buffer.from(JSON.stringify(body))]);
  stream.method = "POST"; stream.headers = { authorization: "Bearer client-token", ...headers };
  return stream;
}
function res() {
  const chunks = []; const out = { headersSent: false, writableEnded: false, statusCode: 0, headers: {}, body: "", once() {}, setHeader() {}, writeHead(status, headers) { out.statusCode = status; out.headers = headers; out.headersSent = true; }, write(chunk) { chunks.push(Buffer.from(chunk)); return true; }, end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); out.writableEnded = true; out.body = Buffer.concat(chunks).toString(); }, destroy() { out.writableEnded = true; } }; return out;
}

const account = { id: "oa_test", provider: "anthropic", status: "active", access_token_enc: sealSecret("claude-token"), usage: {} };
const store = storeFixture(account);
const calls = [];
const gateway = new ClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: "client", owner_user_id: "usr" }; }, async appendRequest(row) { calls.push(row); } }, env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0", CLAUDE_UPSTREAM_TIMEOUT_MS: "2000" }, fetchImpl: async (_url, options) => { assert.equal(options.headers.authorization, "Bearer claude-token"); assert.equal(options.headers["anthropic-version"], "2023-06-01"); return response(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", content: [{ type: "text", text: "hello" }], usage: { input_tokens: 4, output_tokens: 3 } })); } });
let output = res(); await gateway.handle(req({ model: "claude-3-5-sonnet", max_tokens: 32, messages: [{ role: "user", content: "hi" }] }), output);
assert.equal(output.statusCode, 200); assert.equal(JSON.parse(output.body).usage.output_tokens, 3); assert.equal(calls.at(-1).total_tokens, 7); assert.equal(store.state.oauthAccounts[0].usage.output_tokens, 3);
assert.equal(store.state.oauthAccounts[0].active_concurrency, 0);
assert.equal(calls.at(-1).oauth_account_id, "oa_test");

resetClaudeGatewayState();
const expiredStore = storeFixture({ ...account, id: "oa_expired", token_expires_at: new Date(Date.now() - 60_000).toISOString(), refresh_token_enc: sealSecret("invalid-refresh") });
let expiredUpstreamCalls = 0;
const expiredGateway = new ClaudeGateway({ store: expiredStore, env: { OAUTH_HTTP_TRANSPORT: "fetch", OAUTH_TOKEN_ENDPOINT: "http://127.0.0.1:1/token", CLAUDE_UPSTREAM_RETRIES: "0" }, fetchImpl: async () => { expiredUpstreamCalls += 1; return response("{}"); } });
expiredGateway.fetch = async () => { expiredUpstreamCalls += 1; return response("{}"); };
const expiredResult = await expiredGateway.tokenFor((await expiredStore.collection("oauthAccounts"))[0]);
assert.equal(expiredResult, null, "an expired access token must not be reused when refresh fails");
assert.equal(expiredUpstreamCalls, 0);

resetClaudeGatewayState();
const streamGateway = new ClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: "client", owner_user_id: "usr" }; }, async appendRequest(row) { calls.push(row); } }, env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" }, fetchImpl: async () => response('event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":5}}}\n\nevent: message_delta\ndata: {"type":"message_delta","usage":{"output_tokens":2}}\n\n', { headers: { "content-type": "text/event-stream" } }) });
output = res(); await streamGateway.handle(req({ model: "claude-3-5-sonnet", max_tokens: 32, stream: true, messages: [{ role: "user", content: "hi" }] }), output);
assert.equal(output.statusCode, 200); assert.match(output.body, /message_start/); assert.equal(calls.at(-1).streaming, true); assert.equal(calls.at(-1).input_tokens, 5);
assert.equal(store.state.oauthAccounts[0].usage.input_tokens, 9);
assert.equal(store.state.oauthAccounts[0].usage.output_tokens, 5);
assert.equal(store.state.oauthAccounts[0].usage_windows[new Date().toISOString().slice(0, 10)].input_tokens, 9);

// The transaction seam enforces account capacity across gateway instances and
// reclaims leases left behind by a terminated container.
resetClaudeGatewayState();
const concurrentStore = storeFixture({ ...account, max_concurrency: 1 });
const g1 = new ClaudeGateway({ store: concurrentStore });
const g2 = new ClaudeGateway({ store: concurrentStore });
const [leaseA, leaseB] = await Promise.all([g1.selectAccount(), g2.selectAccount()]);
assert.equal([leaseA, leaseB].filter((x) => x.account).length, 1);
const leased = [leaseA, leaseB].find((x) => x.account);
assert.equal(concurrentStore.state.oauthAccounts[0].active_concurrency, 1);
await g1.releaseAccount(leased.account, leased.leaseId);
assert.equal(concurrentStore.state.oauthAccounts[0].active_concurrency, 0);
concurrentStore.state.oauthAccounts[0].gateway_leases = [{ id: "stale", expires_at: Date.now() - 1 }];
const recovered = await g1.selectAccount();
assert.ok(recovered.account); assert.equal(concurrentStore.state.oauthAccounts[0].active_concurrency, 1);
await g1.releaseAccount(recovered.account, recovered.leaseId);

// Claude model validation happens before any network request.
let networkCalls = 0;
const rejected = new ClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: "client" }; } }, fetchImpl: async () => { networkCalls++; return response("{}"); } });
output = res(); await rejected.handle(req({ model: "gpt-4", max_tokens: 32, messages: [{ role: "user", content: "hi" }] }), output);
assert.equal(output.statusCode, 400); assert.equal(networkCalls, 0);
output = res(); await new ClaudeGateway({ store, backend: { async authenticateClientToken() { return null; } } }).handle(req({}), output);
assert.equal(output.statusCode, 401);

// Failover cancels a failed account response, releases that lease, and sends
// the request to another encrypted Claude account without exposing tokens.
const failoverStore = storeFixture([{ ...account, id: "a", access_token_enc: sealSecret("first-token") }, { ...account, id: "b", access_token_enc: sealSecret("second-token") }]);
let attempted = [];
const failoverGateway = new ClaudeGateway({ store: failoverStore, backend: { async authenticateClientToken() { return { id: "client" }; } }, env: { CLAUDE_UPSTREAM_RETRIES: "1" }, fetchImpl: async (_url, options) => { attempted.push(options.headers.authorization); return attempted.length === 1 ? response('{"type":"error","error":{"type":"rate_limit_error","message":"busy"}}', { status: 429 }) : response('{"type":"message","usage":{"input_tokens":1,"output_tokens":2}}'); } });
output = res(); await failoverGateway.handle(req({ model: "claude-sonnet-4", max_tokens: 16, messages: [{ role: "user", content: "hi" }] }), output);
assert.equal(output.statusCode, 200); assert.deepEqual(attempted, ["Bearer first-token", "Bearer second-token"]);
assert.equal(failoverStore.state.oauthAccounts.reduce((n, x) => n + Number(x.active_concurrency || 0), 0), 0);

// count_tokens is forwarded without counting an estimate as actual usage.
const countGateway = new ClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: "client" }; } }, env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" }, fetchImpl: async (url) => { assert.equal(url, "https://anthropic.test/v1/messages/count_tokens"); return response('{"input_tokens":8}'); } });
const previousRequests = store.state.oauthAccounts[0].usage.requests;
output = res(); await countGateway.handle(req({ model: "claude-sonnet-4", messages: [{ role: "user", content: "hi" }] }), output, { countTokens: true });
assert.equal(output.statusCode, 200); assert.equal(JSON.parse(output.body).input_tokens, 8);
assert.equal(store.state.oauthAccounts[0].usage.requests, previousRequests);

// A saved per-account proxy is used for actual Messages inference, not just
// import/identity checks. Credentials are decrypted only for the transport
// call and are never included in its public usage/log record.
const proxyStore = storeFixture({
  ...account,
  id: "oa_proxy",
  outbound_proxy_mode: "manual",
  outbound_proxy_id: "proxy_1",
});
proxyStore.state.outboundProxies = [{
  id: "proxy_1",
  status: "active",
  url: "http://127.0.0.1:8080/",
  url_enc: sealSecret("http://proxy-user:proxy-secret@127.0.0.1:8080/"),
}];
let forwardedProxy;
const proxyGateway = new ClaudeGateway({
  store: proxyStore,
  backend: { async authenticateClientToken() { return { id: "client" }; }, async appendRequest(row) { calls.push(row); } },
  env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" },
  fetchImpl: async (_url, options) => {
    forwardedProxy = options.proxyUrl;
    return response('{"type":"message","usage":{"input_tokens":2,"output_tokens":1}}');
  },
});
output = res();
await proxyGateway.handle(req({ model: "claude-sonnet-4", max_tokens: 16, messages: [{ role: "user", content: "proxy test" }] }), output);
assert.equal(output.statusCode, 200);
assert.equal(forwardedProxy, "http://proxy-user:proxy-secret@127.0.0.1:8080/");
assert.equal(proxyStore.state.oauthAccounts[0].usage.output_tokens, 1);
assert.equal(proxyStore.state.oauthAccounts[0].usage.last_status_code, 200);
assert.equal(JSON.stringify(calls.at(-1)).includes("proxy-secret"), false);
proxyStore.state.outboundProxies[0].status = "disabled";
output = res();
await proxyGateway.handle(req({ model: "claude-sonnet-4", max_tokens: 16, messages: [{ role: "user", content: "proxy test" }] }), output);
assert.equal(output.statusCode, 502);
assert.equal(JSON.parse(output.body).error.message, "account_proxy_unavailable");

const utlsStore = storeFixture({ ...account, id: "oa_utls", cc_template_id: "tpl-utls" });
utlsStore.state.disguiseTemplates = [{ id: "tpl-utls", tls_profile_id: "profile-utls" }];
utlsStore.state.tlsProfiles = [{
  id: "profile-utls", is_default: false,
  cipher_suites: [4865, 4866, 4867], extensions: [0, 10, 11, 13, 16, 43, 45, 51],
  curves: [4588, 29, 23, 24], point_formats: [0], signature_algorithms: [1027, 2052],
  alpn_protocols: ["http/1.1"], supported_versions: [772, 771], key_share_groups: [4588, 29], psk_modes: [1],
}];
let sentProfile;
const utlsGateway = new ClaudeGateway({
  store: utlsStore,
  backend: { async authenticateClientToken() { return { id: "client" }; } },
  env: { CLAUDE_UPSTREAM_TRANSPORT: "utls", CLAUDE_UPSTREAM_RETRIES: "0" },
  fetchImpl: async (_url, options) => { sentProfile = options.tlsProfile; return response('{"type":"message","usage":{"input_tokens":1,"output_tokens":1}}'); },
});
output = res();
await utlsGateway.handle(req({ model: "claude-sonnet-4", max_tokens: 16, messages: [{ role: "user", content: "tls profile" }] }), output);
assert.equal(output.statusCode, 200);
assert.equal(sentProfile.id, "profile-utls", "the account-bound CC template TLS profile was not selected");

// IP allowlist enforcement happens after client authentication and request
// validation but before account selection, so a denied request cannot consume
// an OAuth lease or reach the upstream.
resetClaudeGatewayState();
const ipStore = storeFixture({ ...account, id: "oa_ip" });
const ipCalls = [];
let upstreamCalls = 0;
function ipGateway(client) {
  return new ClaudeGateway({
    store: ipStore,
    backend: {
      async authenticateClientToken() { return { id: "client_ip", owner_user_id: "usr", ...client }; },
      async appendRequest(row) { ipCalls.push(row); },
    },
    env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0" },
    fetchImpl: async () => {
      upstreamCalls += 1;
      return response('{"type":"message","usage":{"input_tokens":1,"output_tokens":2}}');
    },
  });
}
const message = { model: "claude-sonnet-4", max_tokens: 16, messages: [{ role: "user", content: "hi" }] };
output = res();
await ipGateway({ ip_allowlist_mode: "enforce", allowed_ips: ["203.0.113.0/24"] }).handle(req(message), output, { clientIp: "198.51.100.7" });
assert.equal(output.statusCode, 403);
assert.equal(JSON.parse(output.body).error.type, "permission_error");
assert.equal(upstreamCalls, 0);
assert.equal(ipCalls.at(-1).blocked, true);
assert.equal(ipCalls.at(-1).block_reason, "ip_not_allowed");
assert.equal(ipCalls.at(-1).block_source, "gw");
assert.equal(ipCalls.at(-1).client_ip, "198.51.100.7");
assert.equal((ipStore.state.oauthAccounts[0].gateway_leases || []).length, 0);

output = res();
await ipGateway({ ip_allowlist_mode: "enforce", allowed_ips: ["203.0.113.0/24"] }).handle(req(message), output, { clientIp: "203.0.113.7" });
assert.equal(output.statusCode, 200);
assert.equal(upstreamCalls, 1);
assert.equal(ipCalls.at(-1).client_ip, "203.0.113.7");
assert.equal(ipCalls.at(-1).blocked, false);

output = res();
await ipGateway({ ip_allowlist_mode: "monitor", allowed_ips: ["203.0.113.0/24"] }).handle(req(message), output, { clientIp: "198.51.100.7" });
assert.equal(output.statusCode, 200);
assert.equal(upstreamCalls, 2);
assert.equal(ipCalls.at(-1).client_ip, "198.51.100.7");
assert.equal(ipCalls.at(-1).ip_allowlist_would_block, true);

console.log("claude-gateway: PASS (JSON/SSE cache usage, count_tokens, auth, failover, transactional concurrency, lease recovery and IP allowlist)");
