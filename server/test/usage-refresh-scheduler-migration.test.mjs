import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
const sourceRoot = new URL('../compat/backend/', import.meta.url);
async function pair() {
  let source = JSON.parse(await readFile(new URL('./fixtures/usage-refresh-scheduler-before-typescript.json', import.meta.url), 'utf8'));
  source = source.replace(/from (["'])(\.[^"']+)\1/g, (_match, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, sourceRoot).href)}`);
  return Promise.all([import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`), import('../dist/domain/usage-refresh-scheduler.js')]);
}
function makeStore(accounts, { collectionError = false, updateError = false } = {}) {
  const rows = structuredClone(accounts), updates = [];
  return {
    updates,
    async collection(name) { if (collectionError) throw Error('collection failed'); assert.equal(name, 'oauthAccounts'); return structuredClone(rows); },
    async get(name, id) { assert.equal(name, 'oauthAccounts'); return structuredClone(rows.find(row => row.id === id) ?? null); },
    async update(name, id, change) {
      if (updateError) throw Error('update failed');
      const index = rows.findIndex(row => row.id === id), previous = rows[index];
      const next = typeof change === 'function' ? change(structuredClone(previous)) : { ...previous, ...change };
      rows[index] = next; updates.push({ id, row: structuredClone(next) }); return structuredClone(next);
    },
    snapshot() { return structuredClone(rows); },
  };
}
const RealDate = Date;
function fixedDate(t) {
  globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : ['2026-10-29T12:00:00.000Z'])); }
    static now() { return RealDate.parse('2026-10-29T12:00:00.000Z'); }
  };
  t.after(() => { globalThis.Date = RealDate; });
}
const stable = value => JSON.parse(JSON.stringify(value, (key, item) => key === 'id' && typeof item === 'string' && /^[0-9a-f-]{36}$/.test(item) ? '<id>' : item));

test('refresh scheduler preserves eligibility, due threshold, isolated failures, updates, logs and stop semantics', async (t) => {
  fixedDate(t);
  const modules = await pair();
  const at = '2026-10-29T12:00:00.000Z';
  const accounts = [
    { id: randomUUID(), status: 'active', access_token_enc: 'invalid-encrypted-value', usage_updated_at: '2026-10-29T11:00:00.000Z' },
    { id: randomUUID(), status: 'cooldown', access_token_enc: 'invalid-encrypted-value', stats: { claude_utilization_updated_at: '2026-10-29T11:00:00.000Z' } },
    { id: randomUUID(), status: 'exhausted', access_token_enc: 'invalid-encrypted-value' },
    { id: randomUUID(), status: 'error', access_token_enc: 'invalid-encrypted-value', deleted_at: null, archived_at: '2026-10-29T11:00:00.000Z' },
    { id: randomUUID(), status: 'disabled', access_token_enc: 'invalid-encrypted-value' },
    { id: randomUUID(), status: 'active', access_token_enc: '', usage_updated_at: null },
    { id: randomUUID(), status: 'active', access_token_enc: 'invalid-encrypted-value', usage_updated_at: at },
    { id: randomUUID(), status: 'active', access_token_enc: 'invalid-encrypted-value', deleted_at: at },
  ];
  const outputs = [];
  for (const mod of modules) {
    const store = makeStore(accounts), logs = [];
    const scheduler = mod.startUsageRefreshScheduler({ store, intervalMs: 1000, concurrency: 2, firstDelayMs: 3600000, log: value => logs.push(value) });
    const tick = await scheduler.tick(); scheduler.stop();
    outputs.push({ tick, updates: store.updates, rows: store.snapshot(), logs, afterStop: await scheduler.tick() });
  }
  assert.deepEqual(stable(outputs[1]), stable(outputs[0]));
  assert.deepEqual(outputs[1].tick, { refreshed: 0, failed: 3 });
  assert.equal(outputs[1].updates.length, 3);
  assert.equal(outputs[1].logs[0].accounts, 4);
  assert.deepEqual(outputs[1].afterStop, { refreshed: 0, failed: 0 });
});

test('refresh scheduler retains collection/update failure behavior and no-result logging', async (t) => {
  fixedDate(t);
  const modules = await pair();
  for (const options of [{ collectionError: true }, { updateError: true }]) {
    const results = [];
    for (const mod of modules) {
      const logs = [], store = makeStore([{ id: 'account', status: 'active', access_token_enc: 'bad', usage_updated_at: 0 }], options);
      const scheduler = mod.startUsageRefreshScheduler({ store, intervalMs: 3000, firstDelayMs: 3600000, log: value => logs.push(value) });
      const value = await scheduler.tick(); scheduler.stop();
      results.push({ value, logs, updates: store.updates });
    }
    assert.deepEqual(stable(results[1]), stable(results[0]));
    if (options.collectionError) assert.deepEqual(results[1], { value: { refreshed: 0, failed: 0 }, logs: [], updates: [] });
    else assert.deepEqual(results[1].value, { refreshed: 0, failed: 1 });
  }
});

test('refresh scheduler stop before a pass makes it a no-op', async (t) => {
  const modules = await pair();
  for (const mod of modules) {
    let reads = 0;
    const scheduler = mod.startUsageRefreshScheduler({ store: { async collection() { reads += 1; return []; }, async get() { return null; }, async update() {} }, firstDelayMs: 3600000 });
    scheduler.stop();
    assert.deepEqual(await scheduler.tick(), { refreshed: 0, failed: 0 });
    assert.equal(reads, 0);
  }
});
