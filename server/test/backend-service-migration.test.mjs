import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as migrated from '../dist/services/backend-service.js';
import { COLLECTIONS } from '../dist/domain/schema.js';
import { createClientHttpHandler } from '../dist/routes/client-http.js';

// A frozen copy of the actual pre-migration service, not a rewritten oracle.
const source = JSON.parse(await readFile(new URL('./fixtures/backend-service-before-typescript.json', import.meta.url), 'utf8'));
const originalLocation = new URL('../compat/backend/service.mjs', import.meta.url);
const original = await import(`data:text/javascript;base64,${Buffer.from(source.replace(/from (["'])(\.\.?\/[^"']+)\1/g,
  (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, originalLocation).href)}`)).toString('base64')}`);
const now = Date.parse('2026-10-29T01:02:03.000Z');
const env = { NODE_ENV: 'test', JWT_SECRET: 'service-migration-test-key-at-least-32-bytes' };
const actors = [
  { id: 'root', username: 'root', role: 'admin' },
  { id: 'agent', username: 'agent', role: 'vendor', vendor_role: 'agent' },
  { id: 'manager', username: 'manager', role: 'vendor', vendor_role: 'admin' },
  { id: 'vendor', username: 'vendor', role: 'vendor', vendor_role: 'standard', parent_vendor_id: 'manager' },
  { id: 'viewer', username: 'viewer', role: 'account_viewer' },
  { id: 'user', username: 'user', role: 'user' },
];
function repository(extra = {}) {
  const state = { schema_version: 1, updated_at: '2026-10-29', ...Object.fromEntries(COLLECTIONS.map(name => [name, []])),
    users: actors.map(row => ({ ...row, email: `${row.id}@example.test`, permissions: [], status: 'active', login_kinds: ['user', 'admin'] })),
    groups: [{ id: 'group', name: 'Assigned', owner_user_id: 'vendor', cost_multiplier: '0.500', vendor_assignable: true }, { id: 'default', name: 'Default', is_default: true }],
    clients: [{ id: 'client', owner_user_id: 'user', group_id: 'group', name: 'Existing', status: 'active', token_hash: 'hidden', quota_usd: 20, spend_usd: 0, allowed_ips: [] }],
    oauthAccounts: [{ id: 'account', owner_user_id: 'vendor', group_id: 'group', provider: 'anthropic', auth_kind: 'oauth', inference_backend: 'native', status: 'active', account_type: 'fable', access_token_enc: 'hidden', usage_windows: { seven_day: { utilization: 5 } } }, { id: 'not-claude', provider: 'other', status: 'active' }],
    outboundProxies: [{ id: 'proxy', name: 'Existing', owner_user_id: 'vendor', host: '127.0.0.1', enabled: true }], ...structuredClone(extra) };
  return {
    state, async init() {}, async read() { return structuredClone(this.state); },
    async collection(name) { return structuredClone(this.state[name] || []); },
    async find(name, predicate = () => true) { return structuredClone((this.state[name] || []).filter(predicate)); },
    async get(name, id) { return structuredClone(this.state[name]?.find(row => row.id === id) ?? null); },
    async insert(name, row) { this.state[name].push(structuredClone(row)); return structuredClone(row); },
    async update(name, id, update) { const i = this.state[name].findIndex(row => row.id === id); if (i < 0) throw new Error('not found'); const next = typeof update === 'function' ? update(this.state[name][i]) : { ...this.state[name][i], ...update }; this.state[name][i] = structuredClone(next); return structuredClone(next); },
    async remove(name, id) { const i = this.state[name].findIndex(row => row.id === id); if (i < 0) throw new Error('not found'); return this.state[name].splice(i, 1)[0]; },
    async transact(fn) { const copy = structuredClone(this.state); const result = await fn(copy); this.state = copy; return structuredClone(result); },
  };
}
function stable(value, mapping = new Map()) {
  if (typeof value === 'string') {
    let kind;
    if (/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value)) kind = 'uuid';
    else if (/^(sk-|verify_|eyJ)/.test(value)) kind = 'token';
    else if (/^[0-9a-f]{64}$/.test(value)) kind = 'hash';
    else if (/^\$2b\$12\$/.test(value)) kind = 'bcrypt';
    if (kind) { if (!mapping.has(value)) mapping.set(value, `<${kind}-${mapping.size}>`); return mapping.get(value); }
  }
  if (value instanceof Map) return stable([...value], mapping);
  if (Array.isArray(value)) return value.map(item => stable(item, mapping));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stable(item, mapping)]));
  return value;
}
function withoutClientDisplayMetadata(value) {
  if (Array.isArray(value)) return value.map(withoutClientDisplayMetadata);
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Map) return new Map([...value].map(([key, item]) => [key, withoutClientDisplayMetadata(item)]));
  const copy = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutClientDisplayMetadata(item)]));
  // The new DTO and persisted prefix are deliberate additions; preserve the
  // legacy differential check for every other client and audit field.
  if ('owner_user_id' in copy && 'group_id' in copy && 'quota_usd' in copy && 'name' in copy) {
    delete copy.group_name;
    delete copy.token_preview;
    delete copy.token_prefix;
  }
  if (copy.action === 'rotate_client' && Array.isArray(copy.details?.fields)) copy.details.fields = copy.details.fields.filter(field => field !== 'token_prefix');
  return copy;
}
async function outcome(operation) {
  try { return { value: await operation() }; }
  catch (error) { return { error: { name: error.name, status: error.status, code: error.code, message: error.message, details: error.details } }; }
}
async function compare(operation, extra = {}) {
  const results = [];
  for (const implementation of [original, migrated]) {
    const store = repository(extra), service = new implementation.BackendService(store, { env, clock: () => now });
    const result = await outcome(() => operation(service, store));
    results.push(stable(withoutClientDisplayMetadata({ result, state: store.state })));
  }
  // Current login/me DTOs expose live effective policy capabilities. Compare
  // the legacy identity fields separately; dedicated hierarchy regressions
  // verify these deliberately added fields and permission revocation.
  if (results[1].result.value?.role === 'vendor' && results[1].result.value.effective_account_policy_access !== undefined) {
    const row = results[1].result.value;
    assert.equal(row.can_view_account_policy, row.effective_account_policy_access !== 'hidden');
    assert.equal(row.can_edit_account_policy, row.effective_account_policy_access === 'edit');
    for (const key of ['effective_account_policy_access', 'can_view_account_policy', 'can_edit_account_policy', 'can_delegate_account_policy']) {
      if (!(key in results[0].result.value)) delete row[key];
    }
  }
  assert.deepEqual(results[1], results[0]);
  return results[1].result;
}

test('client list HTTP exposes the assigned group name, follows renames, and preserves user isolation', async () => {
  const store = repository({ clients: [
    { id: 'mine', owner_user_id: 'user', name: 'Mine', status: 'active', group_id: 'group', token_hash: 'private' },
    { id: 'auto', owner_user_id: 'user', name: 'Auto', status: 'active', group_id: null, token_hash: 'private' },
    { id: 'other', owner_user_id: 'vendor', name: 'Other', status: 'active', group_id: 'default', token_hash: 'private' },
  ] });
  const backend = new migrated.BackendService(store, { env, clock: () => now });
  const output = [];
  const handler = createClientHttpHandler({ backend, json: (_res, status, value) => output.push({ status, value }),
    error: (_res, status, code) => { throw new Error(`${status} ${code}`); },
    readJson: async () => ({}), backendError: (_res, cause) => { throw cause; } });
  const list = async actor => { await handler({ method: 'GET' }, {}, actor, new URL('http://localhost/api/clients')); return output.pop(); };
  let reply = await list(actors[5]);
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.value.map(client => client.id), ['mine', 'auto']);
  assert.equal(reply.value[0].group_name, 'Assigned');
  assert.equal(reply.value[1].group_name, null);
  assert.ok(reply.value.every(client => !('token_hash' in client)));
  await store.update('groups', 'group', { name: 'Renamed' });
  reply = await list(actors[5]);
  assert.equal(reply.value[0].group_name, 'Renamed');
  assert.equal((await list(actors[0])).value.find(client => client.id === 'other').group_name, 'Default');
});

test('new and rotated client tokens persist only a short preview while legacy keys remain usable', async () => {
  const store = repository();
  const legacyToken = 'sk-fixture-legacy';
  await store.update('clients', 'client', { token_hash: createHash('sha256').update(legacyToken).digest('hex') });
  const backend = new migrated.BackendService(store, { env, clock: () => now });
  const admin = actors[0];
  const created = await backend.createClient(admin, { name: 'New', group_id: 'group' });
  const raw = created.token;
  assert.match(raw, /^sk-/);
  assert.equal(created.token_preview, `${raw.slice(0, 10)}…`);
  assert.equal((await store.get('clients', created.id)).token_prefix, raw.slice(0, 10));
  assert.equal('token' in (await store.get('clients', created.id)), false);
  let listed = (await backend.listClients(admin)).find(client => client.id === created.id);
  assert.equal(listed.group_name, 'Assigned');
  assert.equal(listed.token_preview, `${raw.slice(0, 10)}…`);
  assert.equal('token' in listed, false);
  assert.equal('token_hash' in listed, false);
  assert.equal((await backend.authenticateClientToken(raw)).id, created.id);
  assert.equal((await backend.getClient(admin, 'client')).token_preview ?? null, null, 'hash-only legacy keys cannot be reconstructed');
  assert.equal((await backend.authenticateClientToken(legacyToken)).id, 'client');
  const rotated = await backend.rotateClient(admin, created.id);
  assert.notEqual(rotated.token, raw);
  assert.equal(rotated.token_preview, `${rotated.token.slice(0, 10)}…`);
  assert.equal(await backend.authenticateClientToken(raw), null);
  assert.equal((await backend.authenticateClientToken(rotated.token)).id, created.id);
  listed = (await backend.listClients(admin)).find(client => client.id === created.id);
  assert.equal(listed.token_preview, `${rotated.token.slice(0, 10)}…`);
});

test('backend migration preserves six-role permission boundaries, projections and every local resource family', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const actor of [null, ...actors]) {
    const operations = [
      s => s.listUsers(actor, { expand: 'clients' }), s => s.updateUser(actor, 'user', { permissions: ['read', 'read'] }),
      s => s.setUserRole(actor, 'user', 'vendor'), s => s.setUserStatus(actor, 'user', 'disabled'),
      s => s.listClients(actor), s => s.getClient(actor, 'client'), s => s.createClient(actor, { name: 'New' }),
      s => s.updateClient(actor, 'client', { quota_usd: 3 }), s => s.setClientStatus(actor, 'client', 'disabled'),
      s => s.deleteClient(actor, 'client'), s => s.rotateClient(actor, 'client'), s => s.approveClient(actor, 'client'),
      s => s.listGroups(actor), s => s.createGroup(actor, { name: 'New', cost_multiplier: 0.5 }),
      s => s.updateGroup(actor, 'group', { cost_multiplier: 2 }), s => s.deleteGroup(actor, 'group'),
      s => s.listLogs(actor), s => s.usage(actor), s => s.vendorUsage(actor), s => s.listVendors(actor, { includeUsage: true }),
      s => s.updateVendor(actor, 'vendor', { permissions: ['view', 'view'], status: 'active' }), s => s.deleteVendor(actor, 'vendor'),
      s => s.listOAuthAccounts(actor), s => s.createOAuthAccount(actor, { email: 'new@example.test' }),
      s => s.updateOAuthAccount(actor, 'account', { label: 'Updated' }), s => s.deleteOAuthAccount(actor, 'account'),
      s => s.oauthAction(actor, 'account', 'clear-error'), s => s.oauthSummary(actor), s => s.oauthUsageWindows(actor),
      s => s.oauthEffectiveCapacity(actor), s => s.listProxies(actor), s => s.createProxy(actor, { host: '127.0.0.1', password: 'must-not-persist' }),
      s => s.updateProxy(actor, 'proxy', { name: 'Changed' }), s => s.deleteProxies(actor, ['proxy']), s => s.audit(actor), s => s.me(actor),
    ];
    for (const operation of operations) await compare(operation);
  }
});

test('backend migration preserves validation order, invalid/coerced inputs and mutation/audit details', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const admin = actors[0], user = actors[5];
  for (const role of [null, {}, 'unknown', 'user']) await compare(s => s.setUserRole(admin, 'user', role));
  for (const status of [null, {}, 'unknown', 'disabled']) await compare(s => s.setClientStatus(admin, 'client', status));
  for (const patch of [{ allowed_ips: ['127.0.0.1/32'], ip_allowlist_mode: 'enforce' }, { allowed_ips: [], ip_allowlist_mode: 'enforce' }, { allowed_ips: ['bad'] }, { allowed_ips: ['1.2.3.4/33'] }, { allowed_ips: ['::1/129'] }, { allowed_ips: 'not-array' }, { ip_allowlist_mode: {} }, { quota_usd: 'bad', quota_5h_usd: -4 }]) await compare(s => s.updateClient(admin, 'client', patch));
  for (const patch of [{ permissions: {} }, { email: ' ROOT@EXAMPLE.TEST ' }, { username: ' ROOT ' }, { name: 'Retained' }]) await compare(s => s.updateUser(admin, 'user', patch));
  for (const cost_multiplier of [-1, 0, 0.1, '0.5', 10, 11, 'bad']) {
    await compare(s => s.createGroup(admin, { name: 'Test', cost_multiplier }));
    await compare(s => s.updateGroup(admin, 'group', { cost_multiplier }));
  }
  for (const input of [{ provider: 'other' }, { auth_kind: 'api_key' }, { inference_backend: 'bad' }, { access_token: 'not-a-token' }]) await compare(s => s.createOAuthAccount(user, input));
  await compare(s => s.updateMe(user, { username: ' User ', email: ' NEW@EXAMPLE.TEST ', role: 'admin', locale: 'en' }));
  await compare(async s => { const group = await s.createGroup(admin, { name: 'New' }); const updated = await s.updateGroup(admin, group.id, { cost_multiplier: '0.25' }); const removed = await s.deleteGroup(admin, group.id); return { group, updated, removed, health: await s.health() }; });
  await compare(async s => { const created = await s.createCollection('policyTemplates', { id: 'template', name: 'One' }); const updated = await s.updateCollection('policyTemplates', created.id, { name: 'Two' }); return { created, updated, removed: await s.deleteCollection('policyTemplates', created.id) }; });
  await compare(s => s.updateCollection('oauthAccounts', 'not-claude', { label: 'Cannot expose' }));
  await compare(s => s.listCollection('oauthAccounts', { query: 'example', sortBy: 'id', direction: 'desc', limit: 2 }));
  await compare(s => s.deleteGroup(admin, 'default'));
});

test('backend migration preserves usage/cache/multiplier aggregation, blocked requests and log cursors', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  await compare(async s => {
    const rows = [];
    for (const input of [
      { user_id: 'user', client_id: 'client', request_model: 'claude-opus', spend_usd: '2.5', official_usd: '5', input_tokens: '3', output_tokens: 4, cache_creation_input_tokens: 5, cache_read_input_tokens: 6, trace_id: 'one' },
      { user_id: 'user', client_id: 'client', request_model: 'claude-sonnet', spend_usd: 0, blocked: true, trace_id: 'blocked', client_ip: '::ffff:192.0.2.1' },
      { user_id: 'vendor', client_id: 'client', request_model: 'fable', spend_usd: 1.2, trace_id: 'two' },
    ]) rows.push(await s.appendRequest(input));
    rows.push(await s.appendUsage({ user_id: 'user', client_id: 'client', spend_usd: 0.25, created_at: '2026-10-28T02:00:00.000Z' }));
    const first = await s.listLogs(actors[0], { limit: 1 });
    return { rows, amounts: await s.clientUsageAmounts(), client: await s.getClient(actors[5], 'client'), clients: await s.listClients(actors[0]), first,
      next: await s.listLogs(actors[0], { cursor_id: first.cursor?.id, limit: 1 }),
      usage: await s.usage(actors[0], { since: '2026-10-28', until: '2026-11-01', granularity: 'day' }),
      vendor: await s.vendorUsage(actors[3]), userLogs: await s.listLogs(actors[5]), blocked: await s.listLogs(actors[0], { blocked: 'true' }) };
  });
});

test('backend migration preserves verification consumption, registration token binding and session revocation', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  await compare(async (s, store) => {
    const issued = await s.issueEmailVerification(' USER@example.test ', { exposeCode: true, enforceCooldown: true });
    const cooldown = await outcome(() => s.issueEmailVerification('user@example.test', { enforceCooldown: true }));
    const wrong = await outcome(() => s.verifyCode('user@example.test', '999999'));
    const logged = await s.verifyCode('user@example.test', issued.code);
    assert.equal(logged.user.id, 'user');
    assert.equal(store.state.sessions[0].token_hash, createHash('sha256').update(logged.access_token).digest('hex'));
    const replay = await outcome(() => s.verifyCode('user@example.test', issued.code));
    const resolved = await s.resolveSession(logged.access_token, { touch: true });
    const refreshed = await s.refreshSession(logged.access_token);
    assert.equal(await s.resolveSession(logged.access_token), null);
    const revoked = await s.revokeSession(refreshed);
    assert.equal(await s.resolveSession(refreshed), null);
    return { issued, cooldown, wrong, logged, replay, resolved, refreshed, revoked };
  });
  await compare(async s => {
    const issued = await s.issueEmailVerification('new@example.test', { exposeCode: true });
    const verified = await s.verifyEmailCode('new@example.test', issued.code);
    const mismatch = await outcome(() => s.register({ email: 'other@example.test', username: 'new', verified_token: verified.verified_token }));
    const registered = await s.register({ email: 'new@example.test', username: 'new', verified_token: verified.verified_token });
    const duplicate = await outcome(() => s.register({ email: 'new@example.test', username: 'new', verified_token: verified.verified_token }));
    return { issued, verified, mismatch, registered, duplicate };
  });
  await compare(async (s, store) => { await s.issueEmailVerification('user@example.test'); store.state.users.find(row => row.id === 'user').status = 'disabled'; return outcome(() => s.verifyCode('user@example.test', '000000')); });
  await compare(async s => { await s.issueEmailVerification('user@example.test'); const attempts = []; for (let n = 0; n < 6; n++) attempts.push(await outcome(() => s.verifyCode('user@example.test', '999999'))); return attempts; });
});

test('backend migration keeps password validation/bcrypt and initial-user bootstrap semantics', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const value of [null, 'short', 'x'.repeat(129), '界'.repeat(25)]) {
    assert.deepEqual(await outcome(() => migrated.hashPassword(value)), await outcome(() => original.hashPassword(value)));
  }
  for (const implementation of [original, migrated]) {
    const hash = await implementation.hashPassword('password-for-migration');
    assert.equal(await implementation.verifyPassword('password-for-migration', hash), true);
    assert.equal(await implementation.verifyPassword('wrong', hash), false);
  }
  await compare(async s => {
    const registered = await s.register({ username: 'new', email: 'new@example.test', password: 'password-for-migration' });
    const logged = await s.login({ identifier: ' NEW@EXAMPLE.TEST ', password: 'password-for-migration' });
    const wrong = await outcome(() => s.login({ identifier: 'new', password: 'wrong' }));
    return { registered, logged, wrong };
  });
  const results = [];
  for (const implementation of [original, migrated]) {
    const store = repository({ users: [], groups: [] });
    const service = new implementation.BackendService(store, { clock: () => now, env: { ...env, OFFLINE_ADMIN_ID: 'configured', OFFLINE_ADMIN_IDENTIFIER: 'operator', OFFLINE_ADMIN_ROLE: 'admin', OFFLINE_ADMIN_PASSWORD: 'password-for-migration' } });
    await service.init(); await service.init();
    assert.equal(store.state.users.length, 1); assert.equal(store.state.groups.length, 1);
    results.push(stable(store.state));
  }
  assert.deepEqual(results[1], results[0]);
});

test('backend migration retains BillingService delegation arguments and exact returned identity', async () => {
  const methods = ['listPlans', 'createPlan', 'updatePlan', 'deletePlan', 'listSubscriptions', 'previewSubscription', 'subscribe', 'activateOrder', 'getOrder', 'billing', 'listPendingOrders', 'previewGrantSubscription', 'grantSubscription', 'updateSubscription', 'revokeSubscription', 'adjustQuotaBalance', 'paymentConfiguration'];
  for (const method of methods) {
    const results = [];
    for (const implementation of [original, migrated]) {
      const service = new implementation.BackendService(repository(), { env, clock: () => now });
      const calls = [], marker = { marker: method };
      service.billingDomain[method] = function (...args) { assert.equal(this, service.billingDomain); calls.push(args); return marker; };
      const returned = await service[method](actors[0], 'resource', { value: 'original' });
      assert.equal(returned, marker); results.push(calls);
    }
    assert.deepEqual(results[1], results[0], method);
  }
});

test('paged clients HTTP preserves billing, six-role ownership, deletion filtering, and legacy arrays', async () => {
  const rows = [
    ...actors.map(actor => ({ id: `key-${actor.id}`, owner_user_id: actor.id, name: actor.id, status: 'active', group_id: 'group', token_hash: 'never-expose', spend_usd: 0 })),
    { id: 'user-extra', owner_user_id: 'user', name: 'Extra', status: 'active', group_id: 'group', token_hash: 'never-expose', spend_usd: 3 },
    { id: 'user-deleted', owner_user_id: 'user', name: 'Deleted', group_id: 'group', deleted_at: '2026-11-01T00:00:00Z' },
  ];
  const store = repository({ clients: rows });
  const service = new migrated.BackendService(store, { env, clock: () => now });
  await service.appendRequest({ user_id: 'user', client_id: 'key-user', request_model: 'claude-opus', spend_usd: 2.5, official_usd: 5, trace_id: 'pagination-billing' });
  const output = [];
  const handler = createClientHttpHandler({ backend: service, json: (_res, status, value) => output.push({ status, value }),
    error: (_res, status, code) => output.push({ status, value: code }), readJson: async () => ({}),
    backendError: (_res, cause) => output.push({ status: cause.status, value: cause.code }) });
  const list = async (actor, query = '') => {
    await handler({ method: 'GET' }, {}, actor, new URL('http://localhost/api/clients' + query));
    return output.pop();
  };
  for (const actor of actors) {
    const legacy = await list(actor);
    const reply = await list(actor, '?page_mode=1&page=1&limit=100');
    assert.equal(reply.status, 200);
    assert.deepEqual(reply.value.items, legacy.value);
    assert.equal(reply.value.total, legacy.value.length);
    assert.equal(reply.value.page, 1);
    if (actor.role !== 'admin') assert.ok(reply.value.items.every(row => row.owner_user_id === actor.id));
    assert.ok(reply.value.items.every(row => !('token_hash' in row) && !('token' in row)));
  }
  const second = (await list(actors[5], '?page_mode=1&page=999&limit=1')).value;
  assert.equal(second.page, 2); assert.equal(second.total, 2); assert.equal(second.items[0].id, 'user-extra');
  const all = (await list(actors[5], '?page_mode=1&include_deleted=1')).value;
  assert.equal(all.total, 3);
  const invalid = (await list(actors[5], '?page_mode=1&page=NaN&limit=NaN')).value;
  assert.equal(invalid.page, 1); assert.equal(invalid.limit, 100);
  const page = (await list(actors[5], '?page_mode=1')).value;
  assert.equal(page.items.find(row => row.id === 'key-user').spend_usd, (await service.getClient(actors[5], 'key-user')).spend_usd);
  assert.equal((await list(null, '?page_mode=1')).status, 401);
});
