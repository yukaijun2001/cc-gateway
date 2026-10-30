import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import * as current from '../dist/services/backend-entry.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/backend-entries-before-typescript.json', import.meta.url), 'utf8'));
function originalSource(name) {
  const location = new URL(`../compat/backend/${name}.mjs`, import.meta.url);
  return frozen[name]
    .replace('path.join(HERE, "..", "data", "backend.json")', 'path.resolve(HERE, "../../../src/data/backend.json")')
    .replace(/from (['"])(\.\.?\/[^'"]+)\1/g, (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, location).href)}`)
    .replaceAll('import.meta.url', JSON.stringify(location.href));
}
const baseline = await import('data:text/javascript;base64,' + Buffer.from(originalSource('index')).toString('base64'));
function outcome(fn) { try { return { value: fn() }; } catch (error) { return { error: { name: error.name, message: error.message } }; } }
function normalize(value) { if (Array.isArray(value)) return value.map(normalize); if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)])); return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value) ? '<uuid>' : value; }

test('backend entry preserves export identity, error adaptation and bearer/cookie precedence', () => {
  for (const name of ['JsonStore', 'PostgresStore', 'RedisCache', 'NullCache', 'createConfiguredStore', 'createConfiguredCache', 'BackendService', 'BackendError', 'createBackendRouter', 'defaultUser', 'publicClient']) assert.equal(current[name], baseline[name]);
  for (const error of [new Error('private message'), null, {}, new current.BackendError(403, 'forbidden', 'denied'), new current.BackendError(400, 'bad', 'bad value', { field: 'name' })]) assert.deepEqual(current.errorPayload(error), baseline.errorPayload(error));
  const headers = [undefined, {}, { authorization: 'Bearer value' }, { authorization: 'bEaReR   value  ' }, { authorization: 'Basic value' }, { authorization: 'Bearer ', cookie: 'offline_session=fallback' }, { cookie: 'foo=x; offline_session=a%2Bb; other=y' }, { cookie: 'offline_session=%XX' }, { cookie: '=bad;offline_session=first;offline_session=second' }, { authorization: ['Bearer value'] }, { cookie: ['invalid'] }];
  for (const header of headers) for (const method of ['bearerToken', 'cookieToken', 'requestToken']) {
    const request = header === undefined ? undefined : { headers: header };
    assert.deepEqual(outcome(() => current[method](request)), outcome(() => baseline[method](request)));
  }
  assert.equal(current.requestToken({ headers: { authorization: 'Bearer primary', cookie: 'offline_session=secondary' } }), 'primary');
  assert.equal(current.cookieToken({ headers: { cookie: 'custom=value' } }, 'custom'), 'value');
});

test('backend entry preserves JSON initialization, existing data and default path selection', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-10-29T12:00:00Z') });
  const root = await mkdtemp(path.join(os.tmpdir(), 'backend-entry-')); t.after(() => rm(root, { recursive: true, force: true }));
  const states = [];
  for (const [name, implementation] of [['before', baseline], ['after', current]]) {
    const file = path.join(root, name + '.json');
    const service = await implementation.createBackend({ dataFile: file, env: { STORAGE_BACKEND: 'json', NODE_ENV: 'development' }, seed: { settings: [{ id: 'keep', key: 'custom', value: { preserved: true } }] }, clock: () => Date.now(), sessionTtlMs: 5000 });
    assert.equal(service.store.filePath, file); assert.equal(service.sessionTtlMs, 5000); states.push(normalize(await service.store.read()));
    const next = await implementation.createBackend({ dataFile: file, env: { STORAGE_BACKEND: 'json' } }); assert.deepEqual(await next.store.read(), await service.store.read());
  }
  assert.deepEqual(states[1], states[0]);
  const oldInit = current.BackendService.prototype.init, oldOverride = process.env.REBUILD_DATA_FILE;
  current.BackendService.prototype.init = async function () { return this; };
  try {
    for (const override of [undefined, path.join(root, 'environment.json')]) {
      if (override === undefined) delete process.env.REBUILD_DATA_FILE; else process.env.REBUILD_DATA_FILE = override;
      const a = await baseline.createBackend({ env: { STORAGE_BACKEND: 'json' } }); const b = await current.createBackend({ env: { STORAGE_BACKEND: 'json' } });
      assert.equal(a.store.filePath, b.store.filePath);
      assert.equal(a.store.filePath, override || fileURLToPath(new URL('../../src/data/backend.json', import.meta.url)));
    }
  } finally { current.BackendService.prototype.init = oldInit; if (oldOverride === undefined) delete process.env.REBUILD_DATA_FILE; else process.env.REBUILD_DATA_FILE = oldOverride; }
});

test('store-worker entry preserves invalid argv exit codes and real cross-process file-lock inserts', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'store-worker-entry-')); t.after(() => rm(root, { recursive: true, force: true }));
  const original = path.join(root, 'original.mjs'); await writeFile(original, originalSource('store-worker'));
  const next = fileURLToPath(new URL('../dist/runtime/store-worker.js', import.meta.url)); const execute = promisify(execFile);
  const run = async (entry, args) => { try { const out = await execute(process.execPath, [entry, ...args]); return { status: 0, ...out }; } catch (error) { return { status: error.code, stdout: error.stdout, stderr: error.stderr }; } };
  for (const args of [[], [path.join(root, 'invalid'), 'x', '0'], [path.join(root, 'invalid'), 'x', 'NaN'], [path.join(root, 'invalid'), 'x', '1.5']]) assert.deepEqual(await run(next, args), await run(original, args));
  for (const [name, entry] of [['before', original], ['after', next]]) {
    const file = path.join(root, name + '.json');
    const results = await Promise.all([run(entry, [file, 'alpha', '20']), run(entry, [file, 'beta', '20'])]);
    assert.ok(results.every(r => r.status === 0));
    const settings = (await new current.JsonStore(file).init()).state.settings;
    assert.equal(settings.length, 40); assert.equal(new Set(settings.map(row => row.id)).size, 40);
    assert.equal(settings.filter(row => row.value === 19).length, 2);
  }
});
