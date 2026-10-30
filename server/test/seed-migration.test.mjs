import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import * as development from '../dist/domain/development-accounts.js';
import * as replica from '../dist/domain/replica-seed.js';
import { verifyPassword } from '../dist/services/backend-service.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/seed-before-typescript.json', import.meta.url), 'utf8'));
const originals = {};
for (const name of ['development-accounts', 'replica-seed']) {
  const location = new URL(`../compat/backend/${name}.mjs`, import.meta.url);
  const source = frozen[name].replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`);
  originals[name] = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
}
const NOW = Date.parse('2026-10-29T12:00:00Z');
function repository(extra = {}) { return { state: { users: [], vendors: [], groups: [], ...structuredClone(extra) }, events: [], async init() { this.events.push('init'); }, async transact(fn) { this.events.push('transact'); const copy = structuredClone(this.state); const result = await fn(copy); this.state = copy; return result; } }; }
function comparable(value) { if (Array.isArray(value)) return value.map(comparable); if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === 'password_hash' ? '<bcrypt-hash>' : comparable(v)])); return value; }
async function outcome(callback) { try { return { value: await callback() }; } catch (error) { return { error: { name: error.name, message: error.message, code: error.code } }; } }
async function compare(method, env, extra = {}) {
  const results = [];
  for (const implementation of [originals['development-accounts'], development]) { const store = repository(extra); const result = await outcome(() => implementation[method](store, { env })); results.push({ result, state: comparable(store.state), events: store.events }); }
  assert.deepEqual(results[1], results[0]); return results[1];
}

test('seed migration preserves all constants, environment gates and invalid-store guards', async () => {
  assert.deepEqual(development.DEVELOPMENT_ACCOUNT_PROFILES, originals['development-accounts'].DEVELOPMENT_ACCOUNT_PROFILES);
  assert.equal(Object.isFrozen(development.DEVELOPMENT_ACCOUNT_PROFILES), true);
  assert.ok(development.DEVELOPMENT_ACCOUNT_PROFILES.every(Object.isFrozen));
  for (const NODE_ENV of [undefined, 'development', 'production', ' PRODUCTION ']) for (const ENABLE_DEVELOPMENT_ACCOUNTS of [undefined, '', 'false', 'true', ' TRUE ']) for (const ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION of [undefined, 'true', 'false']) {
    const env = { NODE_ENV, ENABLE_DEVELOPMENT_ACCOUNTS, ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION };
    assert.deepEqual(development.developmentAccountsPolicy(env), originals['development-accounts'].developmentAccountsPolicy(env));
  }
  for (const method of ['initializeProductionAdmin', 'initializeDevelopmentAccounts']) for (const input of [null, {}, { init() {} }, { transact() {} }]) for (const env of [{}, { NODE_ENV: 'production' }, { ENABLE_DEVELOPMENT_ACCOUNTS: 'true' }]) {
    assert.deepEqual(await outcome(() => development[method](input, { env })), await outcome(() => originals['development-accounts'][method](input, { env })));
  }
});

test('seed migration preserves one production administrator and never resets existing identities', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const extra of [{}, { users: [{ id: 'other', username: 'someone' }] }, { users: [{ id: 'existing', username: ' SYS_WUTONG ', password_hash: 'keep', role: 'user' }] }, { users: [{ email: 'sys_wutong' }] }]) await compare('initializeProductionAdmin', { NODE_ENV: 'production' }, extra);
  await compare('initializeProductionAdmin', { NODE_ENV: 'development' });
  await compare('initializeProductionAdmin', { NODE_ENV: 'production', ENABLE_DEVELOPMENT_ACCOUNTS: 'true' });
  const store = repository(); await development.initializeProductionAdmin(store, { env: { NODE_ENV: 'production' } });
  const first = structuredClone(store.state); const result = await development.initializeProductionAdmin(store, { env: { NODE_ENV: 'production' } });
  assert.deepEqual(result, { enabled: true, created: 0, existing: 1 }); assert.deepEqual(store.state, first);
  assert.equal(store.state.users[0].id, 'a1242cdd-4f7c-48a3-8216-e75128a0b8f7'); assert.equal(store.state.users[0].role, 'admin');
});

test('seed migration preserves six-role creation, dependencies, conflicts, projection repair and edits', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const env = { ENABLE_DEVELOPMENT_ACCOUNTS: 'true' };
  const groups = [{ id: 'default', is_default: true }, { id: 'hidden', is_default: true, vendor_assignable: false }, { id: 'optional', is_default: false }];
  const first = await compare('initializeDevelopmentAccounts', env, { groups });
  assert.equal(first.result.value.created, 6); assert.equal(first.result.value.vendor_projections_created, 3);
  const store = repository({ groups }); await development.initializeDevelopmentAccounts(store, { env });
  for (const profile of development.DEVELOPMENT_ACCOUNT_PROFILES) assert.equal(await verifyPassword(profile.password, store.state.users.find(u => u.id === profile.id).password_hash), true);
  const base = structuredClone(store.state);
  await compare('initializeDevelopmentAccounts', env, base);
  await compare('initializeDevelopmentAccounts', env, { ...base, vendors: [] });
  const agent = development.DEVELOPMENT_ACCOUNT_PROFILES.find(p => p.key === 'vendor-agent');
  const manager = development.DEVELOPMENT_ACCOUNT_PROFILES.find(p => p.key === 'vendor-admin');
  const regular = development.DEVELOPMENT_ACCOUNT_PROFILES.find(p => p.key === 'vendor');
  for (const extra of [
    { users: [{ id: agent.id, username: 'occupied' }] },
    { users: [{ id: 'collision', email: manager.identifier.toUpperCase() }] },
    { vendors: [{ id: regular.id, development_account_profile: regular.key }] },
    { ...base, users: base.users.filter(u => u.id !== agent.id) },
    { ...base, users: base.users.map(u => u.id === agent.id ? { ...u, status: 'suspended' } : u).filter(u => ![manager.id, regular.id].includes(u.id)), vendors: [] },
    { ...base, users: base.users.map(u => u.id === manager.id ? { ...u, role: 'user', email: 'changed', username: 'changed' } : u), vendors: [] },
    { ...base, users: base.users.map(u => u.id === regular.id ? { ...u, password_hash: 'changed', login_kinds: [], parent_vendor_id: 'custom' } : u), vendors: [] },
  ]) await compare('initializeDevelopmentAccounts', env, extra);
});

test('replica seed migration preserves missing files, captured DTOs, scrubbing and fallback timestamps', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const root = await mkdtemp(path.join(os.tmpdir(), 'seed-migration-')); t.after(() => rm(root, { recursive: true, force: true }));
  for (const input of [undefined, null, '', path.join(root, 'missing')]) assert.deepEqual(await replica.loadReplicaSeed(input), await originals['replica-seed'].loadReplicaSeed(input));
  const captures = {
    me: { id: 'owner', email: 'owner@example.test', username: 'owner', created_at: '2020-01-01', permissions: ['view'], access_token: 'remove' },
    vendors: { items: [{ id: 'vendor', username: 'v', groups: ['g'], policy_templates: ['p'], password: 'remove', vendor_role: 'standard' }] },
    groups: { items: [{ id: 'g', name: 'group', is_default: true, cost_multiplier: '0.5' }] },
    oauth: { accounts: [{ id: 'acct', group_id: 'g', token_revision: '1', oauth_credential_kind: 'oauth', access_token_enc: 'remove', canonical_identity: { email: 'acct@example.test', secret: 'remove' }, nested: [{ refreshToken: 'remove', observation: true }] }] },
    windows: { usage_windows: { acct: { cost_7d: .5 } } },
    logs: { items: [{ id: 5, created_at: '2020-01-02', input_tokens: '10', output_tokens: 2, cache_read: 3, cost: '.01', response_status: '200', token: 'remove' }] },
    usage: { buckets: [{ t: '2020-01-03', count: '2', tokens: '20', model: 'm', cost: '.2', cache_write: 5 }] },
    policies: { items: [{ id: 'policy', group_ids: ['g'] }] }, disguise: { items: [{ id: 'template', name: 'T', tools_count: 5 }] }, today: { total_cost: .2 }, owners: { items: [{ id: 'owner' }] },
  };
  for (const [name, value] of Object.entries(captures)) await writeFile(path.join(root, `${name}.json`), JSON.stringify(value));
  const old = await originals['replica-seed'].loadReplicaSeed(root), next = await replica.loadReplicaSeed(root);
  assert.deepEqual(next, old); assert.equal(next.oauthAccounts[0].token_revision, '1'); assert.equal(next.oauthAccounts[0].access_token_enc, undefined);
  assert.deepEqual(next.oauthAccounts[0].nested, [{ observation: true }]); assert.equal(next.oauthAccounts[0].usage_windows.cost_7d, .5);
  assert.equal(next.vendors[0].groups, undefined); assert.equal(next.users[1].parent_vendor_id, 'owner');
  await writeFile(path.join(root, 'me.json'), '{invalid');
  const a = await outcome(() => originals['replica-seed'].loadReplicaSeed(root)); const b = await outcome(() => replica.loadReplicaSeed(root)); assert.deepEqual(b, a);
});


test('seed CLI preserves help, argument errors, disabled adapter gate and isolated JSON initialization', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'seed-cli-migration-')); t.after(() => rm(root, { recursive: true, force: true }));
  const location = new URL('../compat/backend/seed-development-accounts.mjs', import.meta.url);
  const source = frozen['seed-development-accounts'].replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`).replaceAll('import.meta.url', JSON.stringify(location.href));
  const baseline = path.join(root, 'baseline.mjs'); await writeFile(baseline, source);
  const execute = promisify(execFile);
  const invoke = async (entry, args, overrides = {}) => {
    try {
      const result = await execute(process.execPath, [entry, ...args], { env: { ...process.env, NODE_ENV: 'development', ENABLE_DEVELOPMENT_ACCOUNTS: 'false', STORAGE_BACKEND: 'json', DATA_FILE: path.join(root, 'unused.json'), ...overrides } });
      return { status: 0, ...result };
    } catch (error) { return { status: error.code, stdout: error.stdout, stderr: error.stderr }; }
  };
  const current = fileURLToPath(location);
  for (const args of [['--help'], ['-h'], ['--json'], [], ['--unknown'], ['--data-file'], ['--data-file', '--json']]) {
    assert.deepEqual(await invoke(current, args), await invoke(baseline, args));
  }
  const brokenDatabase = { STORAGE_BACKEND: 'postgres', DATABASE_URL: 'not a database URL' };
  assert.deepEqual(await invoke(current, ['--json'], brokenDatabase), await invoke(baseline, ['--json'], brokenDatabase));
  for (const turn of [0, 1]) {
    const a = await invoke(baseline, ['--data-file', path.join(root, 'baseline.json'), '--json'], { ENABLE_DEVELOPMENT_ACCOUNTS: 'true' });
    const b = await invoke(current, ['--data-file', path.join(root, 'current.json'), '--json'], { ENABLE_DEVELOPMENT_ACCOUNTS: 'true' });
    assert.deepEqual(b, a); assert.equal(b.status, 0);
    assert.equal(JSON.parse(b.stdout)[turn ? 'existing' : 'created'], 6);
  }
});
