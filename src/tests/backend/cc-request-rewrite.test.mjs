import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { DEFAULT_ACCOUNT_OPTIONS, normalizeAccountOptions } from "../../backend/account-policy-templates.mjs";
import { suppliedCcTemplateHeaders, suppliedCcTemplatePayload } from "../../backend/cc-template-payload.mjs";
import { ClaudeGateway, resetClaudeGatewayState } from "../../backend/claude-gateway.mjs";
import { createSseRestorer, restoreClaudeResponse, rewriteClaudeRequest } from "../../backend/cc-request-rewrite.mjs";
import { sealSecret } from "../../backend/integrations.mjs";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "cc-rewrite-test-key";
const template = { id: "cc_test", name: "cc-2.1.280-405", is_default: true, ...suppliedCcTemplatePayload() };
const options = (overrides = {}) => normalizeAccountOptions({
  ...DEFAULT_ACCOUNT_OPTIONS,
  ...overrides,
  validate: { ...DEFAULT_ACCOUNT_OPTIONS.validate, ...(overrides.validate || {}) },
  clean: { ...DEFAULT_ACCOUNT_OPTIONS.clean, ...(overrides.clean || {}) },
});
const account = { id: "oa_cc", account_uuid: "acc_uuid", provider: "anthropic", status: "active", cc_template_id: template.id, options: options() };

const aggressive = rewriteClaudeRequest({
  payload: {
    model: "claude-sonnet-4-5",
    max_tokens: 32,
    temperature: 0,
    system: "client system",
    metadata: { user_id: "leak" },
    tools: [{ name: "read", input_schema: { type: "object", properties: { filePath: { type: "string" } } } }],
    messages: [{ role: "user", content: "hi" }],
  },
  account,
  template,
  options: options(),
  inboundHeaders: { authorization: "Bearer inbound-secret", "x-api-key": "inbound-key", "user-agent": "third-party" },
});
assert.equal(aggressive.mode, "aggressive");
assert.equal(aggressive.payload.tools.length, 11);
assert.deepEqual(aggressive.payload.tools.map((tool) => tool.name), template.tools.map((tool) => tool.name));
assert.equal(aggressive.payload.system.length, 2);
assert.match(aggressive.payload.system[0].text, /^You are Claude Code/);
// The upstream rejects a locally forged billing attestation with 429
// rate_limit_error, so the placeholder is opt-in only.
assert.doesNotMatch(JSON.stringify(aggressive.payload.system), /cch=[0-9a-f]{5}/);
process.env.CLAUDE_CC_BILLING_MODE = "forge";
const forgedBilling = rewriteClaudeRequest({
  payload: { model: "claude-sonnet-4-5", max_tokens: 32, messages: [{ role: "user", content: "hi" }] },
  account,
  template,
  options: options(),
});
assert.equal(forgedBilling.payload.system.length, 3);
assert.match(forgedBilling.payload.system[0].text, /^cch=[0-9a-f]{5}$/);
delete process.env.CLAUDE_CC_BILLING_MODE;
assert.equal(aggressive.payload.context_management.edits[0].type, "clear_thinking_20251015");
assert.equal("metadata" in aggressive.payload, false);
assert.equal(aggressive.payload.temperature, 1);
assert.equal(aggressive.payload.max_tokens, 32);
assert.equal(aggressive.headers["user-agent"], "claude-cli/2.1.280 (external, cli)");
assert.match(aggressive.headers["anthropic-beta"], /claude-code-20250219/);
assert.doesNotMatch(aggressive.headers["anthropic-beta"], /redact-thinking-2026-02-12/);
assert.equal("authorization" in aggressive.headers, false);
assert.equal("x-api-key" in aggressive.headers, false);
assert.deepEqual(Object.keys(suppliedCcTemplateHeaders()).includes("x-api-key"), false);

const canonicalOptions = options({
  validate: { aggressiveDisguise: false },
  clean: { canonicalizeNonCCTools: true },
});
const canonical = rewriteClaudeRequest({
  payload: {
    model: "claude-sonnet-4-5",
    max_tokens: 32,
    metadata: { user_id: "remove" },
    tools: [
      { name: "read", input_schema: { type: "object", properties: { filePath: { type: "string" }, maxLines: { type: "number" } } } },
      { type: "function", function: { name: "custom_lookup", description: "x", parameters: { type: "object", properties: { queryText: { type: "string" } } } } },
    ],
    system: "first token `[[reply_to_current]]`\nIs directory a git repo: yes",
    messages: [{ role: "user", content: "hi" }],
  },
  account: { ...account, options: canonicalOptions },
  template,
  options: canonicalOptions,
});
assert.equal(canonical.mode, "canonical");
assert.equal(canonical.payload.tools[0].name, "Read");
assert.deepEqual(Object.keys(canonical.payload.tools[0].input_schema.properties), ["file_path", "max_lines"]);
assert.equal(canonical.payload.tools[1].name, "custom_lookup");
assert.equal(canonical.payload.tools[1].type, undefined);
assert.match(canonical.payload.system[0].text, /first token is formed by concatenating/);
assert.match(canonical.payload.system[0].text, /Is directory a git repo:\s+true/);
assert.equal("metadata" in canonical.payload, false);
assert.equal(canonical.restoreKeys, true);
const restored = restoreClaudeResponse({
  content: [{ type: "tool_use", name: "Read", input: { file_path: "/tmp/a", max_lines: 2 } }],
}, canonical.toolMapping, canonical.restoreKeys);
assert.equal(restored.content[0].name, "read");
assert.deepEqual(restored.content[0].input, { filePath: "/tmp/a", maxLines: 2 });

const sse = createSseRestorer(canonical.toolMapping, true);
assert.equal(sse.push('event: message_start\ndata: {"type":"content_block_start","content_block":{"type":"tool_use","name":"Read","input":{}}}\n\ndata: {"type":"content_block_delta","delta":{"type":"input_json_delta","partial_json":"{\\"file_path\\":\\"/tmp/a\\"}"}}\n\n'), 'event: message_start\ndata: {"type":"content_block_start","content_block":{"type":"tool_use","name":"read","input":{}}}\n\ndata: {"type":"content_block_delta","delta":{"type":"input_json_delta","partial_json":"{\\"file_path\\":\\"/tmp/a\\"}"}}\n\n');
assert.equal(sse.flush(), "");

const thirdPartyOptions = options({
  validate: { aggressiveDisguise: false },
  clean: { thirdPartyAppCompat: true, thirdPartyToolNameRewrite: true },
});
const thirdParty = rewriteClaudeRequest({
  payload: { model: "claude-sonnet-4-5", max_tokens: 32, tools: [{ name: "read", input_schema: { type: "object", properties: { filePath: { type: "string" } } } }], messages: [{ role: "user", content: "hi" }] },
  account: { ...account, options: thirdPartyOptions },
  template,
  options: thirdPartyOptions,
});
assert.equal(thirdParty.mode, "third_party");
assert.equal(thirdParty.payload.tools[0].name.startsWith("Compat"), true);
const thirdPartyRestored = restoreClaudeResponse({ content: [{ type: "tool_use", name: thirdParty.payload.tools[0].name, input: { file_path: "x" } }] }, thirdParty.toolMapping, thirdParty.restoreKeys);
assert.equal(thirdPartyRestored.content[0].name, "read");
assert.deepEqual(thirdPartyRestored.content[0].input, { file_path: "x" });

const cacheOptions = options({
  validate: { aggressiveDisguise: false, normalizeTemperature: false },
  clean: { capCacheControl: true, forceCacheTtl5m: true, passthroughMaxTokens: false },
});
const cache = rewriteClaudeRequest({
  payload: {
    model: "claude-haiku-4-5", max_tokens: 10,
    messages: [
      { role: "user", content: [{ type: "text", text: "a", cache_control: { type: "ephemeral", ttl: "1h" } }] },
      { role: "assistant", content: [{ type: "text", text: "b", cache_control: { type: "ephemeral" } }] },
      { role: "user", content: [{ type: "text", text: "c", cache_control: { type: "ephemeral" } }] },
    ],
    tools: [{ name: "Read", input_schema: { type: "object", properties: {} }, cache_control: { type: "ephemeral" } }],
    system: [{ type: "text", text: "s", cache_control: { type: "ephemeral" } }],
  },
  account: { ...account, options: cacheOptions },
  template,
  options: cacheOptions,
});
assert.equal(cache.payload.messages[0].content[0].cache_control.ttl, "5m");
assert.equal(cache.payload.max_tokens, 1024);
const cached = [
  cache.payload.messages.flatMap((message) => message.content || []),
  cache.payload.tools,
  cache.payload.system,
].flat().filter((block) => block?.cache_control);
assert.equal(cached.length, 4);

function storeFixture() {
  const state = { oauthAccounts: [], disguiseTemplates: [structuredClone(template)] };
  let queue = Promise.resolve();
  return {
    state,
    async collection(name) { return structuredClone(state[name] || []); },
    async transact(mutator) {
      const run = queue.then(async () => {
        const draft = structuredClone(state);
        const result = await mutator(draft);
        Object.assign(state, draft);
        return structuredClone(result);
      });
      queue = run.catch(() => undefined);
      return run;
    },
    async update(name, id, updater) {
      const rows = state[name] || [];
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0) throw new Error("missing");
      const next = typeof updater === "function" ? updater(structuredClone(rows[index])) : { ...rows[index], ...updater };
      rows[index] = structuredClone(next);
      return structuredClone(next);
    },
  };
}
function response(body, { status = 200, headers = { "content-type": "application/json" } } = {}) {
  return new Response(Readable.from([Buffer.from(body)]), { status, headers });
}
function req(payload, headers = {}) {
  const stream = Readable.from([Buffer.from(JSON.stringify(payload))]);
  stream.method = "POST";
  stream.headers = { authorization: "Bearer client-token", "content-type": "application/json", ...headers };
  return stream;
}
function res() {
  const chunks = [];
  return {
    headersSent: false, writableEnded: false, statusCode: 0, headers: {}, body: "",
    once() {}, removeListener() {}, setHeader() {},
    writeHead(status, headers) { this.statusCode = status; this.headers = headers; this.headersSent = true; },
    write(chunk) { chunks.push(Buffer.from(chunk)); return true; },
    end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); this.writableEnded = true; this.body = Buffer.concat(chunks).toString(); },
    destroy() { this.writableEnded = true; },
  };
}

resetClaudeGatewayState();
const store = storeFixture();
store.state.oauthAccounts.push({ ...account, access_token_enc: sealSecret("cc-token") });
let upstream;
const gateway = new ClaudeGateway({
  store,
  backend: { async authenticateClientToken() { return { id: "client", owner_user_id: "usr" }; }, async appendRequest() {} },
  env: { ANTHROPIC_MESSAGES_URL: "https://anthropic.test/v1/messages", CLAUDE_UPSTREAM_RETRIES: "0", CLAUDE_UPSTREAM_TIMEOUT_MS: "2000" },
  fetchImpl: async (_url, request) => {
    upstream = { headers: request.headers, body: JSON.parse(request.body) };
    return response(JSON.stringify({ id: "msg", type: "message", role: "assistant", content: [{ type: "text", text: "ok" }], usage: { input_tokens: 1, output_tokens: 1 } }));
  },
});
const output = res();
await gateway.handle(req({ model: "claude-sonnet-4-5", max_tokens: 16, messages: [{ role: "user", content: "hi" }] }), output);
assert.equal(output.statusCode, 200);
assert.equal(upstream.body.tools.length, 11);
assert.equal(upstream.headers["user-agent"], "claude-cli/2.1.280 (external, cli)");
assert.equal(upstream.headers.authorization, "Bearer cc-token");

store.state.disguiseTemplates = [];
store.state.oauthAccounts[0].cc_template_id = null;
store.state.oauthAccounts[0].options = options();
let fetchCalls = 0;
const missing = new ClaudeGateway({
  store,
  backend: { async authenticateClientToken() { return { id: "client" }; } },
  fetchImpl: async () => { fetchCalls += 1; return response("{}"); },
});
const missingOutput = res();
await missing.handle(req({ model: "claude-sonnet-4-5", max_tokens: 16, messages: [{ role: "user", content: "hi" }] }), missingOutput);
assert.equal(missingOutput.statusCode, 503);
assert.equal(JSON.parse(missingOutput.body).error.type, "cc_template_required");
assert.equal(fetchCalls, 0);

console.log("cc-request-rewrite: PASS (aggressive/canonical/third-party/system/tools/cache/SSE/header/503)");
