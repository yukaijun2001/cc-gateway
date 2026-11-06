import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { handleNewBuildApi } from '../dist/routes/new-build-api.js';
import { accountRuntimeIdentity } from '../dist/domain/account-runtime-client.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/new-build-api-before-typescript.json', import.meta.url), 'utf8'))['new-build-api'];
const location = new URL('../compat/backend/new-build-api.mjs', import.meta.url);
const source = frozen.replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`).replace(/import\((['"])(\.\.?\/[^'"]+)\1\)/g, (_text, _quote, specifier) => `import(${JSON.stringify(new URL(specifier, location).href)})`);
const baseline = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).handleNewBuildApi;
const NOW = Date.parse('2026-10-29T12:00:00Z');
const archived = '11111111-1111-4111-8111-111111111111', other = '22222222-2222-4222-8222-222222222222';
const roles = [{ id: 'admin', role: 'admin' }, { id: 'agent', role: 'vendor', vendor_role: 'agent' }, { id: 'manager', role: 'vendor', vendor_role: 'admin' }, { id: 'vendor', role: 'vendor', vendor_role: 'standard' }, { id: 'observer', role: 'account_viewer' }, { id: 'user', role: 'user' }];
function memory(extra = {}) { return {
  state: { users: [{ id: 'vendor', username: 'supplier' }], vendors: [{ id: 'vendor', username: 'supplier', parent_vendor_id: 'manager', agent_id: 'agent' }, { id: 'child', username: 'child', parent_vendor_id: 'manager', agent_id: 'agent' }],
    oauthAccounts: [{ id: archived, name: 'Archived Claude', owner_user_id: 'vendor', deleted_at: '2026-10-29T01:00:00Z', created_at: '2026-10-01T20:00:00Z', access_token_enc: 'must-not-leak' }, { id: other, name: 'Other', owner_user_id: 'stranger', deleted_at: '2026-10-28T01:00:00Z' }, { id: 'native', inference_backend: 'native' }, { id: 'docker', inference_backend: 'docker' }, { id: 'openai', provider: 'openai', inference_backend: 'docker' }],
    clients: [{ id: 'client', owner_user_id: 'user', allowed_ips: ['127.0.0.0/8'] }], logs: [{ client_id: 'client', client_ip: '127.0.0.1', created_at: new Date(NOW - 1000).toISOString() }, { client_id: 'client', client_ip: '10.0.0.2', created_at: new Date(NOW - 2000).toISOString(), blocked: true }],
    settings: [], proxyTestRuns: [], vendorUsageQueries: [], outboundProxies: [], ...structuredClone(extra) },
  async collection(name) { return structuredClone(this.state[name] || []); }, async find(name, fn = () => true) { return (await this.collection(name)).filter(fn); }, async get(name, id) { return (await this.collection(name)).find(row => row.id === id) || null; },
  async update(name, id, fn) { const i = this.state[name].findIndex(row => row.id === id); if (i < 0) throw Error('missing'); this.state[name][i] = structuredClone(await fn(this.state[name][i])); return structuredClone(this.state[name][i]); },
  async insert(name, row) { (this.state[name] ||= []).push(structuredClone(row)); return row; }, async remove(name, id) { this.state[name] = this.state[name].filter(row => row.id !== id); },
  async transact(fn) { const draft = structuredClone(this.state); const result = await fn(draft); this.state = draft; return result; },
}; }
function normalize(value) { if (Array.isArray(value)) return value.map(normalize); if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)])); return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value) ? '<uuid>' : value; }
async function invoke(fn, pathname, { method = 'GET', user = roles[0], body = {}, state = {} } = {}) {
  const store = memory(state), responses = []; let reads = 0;
  let result;
  try { result = { handled: await fn({ req: { method }, res: {}, url: new URL(pathname, 'http://localhost'), store, u: user,
    json(_res, status, value) { responses.push({ status, body: structuredClone(value) }); }, error(_res, status, code, message) { responses.push({ status, code, message }); },
    async readJson() { reads++; return structuredClone(body); },
  }) }; } catch (error) { result = { error: { name: error.name, message: error.message } }; }
  return normalize({ ...result, responses, reads, state: store.state });
}
async function compare(pathname, options) { const a = await invoke(baseline, pathname, options), b = await invoke(handleNewBuildApi, pathname, options); assert.deepEqual(b, a, pathname); return b; }

test('new-build migration preserves archived-account DTOs, six-role scope, owner roster and route denials', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const user of roles) for (const pathname of ['/admin/archived-accounts', '/api/admin/archived-accounts/owners', '/admin/archived-accounts/' + archived, '/admin/archived-accounts/' + other, '/admin/archived-accounts/unknown', '/admin/archived-accounts/owners/extra', '/admin/archived-accounts/' + archived + '/extra']) for (const method of ['GET', 'HEAD', 'POST']) await compare(pathname, { user, method });
  for (const query of ['owner=__platform__', 'owner=unknown', 'owner=vendor', 'query=Claude', 'created_from=2026-10-02&created_to=2026-10-02', 'created_from=bad', 'created_to=bad', 'created_from=', 'page=0', 'page=1.1', 'page=2', 'page_size=10', 'page_size=50']) for (const user of [roles[0], roles[2]]) await compare('/admin/archived-accounts?' + query, { user });
  const roster = await compare('/admin/archived-accounts/owners', { user: roles[2] }); assert.deepEqual(roster.responses[0].body.items.map(row => row.id), []);
  const liveOwners = await invoke(handleNewBuildApi, '/admin/archived-accounts/owners', { state: { settings: [{ id: 's', key: 'replica_summaries', value: { owners: { items: [{ id: 'captured', custom: true }] } } }] } });
  assert.deepEqual(liveOwners.responses[0].body.items, [{ id: 'vendor', username: 'supplier' }]);
  const dto = await compare('/admin/archived-accounts/' + archived); assert.equal(dto.responses[0].body.access_token_enc, undefined);
});

test('new-build migration preserves settings writes, defaults, validation and inspection DTOs', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const method of ['GET', 'HEAD', 'POST', 'DELETE']) await compare('/admin/proxy-error-events/settings', { method });
  for (const method of ['PUT', 'PATCH']) for (const body of [{}, { level: 'WARN', retention_days: 365 }, { level: 'trace' }, { retention_days: 0 }, { retention_days: 1.5 }, { retention_days: 366 }]) for (const state of [{}, { settings: [{ id: 'setting', key: 'proxy_error_events', value: { level: 'debug', custom: true } }] }]) await compare('/admin/proxy-error-events/settings', { method, body, state });
  for (const path of ['/admin/proxy-error-events', '/admin/proxy-error-events?page=2&limit=12', '/admin/proxy-error-events/summary?window=7d&since=a&until=b', '/admin/proxy-error-events/missing', '/admin/claude-openai-model-mappings', '/admin/claude-openai-model-mappings/one', '/unmatched']) for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) await compare(path, { method });
});

test('archived owners ignore captured snapshots and derive every role scope from real archived accounts', async () => {
  const state = {
    users: [{ id: 'vendor', username: 'supplier' }, { id: 'stranger', username: 'other-tenant' }],
    settings: [{ id: 'snapshot', key: 'replica_summaries', value: {
      owners: { items: [{ id: 'stranger', username: 'other-tenant' }, { id: 'nonexistent', username: 'stale-owner' }] },
    } }],
  };
  for (const user of roles) {
    const response = await invoke(handleNewBuildApi, '/admin/archived-accounts/owners', { user, state });
    const expected = user.role === 'admin' ? ['stranger', 'vendor'] : user.id === 'vendor' ? ['vendor'] : [];
    assert.deepEqual(response.responses[0].body.items.map(row => row.id).sort(), expected, user.id);
  }
});

test('new-build migration preserves proxy/query delegation, role gates and reauthorization routing', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const user of roles) for (const path of ['/admin/outbound-proxies/test-runs', '/admin/outbound-proxies/test-runs/latest', '/admin/outbound-proxies/test-runs/missing', '/admin/vendor-usage/queries', '/admin/vendor-usage/queries/missing', '/admin/oauth-accounts/a/reauthorize/run', '/admin/oauth-accounts/a/reauthorize/exchange', '/admin/oauth-accounts/a/reauthorize/session_key']) for (const method of ['GET', 'HEAD', 'DELETE']) await compare(path, { user, method });
  for (const user of roles) {
    await compare('/admin/outbound-proxies/test-runs', { user, method: 'POST', body: { scope: 'selected', proxy_ids: [] } });
    await compare('/admin/vendor-usage/queries', { user, method: 'POST', body: { granularity: 'invalid' } });
    await compare('/admin/oauth-accounts/a/reauthorize/run', { user, method: 'POST' });
    await compare('/admin/oauth-accounts/a/reauthorize/exchange', { user, method: 'POST' });
  }
});

test('new-build migration preserves client source-IP aggregation, permissions and time ranges', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const user of roles) for (const query of ['', '?days=0', '?days=999', '?days=NaN', '?days=1.9']) for (const method of ['GET', 'HEAD', 'POST']) await compare('/clients/client/ips' + query, { user, method });
  await compare('/clients/missing/ips'); await compare('/clients/%ZZ/ips');
  const result = await compare('/clients/client/ips', { user: roles[5] }); assert.equal(result.responses[0].body.total, 2); assert.equal(result.responses[0].body.ips[0].in_allowlist, true);
});

test('new-build Docker console preserves actual controller requests, status/session/log DTOs and dependency failures', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const before = { base: process.env.ACCOUNT_RUNTIME_CONTROLLER_URL, token: process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN };
  t.after(() => { for (const [name, value] of [['ACCOUNT_RUNTIME_CONTROLLER_URL', before.base], ['ACCOUNT_RUNTIME_CONTROL_TOKEN', before.token]]) { if (value === undefined) delete process.env[name]; else process.env[name] = value; } });
  const seen = []; const controller = createServer((req, res) => { seen.push({ method: req.method, url: req.url, auth: req.headers['x-account-runtime-control-token'] }); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(req.url.includes('/logs') ? { available: true, entries: [{ id: 'row', text: 'worker ready' }] } : { running: true, ready: true, restart_count: 2, worker_pid: 123 })); });
  await new Promise(resolve => controller.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => controller.close(resolve)));
  process.env.ACCOUNT_RUNTIME_CONTROLLER_URL = `http://127.0.0.1:${controller.address().port}`; process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN = 'test-only-control-token-'.repeat(2);
  const session = `account-${accountRuntimeIdentity('docker').slice(0, 24)}`;
  for (const user of roles) for (const id of ['missing', 'native', 'openai', 'docker']) await compare(`/admin/docker-console/${id}/sessions`, { user });
  for (const [suffix, method] of [['sessions', 'HEAD'], ['sessions/0/restart', 'POST'], ['sessions/0/remove', 'POST'], ['sessions/1/restart', 'POST'], ['container/restart', 'POST'], ['ws-ticket', 'POST'], ['logs/unknown', 'GET'], ['logs/wire', 'GET'], ['logs/logs', 'GET'], [`logs/logs?session=${session}`, 'GET'], [`logs/logs/row?session=${session}&tail=3`, 'HEAD'], [`logs/logs/missing?session=${session}`, 'GET'], ['unknown', 'DELETE']]) {
    const start = seen.length; await compare(`/admin/docker-console/docker/${suffix}`, { method }); const calls = seen.slice(start); if (calls.length) assert.deepEqual(calls.slice(calls.length / 2), calls.slice(0, calls.length / 2));
  }
  assert.ok(seen.some(row => row.url.endsWith('/restart') && row.method === 'POST')); assert.ok(seen.some(row => row.url.endsWith('/logs?tail=1000')));
  delete process.env.ACCOUNT_RUNTIME_CONTROLLER_URL; await compare('/admin/docker-console/docker/sessions');
});
