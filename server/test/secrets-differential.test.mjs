import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import * as before from './fixtures/secrets-before-typescript.mjs';
import * as after from '../dist/domain/secrets.js';

const result = async run => { try { return { value: await run() }; } catch (error) { return { error: { name: error.name, message: error.message } }; } };
async function temporary(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'gateway-secret-diff-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('secret file/env lookup preserves precedence, missing/blank handling and errors', async t => {
  const directory = await temporary(t);
  const explicit = path.join(directory, 'explicit');
  await writeFile(explicit, ' explicit-test-value\n');
  await writeFile(path.join(directory, 'TEST_KEY'), 'uppercase-test');
  await writeFile(path.join(directory, 'test_key'), 'lowercase-test');
  await writeFile(path.join(directory, 'blank'), ' \n');
  const cases = [
    { SECRET_FILES_DIR: directory, TEST_KEY: ' direct-test ', TEST_KEY_FILE: explicit },
    { SECRET_FILES_DIR: directory, TEST_KEY: '  ', TEST_KEY_FILE: explicit },
    { SECRET_FILES_DIR: directory, TEST_KEY_FILE: path.join(directory, 'missing') },
    { SECRET_FILES_DIR: directory, TEST_KEY_FILE: path.join(directory, 'blank') },
    { SECRET_FILES_DIR: directory, TEST_KEY_FILE: path.join(directory, 'TEST_KEY') },
    { SECRET_FILES_DIR: path.join(directory, 'missing') },
  ];
  for (const env of cases) {
    assert.deepEqual(after.secretFileCandidates(' TEST_KEY ', env), before.secretFileCandidates(' TEST_KEY ', env));
    for (const name of ['TEST_KEY', 'missing', '', null, 0]) {
      for (const required of [true, false]) {
        assert.deepEqual(await result(() => after.getSecret(name, { env, required })), await result(() => before.getSecret(name, { env, required })));
      }
    }
    const a = { ...env }, b = { ...env };
    assert.equal(after.hydrateFileSecrets(['TEST_KEY', 'missing'], { env: a }), a);
    assert.equal(before.hydrateFileSecrets(['TEST_KEY', 'missing'], { env: b }), b);
    assert.deepEqual(a, b);
  }
  assert.deepEqual(after.DEFAULT_SECRET_NAMES, before.DEFAULT_SECRET_NAMES);
  for (const file of [explicit, directory, path.join(directory, 'absent')]) assert.equal(await after.secretFileExists(file), await before.secretFileExists(file));
});

async function vault(t) {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push({ url: req.url, headers: req.headers });
    if (req.url.includes('/slow')) { req.on('close', () => res.destroy()); return; }
    if (req.url.includes('/error')) { res.writeHead(503); res.end('unavailable'); return; }
    res.setHeader('content-type', 'application/json');
    if (req.url.includes('/invalid-json')) { res.end('invalid json'); return; }
    if (req.url.includes('/array')) { res.end(JSON.stringify({ data: { data: [] } })); return; }
    if (req.url.includes('/null')) { res.end('null'); return; }
    const data = { TEST_KEY: ' vault-test ', lower_key: 'lower-test', 'DASH-KEY': 7, BOOL_KEY: false, EMPTY_KEY: ' ', OBJECT_KEY: { fake: true } };
    res.end(JSON.stringify(req.url.includes('/flat') ? { data } : { data: { data, metadata: { version: 1 } } }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  return { calls, address: `http://127.0.0.1:${server.address().port}` };
}

test('actual local Vault KV2 HTTP preserves URL, headers, tokens, hydration and fallback document shapes', async t => {
  const directory = await temporary(t), endpoint = await vault(t);
  await writeFile(path.join(directory, 'token'), 'file-token-test\n');
  await writeFile(path.join(directory, 'TEST_KEY'), 'mounted-test');
  const base = { SECRET_FILES_DIR: directory, VAULT_ADDR: `${endpoint.address}/`, VAULT_KV_MOUNT: '/custom/', VAULT_KV_PATH: '/app', VAULT_NAMESPACE: 'namespace-test', VAULT_TOKEN_FILE: path.join(directory, 'token') };
  for (const patch of [{}, { VAULT_TOKEN: 'primary-token-test', VAULT_AUTH_TOKEN: 'secondary-token-test' }, { VAULT_AUTH_TOKEN: 'secondary-token-test' }, { VAULT_KV_PATH: 'flat' }, { VAULT_KV_PATH: 'array' }, { VAULT_KV_PATH: 'null' }]) {
    const env = { ...base, ...patch };
    assert.deepEqual(await after.readVaultSecrets({ env }), await before.readVaultSecrets({ env }));
    const a = endpoint.calls.at(-2), b = endpoint.calls.at(-1);
    assert.equal(a.url, b.url);
    assert.equal(a.headers['x-vault-token'], b.headers['x-vault-token']);
    assert.equal(a.headers['x-vault-namespace'], b.headers['x-vault-namespace']);
    assert.equal(a.headers.accept, b.headers.accept);
  }
  const names = ['TEST_KEY', 'LOWER_KEY', 'DASH_KEY', 'BOOL_KEY', 'EMPTY_KEY', 'OBJECT_KEY'];
  for (const method of ['hydrateVaultSecrets', 'hydrateSecrets']) {
    const a = { ...base }, b = { ...base };
    const invoke = (module, env) => method === 'hydrateSecrets' ? module[method]({ env, names }) : module[method](names, { env });
    assert.equal(await invoke(after, a), a);
    assert.equal(await invoke(before, b), b);
    assert.deepEqual(a, b);
    assert.equal(a.TEST_KEY, method === 'hydrateSecrets' ? 'mounted-test' : 'vault-test');
    assert.equal(a.BOOL_KEY, 'false'); assert.equal(a.DASH_KEY, '7');
  }
  const count = endpoint.calls.length;
  assert.equal(await after.readVaultSecrets({ env: { VAULT_ADDR: endpoint.address, SECRET_FILES_DIR: directory } }), null);
  assert.equal(endpoint.calls.length, count, 'no request without path/token');
});

test('Vault errors/timeouts retain required vs fail-soft semantics', async t => {
  const endpoint = await vault(t), directory = await temporary(t);
  for (const route of ['error', 'invalid-json', 'slow']) {
    for (const required of [{}, { SECRET_MANAGER: 'vault' }, { SECRET_MANAGER: 'VAULT' }, { VAULT_REQUIRED: 'true' }, { VAULT_REQUIRED: 'TRUE' }]) {
      const env = { SECRET_FILES_DIR: directory, VAULT_ADDR: endpoint.address, VAULT_TOKEN: 'fake-local-token', VAULT_KV_PATH: route, ...required };
      assert.deepEqual(await result(() => after.hydrateSecrets({ env: { ...env }, names: ['TEST_KEY'], timeoutMs: 20 })),
        await result(() => before.hydrateSecrets({ env: { ...env }, names: ['TEST_KEY'], timeoutMs: 20 })));
    }
  }
});
