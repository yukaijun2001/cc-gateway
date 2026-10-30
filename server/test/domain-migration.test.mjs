import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stat, utimes } from 'node:fs/promises';
import http from 'node:http';

// Frozen immediately before moving these implementations, not a mock of the
// expected implementation. data: modules keep native ESM/built-in semantics.
const baseline = JSON.parse(await readFile(new URL('./fixtures/domain-before-typescript.json', import.meta.url), 'utf8'));
const urls = new Map();
function originalUrl(name) {
  if (!urls.has(name)) {
    const source = baseline[name].replace(/from ["']\.\/([^"']+)\.mjs["']/g,
      (_match, dependency) => `from ${JSON.stringify(originalUrl(dependency))}`);
    urls.set(name, `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  }
  return urls.get(name);
}
async function modules(name) {
  return Promise.all([import(originalUrl(name)), import(`../dist/domain/${name}.js`)]);
}
const now = Date.parse('2026-10-29T00:00:00.000Z');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function stable(value) {
  if (typeof value === 'string' && uuid.test(value)) return '<generated-uuid-v4>';
  if (Array.isArray(value)) return value.map(stable);
  if (value instanceof Set) return [...value].map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, stable(child)]));
  return value;
}
async function outcome(fn, args) {
  try { return { result: stable(await fn(...args)) }; }
  catch (error) { return { error: { name: error.name, message: error.message, code: error.code, status: error.status, details: error.details } }; }
}
async function same(pair, method, args = []) {
  assert.deepEqual(await outcome(pair[1][method], args), await outcome(pair[0][method], args), `${method}: ${JSON.stringify(args)}`);
}

test('schema: defaults, migrations, projections and credential redaction retain original behavior', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const pair = await modules('schema');
  assert.deepEqual(pair[1].COLLECTIONS, pair[0].COLLECTIONS);
  assert.match(pair[1].makeId('ignored-prefix'), uuid);
  for (const method of ['emptyState', 'defaultUser', 'defaultGroup', 'defaultClient', 'defaultPlan', 'defaultSubscription', 'defaultOrder', 'defaultLog', 'defaultUsage']) {
    await same(pair, method);
    if (method !== 'emptyState') await same(pair, method, [{ id: 'provided-id', created_at: '2000-01-01', permissions: ['read', 'read', 'write'], extension: { retain: 1 }, quota_usd: '0.50' }]);
  }
  for (const value of [null, [], 'x', {}, { schema_version: -1 }, { schema_version: 99 }, { schema_version: 1, users: false }, { created_at: null, users: [null, 42], settings: [null, 9] }, { users: [{ id: 'kept' }], extension: 'kept', settings: [{ key: 'prebill_usd', value: {} }] }]) {
    await same(pair, 'ensureState', [value]);
    await same(pair, 'migrateState', [value]);
  }
  for (const value of [null, undefined, '', 'Claude', ' anthropic ', 'other', 'native', 'docker', 'oauth']) {
    for (const method of ['normalizeClaudeProvider', 'isClaudeProvider', 'isClaudeInferenceBackend', 'isClaudeOAuthAccount']) await same(pair, method, [value]);
  }
  for (const value of [null, {}, { provider: 'claude', auth_kind: 'oauth', inference_backend: 'docker' }, { provider: 'other' }]) await same(pair, 'isSupportedClaudeAccount', [value]);
  for (const create of [true, false]) await same(pair, 'withTimestamps', [{ id: 'existing', created_at: '2000-01-01', extension: 3 }, { create }]);
  await same(pair, 'withTimestamps', [{ updated_at: 99, created_at: null, id: 42 }, { create: true }]);
  await same(pair, 'defaultUser', [{ vendor_role: 'admin', username: 55, id: 'legacy-id' }]);
  for (const value of [null, {}, { id: 'user', password_hash: 'not-public', password_salt: 'not-public', permissions: ['x'], can_delegate_account_policy: false, account_policy_delegate: true, extension: 2 }]) {
    await same(pair, 'publicUser', [value]); await same(pair, 'publicAuthUser', [value]);
  }
  for (const used of [undefined, 0, 10, 'invalid']) await same(pair, 'publicClient', [{ id: 'c', token_hash: 'hidden', token_salt: 'hidden', used_usd: used }, [null, { client_id: 'c', spend_usd: 3.5 }, { client_id: 'c', cost_official_usd: 2 }, { client_id: 'c', blocked: true, spend_usd: 100 }, { client_id: 'other', spend_usd: 999 }]]);
  const account = { id: 'account', access_token_enc: 'hidden', token_count: 5, nested: [{ refreshToken: 'hidden', expiry: 20, credentials: { arbitrary: 1 }, name: 'retained' }] };
  await same(pair, 'publicOAuthAccount', [account]);
  const publicAccount = pair[1].publicOAuthAccount(account);
  assert.equal(publicAccount.access_token_enc, undefined);
  assert.equal(publicAccount.nested[0].refreshToken, undefined);
  assert.equal(publicAccount.token_count, 5);
});

test('scalar settings preserve repair rules and reference identity', async () => {
  const pair = await modules('settings-defaults');
  assert.deepEqual(pair[1].SCALAR_SETTING_DEFAULTS, pair[0].SCALAR_SETTING_DEFAULTS);
  for (const key of [...pair[0].SCALAR_SETTING_KEYS, 'extension', null]) {
    await same(pair, 'isScalarSetting', [key]);
    for (const value of [undefined, null, false, 0, 1.5, '', '0.5', [], { nested: true }]) {
      await same(pair, 'isScalarSettingValue', [value]);
      await same(pair, 'normalizeSettingValue', [key, value]);
      await same(pair, 'normalizeSettingRow', [{ key, value, retained: true }]);
    }
  }
  const row = { key: 'extension', value: {} };
  assert.equal(pair[1].normalizeSettingRow(row), row);
});

test('public models and pricing preserve catalog, order, rates, rounding and invalid counts', async () => {
  const models = await modules('public-models');
  for (const PUBLIC_MODELS of ['', 'claude-extra,claude-extra claude-sonnet-4-5', 'invalid other claude-! claude-custom:1']) {
    await same(models, 'publicClaudeModels', [{ PUBLIC_MODELS }]);
    for (const model of ['claude-custom:1', 'claude-extra', 'claude-sonnet-4-5', '', null]) await same(models, 'isPublicClaudeModel', [model, { PUBLIC_MODELS }]);
  }
  const pair = await modules('default-model-pricing');
  assert.deepEqual(pair[1].DEFAULT_MODEL_PRICING, pair[0].DEFAULT_MODEL_PRICING);
  for (const model of [...models[0].PUBLIC_CLAUDE_MODELS.map(item => item.id), 'unknown', '', null]) {
    for (const count of [undefined, -1, 0, 1, 10.9, '100', 'invalid', Infinity]) {
      for (const hours of [0, 50, 500]) await same(pair, 'priceModelUsage', [model, { input_tokens: count, output_tokens: count, cache_read_input_tokens: count, cache_creation_input_tokens: 200, cache_creation_1h_input_tokens: hours }]);
    }
  }
});

test('default pricing seeding retains existing/deleted row handling and repeated-run behavior', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const pair = await modules('default-model-pricing');
  const outputs = [];
  for (const mod of pair) {
    const rows = [{ model_pattern: 'claude-sonnet-4-5*' }, { model_pattern: 'claude-opus-4-6', deleted_at: 'yesterday' }];
    const store = { collection: async () => rows, insert: async (_name, row) => { rows.push(row); } };
    const first = await mod.ensureDefaultModelPricing(store);
    const second = await mod.ensureDefaultModelPricing(store);
    outputs.push(stable({ first, second, rows }));
    assert.equal(second.created, 0);
  }
  assert.deepEqual(outputs[1], outputs[0]);
  await same(pair, 'ensureDefaultModelPricing', [null]);
});

test('vendor scope preserves six-role ownership and deleted-member boundaries', async () => {
  const pair = await modules('vendor-scope');
  const rows = [{ id: 'admin', agent_id: 'agent' }, { id: 'vendor', parent_vendor_id: 'admin' }, { id: 'deleted', agent_id: 'agent', deleted_at: 'then' }, { id: 'other', agent_id: 'elsewhere' }];
  const store = { collection: async () => rows };
  for (const user of [null, { id: 'root', role: 'admin' }, { id: 'agent', role: 'vendor', vendor_role: 'agent' }, { id: 'admin', role: 'vendor', vendor_role: 'admin' }, { id: 'vendor', role: 'vendor', vendor_role: 'standard' }, { id: 'viewer', role: 'account_viewer' }, { id: 'user', role: 'user' }]) await same(pair, 'vendorOwnerIds', [store, user]);
  for (const row of [null, {}, { user_id: 'u' }, { account_id: 'a', user_id: 'u' }, { oauth_account_id: 'b' }]) await same(pair, 'rowOwnerId', [row, new Map([['a', 'owner'], ['b', null]])]);
});

test('auth method settings retain validation, canonical ordering and transaction writes', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const pair = await modules('auth-methods');
  for (const value of [null, {}, [], '', 'bad json', '[]', ['invalid'], [...pair[0].AUTH_METHODS].reverse(), JSON.stringify(pair[0].AUTH_METHODS), ['magic_code', 'magic_code']]) await same(pair, 'parseAuthMethods', [value]);
  const states = [];
  for (const mod of pair) {
    const state = { settings: [] };
    const store = { find: async (_name, fn) => state.settings.filter(fn), transact: async fn => fn(state) };
    const before = await mod.readAuthMethods(store);
    assert.equal(await mod.writeAuthMethods(store, []), null);
    await mod.writeAuthMethods(store, mod.AUTH_METHODS);
    await mod.writeAuthMethods(store, ['magic_code']);
    states.push(stable({ before, state, final: await mod.readAuthMethods(store) }));
    assert.equal(state.settings.length, 1);
  }
  assert.deepEqual(states[1], states[0]);
  await same(pair, 'authMethodsSetting', [[{ key: 'auth_enabled_methods', value: 'broken' }], ['unknown']]);
});

test('request logging switches preserve fallback, reads and category selection', async () => {
  const pair = await modules('request-log-settings');
  for (const value of [null, [], {}, { record_derived_requests: 'false', record_moderation_requests: 1, record_message_requests: '0', updated_at: 'kept' }, { record_message_requests: 'invalid' }]) {
    await same(pair, 'normalizeRequestLogCategories', [value]);
    for (const category of ['derived', 'moderation', 'message', 'anything']) await same(pair, 'categoryEnabled', [value, category]);
    await same(pair, 'readRequestLogCategories', [{ collection: async () => [{ key: 'request_log_categories', value }] }]);
  }
  await same(pair, 'readRequestLogCategories', [{ collection: async () => { throw new Error('offline'); } }]);
});

test('worker settings retain coercion, limits and mutation semantics', async () => {
  const pair = await modules('runtime-config');
  const original = pair[1].getGatewayWorkers();
  try {
    for (const value of [0, -1, 1, '2', 64, 65, 1.5, NaN, null, {}, true]) {
      await same(pair, 'setGatewayWorkers', [value]);
      await same(pair, 'getGatewayWorkers');
    }
  } finally { for (const mod of pair) mod.setGatewayWorkers(original); }
});

test('IP normalization, allowlists, proxy trust and log aggregation retain original semantics', async () => {
  const pair = await modules('ip-allowlist');
  const addresses = ['', null, 'unknown', '127.0.0.1', '127.0.0.1:8080', '[::1]:443', '::ffff:192.0.2.1', 'fe80::1%en0', '2001:db8::abcd', '256.1.1.1', '[::1]bad', '1.2.3.4/32'];
  const rules = ['0.0.0.0/0', '127.0.0.0/8', '192.0.2.0/24', '::/0', '::1/128', '::ffff:192.0.2.0/120', '2001:db8::/32', 'bad', '1.2.3.4/33', '::/129', '1.2.3.4/1/1'];
  for (const rule of rules) await same(pair, 'parseCidr', [rule]);
  for (const address of addresses) {
    await same(pair, 'normalizeIp', [address]);
    for (const rule of rules) await same(pair, 'ipInCidr', [address, rule]);
    await same(pair, 'ipMatchesAllowlist', [address, rules]);
    for (const trustProxy of [true, false]) await same(pair, 'resolveClientIp', [{ 'x-forwarded-for': `${address}, 10.0.0.1` }, '127.0.0.1', { trustProxy }]);
  }
  const rows = [{ client_ip: '192.0.2.1', created_at: '2026-10-28', blocked: true }, { client_ip: '::ffff:192.0.2.1', created_at: '2026-10-29', ip_allowlist_would_block: true }, { client_ip: '127.0.0.1', created_at: '2020-01-01' }, { client_ip: 'bad', created_at: '2026-10-29' }, null];
  await same(pair, 'summarizeClientIpLogs', [rows, { now, days: 7, allowedIps: ['192.0.2.0/24'] }]);
});

test('upstream header filtering retains framing/control exclusions, casing and validation', async () => {
  const pair = await modules('upstream-headers');
  for (const headers of [{}, new Headers({ 'X-Custom': 'yes', 'X-Api-Key': 'secret' }), { Connection: 'custom', custom: 'drop', cookie: 'drop', 'X-Runtime-Test': 'drop', 'x-account-runtime-control-token': 'drop', 'x-anthropic-endpoint': 'drop', 'X-List': ['a', 'b'], 'x-null': null, 'bad key': 'drop', authorization: 'Bearer fake' }, { 'x-header': 'invalid\r\nheader' }]) await same(pair, 'accountUpstreamHeaders', [headers]);
});

test('runtime client: original and TypeScript emit identical real HTTP requests and lifecycle outcomes', async t => {
  const pair = await modules('account-runtime-client');
  const received = [];
  let responseStatus = 200;
  let responseBody = { ok: true, running: false };
  const controller = http.createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    received.push({ url: req.url, method: req.method, headers: req.headers, body });
    res.writeHead(responseStatus, { 'content-type': 'application/json' });
    res.end(JSON.stringify(responseBody));
  });
  await new Promise(resolve => controller.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => controller.close(resolve)));
  const directory = await mkdtemp(join(tmpdir(), 'gateway-domain-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const token = 'local-controller-token-for-parity-only-12345';
  const tokenPath = join(directory, 'control-token');
  await writeFile(tokenPath, `${token}\n`, { mode: 0o600 });
  const env = { ACCOUNT_RUNTIME_CONTROLLER_URL: `http://127.0.0.1:${controller.address().port}/`, ACCOUNT_RUNTIME_CONTROL_TOKEN_FILE: tokenPath };
  const outputs = [];
  for (const mod of pair) {
    const start = received.length;
    const response = await mod.proxyAccountInference({ accountId: 'account-1', payload: { model: 'claude-test', messages: [] }, headers: { authorization: 'Bearer test-access', cookie: 'not-forwarded', 'x-api-key': 'not-forwarded', 'x-custom': 'keep' }, proxyUrl: 'socks5://proxy.invalid:1234', tlsProfile: { profile: 'unchanged' }, env });
    assert.equal(response.status, 200); await response.text();
    await mod.accountRuntimeRequest({ accountId: 'account-1', action: 'status', env });
    await mod.accountRuntimeRequest({ accountId: 'account-1', action: 'custom/action', query: '?detail=1', env });
    const before = { id: 'account-1', inference_backend: 'docker', status: 'active', enabled: true };
    await mod.transitionAccountRuntime(before, { ...before, status: 'disabled' }, { env });
    await mod.transitionAccountRuntime(before, { ...before, deleted_at: 'now' }, { env });
    const beforeNoop = received.length;
    await mod.transitionAccountRuntime({ ...before, inference_backend: 'native' }, { status: 'disabled' }, { env });
    assert.equal(received.length, beforeNoop);
    await assert.rejects(mod.transitionAccountRuntime({ ...before, gateway_leases: [{ expires_at: Date.now() + 60000 }] }, { ...before, status: 'disabled' }, { env }), { code: 'account_runtime_busy', status: 409 });
    outputs.push(received.slice(start));
  }
  assert.deepEqual(outputs[1], outputs[0]);
  assert.equal(received[0].headers.cookie, undefined);
  assert.equal(received[0].headers['x-api-key'], undefined);
  assert.equal(received[0].headers['x-account-runtime-control-token'], token);
  assert.equal(received[0].headers.authorization, 'Bearer test-access');
  assert.match(received[0].url, /^\/v1\/accounts\/[0-9a-f]{64}\/messages$/);
  for (const id of ['', '../unsafe', 'has spaces', 'a'.repeat(161), 'valid:account-1']) await same(pair, 'accountRuntimeIdentity', [id]);
  for (const mod of pair) {
    await assert.rejects(mod.accountRuntimeRequest({ accountId: 'a', env: {} }), { code: 'account_runtime_unavailable' });
    responseStatus = 503; responseBody = { error: 'internal-failure' };
    await assert.rejects(mod.accountRuntimeRequest({ accountId: 'a', env }), { code: 'internal-failure', status: 503 });
    await assert.rejects(mod.transitionAccountRuntime({ id: 'a', inference_backend: 'docker' }, { deleted_at: 'now' }, { env }), { code: 'account_runtime_transition_failed', status: 503 });
    responseStatus = 200; responseBody = { ok: true, running: true };
    await assert.rejects(mod.transitionAccountRuntime({ id: 'a', inference_backend: 'docker' }, { deleted_at: 'now' }, { env }), { code: 'account_runtime_transition_failed', status: 503 });
  }
});

test('account lifecycle retains period/group summaries, rate limits, recovery and legacy aliases', async () => {
  const pair = await modules('account-lifecycle');
  const accounts = [
    { id: 'a', created_at: '2026-10-23', group_ids: ['g1'], status: 'active' },
    { id: 'b', createdAt: '2026-10-20', group_id: 'g2', status: 'banned', banned_at: '2026-10-27', deleted_at: '2026-10-28' },
    { id: 'c', created_at: '2026-10-28', health_status: 'token_error', updated_at: '2026-10-29' },
    { id: 'd', created_at: 'invalid', group_ids: ['missing'], error_message: 'privacy policy acceptance required', updated_at: '2026-10-25' },
    { id: 'e', created_at: '2026-10-15', group_ids: [], group_id: 'g1', token_error_at: '2026-10-26', archived_at: '2026-10-27' },
  ];
  const logs = [
    { account_id: 'a', created_at: '2026-10-25', status_code: 429 },
    { oauth_account_id: 'a', createdAt: '2026-10-26', response_status: 200 },
    { account_id: 'a', timestamp: '2026-10-27', statusCode: 429 },
    { account_id: 'b', created_at: '2026-10-26', status_code: 429 },
    { account_id: 'b', created_at: 'invalid', status: 'success' },
    { account_id: 'outside', created_at: '2026-10-19', status: 'success' },
  ];
  for (const groups of [[], [{ id: 'g1', name: 'one' }, { id: 'g2', name: 'two' }, { id: 'empty', name: 'empty' }]]) {
    for (const from of [undefined, '2026-10-24', '2026-10-28', 'invalid']) await same(pair, 'accountLifecycleView', [{ accounts, logs, groups, from, now }]);
  }
  await same(pair, 'accountLifecycleView', [{ now }]);
  await same(pair, 'accountLifecycleView', [{ from: '2026-10-29', to: '2026-10-28', now }]);
  const summary = pair[1].accountLifecycleView({ accounts, logs, now }).overall;
  assert.equal(summary.rate_limited_accounts, 2);
  assert.equal(summary.recovered_accounts, 1);
  assert.equal(summary.recovery_rate, 0.5);
  assert.equal(summary.token_error_accounts, 2);
});

test('JSON store preserves real filesystem transactions, backup recovery and error contracts', async t => {
  const pair = await modules('store');
  const directory = await mkdtemp(join(tmpdir(), 'gateway-store-migration-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const outputs = [];
  // Timestamp/UUID values are supplied in the seed; compare ordinary content
  // rather than mocking the clock that governs real lock timeout/recovery.
  function withoutTimes(value) {
    const { created_at: _created, updated_at: _updated, ...collections } = value;
    return collections;
  }
  for (let index = 0; index < pair.length; index++) {
    const mod = pair[index];
    const file = join(directory, `${index}.json`);
    const store = new mod.JsonStore(file, { seed: { users: [{ id: 'first', count: 0, created_at: '2020-01-01', updated_at: null }], settings: [{ key: 'prebill_usd', value: {} }] } });
    await Promise.all([store.init(), store.init()]);
    assert.equal((await stat(file)).mode & 0o777, 0o600);
    assert.equal((await store.collection('settings'))[0].value, '0.025');
    const peer = new mod.JsonStore(file);
    await Promise.all(Array.from({ length: 12 }, (_, n) => (n % 2 ? store : peer).transact(async state => {
      const before = state.users[0].count;
      await new Promise(resolve => setTimeout(resolve, 1));
      state.users[0].count = before + 1;
    })));
    assert.equal((await store.get('users', 'first')).count, 12);
    const inserted = { id: 'second', name: 'same' };
    await store.insert('users', inserted); inserted.name = 'outside-mutation';
    assert.equal((await store.get('users', 'second')).name, 'same');
    await store.update('users', 'second', row => ({ ...row, name: 'updated' }));
    await store.update('users', 'second', { retained: true });
    await assert.rejects(store.transact(state => { state.users.length = 0; throw new Error('rollback'); }), /rollback/);
    const errors = [];
    for (const [method, args] of [['collection', ['not-a-collection']], ['insert', ['users', {}]], ['insert', ['users', { id: 'first' }]], ['update', ['users', 'missing', {}]], ['update', ['users', 'first', () => null]], ['remove', ['users', 'missing']]]) {
      const result = await outcome(store[method].bind(store), args);
      assert.ok(result.error, method);
      errors.push(result);
    }
    const beforeRecovery = await store.read();
    await store.insert('users', { id: 'discarded-by-backup-recovery' });
    await writeFile(file, 'broken JSON');
    const recovered = new mod.JsonStore(file);
    assert.deepEqual(withoutTimes(await recovered.read()), withoutTimes(beforeRecovery));
    assert.equal(recovered.recoveredFrom, `${file}.bak`);
    await recovered.remove('users', 'second');
    assert.equal(await recovered.get('users', 'second'), null);
    outputs.push({ state: withoutTimes(await recovered.read()), errors });
  }
  assert.deepEqual(outputs[1], outputs[0]);
});

test('JSON store retains future-schema refusal and stale/live interprocess lock rules', async t => {
  const pair = await modules('store');
  const directory = await mkdtemp(join(tmpdir(), 'gateway-store-lock-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (let index = 0; index < pair.length; index++) {
    const mod = pair[index];
    const file = join(directory, `${index}.json`);
    await writeFile(file, JSON.stringify({ schema_version: 99 }));
    await assert.rejects(new mod.JsonStore(file).init(), { code: 'schema_too_new' });
    await rm(file);
    await writeFile(`${file}.lock`, 'truncated');
    await utimes(`${file}.lock`, new Date(0), new Date(0));
    await new mod.JsonStore(file, { staleLockMs: 1 }).init();
    await writeFile(`${file}.lock`, JSON.stringify({ pid: process.pid, token: 'live-owner' }));
    await utimes(`${file}.lock`, new Date(0), new Date(0));
    await assert.rejects(new mod.JsonStore(file, { lockTimeoutMs: 5, lockRetryMs: 2, staleLockMs: 1 }).init(), { code: 'lock_timeout' });
    assert.equal(JSON.parse(await readFile(`${file}.lock`, 'utf8')).token, 'live-owner');
  }
});
