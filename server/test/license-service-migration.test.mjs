import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { generateKeyPairSync, sign } from 'node:crypto';
import * as migrated from '../dist/domain/license-service.js';
import * as migratedConfig from '../dist/domain/license-config.js';
import { openSecret, sealSecret } from '../compat/backend/integrations.mjs';
const frozenService = JSON.parse(await readFile(new URL('./fixtures/license-service-before-typescript.json', import.meta.url), 'utf8'));
const frozenConfig = JSON.parse(await readFile(new URL('./fixtures/license-config-before-typescript.json', import.meta.url), 'utf8'));
const integrationsUrl = JSON.stringify(new URL('../compat/backend/integrations.mjs', import.meta.url).href);
const configOriginalUrl = `data:text/javascript;base64,${Buffer.from(frozenConfig.replaceAll('"./integrations.mjs"', integrationsUrl)).toString('base64')}`;
const configOriginal = await import(configOriginalUrl);
const serviceOriginal = await import(`data:text/javascript;base64,${Buffer.from(frozenService.replaceAll('"./integrations.mjs"', integrationsUrl).replaceAll('"./license-config.mjs"', JSON.stringify(configOriginalUrl))).toString('base64')}`);
const now = Date.parse('2026-10-29T12:00:00Z');
const instance = '942860ec-dbb0-4cec-aeef-74f0b6e4e212';
const key = generateKeyPairSync('ed25519');
const publicKey = key.publicKey.export({ type: 'spki', format: 'pem' }).toString();
const baseEnv = { NODE_ENV: 'development', LICENSE_MODE: 'offline', LICENSE_ENFORCEMENT_ENABLED: 'false', LICENSE_PUBLIC_KEY: publicKey, LICENSE_ISSUER: 'migration-test', LICENSE_AUDIENCE: 'gateway', OAUTH_TOKEN_ENCRYPTION_KEY: 'local-test-only-key', KAFKA_BROKERS: '', KAFKA_REST_URL: '', KAFKA_TOPIC: '', SECRET_FILES_DIR: '/nonexistent-license-migration-secrets' };
function signed(extra = {}) {
  const header = Buffer.from(JSON.stringify({ alg: 'EdDSA', kid: 'test-key' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({ iss: 'migration-test', aud: 'gateway', jti: 'test-license', instance_id: instance, application_id: 'claude-gateway', sub: 'test-customer', iat: now / 1000 - 60, exp: now / 1000 + 3600, limits: { users: 2, accounts: 2 }, ...extra })).toString('base64url');
  return `${header}.${claims}.${sign(null, Buffer.from(`${header}.${claims}`), key.privateKey).toString('base64url')}`;
}
function store(extra = {}, beforeTransact) {
  const state = { settings: [{ id: 'identity-row', key: 'license_instance_identity', value: instance, created_at: 'original-date' }], users: [], oauthAccounts: [], ...structuredClone(extra) };
  return { state, async collection(name) { return structuredClone(state[name] || []); }, async transact(fn) { beforeTransact?.(state); const copy = structuredClone(state); const value = await fn(copy); Object.assign(state, copy); return structuredClone(value); } };
}
async function withEnv(extra, fn) {
  const keys = [...new Set([...Object.keys(process.env).filter(k => /^(LICENSE_|OAUTH_TOKEN_ENCRYPTION_KEY|KAFKA_)/.test(k)), ...Object.keys(baseEnv), ...Object.keys(extra)])];
  const previous = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  for (const k of keys) delete process.env[k];
  Object.assign(process.env, baseEnv, extra);
  try { return await fn(); } finally { for (const k of keys) { if (previous[k] === undefined) delete process.env[k]; else process.env[k] = previous[k]; } }
}
async function outcome(fn) { try { return { value: await fn() }; } catch (error) { return { error: { name: error.name, code: error.code, status: error.status, message: error.message } }; } }
function normalize(value, mapping = new Map()) {
  if (typeof value === 'string') {
    if (value.startsWith('v1.')) return { sealed: openSecret(value) };
    return value.replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi, id => { if (!mapping.has(id)) mapping.set(id, `<uuid-${mapping.size}>`); return mapping.get(id); });
  }
  if (Array.isArray(value)) return value.map(v => normalize(v, mapping));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v, mapping)]));
  return value;
}
async function compare(operation, { extra = {}, env = {}, beforeTransact } = {}) {
  return withEnv(env, async () => {
    const results = [];
    for (const [implementation, config] of [[serviceOriginal, configOriginal], [migrated, migratedConfig]]) {
      const repository = store(extra, beforeTransact);
      const result = await outcome(() => operation(implementation, config, repository));
      results.push(normalize({ result, state: repository.state }));
    }
    assert.deepEqual(results[1], results[0]);
    return results[1].result;
  });
}
function licenseState(value) { return { settings: [{ id: 'identity-row', key: 'license_instance_identity', value: instance }, { id: 'license-row', key: 'monitoring_license', value, created_at: 'original' }] }; }
function assertPublic(value) { const json = JSON.stringify(value); assert.equal(json.includes('refresh-secret'), false); assert.equal(json.includes('v1.'), false); assert.equal(json.includes('authorization_code'), false); assert.equal(json.includes(signed()), false); }
async function issuer(t) {
  const control = { requests: [], status: { active: true, status: 'active', expires_at: null, license_id: 'test-license' }, statusCode: 200, issueCode: 200, issueBody: { license: signed(), refresh_token: 'refresh-secret' }, hook: null };
  const server = createServer(async (req, res) => {
    let raw = ''; for await (const chunk of req) raw += chunk;
    control.requests.push({ path: req.url, method: req.method, authorization: req.headers.authorization, body: JSON.parse(raw || '{}') });
    await control.hook?.(req);
    const status = req.url.endsWith('/status');
    res.writeHead(status ? control.statusCode : control.issueCode, { 'content-type': 'application/json' });
    res.end(JSON.stringify(status ? control.status : control.issueBody));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return { control, url: `http://127.0.0.1:${server.address().port}/license` };
}

test('license migration preserves configuration validation, encryption, public projection and CAS', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const input of [null, [], false, '', {}, { unknown: 1 }, { api_key: 'has space' }, { api_key: 'key', clear_api_key: true }, { clear_api_key: 'false' }, { public_key: 'invalid' }, { public_key: key.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }, ...[-1, 99, 100, 120000, 120001, '8000', '1e3', {}, null].map(timeout_ms => ({ timeout_ms })), ...[-1, 0, 300, 301, '60'].map(clock_skew_sec => ({ clock_skew_sec })), ...['https://issuer.example.test/license', 'ftp://host', 'https://key:secret@host', 'https://host?q=1', 'https://host/#x', 'invalid', ''].map(server_url => ({ server_url }))]) {
    await compare((_s, c, r) => c.saveLicenseConfiguration(r, input));
  }
  for (const value of [null, [], 'bad', {}, { issuer: 2, audience: [], timeout_ms: 'bad', api_key_enc: 'broken' }]) await compare(async (_s, c, r) => { const cfg = await c.readLicenseConfiguration(r); return { cfg, view: c.publicLicenseConfiguration(cfg), resolved: await c.resolveLicenseConfiguration(r) }; }, { extra: { settings: [{ id: 'config', key: 'monitoring_license_config', value }] } });
  await compare(async (_s, c, r) => {
    const a = await c.saveLicenseConfiguration(r, { public_key: publicKey, api_key: 'api-secret', server_url: 'https://issuer.example.test/license' });
    assert.equal(a.api_key, ''); assert.equal(openSecret(r.state.settings.at(-1).value.api_key_enc), 'api-secret');
    const changed = await outcome(() => c.saveLicenseConfiguration(r, { server_url: 'https://other.example.test/license' }));
    const clear = await c.saveLicenseConfiguration(r, { server_url: 'https://other.example.test/license', clear_api_key: true });
    return { a, changed, clear };
  });
  const conflict = await compare((_s, c, r) => c.saveLicenseConfiguration(r, { issuer: 'new' }), { beforeTransact: state => state.settings.push({ key: 'monitoring_license_config', value: { issuer: 'concurrent' } }) });
  assert.equal(conflict.error.code, 'license_configuration_changed');
  const absent = await compare((_s, c, r) => c.saveLicenseConfiguration(r, { api_key: 'new' }), { env: { OAUTH_TOKEN_ENCRYPTION_KEY: '' } });
  assert.equal(absent.error.code, 'license_encryption_required');
  const unreadable = await compare((_s, c, r) => c.saveLicenseConfiguration(r, {}), { extra: { settings: [{ key: 'monitoring_license_config', value: { api_key_enc: 'v1.bad.bad.bad' } }] } });
  assert.equal(unreadable.error.code, 'license_credentials_unreadable');
});

test('license migration preserves production trust locking, status defaults and stable malformed identity repair', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const NODE_ENV of ['production', ' PRODUCTION ', 'development']) {
    await compare(async (s, c, r) => ({ config: await c.readLicenseConfiguration(r), saved: await outcome(() => c.saveLicenseConfiguration(r, { issuer: 'x' })), offline: await s.applyOfflineLicense(r, { signed_license: signed() }), status: await s.getLicenseStatus(r, { checkRemote: false }) }), { env: { NODE_ENV }, extra: { settings: [{ key: 'monitoring_license_config', value: { public_key: 'bad' } }, { key: 'license_instance_identity', value: instance }] } });
  }
  for (const value of [null, {}, 'bad', [], 1]) await compare(async (s, _c, r) => {
    const first = await s.getLicenseStatus(r, { checkRemote: false }); const next = await s.getLicenseStatus(r, { checkRemote: false });
    assert.equal(first.instanceId, next.instanceId); assert.equal(r.state.settings.filter(x => x.key === 'license_instance_identity').length, 1);
    return { first, next };
  }, { extra: { settings: [{ id: 'identity-row', key: 'license_instance_identity', value, created_at: 'original' }] } });
  await compare((s, _c, r) => s.getLicenseStatus(r, { checkRemote: false }), { extra: { settings: [] } });
  for (const row of [undefined, null, {}, { key: 'other', value: { signature: 'untouched' } }, { key: 'monitoring_license', value: { signature: signed(), mode: 'online', refresh_token: 'refresh-secret' } }, { key: 'monitoring_license_config', value: { public_key: publicKey, api_key_enc: 'secret' } }]) assert.deepEqual(migrated.publicLicenseSetting(row), serviceOriginal.publicLicenseSetting(row));
});

test('license migration preserves signature binding, exact capacity, overage and offline replacement', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const claims of [{}, { instance_id: 'different' }, { application_id: 'different' }, { iss: 'wrong' }, { aud: 'wrong' }, { exp: now / 1000 - 1000 }, { nbf: now / 1000 + 1000 }, { exp: 'invalid' }, { limits: { users: 0, accounts: 0 } }, { limits: {}, max_users: 1, max_accounts: 1 }, { limits: { users: '2', accounts: -1 }, ver: 2 }]) {
    const token = signed(claims);
    await compare(async (s, _c, r) => {
      const activated = await s.applyOfflineLicense(r, { signed_license: token }); assertPublic(activated);
      const results = [];
      for (const kind of ['users', 'accounts', 'unknown']) for (const additional of [-1, 0, 1, 2]) {
        results.push(await s.checkLicenseCapacity(r, kind, additional));
        results.push(await outcome(() => s.assertLicenseCapacityInState(r.state, kind, 1, additional)));
      }
      return { activated, results, access: await s.checkLicenseAccess(r) };
    }, { env: { LICENSE_ENFORCEMENT_ENABLED: 'true' }, extra: { ...licenseState({ mode: 'online', signature: signed(), refresh_token: 'refresh-secret' }), users: [{ status: 'active' }, { status: 'disabled' }, { status: 'BANNED' }, { status: 'active', deleted_at: 'then' }, {}], oauthAccounts: [{ status: 'active' }, { status: 'archived' }, { status: 'disabled' }, { deleted_at: 'then' }] } });
  }
  for (const input of [null, {}, { signed_license: 'bad' }, { signed_license: 'x'.repeat(65537) }, { license_code: signed().slice(0, -1) + 'x' }]) await compare((s, _c, r) => s.applyOfflineLicense(r, input));
  const conflict = await compare((s, _c, r) => s.applyOfflineLicense(r, { signed_license: signed() }), { beforeTransact: state => state.settings.push({ key: 'monitoring_license', value: { concurrent: true } }) });
  assert.equal(conflict.value.code, 'license_configuration_changed');
});

test('license migration performs identical real HTTP activation, renewal deduplication and retained-license failures', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const { control, url } = await issuer(t);
  const env = { LICENSE_MODE: 'online', LICENSE_SERVER_URL: url, LICENSE_API_KEY: 'issuer-secret', LICENSE_ENFORCEMENT_ENABLED: 'true' };
  const result = await compare(async (s, _c, r) => {
    control.requests = []; control.issueCode = 200; control.issueBody = { license: signed(), refresh_token: 'refresh-secret' };
    const activated = await s.applyOnlineLicense(r, { authorization_code: 'activation-code' }); assert.equal(activated.ok, true); assertPublic(activated);
    const renewed = await Promise.all(Array.from({ length: 5 }, () => s.refreshLicense(r)));
    assert.equal(control.requests.filter(req => req.body.refresh_token).length, 1);
    assert.equal(openSecret(r.state.settings.find(row => row.key === 'monitoring_license').value.refresh_token_enc), 'refresh-secret');
    control.issueCode = 503;
    const failed = await s.refreshLicense(r);
    assert.equal(failed.ok, false); assert.equal(r.state.settings.find(row => row.key === 'monitoring_license').value.signature, signed());
    control.issueCode = 200;
    const retry = await s.refreshLicense(r); assert.equal(retry.ok, true);
    return { activated, renewed, failed, retry, requests: control.requests };
  }, { env });
  assert.equal(result.value.requests[0].authorization, 'Bearer issuer-secret');
  assert.deepEqual(result.value.requests[0].body, { authorization_code: 'activation-code' });
  for (const issueBody of [{ license: signed({ instance_id: 'other' }), refresh_token: 'refresh-secret' }, { license: 'bad' }, { license: signed(), refresh_token: '' }, {}, { license: signed() }]) await compare(async (s, _c, r) => { control.issueBody = issueBody; return s.applyOnlineLicense(r, { authorization_code: 'activation-code' }); }, { env });
});

test('license migration retains revocation validation, failure caching, revision invalidation and TTL', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const { control, url } = await issuer(t);
  const env = { LICENSE_MODE: 'online', LICENSE_SERVER_URL: url, LICENSE_API_KEY: 'issuer-secret', LICENSE_ENFORCEMENT_ENABLED: 'true' };
  const extra = licenseState({ mode: 'online', signature: signed(), licenseServerUrl: url, configurationServerUrl: url });
  for (const status of [null, {}, [], { active: true, status: 'active', expires_at: null, license_id: 'test-license' }, { active: false, status: 'revoked', expires_at: null, license_id: 'test-license' }, { active: false, status: 'expired', expires_at: null, license_id: 'test-license' }, { active: false, status: 'not_found', expires_at: null, license_id: null }, { active: true, status: 'active', expires_at: '2020-01-01', license_id: 'test-license' }, { active: true, status: 'active', expires_at: 'bad', license_id: 'test-license' }, { active: true, status: 'active', expires_at: null, license_id: 'wrong' }, { active: false, status: 'active', expires_at: null, license_id: 'test-license' }]) await compare(async (s, _c, r) => {
    control.status = status; control.requests = [];
    const first = await s.getLicenseStatus(r); const second = await s.getLicenseStatus(r);
    assert.equal(control.requests.length, 1);
    return { first, second, requests: control.requests };
  }, { env, extra });
  await compare(async (s, _c, r) => { control.statusCode = 503; return s.getLicenseStatus(r); }, { env, extra }); control.statusCode = 200;
  await compare(async (s, c, r) => {
    t.mock.timers.setTime(now); control.requests = []; control.status = { active: true, status: 'active', expires_at: null, license_id: 'test-license' };
    const active = await s.getLicenseStatus(r);
    control.status = { active: false, status: 'revoked', expires_at: null, license_id: 'test-license' };
    assert.equal((await s.getLicenseStatus(r)).ok, true);
    await c.saveLicenseConfiguration(r, { timeout_ms: 9000 });
    const revised = await s.getLicenseStatus(r); assert.equal(revised.code, 'license_revoked');
    control.status = { active: true, status: 'active', expires_at: null, license_id: 'test-license' };
    t.mock.timers.setTime(now + 10001);
    const later = await s.getLicenseStatus(r); assert.equal(later.ok, true);
    assert.equal(control.requests.length, 3);
    return { active, revised, later, requests: control.requests };
  }, { env, extra });
});

test('license migration preserves activation/renewal endpoint and credential guards and config races', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const { control, url } = await issuer(t);
  const env = { LICENSE_MODE: 'online', LICENSE_SERVER_URL: url, LICENSE_API_KEY: 'issuer-secret' };
  for (const input of [null, {}, { authorization_code: 'x', license_server_url: 'ftp://host' }, { authorization_code: 'x', license_server_url: 'https://other.example.test/license' }, { authorization_code: 'x'.repeat(65537) }]) await compare((s, _c, r) => s.applyOnlineLicense(r, input), { env });
  for (const delta of [{ OAUTH_TOKEN_ENCRYPTION_KEY: '' }, { LICENSE_PUBLIC_KEY: '' }]) await compare((s, _c, r) => s.applyOnlineLicense(r, { authorization_code: 'x' }), { env: { ...env, ...delta } });
  for (const previous of [{}, { refresh_token_enc: 'v1.bad.bad.bad' }, { refresh_token: 'refresh-secret', licenseServerUrl: 'https://old.example.test/license', configurationServerUrl: 'https://old.example.test/license' }, { refresh_token: 'refresh-secret', licenseServerUrl: 'ftp://host', configurationServerUrl: url }, { refresh_token: 'refresh-secret', licenseServerUrl: url, configurationServerUrl: url }]) await compare((s, _c, r) => s.refreshLicense(r), { env, extra: licenseState({ mode: 'online', signature: signed(), ...previous }) });
  await compare(async (s, _c, r) => {
    control.hook = req => { if (!req.url.endsWith('/status')) r.state.settings.push({ key: 'monitoring_license_config', value: { issuer: 'racing-update' } }); };
    try { return await s.applyOnlineLicense(r, { authorization_code: 'x' }); } finally { control.hook = null; }
  }, { env });
});
