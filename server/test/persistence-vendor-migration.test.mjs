import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { once } from 'node:events';
import { createDatabasePool } from '../dist/db/pool.js';

const runtimeDirectory = new URL('../compat/backend/', import.meta.url);
const runtimeRequire = createRequire(new URL('../../src/package.json', import.meta.url));
async function pair(name) {
  let source = JSON.parse(await readFile(new URL(`./fixtures/${name}-before-typescript.json`, import.meta.url), 'utf8'));
  source = source.replace(/from (["'])(\.[^"']+)\1/g, (_match, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, runtimeDirectory).href)}`);
  if (name === 'adapters') source = source.replace('import("redis")', `import(${JSON.stringify(pathToFileURL(runtimeRequire.resolve('redis')).href)})`);
  return Promise.all([import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`), import(`../dist/domain/${name}.js`)]);
}
async function result(run) {
  try { return { value: await run() }; }
  catch (error) { return { error: { name: error?.name, message: error?.message, code: error?.code, details: error?.details } }; }
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function stable(value) {
  if (typeof value === 'string' && uuid.test(value)) return '<generated-uuid>';
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, stable(child)]));
  return value;
}

test('policy/options migration retains defaults, extension values and original reset behavior', async () => {
  const [old, current] = await pair('account-policy-templates');
  assert.deepEqual(current.DEFAULT_ACCOUNT_OPTIONS, old.DEFAULT_ACCOUNT_OPTIONS);
  assert.deepEqual(current.DEFAULT_ACCOUNT_POLICY, old.DEFAULT_ACCOUNT_POLICY);
  for (const input of [null, undefined, [], 5, '', {}, { weight: '2', extension: { unchanged: true } }, {
    validate: { body: 'noncanonical' }, clean: { blockedAnthropicBetaFlags: [' foo ', 'foo', 'invalid flag', 12, '', 'a'.repeat(129)] },
    promptEnv: { CWD: { value: 'discarded' } }, promptOverride: { tools: true },
    override: { userAgent: { mode: 'replace', extension: 1 }, extraHeaders: { 'x-test': 'kept' } },
    events: { emitTengu: null }, billing: { minCacheCreationTokens: 'legacy' }, canonicalCcMessages: 'false', extension: [1, 2],
  }]) {
    for (const name of ['normalizeAccountOptions', 'normalizeAccountPolicy']) assert.deepEqual(await result(() => current[name](input)), await result(() => old[name](input)), name);
  }
  for (const summary of [false, true]) {
    const template = { id: 'p', rules: { ignored: true }, policy: { weight: 20 }, account_options: { canonicalCcMessages: false }, extension: 'retained' };
    assert.deepEqual(current.policyTemplateView(template, { summary }), old.policyTemplateView(template, { summary }));
  }
  const body = { name: 55, group_ids: [1, null, 'g'], description: '', is_default: true, unexpected: 'not copied', rules: 'obsolete' };
  assert.deepEqual(current.templateInput(body, { id: 'existing', retained: true, is_default: false }), old.templateInput(body, { id: 'existing', retained: true, is_default: false }));
});

test('adapter configuration, null cache, Redis codec and TTL calls retain legacy behavior', async () => {
  const modules = await pair('adapters');
  const outcomes = [];
  for (const mod of modules) {
    const calls = [], values = new Map();
    const client = { isOpen: false,
      async connect() { calls.push(['connect']); this.isOpen = true; },
      async get(key) { calls.push(['get', key]); return values.get(key) ?? null; },
      async set(key, value, options) { calls.push(['set', key, value, options]); values.set(key, value); },
      async del(key) { calls.push(['del', key]); return +values.delete(key); },
      async ping() { return 'PONG'; }, async quit() { calls.push(['quit']); this.isOpen = false; },
    };
    const cache = new mod.RedisCache(undefined, { client, keyPrefix: 'test:' });
    const results = [];
    for (const value of [null, false, 0, 'plain', '{bad json', '12', { amount: '0.50' }, ['x']]) {
      for (const ttl of [0, 0.1, 12.9, -1]) { await cache.set('k', value, ttl); results.push(await cache.get('k')); }
    }
    results.push(await cache.get('absent'), await cache.del('k'), await cache.ping());
    await cache.close();
    for (const env of [{}, { NODE_ENV: 'production' }, { STORAGE_BACKEND: 'postgres' }, { DATABASE_URL: 'postgres://example.invalid/unused', POSTGRES_POOL_MAX: '7' }]) {
      results.push(await result(() => { const store = mod.createConfiguredStore({ dataFile: '/tmp/gateway-not-opened.json', env }); return { name: store.constructor.name, poolOptions: store.poolOptions, filePath: store.filePath }; }));
    }
    const nullCache = new mod.NullCache();
    results.push(await nullCache.get(), await nullCache.set('x', { retained: 1 }), await nullCache.del(), await nullCache.ping());
    results.push(await result(() => new mod.RedisCache()), await result(() => new mod.PostgresStore()));
    outcomes.push({ calls, results });
  }
  assert.deepEqual(outcomes[1], outcomes[0]);
});

test('Postgres adapter preserves rollback/release and database error classification', async () => {
  const modules = await pair('adapters');
  for (const code of ['42P01', '28P01', '3D000', 'ECONNREFUSED', 'ENOTFOUND', 'other']) {
    const outcomes = [];
    for (const mod of modules) {
      const calls = [];
      const client = { async query(sql) { calls.push(sql); if (sql.includes('SELECT')) throw Object.assign(new Error('controlled failure'), { code }); }, release() { calls.push('release'); } };
      const store = new mod.PostgresStore(null, { pool: { async connect() { return client; } } });
      store.loaded = true;
      outcomes.push({ result: await result(() => store.collection('users')), calls });
    }
    assert.deepEqual(outcomes[1], outcomes[0]);
    assert.equal(outcomes[1].calls.at(-2), 'ROLLBACK');
    assert.equal(outcomes[1].calls.at(-1), 'release');
  }
});

test('moved Redis adapter resolves the existing package and talks to a real isolated Redis', async t => {
  const modules = await pair('adapters');
  const server = net.createServer(); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port; await new Promise(resolve => server.close(resolve));
  const directory = await mkdtemp(path.join(tmpdir(), 'gateway-redis-migration-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const process = spawn('redis-server', ['--bind', '127.0.0.1', '--port', String(port), '--save', '', '--appendonly', 'no', '--dir', directory], { stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(async () => { if (process.exitCode === null) { process.kill('SIGTERM'); await once(process, 'exit'); } });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Redis did not start')), 5000);
    process.once('error', error => { clearTimeout(timer); reject(error); });
    process.once('exit', code => { clearTimeout(timer); reject(new Error(`Redis exited ${code}`)); });
    process.stdout.on('data', chunk => { if (String(chunk).includes('Ready to accept connections')) { clearTimeout(timer); resolve(); } });
  });
  for (const [index, mod] of modules.entries()) {
    const cache = new mod.RedisCache(`redis://127.0.0.1:${port}`, { keyPrefix: `migration-${index}:` });
    try {
      assert.equal(await cache.ping(), 'PONG');
      const value = { money: '0.50', tokens: 100, enabled: false };
      await cache.set('persistent', value); assert.deepEqual(await cache.get('persistent'), value);
      await cache.set('expiring', 'short', 25);
      await new Promise(resolve => setTimeout(resolve, 60));
      assert.equal(await cache.get('expiring'), null);
      assert.equal(await cache.del('persistent'), 1);
    } finally { await cache.close(); }
  }
});

test('Postgres adapter migration has equal real transactions, rollback, update/remove and snapshots', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const modules = await pair('adapters');
  const control = createDatabasePool(process.env.TEST_DATABASE_URL);
  const outcomes = [];
  try {
    for (const [index, mod] of modules.entries()) {
      const schema = `adapter_${randomUUID().replaceAll('-', '')}`;
      await control.query(`CREATE SCHEMA "${schema}"`);
      const pool = createDatabasePool(process.env.TEST_DATABASE_URL, { options: `-c search_path=${schema},public` });
      const store = new mod.PostgresStore(null, { pool });
      try {
        await Promise.all([store.init(), store.init()]);
        const id = '11111111-1111-4111-8111-111111111111';
        await store.insert('settings', { id, key: 'adapter_test', value: { count: 0, amount: '0.50' } });
        await Promise.all(Array.from({ length: 8 }, () => store.transact(state => { state.settings[0].value.count++; })));
        await assert.rejects(store.transact(state => { state.settings[0].value.count = -1; throw new Error('rollback'); }), /rollback/);
        const queried = await store.get('settings', id);
        assert.equal(queried.value.count, 8);
        const updated = await store.update('settings', id, row => ({ ...row, extension: 'retained' }));
        const conflict = await result(() => store.insert('settings', { id }));
        const removed = await store.remove('settings', id);
        outcomes.push({ queried, updated, conflict, removed, remaining: await store.collection('settings') });
      } finally { await store.close(); await control.query(`DROP SCHEMA "${schema}" CASCADE`); }
    }
  } finally { await control.end(); }
  assert.deepEqual(outcomes[1], outcomes[0]);
});

function identityState() {
  const users = [
    { id: 'root', role: 'admin', status: 'active' },
    { id: 'agent', role: 'vendor', vendor_role: 'agent', status: 'active', account_policy_access: 'edit', account_policy_delegate: true },
    { id: 'manager', role: 'vendor', vendor_role: 'admin', agent_id: 'agent', status: 'active', account_policy_access: 'view', account_policy_delegate: true, group_ids: ['g'] },
    { id: 'vendor', role: 'vendor', vendor_role: 'standard', agent_id: 'agent', parent_vendor_id: 'manager', status: 'active' },
    { id: 'viewer', role: 'account_viewer', status: 'active' }, { id: 'user', role: 'user', status: 'active' },
    { id: 'other-agent', role: 'vendor', vendor_role: 'agent', status: 'active' },
  ].map(user => ({ ...user, username: user.id, email: `${user.id}@example.invalid`, password_hash: 'not-public' }));
  return { users, vendors: users.filter(user => user.role === 'vendor').map(user => ({ ...user })),
    sessions: [{ id: 'session', user_id: 'vendor', revoked_at: null }],
    outboundProxies: [{ id: 'proxy1', owner_user_id: 'manager', vendor_ids: ['vendor'] }, { id: 'proxy2', owner_user_id: 'other-agent', vendor_ids: [] }],
    oauthAccounts: [{ id: 'account', owner_user_id: 'vendor' }], settings: [] };
}
test('vendor identity migration preserves six-role create/update/delete/assignment and transactional mutations', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-10-29T00:00:00Z') });
  const saved = { NODE_ENV: process.env.NODE_ENV, LICENSE_ENFORCEMENT_ENABLED: process.env.LICENSE_ENFORCEMENT_ENABLED, LICENSE_ENFORCEMENT: process.env.LICENSE_ENFORCEMENT };
  Object.assign(process.env, { NODE_ENV: 'test', LICENSE_ENFORCEMENT_ENABLED: 'false', LICENSE_ENFORCEMENT: 'false' });
  t.after(() => { for (const [key, value] of Object.entries(saved)) value === undefined ? delete process.env[key] : process.env[key] = value; });
  const modules = await pair('vendor-identities');
  const mutations = [
    ['createVendorIdentity', { input: {}, passwordHash: 'hash' }],
    ['createVendorIdentity', { input: { username: 'new', email: 'new@example.invalid' }, passwordHash: '' }],
    ...['standard', 'admin', 'agent', 'invalid'].map(role => ['createVendorIdentity', { input: { username: 'new', email: 'NEW@EXAMPLE.INVALID', vendor_role: role, account_policy_access: 'view', group_ids: ['x'], proxy_ids: ['proxy1'] }, passwordHash: 'hash' }]),
    ['createVendorIdentity', { input: { username: 'manager', email: 'duplicate@example.invalid' }, passwordHash: 'hash' }],
    ...[{ status: 'suspended' }, { status: 'bad' }, { email: '' }, { email: 'user@example.invalid' }, { proxy_ids: ['proxy2'] }, { proxy_ids: 'bad' }, { vendor_role: 'agent' }, { account_policy_access: 'edit' }, { account_policy_access: 'invalid' }, { account_policy_delegate: true }, { proxy_assign_once: true }, { group_ids: ['new'] }].map(patch => ['updateVendorIdentity', { id: 'vendor', patch }]),
    ['updateVendorIdentity', { id: 'agent', patch: { status: 'suspended', apply_status_to_members: true } }],
    ['updateVendorIdentity', { id: 'manager', patch: { vendor_role: 'standard' } }],
    ['updateVendorIdentity', { id: 'vendor', passwordHash: 'new-hash' }],
    ['deleteVendorIdentity', { id: 'vendor' }], ['deleteVendorIdentity', { id: 'agent' }], ['deleteVendorIdentity', { id: 'missing' }],
    ...[[], ['vendor'], ['agent'], ['manager'], ['missing']].map(vendorIds => ['assignVendorsToAgent', { vendorIds, agentId: 'other-agent' }]),
    ['assignVendorsToAgent', { vendorIds: ['manager'], agentId: null }],
  ];
  let cases = 0;
  for (const actorId of ['root', 'agent', 'manager', 'vendor', 'viewer', 'user']) {
    for (const [name, args] of mutations) {
      const observations = [];
      for (const mod of modules) {
        const state = identityState(); const actor = state.users.find(row => row.id === actorId);
        const store = { transact: async mutation => mutation(state), collection: async name => structuredClone(state[name] ?? []) };
        const returned = await result(() => mod[name](store, { actor, ...structuredClone(args) }));
        observations.push(stable({ returned, state }));
      }
      // The current service deliberately reports which identity conflicted.
      // Preserve the older fixture as a historical baseline, while checking
      // the improved message rather than requiring legacy English text.
      if (observations[1].returned.value?.error === 'identity_exists' && observations[0].returned.value?.error === 'identity_exists') {
        assert.match(observations[1].returned.value.message, /用户名|邮箱/);
        observations[0].returned.value.message = observations[1].returned.value.message;
      }
      // Deletion now removes both identity rows instead of storing tombstones;
      // compare the remaining side effects against the previous implementation.
      if (name === 'deleteVendorIdentity' && observations[0].returned.value?.counts) {
        const directChildren = new Set([...observations[0].state.users, ...observations[0].state.vendors]
          .filter(row => row.parent_vendor_id === args.id).map(row => row.id));
        for (const row of [...observations[0].state.users, ...observations[0].state.vendors]) {
          if (directChildren.has(row.id)) {
            row.parent_vendor_id = null;
            row.agent_id = null;
            row.updated_at = '2026-10-29T00:00:00.000Z';
          }
        }
        observations[0].returned.value.counts.released_members += directChildren.size;
        observations[0].state.users = observations[0].state.users.filter(row => row.id !== args.id);
        observations[0].state.vendors = observations[0].state.vendors.filter(row => row.id !== args.id);
      }
      assert.deepEqual(observations[1], observations[0], `${actorId} ${name} ${JSON.stringify(args)}`);
      cases++;
    }
  }
  assert.equal(cases, 186);
});
