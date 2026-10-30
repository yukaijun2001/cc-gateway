import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as migrated from '../dist/domain/console-data.js';

const frozen = JSON.parse(await readFile(new URL('./fixtures/console-data-before-typescript.json', import.meta.url), 'utf8'));
const originalLocation = new URL('../compat/backend/console-data.mjs', import.meta.url);
const original = await import(`data:text/javascript;base64,${Buffer.from(frozen.replace(/from (['"])(\.\.?\/[^'"]+)\1/g,
  (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, originalLocation).href)}`)).toString('base64')}`);

const NOW = Date.parse('2026-10-29T12:34:56.000Z');
const iso = (offset = 0) => new Date(NOW + offset).toISOString();
const accounts = [
  { id: 'acct-a', name: 'Alpha', email: 'alpha@example.test', status: 'active', health_status: 'healthy', owner_user_id: 'vendor-1', group_id: 'group-a', group_ids: ['group-a'], credential_kind: 'oauth', refresh_token_fingerprint: 'fp', max_sessions: 10, subscription_info: { type: 'pro', source: 'oauth_profile' }, gateway_leases: [{ expires_at: NOW + 20_000, derived_session_id: 's1', reuse_count: 2, bound_clients: ['client-a'] }], stats: { daily_req: 3, daily_tok: 20, daily_cost: .2, rpm: 1, tpm: 5, session_slots: { used: 1, max: 10 } } },
  { id: 'acct-b', name: 'Beta', email: 'beta@example.test', status: 'disabled', health_status: 'token_error', owner_user_id: 'vendor-2', group_ids: [], expires_at: iso(-86_400_000), stats: { cooldown: true, cooldown_until: iso(10_000) } },
];
const logs = [
  { id: 'log-1', user_id: 'u1', client_id: 'client-a', account_id: 'acct-a', created_at: iso(-30_000), request_model: 'claude-opus-4', input_tokens: 100, output_tokens: 20, cache_read: 50, cache_write: 5, status_code: 200, cost: 0.12, cost_official: 0.1, billing_multiplier: 1.2 },
  { id: 'log-2', user_id: 'u1', client_id: 'client-a', account_id: 'acct-a', created_at: iso(-20_000), request_model: 'claude-fable-4', input_tokens: 40, output_tokens: 10, cache_read: 0, cache_write: 0, status_code: 429, cost: 0.03 },
  { id: 'log-3', user_id: 'u2', client_id: 'client-b', account_id: 'acct-b', created_at: iso(-7 * 86_400_000), request_model: 'claude-sonnet-4', input_tokens: 10, output_tokens: 5, total_tokens: 15, status_code: 500, cost: 0.01 },
];
const usage = [{ ...logs[0], id: 'usage-copy' }, { ...logs[2], id: 'usage-copy-2' }];
const groups = [{ id: 'group-a', name: 'A', cost_multiplier: 1.25 }, { id: 'group-b', name: 'B', cost_multiplier: .5 }];
const templates = [{ id: 'tpl-1', name: 'CC', source: 'captured', learned_at: NOW - 1000, tools: ['x'] }];
const actors = [
  { id: 'platform', role: 'admin' },
  { id: 'agent', role: 'vendor', vendor_role: 'agent' },
  { id: 'vendor-root', role: 'vendor', vendor_role: 'admin' },
  { id: 'vendor-1', role: 'vendor', vendor_role: 'standard' },
  { id: 'u1', role: 'account_viewer' },
  { id: 'u1', role: 'user' },
];
const token = 'test-token';
const validClient = { id: 'client-a', group_id: 'group-a', token_hash: createHash('sha256').update(token).digest('hex'), status: 'active' };

function store(extra = {}, failCollections = []) {
  const state = { clients: [{ id: 'client-a', group_id: 'group-a', token_hash: 'unused', status: 'active' }, { id: 'client-b', group_id: 'group-b', status: 'active' }], groups, logs, usage, oauthAccounts: accounts, vendors: [{ id: 'vendor-root', agent_id: 'agent' }, { id: 'vendor-1', parent_vendor_id: 'vendor-root' }, { id: 'vendor-2', parent_vendor_id: 'vendor-1' }], settings: [], ...extra };
  return {
    state, events: [],
    async collection(name) { this.events.push(['collection', name]); if (failCollections.includes(name)) throw new Error(`failed ${name}`); return structuredClone(state[name] || []); },
    async find(name, predicate = () => true) { this.events.push(['find', name]); return structuredClone((state[name] || []).filter(predicate)); },
  };
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]));
  return value;
}
async function compare(name, ...args) {
  const cloneInput = (value) => {
    if (value instanceof URLSearchParams) return new URLSearchParams(value);
    if (Array.isArray(value)) return value.map(cloneInput);
    if (value && typeof value === 'object' && typeof value.collection !== 'function') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, typeof item === 'function' ? item : cloneInput(item)]));
    }
    return value;
  };
  const call = (implementation) => outcome(() => implementation[name](...args.map(cloneInput)));
  const [left, right] = await Promise.all([call(original), call(migrated)]);
  assert.deepEqual(stable(right), stable(left), name);
  return right;
}
async function outcome(callback) {
  try { return { value: await callback() }; }
  catch (error) { return { error: { name: error.name, message: error.message, status: error.status, code: error.code } }; }
}

test('console data pure functions preserve values, pricing, dedupe and boundaries', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const [value, organization] of [[null, null], [{ type: 'claude_pro', x: 1 }, {}], [{ subscription_type: 'team' }, { organization_type: 'enterprise' }], ['bad', {}]]) await compare('consoleSubscription', value, organization);
  for (const row of [...logs, { id: 'odd', model: 'claude-opus-4', cache_read_input_tokens: '2', cache_creation_input_tokens: '3', input_tokens: '4', output_tokens: '5', cost: 0 }, { id: 'empty' }]) await compare('consoleLog', row, 1.5);
  for (const row of [null, undefined, {}, logs[0], { ...logs[0], cache_read_input_tokens: 3 }]) await compare('usageIdentity', row);
  const s = store();
  await compare('consoleUsageRows', s);
  await compare('consoleUsageRows', s, { normalize: (row, multiplier) => ({ ...row, marker: multiplier ?? null }) });
  for (const rows of [[], logs, [...logs, ...usage], [{ input_tokens: 2, output_tokens: 3, cache_read: 5, cache_write: 1, cost: 2, cost_official: 1, billing_multiplier: 2, request_model: 'opus' }]]) {
    await compare('usageSummary', rows); await compare('todaySummary', rows); await compare('modelUsage', rows, ['acct-a', 'acct-b', 'missing']);
  }
  for (const row of accounts) {
    await compare('accountConsoleView', row, logs, templates);
    await compare('sessionSlotsView', row, NOW);
    await compare('accountCostWindows', row, logs);
    await compare('usageWindowEntry', row, logs);
    await compare('effectiveCapacity', accounts);
    for (const params of [new URLSearchParams(), new URLSearchParams('query=alp'), new URLSearchParams('status=token_error'), new URLSearchParams('sort=today_cost&direction=asc'), new URLSearchParams('recovery_window=1h')]) await compare('filterConsoleAccounts', accounts, params, NOW);
    await compare('accountListDto', row, row, { groups, templates, rows: logs });
    await compare('accountDetailDto', row, row, { groups, templates, rows: logs });
    await compare('accountDetailStats', row);
    await compare('accountPatchDto', row, row, { groups, templates, rows: logs });
  }
});

function responseContext(pathname, { method = 'GET', body, user = { id: 'vendor-root', role: 'admin' }, extra = {}, ip, forwarded, malformed = false, failCollections = [], noFind = false } = {}) {
  const result = { calls: [] };
  const req = { method, headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded }, socket: { remoteAddress: ip } };
  const res = {};
  const ctx = { req, res, url: new URL(`https://console.example.test${pathname}`), store: store(extra, failCollections), u: user,
    json(_res, status, data) { result.calls.push(['json', status, data]); return data; },
    error(_res, status, code, message) { result.calls.push(['error', status, code, message]); return { status, code, message }; },
    async readJson() { result.calls.push(['readJson']); if (malformed) throw new SyntaxError('bad JSON'); return body; } };
  if (noFind) delete ctx.store.find;
  return { ctx, result };
}
let requestNumber = 0;
async function compareHttp(name, pathname, options = {}) {
  options = { ip: `differential-${++requestNumber}`, ...options };
  const left = responseContext(pathname, options); const right = responseContext(pathname, options);
  const a = await outcome(() => original[name](left.ctx)); const b = await outcome(() => migrated[name](right.ctx));
  assert.deepEqual(stable({ handled: b, calls: right.result.calls, events: right.ctx.store.events, state: right.ctx.store.state }), stable({ handled: a, calls: left.result.calls, events: left.ctx.store.events, state: left.ctx.store.state }), name + pathname);
  return right.result.calls;
}

test('console data HTTP handlers preserve role filtering, cursors, range and rate-limit responses', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const role of actors) {
    for (const path of ['/api/me/usage', '/api/me/usage?range=7d&granularity=day', '/api/me/logs?limit=2', '/api/me/logs?cursor=missing']) await compareHttp('handleConsoleUsageApi', path, { user: role });
  }
  for (const path of ['/api/public/key-usage', '/api/public/key-usage/timeline', '/api/public/key-usage/logs']) {
    await compareHttp('handlePublicKeyUsageApi', path, { method: 'POST', body: { token }, extra: { clients: [validClient] } });
  }
});

test('console data retains legacy coercion, failures, multiplier precedence and usage ordering', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const values = [undefined, null, '', false, 0, -2, 'NaN', '1.25', {}, [], [1], Infinity];
  for (const value of values) {
    await compare('consoleSubscription', value, { organization_type: 'CLAUDE_TEAM' });
    for (const field of ['input_tokens', 'output_tokens', 'cache_read', 'cache_write', 'total_tokens', 'cost', 'cost_official', 'billing_multiplier']) {
      await compare('consoleLog', { model: 'claude-sonnet-4-5', input_tokens: 150, output_tokens: 10, cache_read_input_tokens: 500, cache_creation_input_tokens: 50, [field]: value }, .5);
    }
    await compare('consoleLog', { model: 'claude-sonnet-4-5', input_tokens: 150 }, value);
    await compare('consoleLog', { model: 'unknown', cost_official: value, cost: .2 }, value);
  }
  for (const row of [{ model: 'claude-sonnet-4-5', cost: .2, cost_official: .4, billing_multiplier: 3 }, { model: 'claude-sonnet-4-5', cost: 0, cost_official: .4, billing_multiplier: .5 }, { cost: .2, cost_official: 0 }, { cost: -.2, cost_official: -.4 }, { model: 'claude-sonnet-4-5', spend_usd: .2 }, { input_tokens: Symbol('invalid') }]) await compare('consoleLog', row, 1.5);
  for (const failCollections of [[], ['clients'], ['groups'], ['clients', 'groups'], ['logs'], ['usage']]) {
    const results = [];
    for (const implementation of [original, migrated]) {
      const repository = store({ logs: [...logs, { ...logs[0], id: 'duplicate-log' }], usage: [...usage, { ...logs[0], input_tokens: 999, id: 'distinct-tokens' }, { ...logs[0], created_at: iso(1), id: 'distinct-time' }] }, failCollections);
      const result = await outcome(() => implementation.consoleUsageRows(repository));
      results.push({ result, events: repository.events });
    }
    assert.deepEqual(results[1], results[0]);
  }
});

test('console data preserves windows, cache denominators, zero usage and account scope', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const day = 86400_000;
  const midnight = new Date(NOW); midnight.setHours(0, 0, 0, 0);
  const at = [...[0, 5 * 3600_000, day, 7 * day, 30 * day].flatMap(duration => [-1, 0, 1].map(edge => NOW - duration + edge)), midnight.getTime() - 1, midnight.getTime(), midnight.getTime() + 1];
  const rows = at.map((timestamp, i) => ({ ...logs[0], id: `boundary-${i}`, created_at: new Date(timestamp).toISOString(), account_id: i % 2 ? 'acct-a' : 'acct-b', request_model: i % 2 ? 'claude-opus-4' : 'FABLE', request_count: i % 3, cost: .03 * i, cost_official: .02 * i, billing_multiplier: 1.5, total_tokens: 123, cache_read: 40, cache_write: 30, input_tokens: 10, output_tokens: 999 }));
  rows.push({ ...logs[0], created_at: 'invalid' });
  for (const selection of [[], rows, [{ cost: 0, request_count: 0 }], [{ cost: 0 }], [{ input_tokens: 0, cache_read: 0, cache_write: 0 }]]) {
    await compare('usageSummary', selection); await compare('todaySummary', selection);
    for (const ids of [['acct-a'], ['missing'], ['acct-a', 'acct-a'], [null, undefined, 123]]) await compare('modelUsage', selection, ids);
    // Empty account scope is intentionally no longer compared with the frozen
    // implementation: that version treated "no visible accounts" as every row.
    const emptyScope = await outcome(() => migrated.modelUsage(selection, []));
    assert.equal(emptyScope.value.summary, null);
    assert.equal(emptyScope.value.generated_at, null);
    assert.deepEqual(emptyScope.value.accounts, {});
    for (const account of [{ id: 'acct-a' }, { id: 'acct-b' }, {}]) {
      await compare('accountCostWindows', account, selection);
      await compare('usageWindowEntry', account, selection);
    }
  }
});

test('console data preserves account quotas, lease expiry, inherited metadata and DTO keys', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const variants = [
    {}, ...[null, {}, 'bad', [], { five_hour: { utilization: 50 }, seven_day: { utilization: 5 }, seven_day_opus: { utilization: 7 } }, { limits: [{ kind: 'weekly_scoped', percent: 100, is_active: true, resets_at: iso(1000), scope: { model: { display_name: ' FABLE ' } } }] }, { limits: 'not-an-array' }].map(claude_utilization => ({ claude_utilization })),
    { max_sessions: null }, { max_sessions: '' }, { max_sessions: 'invalid' }, { max_sessions: 0 }, { policy: { max_sessions: '4' } },
    { stats: { daily_req: '9', daily_tok: '1000', daily_cost: '.2', cooldown: true, concurrent: 4, active_sessions: 2, session_slots: { used: 2, max: 8 } } },
    { cooldown_until: 'invalid', stats: { cooldown: true, fable5_cooldown_until: 'invalid' } },
    { cooldown_until: iso(1) }, { cooldown_until: iso(-1) },
    { gateway_leases: [{ expires_at: NOW }, { expires_at: NOW - 1 }, { expires_at: String(NOW + 1), bound_clients: ['a', null, 1, 'b'], reuse_count: '2' }], session_history: [1, 'a', {}] },
    { gateway_leases: 'invalid' }, { session_history: { foo: 'bar' } },
    { cc_template_id: 'tpl-1' }, { disguise_template_id: 'tpl-1', credential_kind: 'session_inference', usage: { input_tokens: '10', output_tokens: false } },
    { inference_backend: 'docker', docker_machine_auth_code: 'test-only-code', group_ids: ['group-a', 'missing'], group_id: 'missing', expires_at: 'invalid' },
    { inference_backend: 'native', docker_machine_auth_code: 'must-not-appear-in-detail', canonical_identity: { email: 'canonical@example.test' }, expires_at: 1234 },
  ];
  for (const variant of variants) {
    const account = { ...accounts[0], ...variant };
    for (const rows of [[], logs]) await compare('accountConsoleView', account, rows, templates);
    await compare('sessionSlotsView', account, NOW);
    await compare('effectiveCapacity', [account]);
    for (const name of ['accountListDto', 'accountDetailDto', 'accountPatchDto']) await compare(name, account, account, { groups, templates, rows: logs });
    await compare('accountDetailStats', account);
  }
  for (const implementation of [original, migrated]) {
    const history = [{ event: 'closed' }], account = { session_history: history };
    assert.equal(implementation.sessionSlotsView(account).history, history);
    const originalRows = [{ id: 'a', name: 'Alpha', status: 'active', stats: {} }];
    assert.equal(implementation.filterConsoleAccounts(originalRows, new URLSearchParams())[0], originalRows[0]);
  }
});

test('console data preserves account filtering and sort null ordering', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const rows = [...accounts, ...['active', 'disabled', 'error', 'revoked'].map((status, i) => ({ id: `extra-${i}`, name: i % 2 ? 'ALPHA' : '', email: i ? 'x@example.test' : null, status, health_status: ['healthy', 'revoked', 'identity_verification_required', 'unhealthy'][i], group_id: i % 2 ? 'group-a' : null, owner_user_id: i % 2 ? 'vendor-1' : null, created_at: i % 2 ? iso(-i * 1000) : null, last_used_at: i ? 'invalid' : iso(), req_24h: i, ok_24h: i - 1, stats: { daily_cost: i, rpm: 3 - i, cooldown: i % 2 === 0, cooldown_until: iso(1000 + i * 3600000), active_sessions: i, fable5_available: i % 2 === 1, claude_utilization: { seven_day_opus: { utilization: i % 2 ? 100 : 50, is_active: true, resets_at: iso(1800000) }, five_hour: { resets_at: iso(900000) } } } }))];
  for (const key of ['query', 'group', 'owner', 'status', 'recovery_window', 'fable_recovery_window']) {
    const values = { query: ['', 'alpha', ' extra-1 ', 'example.test'], group: ['__none__', 'group-a', 'missing'], owner: ['__platform__', 'vendor-1', 'missing'], status: ['all', 'available', 'fable_available', 'active', 'cooldown', 'disabled', 'error', 'token_error', 'revoked', 'identity_verification_required', 'failed', 'bogus'], recovery_window: ['15m', '1h', '2h', '3h', '4h', '5h', '24h', 'bogus'], fable_recovery_window: ['15m', '1h', '5h', 'all', 'bogus'] }[key];
    for (const value of values) await compare('filterConsoleAccounts', rows, new URLSearchParams({ [key]: value }), NOW);
  }
  for (const sort of ['name', 'status', 'today_cost', 'rpm', 'concurrent', 'slots', 'success', 'created_at', 'last_used', 'five_hour_reset', 'seven_day_reset', 'fable5_reset', 'missing']) for (const direction of ['asc', 'desc', 'invalid']) await compare('filterConsoleAccounts', rows, new URLSearchParams({ sort, direction }), NOW);
  await compare('filterConsoleAccounts', [{ id: 'missing-stats', status: 'active' }], new URLSearchParams('status=available'), NOW);
});

test('console data HTTP routes preserve captured summaries, full role scopes and filtering', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const calls = ['/api/me/logs?limit=1', '/api/me/logs?cursor=log-2', '/api/me/logs?cursor_id=log-1', '/api/me/logs?cursor=missing', '/api/me/logs?limit=-1', '/api/me/logs?limit=2000', '/api/me/usage?range=all', '/api/me/usage?range=24h', '/api/me/usage?range=30d', '/api/me/usage?granularity=hour', '/api/me/usage?granularity=day', `/api/me/usage?since=${encodeURIComponent(iso(-30000))}&until=${encodeURIComponent(iso(-20000))}`, `/api/me/usage?created_at=${encodeURIComponent(iso(-20000))}`, '/api/me/usage?client_id=client-a&model=claude-opus-4', '/api/me/usage?owner_user_id=vendor-2', '/api/me/usage?since=invalid'];
  const settings = [{ key: 'replica_summaries', owner_user_id: 'vendor-root', value: { usage: { buckets: [{ client_name: 'Captured', client_id: 'client-imported', count: 50 }] }, logs: { items: [{ id: 'frozen-log' }], cursor: null } } }, { key: 'replica_summaries', owner_user_id: 'u1', value: { usage: { buckets: [] }, logs: { items: [] } } }];
  for (const user of actors) {
    for (const path of calls) await compareHttp('handleConsoleUsageApi', path, { user });
    for (const path of ['/api/me/usage', '/api/me/usage?range=all&model=missing', '/api/me/logs', '/api/me/logs?limit=50', '/api/me/logs?limit=10', '/api/me/usage?range=7d']) await compareHttp('handleConsoleUsageApi', path, { user, extra: { settings } });
  }
  await compareHttp('handleConsoleUsageApi', '/api/me/usage?range=7d', { user: actors[0], extra: { settings, logs: [{ ...logs[0], client_id: null, client_name: 'Captured', blocked: true }] } });
  await compareHttp('handleConsoleUsageApi', '/api/me/usage', { noFind: true });
  for (const path of ['/api/not-usage', '/api/me/usage', '/api/me/logs']) await compareHttp('handleConsoleUsageApi', path, { method: 'POST' });
});

test('public key usage preserves authentication, method, time ranges, pagination and quota projection', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const route = 'handlePublicKeyUsageApi';
  for (const path of ['/api/not-key-usage', '/api/public/key-usage', '/public/key-usage/logs']) await compareHttp(route, path, { method: 'GET' });
  for (const body of [undefined, null, {}, { token: '' }, { token: 'invalid' }, { token: 123 }]) await compareHttp(route, '/api/public/key-usage', { method: 'POST', body });
  await compareHttp(route, '/api/public/key-usage', { method: 'POST', malformed: true });
  for (const client of [{ ...validClient, status: 'disabled' }, { ...validClient, deleted_at: 'yesterday' }, validClient]) await compareHttp(route, '/api/public/key-usage', { method: 'POST', body: { token }, extra: { clients: [client] } });
  for (const quota_usd of [undefined, null, '', 0, 1, '1.25', 'invalid']) await compareHttp(route, '/api/public/key-usage', { method: 'POST', body: { token }, extra: { clients: [{ ...validClient, quota_usd }] } });
  const inputs = [{}, { granularity: 'hour' }, { granularity: 'day' }, { granularity: 'invalid' }, { since: iso(-30000), until: iso(-20000) }, { since: iso(-20000), until: iso(-30000) }, { since: iso(-30000) }, { until: iso(-20000) }, { created_at: iso(-30000) }, { created_at: 'invalid' }, { model: 'claude-opus-4' }, { limit: 1 }, { limit: 1, cursor_at: iso(-20000), cursor_id: 'log-2' }, { limit: 999 }, { limit: -10 }, { limit: 'invalid' }];
  const extra = { clients: [validClient], logs: [...logs, { ...logs[0], id: 'same-time-z', input_tokens: 999 }, { ...logs[0], created_at: iso(-8 * 3600000), id: 'old' }, { ...logs[0], created_at: iso(1), id: 'future' }, { ...logs[0], created_at: 'invalid', id: 'invalid-time' }], usage: [] };
  for (const input of inputs) for (const path of ['/api/public/key-usage/timeline', '/api/public/key-usage/logs']) await compareHttp(route, path, { method: 'POST', body: { token, ...input }, extra });
  await compareHttp(route, '/api/public/key-usage/unknown', { method: 'POST', body: { token }, extra });
});

test('public key usage preserves four-hit limit, fixed deadlines, escalation and cooldown reset', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const request = (options = {}) => compareHttp('handlePublicKeyUsageApi', '/api/public/key-usage', { method: 'POST', body: {}, ip: 'rate-limit-case', ...options });
  for (let i = 0; i < 4; i += 1) assert.deepEqual((await request()).at(-1), ['json', 404, { error: 'not_found' }]);
  assert.deepEqual((await request()).at(-1), ['json', 429, { error: 'rate_limited', retry_after: 60 }]);
  t.mock.timers.setTime(NOW + 10_000);
  const penalized = await request({ malformed: true });
  assert.deepEqual(penalized, [['json', 429, { error: 'rate_limited', retry_after: 50 }]]);
  t.mock.timers.setTime(NOW + 60_000);
  for (let i = 0; i < 4; i += 1) await request();
  assert.deepEqual((await request()).at(-1), ['json', 429, { error: 'rate_limited', retry_after: 300 }]);
  t.mock.timers.setTime(NOW + 360_000 + 60_001);
  for (let i = 0; i < 4; i += 1) await request();
  assert.deepEqual((await request()).at(-1), ['json', 429, { error: 'rate_limited', retry_after: 60 }]);
  // The first forwarded address, not the immediate peer, owns the limiter.
  for (let i = 0; i < 4; i += 1) await request({ forwarded: 'forwarded-shared, proxy', ip: `peer-${i}` });
  assert.deepEqual((await request({ forwarded: 'forwarded-shared, other-proxy', ip: 'new-peer' })).at(-1), ['json', 429, { error: 'rate_limited', retry_after: 60 }]);
});
