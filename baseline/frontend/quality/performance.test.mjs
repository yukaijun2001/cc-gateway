import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';
import { createConsoleApiClient } from '../../../src/api/client.ts';
import { DEFAULT_ACCOUNT_OPTIONS, DEFAULT_ACCOUNT_POLICY, DEFAULT_POLICY_TEMPLATE_OPTIONS, normalizeAccountOptions, normalizeAccountPolicy, templateInput } from '../../../server/src/domain/account-policy-templates.ts';
import { defaultAccountPolicy } from '../../../src/pages/accounts/account-helpers.ts';
import { defaultOAuthOptions, defaultApiKeyOptions, accountOptionsForKind } from '../../../src/pages/accounts/request-options.ts';

function setup(fetch) {
  const storage = new Map(); let now = 0;
  const client = createConsoleApiClient({ fetch, storage: () => ({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }), now: () => now, decodeBase64: value => Buffer.from(value, 'base64').toString(), schedule: () => 1, cancel() {}, redirectToLogin() {} });
  return { client, advance: ms => { now += ms; } };
}
const json = body => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

test('concurrent GETs share one native fetch, but results are independently mutable', async () => {
  let calls = 0, complete;
  const { client } = setup(() => { calls++; return new Promise(resolve => { complete = resolve; }); });
  const a = client.requestJson('/clients'), b = client.requestJson('/clients');
  assert.equal(calls, 1); complete(json({ items: [1] }));
  const [x, y] = await Promise.all([a, b]); x.items.push(2);
  assert.deepEqual(y.items, [1]);
  await Promise.resolve();
  const c = client.requestJson('/clients'); assert.equal(calls, 2); complete(json({ items: [] })); await c;
});

test('independent subscriber cancellation only aborts fetch when the last reader leaves', async () => {
  let signal, complete;
  const { client } = setup((_url, options) => { signal = options.signal; return new Promise(resolve => { complete = resolve; }); });
  const one = new AbortController(), two = new AbortController();
  const a = client.requestJson('/admin/items', { signal: one.signal }), b = client.requestJson('/admin/items', { signal: two.signal });
  one.abort(); await assert.rejects(a, { name: 'AbortError' }); assert.equal(signal.aborted, false);
  complete(json({ ok: true })); assert.deepEqual(await b, { ok: true });
  const three = new AbortController(); const c = client.requestJson('/other', { signal: three.signal });
  three.abort(); await assert.rejects(c, { name: 'AbortError' }); assert.equal(signal.aborted, true);
  complete(json({}));
});

test('only public config has a bounded TTL; credentials, permission data, and billing remain live', async () => {
  const calls = [];
  const { client, advance } = setup(async url => { calls.push(url); return json({ count: calls.length }); });
  await client.requestJson('/public/console-identifier'); await client.requestJson('/public/console-identifier'); assert.equal(calls.length, 1);
  advance(30_001); await client.requestJson('/public/console-identifier'); assert.equal(calls.length, 2);
  await client.requestJson('/auth/me'); await client.requestJson('/auth/me'); assert.equal(calls.length, 4);
  await client.requestJson('/me/billing'); await client.requestJson('/me/billing'); assert.equal(calls.length, 6);
  client.setToken('identity-two'); await client.requestJson('/public/console-identifier'); assert.equal(calls.length, 7);
  await client.requestJson('/settings', { method: 'PATCH', body: '{}' });
  await client.requestJson('/public/console-identifier'); assert.equal(calls.length, 9);
});

test('route cancellation aborts old page GETs, not mutations or authentication', async () => {
  const requests = new Map();
  const { client } = setup((url, options) => new Promise((resolve, reject) => {
    requests.set(url, { options, resolve }); options.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  }));
  const read = client.requestJson('/admin/metrics'), auth = client.requestJson('/auth/me'), save = client.requestJson('/clients/key', { method: 'PATCH', body: '{}' });
  client.cancelPageRequests();
  await assert.rejects(read, { name: 'AbortError' }); assert.equal(requests.get('/api/auth/me').options.signal.aborted, false);
  assert.equal(requests.get('/api/clients/key').options.signal, undefined);
  requests.get('/api/auth/me').resolve(json({})); requests.get('/api/clients/key').resolve(json({}));
  await Promise.allSettled([auth, save]);
});

test('multiple expired-token responses perform one refresh, then retry with the fresh token', async () => {
  let refreshes = 0, release;
  const { client } = setup(async (url, options) => {
    if (url === '/api/auth/refresh') { refreshes++; await new Promise(resolve => { release = resolve; }); return json({ access_token: 'fresh' }); }
    return options.headers.Authorization === 'Bearer fresh' ? json({ ok: true }) : new Response('{}', { status: 401 });
  });
  const a = client.requestJson('/one'), b = client.requestJson('/two');
  await new Promise(resolve => setImmediate(resolve)); assert.equal(refreshes, 1); release();
  assert.deepEqual(await Promise.all([a, b]), [{ ok: true }, { ok: true }]); client.dispose();
});

test('freshly built single application JS/CSS include decodable precompressed variants', () => {
  const directory = new URL('../../../dist/assets/', import.meta.url);
  const names = readdirSync(directory);
  for (const extension of ['js', 'css']) {
    const entries = names.filter(name => name.endsWith('.' + extension)); assert.equal(entries.length, 1);
    const original = readFileSync(new URL(entries[0], directory));
    assert.deepEqual(gunzipSync(readFileSync(new URL(entries[0] + '.gz', directory))), original);
    assert.deepEqual(brotliDecompressSync(readFileSync(new URL(entries[0] + '.br', directory))), original);
  }
  assert.ok(!/React\.lazy|\bimport\s*\(/.test(readFileSync(new URL('../../../src/console-application.tsx', import.meta.url), 'utf8')));
});

test('a concurrent save invalidates public cache without rejecting unrelated live GETs', async () => {
  const requests = new Map();
  const { client } = setup((url, options) => new Promise(resolve => requests.set(url, { options, resolve })));
  const read = client.requestJson('/admin/metrics');
  const save = client.requestJson('/settings', { method: 'PATCH', body: '{}' });
  requests.get('/api/settings').resolve(json({ saved: true }));
  await save;
  requests.get('/api/admin/metrics').resolve(json({ count: 1 }));
  assert.deepEqual(await read, { count: 1 });
});

test('late refresh cannot replace a new identity or retry the previous identity request', async () => {
  let release;
  const { client } = setup(async url => url === '/api/auth/refresh'
    ? await new Promise(resolve => { release = resolve; }) : new Response('{}', { status: 401 }));
  client.setToken('old');
  const result = client.requestJson('/auth/me');
  const rejected = assert.rejects(result, { name: 'AbortError' });
  await new Promise(resolve => setImmediate(resolve));
  client.setToken('new');
  release(json({ access_token: 'old-refresh' }));
  await rejected; assert.equal(client.getToken(), 'new'); client.dispose();
});

test('uncached GETs remain cancellable during route changes', async () => {
  let signal;
  const { client } = setup((_url, options) => new Promise((_resolve, reject) => {
    signal = options.signal; signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  }));
  const result = client.requestJson('/admin/live', { cache: 'no-store' });
  client.cancelPageRequests(); await assert.rejects(result, { name: 'AbortError' }); assert.equal(signal.aborted, true);
});

test('persistent shell branding survives route changes but not identity changes', async () => {
  let signal, finish;
  const { client } = setup((_url, options) => new Promise(resolve => { signal = options.signal; finish = resolve; }));
  const branding = client.requestJson('/admin/settings/console-identifier');
  client.cancelPageRequests(); assert.equal(signal.aborted, false);
  finish(json({ value: 'My Gateway' }));
  assert.deepEqual(await branding, { value: 'My Gateway' });
  const other = client.requestJson('/admin/settings/console-identifier');
  client.setToken('different-user'); assert.equal(signal.aborted, true);
  finish(json({ value: 'Previous identity' }));
  await assert.rejects(other, { name: 'AbortError' });
});

test('authorized chart and icon contrast overrides retain explicit light and dark pairs', () => {
  const css = readFileSync(new URL('../../../src/styles/contrast.css', import.meta.url), 'utf8');
  const light = css.split('.dark')[0], dark = css.split('.dark')[1].split('.lucide')[0];
  const fields = text => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]));
  const rgb = value => value.startsWith('#') ? value.slice(1).match(/.{2}/g).map(x => parseInt(x, 16)) : value.match(/\d+/g).map(Number);
  const luminance = value => rgb(value).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  const l = fields(light), d = fields(dark);
  assert.equal(l['--chart-model'], 'rgb(19, 24, 36)'); assert.equal(l['--chart-fable'], 'rgb(19, 44, 51)');
  for (const name of ['model', 'fable', 'blue', 'green', 'amber', 'purple', 'red']) {
    assert.ok(ratio(l['--chart-' + name], '#ffffff') >= 3, `light ${name}`);
    assert.ok(ratio(d['--chart-' + name], '#171717') >= 3, `dark ${name}`);
  }
  assert.equal(l['--icon-foreground'], '#000'); assert.equal(d['--icon-foreground'], '#fff');
});

test('new account/policy template defaults enable five-minute cache TTL and use 100 sessions without overwriting explicit saved policy', () => {
  assert.equal(DEFAULT_ACCOUNT_POLICY.max_sessions, 100);
  assert.equal(defaultAccountPolicy.max_sessions, 100);
  assert.equal(DEFAULT_ACCOUNT_OPTIONS.clean.forceCacheTtl5m, false);
  assert.equal(DEFAULT_POLICY_TEMPLATE_OPTIONS.clean.forceCacheTtl5m, true);
  assert.equal(defaultOAuthOptions.clean.forceCacheTtl5m, true);
  assert.equal(defaultApiKeyOptions.clean.forceCacheTtl5m, true);
  assert.equal(accountOptionsForKind('oauth', {}).clean.forceCacheTtl5m, false);
  assert.equal(accountOptionsForKind('api_key', {}).clean.forceCacheTtl5m, false);
  assert.equal(accountOptionsForKind('oauth', { clean: { forceCacheTtl5m: true } }).clean.forceCacheTtl5m, true);
  const created = templateInput({ name: 'fresh' });
  assert.equal(created.policy.max_sessions, 100);
  assert.equal(created.account_options.clean.forceCacheTtl5m, true);
  assert.equal(templateInput({ account_options: {} }).account_options.clean.forceCacheTtl5m, true);
  assert.equal(templateInput({ account_options: { clean: { forceCacheTtl5m: false } } }).account_options.clean.forceCacheTtl5m, false);
  assert.equal(normalizeAccountPolicy({ max_sessions: 10 }).max_sessions, 10);
  assert.equal(normalizeAccountOptions({ clean: { forceCacheTtl5m: false } }).clean.forceCacheTtl5m, false);
  assert.equal(normalizeAccountOptions({}).clean.forceCacheTtl5m, false);
  assert.equal(templateInput({ name: 'renamed' }, { id: 'legacy', account_options: {} }).account_options.clean.forceCacheTtl5m, false);
});
