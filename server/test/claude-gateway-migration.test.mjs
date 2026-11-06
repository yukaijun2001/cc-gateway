import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import * as current from '../dist/domain/claude-gateway.js';
import { sessionSlotsView, accountConsoleView } from '../dist/domain/console-data.js';
import { SESSION_HISTORY_LIMIT } from '../dist/domain/gateway-sessions.js';
import { suppliedCcTemplatePayload } from '../dist/domain/cc-template-payload.js';
import { sealSecret, openSecret } from '../dist/domain/integrations.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/claude-gateway-before-typescript.json', import.meta.url), 'utf8'))['claude-gateway'];
const location = new URL('../compat/backend/claude-gateway.mjs', import.meta.url);
const source = frozen.replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`);
const baseline = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const NOW = Date.parse('2026-10-29T12:00:00Z');
const model = 'claude-sonnet-4-5';
const requestBody = { model, max_tokens: 64, messages: [{ role: 'user', content: 'hello' }] };
const key = 'migration-test-key-not-a-secret';
function setup(t) { t.mock.timers.enable({ apis: ['Date'], now: NOW }); const before = process.env.OAUTH_TOKEN_ENCRYPTION_KEY; process.env.OAUTH_TOKEN_ENCRYPTION_KEY = key; t.after(() => { if (before === undefined) delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY; else process.env.OAUTH_TOKEN_ENCRYPTION_KEY = before; }); }
function memory(extra = {}) {
  return { state: { oauthAccounts: [], settings: [], modelPricing: [], billingFailures: [], groups: [{ id: 'g', cost_multiplier: .5 }], tlsProfiles: [], disguiseTemplates: [], outboundProxies: [], ...structuredClone(extra) },
    async collection(name) { return structuredClone(this.state[name] || []); }, async find(name, fn) { return (await this.collection(name)).filter(fn); }, async get(name, id) { return (await this.collection(name)).find(row => row.id === id) || null; },
    async update(name, id, fn) { const i = this.state[name].findIndex(row => row.id === id); if (i < 0) throw Error('missing row'); this.state[name][i] = structuredClone(await fn(structuredClone(this.state[name][i]))); return structuredClone(this.state[name][i]); },
    async insert(name, row) { (this.state[name] ||= []).push(structuredClone(row)); return structuredClone(row); },
    async transact(fn) { const draft = structuredClone(this.state); const result = await fn(draft); this.state = draft; return result; },
  };
}
function account(id = 'a', extra = {}) { return { id, provider: 'anthropic', auth_kind: 'oauth', inference_backend: 'native', status: 'active', enabled: true, access_token_enc: sealSecret('upstream-' + id), group_ids: ['g'], ...extra }; }
function sanitize(value, field = '') {
  if (Array.isArray(value)) return value.map(v => sanitize(v));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k, v]) => v !== undefined && k !== 'cleanup').map(([k, v]) => [k, sanitize(v, k)]));
  if (typeof value === 'string' && /^(?:access_token_enc|refresh_token_enc)$/.test(field)) return openSecret(value);
  if (typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(value)) return '<uuid>';
  return value;
}
async function withServer(handler, run) {
  const server = createServer((req, res) => Promise.resolve(handler(req, res)).catch(error => { res.writeHead(500); res.end(error.message); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { return await run(`http://127.0.0.1:${server.address().port}`); } finally { await new Promise(resolve => server.close(resolve)); }
}
function success() { return new Response(JSON.stringify({ id: 'message', type: 'message', role: 'assistant', content: [{ type: 'text', text: 'pong' }], usage: { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 40, cache_read_input_tokens: 50, cache_creation: { ephemeral_1h_input_tokens: 10 } } }), { headers: { 'content-type': 'application/json' } }); }
async function runHttp(implementation, scenario = {}) {
  implementation.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account()], ...scenario.state }); const logs = [], calls = [];
  const gateway = implementation.createClaudeGateway({ store, backend: { async authenticateClientToken(token) { return token === 'test-key' ? { id: 'client', owner_user_id: 'user', group_id: 'g', ...scenario.client } : null; }, async appendRequest(row) { logs.push(structuredClone(row)); } }, env: { CLAUDE_UPSTREAM_RETRIES: '0', CLAUDE_UPSTREAM_TIMEOUT_MS: '1000', ...scenario.env }, licenseAccess: scenario.licenseAccess,
    fetchImpl: async (url, options) => { calls.push({ url, headers: options.headers, body: JSON.parse(options.body), proxyUrl: options.proxyUrl, tlsProfile: options.tlsProfile, aborted: options.signal.aborted }); return scenario.response ? scenario.response(calls.length, options) : success(); },
    runtimeFetchImpl: async (url, options) => { calls.push({ url: String(url).replace(/^http:\/\/runtime/, '<runtime>'), headers: options.headers, body: JSON.parse(options.body) }); return scenario.runtimeResponse ? scenario.runtimeResponse(calls.length, options) : success(); },
  });
  if (scenario.configure) scenario.configure(gateway);
  const wire = await withServer((req, res) => scenario.models ? gateway.handleModels(req, res) : gateway.handle(req, res, { countTokens: Boolean(scenario.countTokens), clientIp: scenario.clientIp || '127.0.0.1' }), async base => {
    const response = await fetch(base + '/test', { method: scenario.method || (scenario.models ? 'GET' : 'POST'), headers: { 'content-type': 'application/json', 'x-api-key': scenario.token === undefined ? 'test-key' : scenario.token, ...scenario.headers }, ...(['GET', 'HEAD', 'OPTIONS'].includes(scenario.method || (scenario.models ? 'GET' : 'POST')) ? {} : { body: scenario.raw === undefined ? JSON.stringify(scenario.payload || requestBody) : scenario.raw }) });
    const text = await response.text(); let body; try { body = JSON.parse(text); } catch { body = text; }
    return { status: response.status, headers: Object.fromEntries([...response.headers].filter(([k]) => !['date', 'connection', 'keep-alive', 'transfer-encoding'].includes(k))), body };
  });
  return sanitize({ wire, calls, logs, state: store.state });
}
function withoutSessionTracking(value) {
  const copy = structuredClone(value);
  // The new lifecycle is covered by dedicated integration regressions below;
  // retain the frozen comparison for HTTP output, accounting, concurrency,
  // upstream errors and every unrelated persisted field.
  for (const row of copy.state?.oauthAccounts || []) {
    if (!row.gateway_sessions) continue;
    assert.ok(row.gateway_sessions.every(session => typeof session.slot_index === 'number' && Array.isArray(session.bound_clients)));
    delete row.gateway_sessions;
    delete row.session_history;
  }
  for (const call of copy.calls || []) if (call.headers) delete call.headers['x-claude-code-session-id'];
  return copy;
}
async function compareHttp(scenario) {
  const a = await runHttp(baseline, scenario), b = await runHttp(current, scenario);
  for (const [i, row] of b.logs.entries()) if (row.error_message && !a.logs[i]?.error_message) {
    // Generic catch failures now retain the same cause already stored on the
    // account. Compare the rest of the historical request/response contract.
    assert.equal(row.error_message, b.state.oauthAccounts.find(account => account.id === row.account_id)?.error_message);
    a.logs[i].error_message = row.error_message;
  }
  assert.deepEqual(withoutSessionTracking(b), withoutSessionTracking(a)); return b;
}

test('Claude gateway migration preserves actual HTTP methods, auth, licenses, models and body validation', async t => {
  setup(t);
  for (const scenario of [
    { method: 'OPTIONS' }, { method: 'GET' }, { token: '' }, { raw: '{bad' }, { raw: 'null' }, { raw: '[]' },
    { payload: { ...requestBody, model: 'other' } }, { payload: { ...requestBody, model: 'claude-unknown' } }, { payload: { ...requestBody, messages: [] } }, { payload: { ...requestBody, max_tokens: 0 } }, { payload: { ...requestBody, stream: 'true' } },
    { countTokens: true }, { countTokens: true, payload: { model, messages: requestBody.messages } },
    { licenseAccess: async () => ({ allowed: false, reason: 'expired' }) }, { licenseAccess: async () => { throw Error('offline'); } }, { licenseAccess: async () => ({ allowed: true, limit_exceeded: true }) },
    { models: true }, { models: true, method: 'HEAD' }, { models: true, method: 'OPTIONS' }, { models: true, method: 'POST' }, { models: true, token: '' }, { models: true, licenseAccess: async () => ({ allowed: false }) },
  ]) await compareHttp(scenario);
});

test('Claude gateway migration preserves pool eligibility, transactional leases, limits and legacy fallback', async t => {
  setup(t);
  for (const transactional of [true, false]) {
    const results = [];
    for (const implementation of [baseline, current]) {
      implementation.resetClaudeGatewayState();
      const store = memory({ oauthAccounts: [account('b', { max_concurrency: 1, gateway_leases: [{ id: 'expired', expires_at: NOW - 1 }] }), account('a', { max_concurrency: 1 }), account('off', { enabled: false }), account('other', { group_ids: ['other'] }), account('wrong', { provider: 'other' }), account('secretless', { access_token_enc: null }), account('gone', { deleted_at: 'yesterday' })] });
      if (!transactional) delete store.transact;
      const gateway = implementation.createClaudeGateway({ store, env: { CLAUDE_UPSTREAM_TIMEOUT_MS: '120000', CLAUDE_UPSTREAM_RETRIES: '0' } });
      const eligible = await gateway.accounts(), first = await gateway.selectAccount({ group_id: 'g' }), second = await gateway.selectAccount({ group_id: 'g' }), busy = await gateway.selectAccount({ group_id: 'g' });
      await gateway.releaseAccount(first.account, first.leaseId); const again = await gateway.selectAccount({ group_id: 'g' }, second.account.id);
      await gateway.releaseAccount(second.account, second.leaseId); await gateway.releaseAccount(again.account, again.leaseId);
      const comparable = value => JSON.parse(JSON.stringify(sanitize(value), (key, item) => ['derived_session_id', 'created_at', 'last_used_at', 'reuse_count', 'sessionId'].includes(key) ? undefined : item));
      results.push(comparable({ eligible, first, second, busy, again, state: store.state }));
    }
    assert.deepEqual(results[1], results[0]); assert.equal(results[1].busy.reason, 'all_accounts_busy');
  }
  const empty = await compareHttp({ state: { oauthAccounts: [] } }); assert.equal(empty.wire.status, 503);
});

test('Claude gateway migration preserves actual HTTP usage settlement, group multiplier, logs and gate order', async t => {
  setup(t);
  const regular = await compareHttp({}); assert.equal(regular.wire.status, 200); assert.equal(regular.logs[0].billing_multiplier, .5); assert.ok(regular.logs[0].spend_usd > 0); assert.equal(regular.logs[0].cache_read_input_tokens, 50); assert.equal(regular.state.oauthAccounts[0].active_concurrency, 0);
  for (const scenario of [
    { client: { ip_allowlist_mode: 'enforce', allowed_ips: ['10.0.0.0/8'] } }, { client: { ip_allowlist_mode: 'monitor', allowed_ips: ['10.0.0.0/8'] } }, { client: { ip_allowlist_mode: 'enforce', allowed_ips: ['127.0.0.1'] } },
    { state: { settings: [{ key: 'request_log_categories', value: { record_message_requests: false } }] } },
    { configure: gateway => { gateway.inboundModeration = async () => ({ blocked: true, status: 403, code: 'content_moderation_blocked', error: 'blocked' }); } },
    { state: { settings: [{ key: 'inbound_moderation_config', value: { enabled: true } }, { key: 'request_log_categories', value: { record_moderation_requests: false } }] } },
    { countTokens: true, payload: { model, messages: requestBody.messages }, response: () => new Response('{"input_tokens":44}') },
    { response: () => new Response('upstream-text') }, { configure: gateway => { gateway.store.find = async () => { throw Error('billing unavailable'); }; } },
  ]) await compareHttp(scenario);
});

test('Claude gateway migration preserves failover, transport classification, templates and Docker inference envelope', async t => {
  setup(t);
  for (const status of [401, 429]) {
    const result = await compareHttp({ state: { oauthAccounts: [account('a'), account('b')] }, env: { CLAUDE_UPSTREAM_RETRIES: '1' }, response: i => i === 1 ? new Response('{"type":"error","error":{"message":"retry"}}', { status }) : success() });
    assert.equal(result.calls.length, 2); assert.equal(result.wire.status, 200); assert.ok(result.state.oauthAccounts.every(a => a.active_concurrency === 0));
  }
  for (const scenario of [
    { response: () => new Response('{"type":"error","error":{"message":"upstream"}}', { status: 400 }) }, { response: () => new Response('bad gateway', { status: 502 }) }, { response: () => { throw Error('network'); } },
    { state: { oauthAccounts: [account('a', { outbound_proxy_mode: 'manual' })] } }, { state: { oauthAccounts: [account('a', { outbound_proxy_id: 'missing' })] } },
    { env: { CLAUDE_UPSTREAM_TRANSPORT: 'utls' } },
    { state: { oauthAccounts: [account('a', { options: {} })] } },
    { state: { oauthAccounts: [account('a', { options: { canonicalCcMessages: false } })] } },
    { state: { oauthAccounts: [account('a', { inference_backend: 'docker' })] } },
    { state: { oauthAccounts: [account('a', { inference_backend: 'docker' })] }, env: { ACCOUNT_RUNTIME_CONTROLLER_URL: 'http://runtime', ACCOUNT_RUNTIME_CONTROL_TOKEN: 'x'.repeat(32) } },
    { state: { oauthAccounts: [account('a', { cc_template_id: 'template', options: {} })], disguiseTemplates: [{ id: 'template', tls_profile_id: 'tls', tools: [], system_blocks: [], config: { headers: { 'User-Agent': 'client', 'x-claude-code-session-id': 'fixed' } } }], tlsProfiles: [{ id: 'tls', cipher_suites: [4865] }] }, env: { CLAUDE_UPSTREAM_TRANSPORT: 'utls' } },
    { state: { oauthAccounts: [account('a', { outbound_proxy_id: 'proxy' })], outboundProxies: [{ id: 'proxy', status: 'active', protocol: 'http', host: '127.0.0.1', port: 1234 }] }, env: { CLAUDE_UPSTREAM_TRANSPORT: 'fetch' } },
  ]) await compareHttp(scenario);
});

test('Claude gateway migration preserves streaming usage merging, TTFT, error semantics and billing exclusion', async t => {
  setup(t);
  const start = 'event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":100,"cache_creation_input_tokens":40,"cache_read_input_tokens":50,"cache_creation":{"ephemeral_1h_input_tokens":10}}}}\n\n';
  const generated = 'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"pong"}}\n\n';
  const end = 'data: {"type":"message_delta","usage":{"output_tokens":20}}\n\n';
  for (const errorType of [null, 'rate_limit_error', 'overloaded_error', 'unrecognized_error']) for (const split of [1, 37]) {
    const text = start + generated + end + (errorType ? `event: error\ndata: {"type":"error","error":{"type":"${errorType}"}}\n\n` : 'data: [DONE]\n\n');
    const result = await compareHttp({ payload: { ...requestBody, stream: true }, response: () => new Response(new ReadableStream({ start(controller) { const bytes = Buffer.from(text); for (let i = 0; i < bytes.length; i += split) controller.enqueue(bytes.subarray(i, i + split)); controller.close(); } }), { headers: { 'content-type': 'text/event-stream' } }) });
    assert.equal(result.wire.status, 200); assert.equal(result.wire.body, text); assert.equal(result.logs[0].status, errorType ? 'error' : 'success');
    if (errorType) { assert.equal(result.logs[0].spend_usd, undefined); assert.equal(result.logs[0].first_token_ms, null); }
    else { assert.equal(result.logs[0].input_tokens, 100); assert.equal(result.logs[0].output_tokens, 20); assert.equal(result.logs[0].cache_read_input_tokens, 50); assert.equal(result.logs[0].first_token_ms, 0); }
  }
});

test('Claude gateway migration preserves token refresh and error responses against a loopback OAuth endpoint', async t => {
  setup(t);
  await withServer(async (req, res) => { let raw = ''; for await (const part of req) raw += part; const body = JSON.parse(raw); res.writeHead(body.refresh_token === 'bad' ? 429 : 200, { 'content-type': 'application/json' }); res.end(body.refresh_token === 'bad' ? '{"error":"rate_limit"}' : JSON.stringify({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 3600 })); }, async base => {
    for (const refresh of [null, 'refresh', 'bad']) {
      const results = [];
      for (const implementation of [baseline, current]) {
        const row = account('a', { token_expires_at: new Date(NOW - 1000).toISOString(), refresh_token_enc: refresh ? sealSecret(refresh) : null });
        const store = memory({ oauthAccounts: [row] }); const gateway = implementation.createClaudeGateway({ store, env: { OAUTH_TOKEN_URL: base + '/token', OAUTH_HTTP_TRANSPORT: 'fetch' } });
        const token = await gateway.tokenFor(row); results.push(sanitize({ token, row, state: store.state }));
      }
      assert.deepEqual(results[1], results[0]); assert.equal(results[1].token, refresh === 'refresh' ? 'new-access' : null);
    }
  });
});


test('Claude gateway migration preserves body limits, SSE backpressure, disconnect and partial-stream failures', async t => {
  setup(t);
  const regular = 'data: {"type":"content_block_delta","delta":{"text":"pong"}}\n\ndata: {"type":"message_delta","usage":{"input_tokens":3,"output_tokens":2}}\n\n';
  async function exercise(implementation, mode) {
    implementation.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account()] }), logs = [], events = [];
    const gateway = implementation.createClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: 'client', owner_user_id: 'user', group_id: 'g' }; }, async appendRequest(row) { logs.push(row); } }, env: { CLAUDE_UPSTREAM_RETRIES: '0' }, fetchImpl: async () => {
      if (mode === 'partial-failure') {
        let pulls = 0;
        return new Response(new ReadableStream({ pull(controller) { if (pulls++ === 0) controller.enqueue(Buffer.from('data: {"type":"content_block_delta","delta":{"text":"partial"}}\n\n')); else controller.error(Error('broken stream')); } }), { headers: { 'content-type': 'text/event-stream' } });
      }
      return new Response(regular, { headers: { 'content-type': 'text/event-stream' } });
    } });
    const large = Buffer.alloc(2 * 1024 * 1024 + 1, 32);
    const req = Readable.from([mode === 'actual-large' ? large : Buffer.from(JSON.stringify({ ...requestBody, stream: true }))]);
    req.method = 'POST'; req.headers = { 'x-api-key': 'key', ...(mode === 'declared-large' ? { 'content-length': String(large.length) } : {}) };
    const res = new EventEmitter(); res.headersSent = false; res.writableEnded = false; let writes = 0;
    res.writeHead = (status, headers) => { res.headersSent = true; events.push({ kind: 'head', status, headers }); };
    res.write = chunk => {
      events.push({ kind: 'write', value: chunk.toString() }); writes++;
      if (writes === 1 && ['drain', 'disconnect'].includes(mode)) { queueMicrotask(() => res.emit(mode === 'drain' ? 'drain' : 'close')); return false; }
      return true;
    };
    res.end = body => { res.writableEnded = true; events.push({ kind: 'end', value: body?.toString() }); };
    res.destroy = error => { events.push({ kind: 'destroy', message: error?.message }); };
    await gateway.handle(req, res);
    return sanitize({ state: store.state, logs, events, listeners: { close: res.listenerCount('close'), drain: res.listenerCount('drain') } });
  }
  for (const mode of ['declared-large', 'actual-large', 'drain', 'disconnect', 'partial-failure']) {
    const a = await exercise(baseline, mode), b = await exercise(current, mode);
    // Listener cleanup and structured partial-stream errors intentionally
    // replace the old leaked listener and abruptly destroyed response.
    a.listeners.close = 0;
    if (!['disconnect', 'partial-failure'].includes(mode)) assert.deepEqual(withoutSessionTracking(b), withoutSessionTracking(a), mode);
    assert.equal(b.listeners.close, 0);
    assert.equal(b.listeners.drain, 0);
    if (mode.includes('large')) { assert.equal(b.events[0].status, 413); assert.equal(b.logs.length, 0); }
    else { assert.equal(b.state.oauthAccounts[0].active_concurrency, 0); assert.equal(b.logs[0].status, mode === 'drain' ? 'success' : mode === 'disconnect' ? 'cancelled' : 'error'); }
    if (mode === 'disconnect') {
      assert.equal(b.state.oauthAccounts[0].usage, undefined);
      assert.equal(b.state.oauthAccounts[0].error_message ?? null, null);
      assert.equal(b.logs[0].status, 'cancelled');
      assert.equal(b.logs[0].error_message, 'client_cancelled');
      assert.equal(a.state.oauthAccounts[0].usage.last_error, 'client_disconnected');
    }
    if (mode === 'partial-failure') {
      assert.match(b.events.at(-1).value, /event: error/);
      assert.equal(b.logs[0].error_message, 'broken stream');
      assert.equal(b.logs[0].spend_usd, undefined);
    }
  }
});

test('an unattributed upstream abort remains distinct from a cancelled client and successful recovery', async t => {
  setup(t);
  async function exercise(mode) {
    current.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account('a', { error_code: 'upstream_error', error_message: 'aborted', usage: { last_error: 'aborted', requests: 1 } })] });
    const logs = [];
    const gateway = current.createClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: 'client', owner_user_id: 'user', group_id: 'g' }; }, async appendRequest(row) { logs.push(row); } }, env: { CLAUDE_UPSTREAM_RETRIES: '0', CLAUDE_UPSTREAM_TIMEOUT_MS: '1000' }, fetchImpl: async (_url, options) => {
      if (mode === 'timeout') throw Object.assign(Error('The operation was aborted'), { name: 'AbortError' });
      if (mode === 'abort') { options.signal.dispatchEvent(new Event('abort')); throw new DOMException('aborted', 'AbortError'); }
      return success();
    } });
    const req = Readable.from([Buffer.from(JSON.stringify(requestBody))]);
    req.method = 'POST'; req.headers = { 'x-api-key': 'key' };
    if (mode === 'abort') req.aborted = true;
    const res = new EventEmitter(); res.headersSent = false; res.writableEnded = false;
    res.writeHead = () => { res.headersSent = true; }; res.end = () => { res.writableEnded = true; }; res.destroy = () => {};
    await gateway.handle(req, res);
    return { account: store.state.oauthAccounts[0], log: logs[0] };
  }
  const timeout = await exercise('timeout');
  assert.equal(timeout.account.usage.last_error, 'upstream_aborted');
  assert.equal(timeout.account.error_message, 'upstream_aborted');
  assert.equal(timeout.log.status, 'error');
  assert.equal(timeout.log.status_code, 502);
  const abort = await exercise('abort');
  assert.equal(abort.account.usage.last_error, 'aborted');
  assert.equal(abort.account.usage.requests, 1);
  assert.equal(abort.log.status, 'cancelled');
  assert.equal(abort.log.status_code, 499);
  const successResult = await exercise('success');
  assert.equal(successResult.account.usage.last_error, null);
  assert.equal(successResult.account.error_message, null);
  assert.equal(successResult.log.status, 'success');
});

function timedStream(signal, { interval = 20, finish = null } = {}) {
  let timer, end;
  return new Response(new ReadableStream({
    start(controller) {
      const stop = () => { clearInterval(timer); clearTimeout(end); signal.removeEventListener('abort', abort); };
      const abort = () => { stop(); controller.error(new DOMException('aborted', 'AbortError')); };
      controller.enqueue(Buffer.from('event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":3}}}\n\n'));
      if (interval) timer = setInterval(() => controller.enqueue(Buffer.from('event: ping\ndata: {"type":"ping"}\n\n')), interval);
      if (finish !== null) end = setTimeout(() => { stop(); controller.enqueue(Buffer.from('event: message_stop\ndata: {"type":"message_stop"}\n\n')); controller.close(); }, finish);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    },
    cancel() { clearInterval(timer); clearTimeout(end); },
  }), { headers: { 'content-type': 'text/event-stream' } });
}

test('inference defaults allow ten minutes total, independently of header and idle waits', () => {
  const gateway = current.createClaudeGateway({ store: memory(), env: {} });
  assert.equal(gateway.requestTimeoutMs, 600000);
});

test('active streams survive the header wait; a stalled body records a precise idle timeout and SSE error', async t => {
  setup(t);
  const env = { CLAUDE_UPSTREAM_TIMEOUT_MS: '500', CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS: '80', CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS: '100' };
  const good = await runHttp(current, { env, payload: { ...requestBody, stream: true }, response: (_i, options) => timedStream(options.signal, { finish: 230 }) });
  assert.match(good.wire.body, /message_stop/);
  assert.equal(good.logs[0].status, 'success');
  assert.equal(good.state.oauthAccounts[0].usage.last_error, null);
  const stalled = await runHttp(current, { env, payload: { ...requestBody, stream: true }, response: (_i, options) => timedStream(options.signal, { interval: 0 }) });
  assert.match(stalled.wire.body, /event: error/);
  assert.match(stalled.wire.body, /upstream_idle_timeout/);
  assert.equal(stalled.logs[0].status_code, 504);
  assert.equal(stalled.logs[0].error_message, 'upstream_idle_timeout');
  assert.equal(stalled.state.oauthAccounts[0].usage.last_error, 'upstream_idle_timeout');
  assert.equal(stalled.state.oauthAccounts[0].active_concurrency, 0);
  assert.equal(stalled.logs[0].spend_usd, undefined);
});

test('missing response headers and a long active stream have distinct bounded deadlines', async t => {
  setup(t);
  const env = { CLAUDE_UPSTREAM_TIMEOUT_MS: '300', CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS: '80', CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS: '150' };
  const head = await runHttp(current, { env, response: (_i, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true })) });
  assert.equal(head.wire.status, 504);
  assert.equal(head.logs[0].error_message, 'upstream_header_timeout');
  const total = await runHttp(current, { env, payload: { ...requestBody, stream: true }, response: (_i, { signal }) => timedStream(signal) });
  assert.match(total.wire.body, /upstream_total_timeout/);
  assert.equal(total.logs[0].status_code, 504);
  assert.equal(total.logs[0].error_message, 'upstream_total_timeout');
  assert.equal(total.state.oauthAccounts[0].active_concurrency, 0);
});

test('response-close cancellation outside backpressure does not become an account failure or retry', async t => {
  setup(t);
  for (const duringHeaders of [false, true]) {
    current.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account()] }), logs = [];
    let calls = 0;
    const req = Readable.from([Buffer.from(JSON.stringify({ ...requestBody, stream: true }))]);
    req.method = 'POST'; req.headers = { 'x-api-key': 'fixture' };
    const res = new EventEmitter(); res.headersSent = false; res.writableEnded = false;
    res.writeHead = () => { res.headersSent = true; };
    res.write = () => { queueMicrotask(() => res.emit('close')); return true; };
    res.end = () => { res.writableEnded = true; }; res.destroy = () => {};
    const gateway = current.createClaudeGateway({ store, backend: { async authenticateClientToken() { return { id: 'c', group_id: 'g' }; }, async appendRequest(row) { logs.push(row); } }, env: { CLAUDE_UPSTREAM_TIMEOUT_MS: '500', CLAUDE_UPSTREAM_RETRIES: '2' }, fetchImpl: async (_url, { signal }) => {
      calls++;
      if (!duringHeaders) return timedStream(signal);
      queueMicrotask(() => res.emit('close'));
      return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true }));
    } });
    await gateway.handle(req, res);
    assert.equal(calls, 1);
    assert.equal(logs[0].status, 'cancelled');
    assert.equal(logs[0].status_code, 499);
    assert.equal(logs[0].error_message, 'client_cancelled');
    assert.equal(store.state.oauthAccounts[0].error_message ?? null, null);
    assert.equal(store.state.oauthAccounts[0].usage, undefined);
    assert.equal(store.state.oauthAccounts[0].active_concurrency, 0);
    assert.equal(res.listenerCount('close'), 0);
    assert.equal(req.listenerCount('aborted'), 0);
  }
});

test('the total deadline includes retry backoff and releases its account lease', async t => {
  setup(t);
  const result = await runHttp(current, { env: { CLAUDE_UPSTREAM_TIMEOUT_MS: '80', CLAUDE_UPSTREAM_RETRIES: '2' }, response: () => new Response('retry', { status: 503 }) });
  assert.equal(result.calls.length, 1);
  assert.equal(result.wire.status, 504);
  assert.equal(result.logs[0].error_message, 'upstream_total_timeout');
  assert.equal(result.state.oauthAccounts[0].active_concurrency, 0);
});

test('downstream backpressure does not consume the idle budget and remains bounded by the total budget', async t => {
  setup(t);
  for (const slowClient of [true, false]) {
    current.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account()] }), logs = [];
    const gateway = current.createClaudeGateway({ store, backend: { async authenticateClientToken() { return { id:'c',group_id:'g' }; }, async appendRequest(row) { logs.push(row); } }, env: { CLAUDE_UPSTREAM_TIMEOUT_MS:slowClient ? '500':'140',CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS:'70',CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS:'80',CLAUDE_UPSTREAM_RETRIES:'0' }, fetchImpl: async (_url,{signal}) => timedStream(signal,{finish:230}) });
    const req = Readable.from([Buffer.from(JSON.stringify({...requestBody,stream:true}))]); req.method='POST';req.headers={'x-api-key':'fixture'};
    const res = new EventEmitter();res.headersSent=false;res.writableEnded=false;let writes=0,drain;
    res.writeHead=()=>{res.headersSent=true;};res.end=()=>{res.writableEnded=true;};res.destroy=()=>{};
    res.write=()=>{if(writes++>0)return true;if(slowClient)drain=setTimeout(()=>res.emit('drain'),160);return false;};
    await gateway.handle(req,res);clearTimeout(drain);
    assert.equal(logs[0].status,slowClient?'success':'error');
    assert.equal(logs[0].error_message,slowClient?undefined:'upstream_total_timeout');
    assert.equal(store.state.oauthAccounts[0].active_concurrency,0);
    assert.equal(res.listenerCount('drain'),0);assert.equal(res.listenerCount('close'),0);
  }
});

test('a timeout reported inside a Docker worker SSE stream keeps its timeout cause', async t => {
  setup(t);
  const result = await runHttp(current, { payload: { ...requestBody, stream: true }, response: () => new Response('event: error\ndata: {"type":"error","error":{"type":"api_error","code":"upstream_idle_timeout","message":"upstream_idle_timeout"}}\n\n', { headers: { 'content-type': 'text/event-stream' } }) });
  assert.equal(result.logs[0].status_code, 504);
  assert.equal(result.logs[0].error_message, 'upstream_idle_timeout');
  assert.equal(result.state.oauthAccounts[0].usage.last_error, 'upstream_idle_timeout');
  assert.equal(result.logs[0].spend_usd, undefined);
});

test('active session slots keep a displayable session id from caller metadata or a fresh gateway id', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account()] });
  const calls = [];
  const gateway = current.createClaudeGateway({
    store,
    backend: { async authenticateClientToken() { return { id: 'client', owner_user_id: 'user', group_id: 'g' }; } },
    env: { CLAUDE_UPSTREAM_RETRIES: '0', CLAUDE_UPSTREAM_TIMEOUT_MS: '1000' },
    fetchImpl: async (_url, options) => {
      calls.push(JSON.parse(options.body));
      const lease = structuredClone(store.state.oauthAccounts[0].gateway_leases?.[0]);
      calls[0].activeLease = lease;
      assert.equal(typeof lease?.derived_session_id, 'string');
      assert.equal(lease.derived_session_id.length > 0, true);
      assert.equal(typeof lease.created_at, 'string');
      assert.equal(lease.last_used_at, lease.created_at);
      assert.equal(lease.reuse_count, 0);
      return success();
    },
  });
  const payload = { ...requestBody, metadata: { user_id: JSON.stringify({ session_id: 'caller-session-1' }) } };
  const req = Readable.from([Buffer.from(JSON.stringify(payload))]);
  req.method = 'POST'; req.headers = { 'x-api-key': 'key' };
  const res = new EventEmitter(); res.headersSent = false; res.writableEnded = false;
  res.writeHead = () => { res.headersSent = true; }; res.end = () => { res.writableEnded = true; }; res.destroy = () => {};
  await gateway.handle(req, res);
  assert.match(calls[0].activeLease.derived_session_id, /^[\da-f-]{36}$/);
  assert.equal(JSON.parse(calls[0].metadata.user_id).session_id, calls[0].activeLease.derived_session_id);
});

test('session slots persist real client bindings, idle history and same-session reuse after HTTP completion', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_sessions: 2, session_ttl_seconds: 60 })] });
  const snapshots = [];
  const gateway = current.createClaudeGateway({
    store,
    backend: { async authenticateClientToken() { return { id: 'client', name: 'wutong', group_id: 'g' }; } },
    env: { CLAUDE_UPSTREAM_RETRIES: '0' },
    fetchImpl: async () => {
      snapshots.push(sessionSlotsView(await store.get('oauthAccounts', 'a')));
      return success();
    },
  });
  await withServer((req, res) => gateway.handle(req, res), async base => {
    for (let index = 0; index < 2; index++) {
      const response = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': 'test-key' },
        body: JSON.stringify({ ...requestBody, metadata: { session_id: 'caller-session' } }) });
      assert.equal(response.status, 200);
      await response.text();
    }
  });
  assert.deepEqual(snapshots[0].slots[0].bound_clients, ['wutong']);
  assert.equal(snapshots[0].slots[0].status, 'active');
  assert.equal(snapshots[0].history[0].action, 'bound');
  assert.equal(snapshots[0].history[0].client_name, 'wutong');
  assert.equal(snapshots[1].slots[0].derived_session_id, snapshots[0].slots[0].derived_session_id);
  assert.equal(snapshots[1].slots[0].reuse_count, 1);
  const saved = await store.get('oauthAccounts', 'a');
  const idle = sessionSlotsView(saved);
  assert.equal(idle.slots.length, 1);
  assert.equal(idle.slots[0].status, 'idle');
  assert.equal(idle.slots[0].slot_index, 1);
  assert.equal(idle.slots[0].reuse_count, 1);
  assert.deepEqual(idle.slots[0].bound_clients, ['wutong']);
  assert.deepEqual(idle.history.map(event => event.action), ['idle', 'reused', 'idle', 'bound']);
  assert.ok(idle.history.every(event => event.slot_index === 1));
  assert.equal(saved.active_concurrency, 0);
  assert.deepEqual(saved.gateway_leases, []);
  const stats = accountConsoleView(saved).stats;
  assert.equal(stats.concurrent, 0);
  assert.equal(stats.active_sessions, 1);
  assert.equal(stats.session_slots.used, 1);
  assert.equal(JSON.stringify(idle).includes('test-key'), false);
});

test('session slots isolate identical caller IDs by API client, prefer sticky accounts and persist across gateway instances', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_concurrency: 3, max_sessions: 3 }), account('b')] });
  const gateway = current.createClaudeGateway({ store });
  const client = { id: 'c1', name: 'wutong', group_id: 'g', token: 'never-store-this-key' };
  const first = await gateway.selectAccount(client, null, 'same-id');
  await gateway.releaseAccount(first.account, first.leaseId);
  const restarted = current.createClaudeGateway({ store });
  const next = await restarted.selectAccount(client, null, 'same-id');
  assert.equal(next.account.id, first.account.id);
  assert.equal(next.sessionId, first.sessionId);
  assert.equal(sessionSlotsView(next.account).slots[0].reuse_count, 1);
  const other = await restarted.selectAccount({ ...client, id: 'c2' }, 'b', 'same-id');
  assert.notEqual(other.sessionId, first.sessionId);
  const slots = sessionSlotsView(other.account).slots;
  assert.equal(slots.length, 2);
  assert.equal(new Set(slots.map(slot => slot.derived_session_id)).size, 2);
  await restarted.releaseAccount(next.account, next.leaseId);
  await restarted.releaseAccount(other.account, other.leaseId);
  assert.equal(JSON.stringify(store.state).includes(client.token), false);
});

test('overlapping requests in one session keep one stable slot and release only their own concurrency lease', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_concurrency: 2, max_sessions: 1 })] });
  const gateway = current.createClaudeGateway({ store });
  const client = { id: 'client', group_id: 'g' };
  const first = await gateway.selectAccount(client, null, 's1');
  const second = await gateway.selectAccount(client, null, 's1');
  assert.equal(first.sessionId, second.sessionId);
  assert.equal(sessionSlotsView(second.account).slots.length, 1);
  assert.equal(second.account.active_concurrency, 2);
  assert.equal((await gateway.selectAccount(client, null, 's1')).reason, 'all_accounts_busy');
  await gateway.releaseAccount(first.account, first.leaseId);
  let saved = await store.get('oauthAccounts', 'a');
  assert.equal(saved.active_concurrency, 1);
  assert.equal(sessionSlotsView(saved).slots[0].status, 'active');
  assert.equal(saved.session_history.some(event => event.action === 'idle'), false);
  assert.equal((await gateway.selectAccount(client, null, 'different-session')).reason, 'all_accounts_busy');
  await gateway.releaseAccount(second.account, second.leaseId);
  saved = await store.get('oauthAccounts', 'a');
  assert.equal(saved.active_concurrency, 0);
  assert.equal(sessionSlotsView(saved).slots[0].status, 'idle');
  const history = structuredClone(saved.session_history);
  await gateway.releaseAccount(second.account, second.leaseId);
  assert.deepEqual((await store.get('oauthAccounts', 'a')).session_history, history);
});

test('full session pools evict only the least-recently-used idle slot, recording real old/new clients and duration', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_concurrency: 3, max_sessions: 2 })] });
  const gateway = current.createClaudeGateway({ store });
  const first = await gateway.selectAccount({ id: 'c1', name: 'old', group_id: 'g' }, null, 's1');
  const second = await gateway.selectAccount({ id: 'c2', name: 'busy', group_id: 'g' }, null, 's2');
  await gateway.releaseAccount(first.account, first.leaseId);
  t.mock.timers.tick(5000);
  const replacement = await gateway.selectAccount({ id: 'c3', name: 'new', group_id: 'g' }, null, 's3');
  const view = sessionSlotsView(replacement.account);
  assert.deepEqual(view.slots.map(slot => slot.slot_index), [1, 2]);
  assert.equal(view.slots[0].derived_session_id, replacement.sessionId);
  assert.equal(view.slots[1].derived_session_id, second.sessionId);
  const eviction = view.history.find(event => event.action === 'evicted');
  assert.equal(eviction.client_name, 'new'); assert.equal(eviction.evicted_client, 'old');
  assert.equal(eviction.idle_duration_ms, 5000);
  assert.equal(view.history[0].action, 'bound');
  await gateway.releaseAccount(second.account, second.leaseId);
  await gateway.releaseAccount(replacement.account, replacement.leaseId);
});

test('session idle TTL does not expire active work; expiry recovers capacity without inventing historical bindings', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_concurrency: 2, policy: { max_sessions: 1, session_ttl_seconds: 1 } })] });
  const gateway = current.createClaudeGateway({ store, env: { CLAUDE_UPSTREAM_TIMEOUT_MS: '60000' } });
  const client = { id: 'c1', group_id: 'g' };
  const first = await gateway.selectAccount(client, null, 's1');
  t.mock.timers.tick(1500);
  assert.equal(sessionSlotsView(await store.get('oauthAccounts', 'a')).slots[0].status, 'active');
  await gateway.releaseAccount(first.account, first.leaseId);
  t.mock.timers.tick(1001);
  assert.deepEqual(sessionSlotsView(await store.get('oauthAccounts', 'a')).slots, []);
  const rebound = await gateway.selectAccount(client, null, 's1');
  assert.equal(rebound.sessionId, first.sessionId);
  assert.equal(sessionSlotsView(rebound.account).slots[0].reuse_count, 0);
  assert.equal(rebound.account.session_history.filter(event => event.action === 'expired').length, 1);
  await gateway.releaseAccount(rebound.account, rebound.leaseId);
  const abandoned = await gateway.selectAccount(client, null, 'abandoned');
  t.mock.timers.tick(90001);
  const recovered = await gateway.selectAccount(client, null, 'after-crash');
  assert.equal(recovered.account.active_concurrency, 1);
  assert.equal(recovered.account.gateway_leases.some(lease => lease.id === abandoned.leaseId), false);
  await gateway.releaseAccount(recovered.account, recovered.leaseId);
});

test('legacy active leases keep stable indices without fabricated clients; history is bounded', async t => {
  setup(t);
  current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_concurrency: 3, max_sessions: 2,
    gateway_leases: [{ id: 'legacy', derived_session_id: 'legacy-real-id', created_at: new Date(NOW).toISOString(), expires_at: NOW + 30000 }] })] });
  const gateway = current.createClaudeGateway({ store });
  const currentRequest = await gateway.selectAccount({ id: 'c1', group_id: 'g' }, null, 's1');
  const view = sessionSlotsView(currentRequest.account);
  assert.equal(view.slots[0].derived_session_id, 'legacy-real-id');
  assert.deepEqual(view.slots[0].bound_clients, []);
  assert.equal(view.history.some(event => event.slot_index === 1), false);
  assert.match(view.slots[1].bound_clients[0], /^auto:[a-f0-9]{16}$/);
  await gateway.releaseAccount(currentRequest.account, currentRequest.leaseId);
  await gateway.releaseAccount(currentRequest.account, 'legacy');
  for (let index = 0; index < SESSION_HISTORY_LIMIT; index++) {
    const acquired = await gateway.selectAccount({ id: 'c1', group_id: 'g' }, null, 's1');
    await gateway.releaseAccount(acquired.account, acquired.leaseId);
  }
  const saved = await store.get('oauthAccounts', 'a');
  assert.equal(saved.session_history.length, SESSION_HISTORY_LIMIT);
  assert.equal(sessionSlotsView(saved).slots[1].reuse_count, SESSION_HISTORY_LIMIT);
  assert.equal(accountConsoleView({ ...saved, stats: { concurrent: 99, active_sessions: 99 } }).stats.concurrent, 0);
});

test('legacy non-transactional stores also record bindings and releases, while max_sessions zero stays shared', async t => {
  setup(t);
  for (const maximum of [0, 2]) {
    current.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account('a', { max_sessions: maximum })] });
    delete store.transact;
    const gateway = current.createClaudeGateway({ store });
    const first = await gateway.selectAccount({ id: 'c1', name: 'caller', group_id: 'g' }, null, 's1');
    assert.equal(sessionSlotsView(first.account).slots[0].bound_clients[0], 'caller');
    await gateway.releaseAccount(first.account, first.leaseId);
    const saved = await store.get('oauthAccounts', 'a');
    assert.equal(saved.active_concurrency, 0);
    assert.equal(sessionSlotsView(saved).slots.length, maximum === 0 ? 0 : 1);
  }
});

test('reducing max_sessions evicts excess idle bindings but preserves active requests and stable slot numbers', async t => {
  setup(t); current.resetClaudeGatewayState();
  const store = memory({ oauthAccounts: [account('a', { max_sessions: 3, max_concurrency: 3 })] });
  const gateway = current.createClaudeGateway({ store });
  const client = { id: 'client', name: 'caller', group_id: 'g' };
  const acquisitions = [];
  for (let index = 1; index <= 3; index++) acquisitions.push(await gateway.selectAccount(client, null, `s${index}`));
  for (const selected of acquisitions.slice(0, 2)) await gateway.releaseAccount(selected.account, selected.leaseId);
  await store.update('oauthAccounts', 'a', row => ({ ...row, max_sessions: 1 }));
  const reused = await gateway.selectAccount(client, null, 's3');
  const slots = sessionSlotsView(reused.account).slots;
  assert.equal(slots.length, 1); assert.equal(slots[0].slot_index, 3);
  assert.equal(slots[0].derived_session_id, acquisitions[2].sessionId);
  assert.equal(reused.account.active_concurrency, 2);
  assert.equal(reused.account.session_history.filter(event => event.action === 'evicted').length, 2);
  await gateway.releaseAccount(acquisitions[2].account, acquisitions[2].leaseId);
  await gateway.releaseAccount(reused.account, reused.leaseId);
});

test('the visible session ID is the actual stable outbound identity for templates, passthrough and Docker runtime', async t => {
  setup(t);
  const template = { id: 'session-template', ...suppliedCcTemplatePayload() };
  for (const backend of ['native', 'docker']) for (const canonical of [false, true]) {
    const result = await runHttp(current, {
      state: { oauthAccounts: [account('a', { inference_backend: backend, ...(canonical ? { cc_template_id: template.id, options: {} } : {}) })], disguiseTemplates: [template] },
      env: { ACCOUNT_RUNTIME_CONTROLLER_URL: 'http://runtime', ACCOUNT_RUNTIME_CONTROL_TOKEN: 'x'.repeat(32) },
      payload: { ...requestBody, metadata: { session_id: 'caller-id', user_id: JSON.stringify({ session_id: 'caller-id' }) } },
    });
    const sessionId = result.state.oauthAccounts[0].gateway_sessions[0].derived_session_id;
    assert.equal(result.calls[0].headers['x-claude-code-session-id'], sessionId);
    if (result.calls[0].body.metadata) {
      assert.equal(result.calls[0].body.metadata.session_id, sessionId);
      assert.equal(sanitize(JSON.parse(result.calls[0].body.metadata.user_id).session_id), sessionId);
    }
  }
});

test('stream failure and client cancellation retain honest session history without leaking leases', async t => {
  setup(t);
  for (const cancelled of [false, true]) {
    current.resetClaudeGatewayState();
    const store = memory({ oauthAccounts: [account('a', { max_sessions: 2 })] });
    const logs = [];
    let res;
    const gateway = current.createClaudeGateway({ store, env: { CLAUDE_UPSTREAM_RETRIES: '0' },
      backend: { async authenticateClientToken() { return { id: 'client', name: 'test caller', group_id: 'g' }; }, async appendRequest(row) { logs.push(row); } },
      fetchImpl: async () => {
        if (cancelled) res.emit('close');
        throw Error('controlled_failure');
      },
    });
    const req = Readable.from([Buffer.from(JSON.stringify(requestBody))]); req.method = 'POST'; req.headers = { 'x-api-key': 'fixture' };
    res = new EventEmitter(); res.headersSent = false; res.writableEnded = false;
    res.writeHead = () => { res.headersSent = true; }; res.end = () => { res.writableEnded = true; }; res.destroy = () => {};
    await gateway.handle(req, res);
    const saved = await store.get('oauthAccounts', 'a');
    assert.equal(saved.active_concurrency, 0); assert.deepEqual(saved.gateway_leases, []);
    assert.deepEqual(sessionSlotsView(saved).history.map(event => event.action), ['idle', 'bound']);
    assert.equal(sessionSlotsView(saved).slots[0].status, 'idle');
    assert.equal(logs[0].status, cancelled ? 'cancelled' : 'error');
  }
});

test('outbound HTTP reconciles nested ToolSearch references for every policy, endpoint and inference transport', async t => {
  setup(t);
  const missingTool = 'mcp__rea__collect_adb_bugreport';
  const template = { id: 'reference-template', ...suppliedCcTemplatePayload() };
  const templateBefore = structuredClone(template);
  assert.equal(template.tools.length, 11);
  assert.ok(template.tools.some(tool => tool.name === 'ToolSearch'));
  const policies = [
    { name: 'aggressive', options: { validate: { aggressiveDisguise: true } } },
    { name: 'canonical', options: { validate: { aggressiveDisguise: false }, clean: { canonicalizeNonCCTools: true } } },
    { name: 'third_party', options: { clean: { thirdPartyAppCompat: true, thirdPartyToolNameRewrite: true } } },
    { name: 'passthrough', options: { canonicalCcMessages: false } },
  ];
  function contentBlocks(messages) {
    const found = [];
    function visit(blocks) {
      for (const block of Array.isArray(blocks) ? blocks : []) {
        if (!block || typeof block !== 'object') continue;
        found.push(block);
        if (Array.isArray(block.content)) visit(block.content);
      }
    }
    for (const message of messages) visit(message.content);
    return found;
  }
  for (const policy of policies) for (const inferenceBackend of ['native', 'docker']) for (const countTokens of [false, true]) {
    const label = `${policy.name}/${inferenceBackend}/${countTokens ? 'count_tokens' : 'messages'}`;
    const readName = policy.name === 'canonical' ? 'read' : 'Read';
    // This reference-shaped object is ordinary tool input, not a content block.
    const input = { file_path: 'README.md', data: { type: 'tool_reference', tool_name: missingTool, content: [{ type: 'tool_reference', tool_name: missingTool }] } };
    const payload = {
      model,
      ...(!countTokens ? { max_tokens: 128 } : {}),
      tools: [
        { name: 'ToolSearch', input_schema: { type: 'object', properties: { query: { type: 'string' } } } },
        { name: readName, input_schema: { type: 'object', properties: { file_path: { type: 'string' }, data: { type: 'object', examples: [{ type: 'tool_reference', tool_name: missingTool }] } } } },
      ],
      messages: [
        { role: 'assistant', content: [{ type: 'tool_use', id: 'search-id', name: 'ToolSearch', input: { query: 'bugreport' } }] },
        { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'search-id', content: [
          { type: 'tool_reference', tool_name: missingTool },
          { type: 'tool_reference', tool_name: readName },
          { type: 'text', text: 'Keep this search context.' },
        ] }] },
        { role: 'assistant', content: [{ type: 'tool_use', id: 'read-id', name: readName, input }] },
        { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'read-id', content: 'README contents' }] },
      ],
    };
    const before = structuredClone(payload);
    let validations = 0;
    const validateUpstream = (_attempt, options) => {
      validations++;
      const sent = JSON.parse(options.body);
      const available = new Set(sent.tools.map(tool => tool.name));
      const blocks = contentBlocks(sent.messages);
      const orphan = blocks.find(block => block.type === 'tool_reference' && !available.has(block.tool_name));
      if (orphan) return new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: `Tool reference '${orphan.tool_name}' not found in available tools` } }), { status: 400 });
      const mixedResult = blocks.find(block => block.type === 'tool_result' && Array.isArray(block.content) && block.content.some(item => item.type === 'tool_reference') && block.content.some(item => item.type !== 'tool_reference'));
      if (mixedResult) return new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'Tool definitions/code execution functions cannot be mixed with other content' } }), { status: 400 });
      const expectedRead = policy.name === 'third_party' ? 'CompatRead' : policy.name === 'canonical' ? 'Read' : readName;
      const expectedSearch = policy.name === 'third_party' ? 'CompatToolSearch' : 'ToolSearch';
      assert.ok(blocks.some(block => block.type === 'tool_reference' && block.tool_name === expectedRead), `${label}: keep available reference`);
      assert.ok(blocks.some(block => block.type === 'text' && block.text.includes(missingTool)), `${label}: preserve unavailable reference as text`);
      const search = blocks.find(block => block.type === 'tool_use' && block.id === 'search-id');
      assert.equal(search?.name, expectedSearch, `${label}: history follows renamed ToolSearch`);
      const read = blocks.find(block => block.type === 'tool_use' && block.id === 'read-id');
      assert.equal(read?.name, expectedRead, `${label}: history follows renamed Read`);
      assert.deepEqual(read.input, input, `${label}: do not rewrite ordinary tool JSON`);
      const searchResult = blocks.find(block => block.type === 'tool_result' && block.tool_use_id === 'search-id');
      assert.ok(searchResult, `${label}: keep valid tool result envelope`);
      assert.ok(searchResult.content.every(block => block.type === 'tool_reference'), `${label}: search results must not mix references with other content`);
      assert.ok(sent.messages[1].content.some(block => block.text === 'Keep this search context.'), `${label}: preserve unrelated search text outside the typed result`);
      if (policy.name === 'aggressive') assert.deepEqual(sent.tools.map(tool => tool.name), template.tools.map(tool => tool.name), `${label}: keep exactly 11 template tools`);
      else assert.equal(sent.tools.length, 2, `${label}: do not add tools`);
      if (countTokens) assert.equal(Object.hasOwn(sent, 'max_tokens'), false, `${label}: count endpoint has no output limit`);
      return countTokens ? new Response('{"input_tokens":44}') : success();
    };
    const result = await runHttp(current, {
      payload,
      countTokens,
      state: {
        oauthAccounts: [account('a', { inference_backend: inferenceBackend, options: policy.options, ...(policy.name !== 'passthrough' ? { cc_template_id: template.id } : {}) })],
        disguiseTemplates: [template],
      },
      env: { ACCOUNT_RUNTIME_CONTROLLER_URL: 'http://runtime', ACCOUNT_RUNTIME_CONTROL_TOKEN: 'x'.repeat(32) },
      response: validateUpstream,
      runtimeResponse: validateUpstream,
    });
    assert.equal(result.wire.status, 200, `${label}: ${JSON.stringify(result.wire.body)}`);
    assert.equal(validations, 1, `${label}: validate actual native/Docker outbound body`);
    assert.equal(result.calls.length, 1, label);
    if (inferenceBackend === 'docker') {
      assert.match(result.calls[0].url, /^<runtime>\/v1\/accounts\/[a-f0-9]+\/messages$/, label);
      assert.equal(result.calls[0].headers['x-anthropic-endpoint'].endsWith(countTokens ? '/messages/count_tokens' : '/messages'), true, label);
    } else assert.equal(result.calls[0].url.endsWith(countTokens ? '/messages/count_tokens' : '/messages'), true, label);
    assert.deepEqual(result.state.disguiseTemplates, [templateBefore], `${label}: no persisted template edits`);
    assert.deepEqual(payload, before, `${label}: no caller payload mutation`);
  }
});

test('successful inference clears a stale gateway tool-reference error without deleting history or unrelated account faults', async t => {
  setup(t);
  const previous = "Tool reference 'mcp__rea__collect_adb_bugreport' not found in available tools";
  const historical = { id: 'old-failure', status_code: 400, error_message: previous };
  const result = await runHttp(current, { state: {
    oauthAccounts: [account('a', { error_code: 'upstream_error', error_message: previous, last_error: previous, usage: { last_error: previous } })],
    requestLogs: [historical],
  } });
  assert.equal(result.wire.status, 200);
  assert.equal(result.state.oauthAccounts[0].error_message, null);
  assert.equal(result.state.oauthAccounts[0].error_code, null);
  assert.equal(result.state.oauthAccounts[0].last_error, null);
  assert.equal(result.state.oauthAccounts[0].usage.last_error, null);
  assert.deepEqual(result.state.requestLogs, [historical]);
  const unrelated = await runHttp(current, { state: { oauthAccounts: [account('a', { error_code: 'identity_pending', error_message: 'Identity not synchronized' })] } });
  assert.equal(unrelated.state.oauthAccounts[0].error_code, 'identity_pending');
  assert.equal(unrelated.state.oauthAccounts[0].error_message, 'Identity not synchronized');
});

test('outbound HTTP leaves valid-only tool-reference results unchanged', async t => {
  setup(t);
  const payload = {
    ...requestBody,
    tools: ['ToolSearch', 'Read'].map(name => ({ name, input_schema: { type: 'object' } })),
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', id: 'search-id', name: 'ToolSearch', input: { query: 'read' } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'search-id', content: [{ type: 'tool_reference', tool_name: 'Read' }] }] },
    ],
  };
  const before = structuredClone(payload);
  for (const inferenceBackend of ['native', 'docker']) {
    const validate = (_attempt, options) => {
      const sent = JSON.parse(options.body);
      assert.deepEqual(sent.messages, before.messages, `${inferenceBackend}: available-only references need no splitting`);
      assert.deepEqual(sent.tools, before.tools);
      return success();
    };
    const result = await runHttp(current, {
      payload,
      state: { oauthAccounts: [account('a', { inference_backend: inferenceBackend })] },
      env: { ACCOUNT_RUNTIME_CONTROLLER_URL: 'http://runtime', ACCOUNT_RUNTIME_CONTROL_TOKEN: 'x'.repeat(32) },
      response: validate,
      runtimeResponse: validate,
    });
    assert.equal(result.wire.status, 200, inferenceBackend);
    assert.equal(result.calls.length, 1);
  }
  assert.deepEqual(payload, before);
});
