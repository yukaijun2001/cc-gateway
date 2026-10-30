import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { probeProxy as realProbe, transportRequest } from '../dist/domain/proxy-transport.js';

const frozen = JSON.parse(await readFile(new URL('./fixtures/proxy-management-before-typescript.json', import.meta.url), 'utf8'));
const compiled = Object.fromEntries(await Promise.all(Object.keys(frozen).map(async name => [name, await readFile(new URL(`../dist/domain/${name}.js`, import.meta.url), 'utf8')])));
const base = Date.UTC(2026, 9, 30, 0, 0, 0);
let fixtureId = 0;
const copy = value => structuredClone(value);
const healthy = { ok: true, health_status: 'healthy', latency_ms: 12, http_status: 200, error: null };
const unhealthy = { ok: false, health_status: 'unhealthy', latency_ms: 15, http_status: 503, error: 'fixture unavailable' };
const slow = { ...healthy, quality_ok: false, quality_error: 'slow fixture', upstream_latency_ms: 100, upload_kbps: 12 };
const fast = { ...healthy, quality_ok: true, quality_error: null, upstream_latency_ms: 10, upload_kbps: 100 };
const proxy = (id, extra = {}) => ({ id, name: id, url: `http://${id}.invalid:8080/`, status: 'active', health_status: 'unknown', owner_user_id: 'admin', vendor_ids: [], ...extra });

async function load(source, dependencies) {
  const key = `__proxyMigration${++fixtureId}`;
  globalThis[key] = dependencies;
  const declarations = `const { ${Object.keys(dependencies).join(',')} } = globalThis[${JSON.stringify(key)}];\n`;
  const code = declarations + source.replace(/^import .*?;\r?\n/gm, '');
  try { return await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`); }
  finally { delete globalThis[key]; }
}

async function fixture(sources, initial = {}) {
  let state = { outboundProxies: [], oauthAccounts: [], proxyTestRuns: [], settings: [], ...copy(initial) };
  let serial = 0;
  const timers = [], calls = [], delays = [];
  const probes = new Map();
  let probing = null;
  let transaction = Promise.resolve();
  const nowIso = () => new Date(base).toISOString();
  const store = {
    collection: async name => copy(state[name]),
    get: async (name, id) => copy(state[name].find(row => row.id === id) || null),
    insert: async (name, row) => { state[name].push(copy(row)); return copy(row); },
    update: async (name, id, update) => { const index = state[name].findIndex(row => row.id === id); if (index < 0) throw new Error('missing record'); const row = typeof update === 'function' ? update(copy(state[name][index])) : update; state[name][index] = copy(row); return copy(row); },
    transact: operation => { const job = transaction.then(async () => { const next = copy(state); const result = await operation(next); state = next; return copy(result); }); transaction = job.catch(() => {}); return job; },
  };
  const probeProxy = async row => { calls.push(row.id); if (probing) return probing(row); const queue = probes.get(row.id) || [healthy]; return copy(queue.length > 1 ? queue.shift() : queue[0]); };
  class OAuthTokenImportError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [base])); } static now() { return base; } }
  const deps = { makeId: () => `generated-${++serial}`, nowIso, Date: Clock, setTimeout: (callback, ms) => { delays.push(ms); if (ms === 20) timers.push(callback); else queueMicrotask(callback); return timers.length; }, probeProxy, probeProxyQuality: probeProxy, proxyConnectionUrl: row => row.url_enc ? row.url_enc.slice(7) : row.url || row.proxy_url || `${row.scheme || 'http'}://${row.host}:${row.port || 80}` };
  const runs = await load(sources['proxy-test-runs'], deps);
  const outbound = await load(sources['outbound-proxies'], { ...deps, withTimestamps: row => ({ ...row, created_at: row.created_at || nowIso(), updated_at: nowIso() }), sealSecret: value => `sealed:${value}`, OAuthTokenImportError, PROXY_SCHEMES: new Set(['http:', 'https:', 'socks4:', 'socks4a:', 'socks5:', 'socks5h:']), startProxyTestRun: runs.startProxyTestRun });
  function context(method = 'GET', body = {}, user = { id: 'admin', role: 'admin', username: 'Admin' }, query = '') {
    return { store, u: user, req: { method }, res: {}, url: new URL(`http://localhost/${query}`), readJson: async () => copy(body), json: (_res, status, body) => ({ status, body: copy(body) }), error: (_res, status, error, message) => ({ status, body: { error, ...(message === undefined ? {} : { message }) } }) };
  }
  async function request(method, suffix = '', body = {}, user, query) {
    try { return await outbound.handleOutboundProxyApi(context(method, body, user, query), `/admin/outbound-proxies${suffix}`); }
    catch (cause) { return { thrown: { status: cause.status, code: cause.code, message: cause.message } }; }
  }
  async function drain() {
    while (timers.length) timers.shift()();
    for (let n = 0; n < 50; n++) {
      await new Promise(resolve => setImmediate(resolve));
      if (!state.proxyTestRuns.some(row => ['queued', 'running', 'cancelling'].includes(row.status))) return;
    }
    throw new Error('fixture worker did not finish');
  }
  return { outbound, runs, store, context, request, drain, probes, calls, delays, state: () => copy(state), probeWith: fn => { probing = fn; } };
}
async function compare(initial, run) {
  const results = [];
  for (const source of [frozen, compiled]) results.push(await run(await fixture(source, initial)));
  assert.deepEqual(results[1], results[0]);
  return results[1];
}

test('proxy import, public sanitization, binding capacity and exclusion preserve exact values/errors', async () => {
  const result = await compare({ outboundProxies: [proxy('one', { url_enc: 'sealed:socks5://fixture:password@127.0.0.1:3010/' }), proxy('two'), proxy('three', { health_status: 'unhealthy' })], oauthAccounts: [{ id: 'account', outbound_proxy_id: 'one' }, { id: 'archive', outbound_proxy_id: 'one', status: 'archived' }], settings: [{ key: 'outbound_proxy_max_accounts_per_proxy', value: '1' }] }, async f => {
    const inputs = ['', 'host:0', 'host:65536', 'host:notport', 'host:80:user', 'host:80::password', '[::1]:8080:user:pass:word', 'host:8080', 'host:8080:', 'socks5://127.0.0.1:3010/', 'host:80:user:p@ss/#'];
    const values = inputs.map(value => { try { return f.outbound.proxyImportUrl(value); } catch (e) { return { status: e.status, code: e.code, message: e.message }; } });
    const rows = f.state();
    return { values, view: f.outbound.proxyView(rows.outboundProxies[0], rows.oauthAccounts, 1), available: await f.outbound.availableProxies(f.store), withoutSelf: await f.outbound.availableProxies(f.store, { accountId: 'account', excludeIds: ['two'] }) };
  });
  assert.equal(result.view.url, 'socks5://127.0.0.1:3010/');
  assert.equal(result.view.has_credentials, true);
  assert.equal(result.view.at_bound_account_limit, true);
  assert.equal('url_enc' in result.view, false);
  assert.deepEqual(result.available.map(row => row.id), ['two']);
  assert.deepEqual(result.withoutSelf.map(row => row.id), ['one']);
});

test('proxy CRUD preserves vendor visibility, denied envelopes, credential edits, grants and pagination', async () => {
  const result = await compare({ outboundProxies: [proxy('own', { owner_user_id: 'vendor' }), proxy('grant', { vendor_ids: ['vendor'] }), proxy('hidden')] }, async f => {
    const vendor = { id: 'vendor', role: 'vendor' }, out = [];
    out.push(await f.request('GET', '', {}, vendor));
    out.push(await f.request('POST', '', { url: 'host:80' }, vendor));
    out.push(await f.request('GET', '/own', {}, vendor));
    out.push(await f.request('PATCH', '/grant', { name: 'bad' }, vendor));
    out.push(await f.request('GET', '', {}, undefined, '?q=own&status=active&scheme=http&page=1&limit=1'));
    const created = await f.request('POST', '', { url: '127.0.0.1:3010:fixture:p@ss', name: 'private', vendor_ids: ['vendor'] }); out.push(created);
    const id = created.body.id;
    out.push(await f.request('PATCH', `/${id}`, { url: created.body.url, name: 'renamed' }));
    const retained = f.state().outboundProxies.find(row => row.id === id).url_enc;
    out.push(await f.request('PUT', `/${id}/vendor-grants`, { vendor_ids: ['second'], proxy_assign_once: true }));
    out.push(await f.request('GET', `/${id}/vendor-grants`));
    out.push(await f.request('PATCH', `/${id}`, { username: '', password: '' }));
    out.push(await f.request('PATCH', `/${id}`, { status: 'invalid' }));
    out.push(await f.request('POST', '', { url: 'https://host.invalid/path' }));
    out.push(await f.request('DELETE', `/${id}`));
    out.push(await f.request('GET', `/${id}`));
    return { out, retained, state: f.state() };
  });
  assert.equal(result.out[0].body.total, 2);
  assert.equal(result.out[1].status, 403);
  assert.equal(result.out[2].status, 403);
  assert.equal(result.out[3].status, 404);
  assert.equal(result.out[5].status, 201);
  assert.match(result.retained, /fixture:p%40ss@/);
  assert.equal(result.out[9].body.has_credentials, false);
  assert.equal(result.out.at(-1).status, 404);
});

test('batch proxy removal retains reject-all, transaction rollback, account archive and reassign', async () => {
  const result = await compare({ outboundProxies: [proxy('a'), proxy('b'), proxy('c', { status: 'disabled' })], oauthAccounts: [{ id: 'one', outbound_proxy_id: 'a' }, { id: 'two', outbound_proxy_id: 'a' }], settings: [{ key: 'outbound_proxy_max_accounts_per_proxy', value: 1 }] }, async f => {
    const out = [await f.request('DELETE', '/a'), await f.request('POST', '/delete-batch', {}), await f.request('POST', '/delete-batch', { ids: ['a', 'missing'] })];
    const before = f.state(); out.push(await f.request('POST', '/delete-batch', { ids: ['a'], account_action: 'reassign' })); const rolledBack = f.state();
    await f.store.update('outboundProxies', 'c', row => ({ ...row, status: 'active' }));
    out.push(await f.request('POST', '/delete-batch', { ids: ['a'], account_action: 'reassign' }));
    out.push(await f.request('POST', '/delete-batch', { ids: ['b'], account_action: 'archive' }));
    return { out, before, rolledBack, state: f.state() };
  });
  assert.equal(result.out[0].status, 409);
  assert.equal(result.out[1].status, 400);
  assert.deepEqual(result.out[2].body.rejected_proxy_ids, ['missing']);
  assert.equal(result.out[3].thrown.code, 'proxy_unavailable');
  assert.deepEqual(result.before, result.rolledBack);
  assert.equal(result.out[4].body.reassigned_accounts, 2);
  assert.equal(result.out[5].body.archived_accounts, 1);
  assert.equal(result.state.oauthAccounts[0].status, 'archived');
  assert.equal(result.state.oauthAccounts[1].outbound_proxy_id, 'c');
});

test('import probes before insertion, reports errors, saves health and direct test counters', async () => {
  const result = await compare({ outboundProxies: [proxy('existing')] }, async f => {
    f.probes.set('generated-1', [healthy]); f.probes.set('generated-2', [unhealthy]);
    const out = [await f.request('POST', '/import', {}), await f.request('POST', '/import', { text: 'host:80\nnext:81\ninvalid\n\n' }), await f.request('POST', '/import', { text: 'host:80\n'.repeat(1001) })];
    f.probes.set('existing', [unhealthy, healthy]);
    out.push(await f.request('POST', '/existing/test')); out.push(await f.request('POST', '/existing/test'));
    return { out, calls: f.calls, state: f.state() };
  });
  assert.equal(result.out[0].body.error, 'text is required');
  assert.equal(result.out[1].body.imported, 1);
  assert.equal(result.out[1].body.failed, 2);
  assert.equal(result.out[2].thrown.status, 400);
  assert.equal(result.state.outboundProxies[0].success_count, 1);
  assert.equal(result.state.outboundProxies[0].fail_count, 1);
});

test('proxy workers retain selection, duplicate guards, retry-disable, terminal recount and read permissions', async () => {
  const result = await compare({ outboundProxies: [proxy('good'), proxy('retry'), proxy('fail'), proxy('hidden', { owner_user_id: 'other' })] }, async f => {
    f.probes.set('retry', [unhealthy, healthy]); f.probes.set('fail', [unhealthy]);
    const ctx = f.context('POST', {}, { id: 'admin', role: 'vendor', username: 'Vendor' });
    const first = await f.runs.startProxyTestRun(ctx, { scope: 'selected', proxy_ids: ['good', 'retry', 'fail', 'hidden'], disable_failed: true, concurrency: 2 });
    const duplicate = await f.runs.startProxyTestRun(ctx, {});
    await f.drain();
    const id = first.body.run.id;
    const latest = await f.runs.handleProxyTestRuns(f.context('HEAD', {}, ctx.u), ['latest']);
    const filtered = await f.runs.handleProxyTestRuns(f.context('GET', {}, ctx.u, '?states=disabled&limit=1'), [id]);
    const other = await f.runs.handleProxyTestRuns(f.context('GET', {}, { id: 'other', role: 'vendor' }), [id]);
    const invalid = await f.runs.handleProxyTestRuns(f.context(), ['%zz']);
    const denied = await f.runs.startProxyTestRun(f.context('POST', {}, { role: 'user' }), {});
    return { first, duplicate, latest, filtered, other, invalid, denied, calls: f.calls, delays: f.delays, state: f.state() };
  });
  assert.equal(result.first.body.run.total, 3);
  assert.equal(result.duplicate.status, 409);
  assert.equal(result.latest.body.run.status, 'succeeded');
  assert.equal(result.latest.body.run.ok, 2);
  assert.equal(result.latest.body.run.disabled, 1);
  assert.equal(result.latest.body.run.done, 3);
  assert.equal(result.filtered.body.items[0].proxy_id, 'fail');
  assert.equal(result.other.status, 403);
  assert.equal(result.invalid.status, 400);
  assert.equal(result.denied.status, 403);
  assert.equal(result.calls.filter(id => id === 'retry').length, 2);
  assert.equal(result.delays.filter(ms => ms === 2000).length, 2);
  assert.equal('owner_user_id' in result.latest.body.run, false);
  assert.equal('items' in result.latest.body.run, false);
});

test('quality workers preserve 30% circuit breaker, ten-minute cooldown and recovery', async () => {
  const cases = [];
  for (const slowCount of [3, 4]) cases.push(await compare({ outboundProxies: Array.from({ length: 10 }, (_, n) => proxy(`p${n}`, { ...(n === 9 ? { health_status: 'unhealthy', quality_cooldown_until: 'old' } : {}) })) }, async f => {
    for (let i = 0; i < 10; i++) f.probes.set(`p${i}`, [i < slowCount ? slow : fast]);
    await f.runs.startProxyTestRun(f.context('POST'), { mode: 'quality', mark_slow_unhealthy: true, concurrency: 1 });
    await f.drain(); return f.state();
  }));
  assert.equal(cases[0].proxyTestRuns[0].slow_ratio, 0.3);
  assert.equal(cases[0].proxyTestRuns[0].slow_marking_skipped, false);
  assert.equal(cases[0].outboundProxies[0].health_status, 'unhealthy');
  assert.equal(cases[0].outboundProxies[0].quality_cooldown_until, new Date(base + 600000).toISOString());
  assert.equal(cases[0].outboundProxies[9].health_status, 'healthy');
  assert.equal('quality_cooldown_until' in cases[0].outboundProxies[9], false);
  assert.equal(cases[1].proxyTestRuns[0].slow_marking_skipped, true);
  assert.equal(cases[1].outboundProxies[0].health_status, 'unknown');
});

test('worker cancellation does not retry an in-flight failed probe and resumes persisted running items', async () => {
  const cancelled = await compare({ outboundProxies: [proxy('a'), proxy('b')] }, async f => {
    let release, entered;
    const begun = new Promise(resolve => { entered = resolve; });
    f.probeWith(async () => { entered(); return new Promise(resolve => { release = resolve; }); });
    const created = await f.runs.startProxyTestRun(f.context('POST'), { disable_failed: true, concurrency: 1 });
    const pending = f.drain(); await begun;
    const cancel = await f.runs.handleProxyTestRuns(f.context('POST'), [created.body.run.id, 'cancel']);
    release(unhealthy); await pending;
    return { cancel, calls: f.calls, state: f.state() };
  });
  assert.equal(cancelled.cancel.body.run.status, 'cancelling');
  assert.equal(cancelled.state.proxyTestRuns[0].status, 'cancelled');
  assert.equal(cancelled.calls.length, 1);
  assert.equal(cancelled.state.outboundProxies[0].status, 'active');
  const resumed = await compare({ outboundProxies: [proxy('a')], proxyTestRuns: [{ id: 'persisted', owner_user_id: 'admin', mode: 'connectivity', status: 'running', concurrency: 1, total: 1, items: [{ proxy_id: 'a', state: 'running' }] }] }, async f => { await f.runs.resumeProxyTestRuns(f.store); await f.runs.resumeProxyTestRuns(f.store); await f.drain(); return { state: f.state(), calls: f.calls }; });
  assert.equal(resumed.state.proxyTestRuns[0].status, 'succeeded');
  assert.equal(resumed.state.proxyTestRuns[0].done, 1);
  assert.deepEqual(resumed.calls, ['a']);
});

test('worker scopes, empty runs, queued cancellation and unexpected failures retain transitions', async () => {
  for (const [scope, total] of [['all', 3], ['active', 2], ['bound', 1], ['selected', 0]]) {
    const result = await compare({ outboundProxies: [proxy('bound'), proxy('unbound'), proxy('disabled', { status: 'disabled' }), proxy('deleted', { deleted_at: 'old' })], oauthAccounts: [{ outbound_proxy_id: 'bound' }, { outbound_proxy_id: 'unbound', status: 'archived' }] }, async f => {
      const created = await f.runs.startProxyTestRun(f.context('POST'), { scope, concurrency: 1000 });
      const id = created.body.run.id;
      const cancelled = await f.runs.handleProxyTestRuns(f.context('POST'), [id, 'cancel']);
      await f.drain();
      return { created, cancelled, state: f.state(), calls: f.calls };
    });
    assert.equal(result.created.body.run.total, total);
    assert.equal(result.created.body.run.concurrency, 50);
    assert.equal(result.state.proxyTestRuns[0].status, total ? 'cancelled' : 'succeeded');
    assert.equal(result.calls.length, 0);
  }
  const failed = await compare({ outboundProxies: [proxy('broken')] }, async f => {
    f.probeWith(async () => { throw new Error('fixture unexpected failure'); });
    await f.runs.startProxyTestRun(f.context('POST'), {}); await f.drain(); return f.state();
  });
  assert.equal(failed.proxyTestRuns[0].status, 'failed');
  assert.equal(failed.proxyTestRuns[0].running, 0);
  assert.equal(failed.proxyTestRuns[0].error, 'fixture unexpected failure');
});

async function listen(t, handler) {
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('single proxy health test persists actual loopback forward-proxy response', async t => {
  const requests = [];
  const origin = await listen(t, (_req, res) => res.end('ip=127.0.0.1\ncolo=LOCAL\n'));
  const proxyUrl = await listen(t, (req, res) => {
    requests.push(req.url);
    const request = http.request(req.url, { method: req.method }, reply => { res.writeHead(reply.statusCode, reply.headers); reply.pipe(res); });
    request.on('error', () => { res.statusCode = 502; res.end(); }); req.pipe(request);
  });
  const previous = process.env.PROXY_TEST_URL; process.env.PROXY_TEST_URL = origin;
  t.after(() => { if (previous === undefined) delete process.env.PROXY_TEST_URL; else process.env.PROXY_TEST_URL = previous; });
  for (const sources of [frozen, compiled]) {
    const f = await fixture(sources, { outboundProxies: [proxy('real', { url: proxyUrl })] }); f.probeWith(realProbe);
    const result = await f.request('POST', '/real/test');
    assert.equal(result.status, 200); assert.equal(result.body.ok, true); assert.equal(result.body.observed_ip, '127.0.0.1');
    assert.equal(f.state().outboundProxies[0].success_count, 1);
  }
  assert.deepEqual(requests, [`${origin}/`, `${origin}/`]);
});

test('Kibana configuration and framing policy preserve defaults and exact normalization', async () => {
  const results = [];
  for (const source of [frozen, compiled]) {
    const api = await load(source['kibana-adapter'], { transportRequest });
    results.push({ config: [{}, { KIBANA_URL: 'ftp://wrong' }, { KIBANA_URL: 'https://host.invalid/prefix/', KIBANA_BASE_PATH: '///ui///', KIBANA_TIMEOUT_MS: 'invalid', KIBANA_USERNAME: ' user ' }, { KIBANA_URL: 'http://host.invalid', KIBANA_BASE_PATH: '/', KIBANA_TIMEOUT_MS: '1200' }].map(env => api.kibanaConfig(env)), policies: [null, "default-src 'self'; frame-ancestors 'none'; script-src 'self'", "frame-ancestors https://example.invalid; script-src 'self', default-src 'self'; frame-ancestors 'none'"].map(value => api.kibanaFramePolicy(value)), disabled: await api.createKibanaSession({ env: {} }), invalid: await api.proxyKibanaRequest('/elsewhere', { env: { KIBANA_URL: 'http://host.invalid' } }) });
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1].config[2].upstreamBasePath, '/prefix');
  assert.equal(results[1].config[2].basePath, '/ui');
  assert.equal(results[1].disabled.code, 'upstream_not_configured');
  assert.equal(results[1].invalid.code, 'kibana_path_invalid');
  assert.equal(results[1].policies[2].match(/frame-ancestors 'self'/g).length, 2);
});

test('Kibana actual HTTP status, credentials, reverse proxy bytes/headers and redirect rewriting match', async t => {
  let status = 200, requests = [];
  const origin = await listen(t, async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    requests.push({ url: req.url, method: req.method, authorization: req.headers.authorization, cookie: req.headers.cookie, encoding: req.headers['accept-encoding'], xsrf: req.headers['kbn-xsrf'], extra: req.headers['x-fixture'], body: Buffer.concat(chunks).toString() });
    if (req.url === '/upstream/api/status') { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ version: { number: '8.18.0' } })); return; }
    if (req.url.includes('external')) { res.statusCode = 302; res.setHeader('location', 'https://example.invalid/outside'); res.end(); return; }
    if (req.url.includes('redirect')) { res.statusCode = 302; res.setHeader('location', `${origin}/upstream/app/home?x=1#fragment`); res.end(); return; }
    res.setHeader('content-type', 'application/octet-stream'); res.setHeader('content-security-policy', "script-src 'self'; frame-ancestors 'none'"); res.setHeader('etag', 'fixture'); res.setHeader('set-cookie', 'should-not-forward=1'); res.end(Buffer.from([0, 1, 2, 255]));
  });
  const results = [];
  for (const source of [frozen, compiled]) {
    class Clock extends Date { static now() { return base; } }
    const api = await load(source['kibana-adapter'], { transportRequest, Date: Clock }); requests = [];
    const config = api.kibanaConfig({ KIBANA_URL: `${origin}/upstream`, KIBANA_API_KEY: 'local-fixture-key' });
    const statuses = [];
    for (status of [200, 401, 403, 500]) statuses.push(await api.createKibanaSession({ config }));
    const forwarded = await api.proxyKibanaRequest('/admin/kibana/asset', { config, method: 'POST', body: 'fixture body', headers: { authorization: 'gateway-session', cookie: 'gateway-cookie', 'x-fixture': ['one', 'two'], connection: 'close' } });
    const redirects = [];
    for (const suffix of ['redirect', 'external']) { const response = await api.proxyKibanaRequest(`/admin/kibana/${suffix}`, { config }); redirects.push({ ok: response.ok, status: response.status, headers: response.headers }); }
    results.push({ statuses, forwarded: { ok: forwarded.ok, status: forwarded.status, headers: forwarded.headers, body: forwarded.body }, redirects, requests: copy(requests) });
  }
  assert.deepEqual(results[1], results[0]);
  assert.deepEqual(results[1].statuses.map(row => row.status), ['ready', 'auth_failed', 'auth_failed', 'upstream_error']);
  assert.deepEqual(results[1].forwarded.body, Buffer.from([0, 1, 2, 255]));
  assert.equal('set-cookie' in results[1].forwarded.headers, false);
  assert.equal(results[1].redirects[0].headers.location, '/admin/kibana/app/home?x=1#fragment');
  assert.equal(results[1].redirects[1].headers.location, 'https://example.invalid/outside');
  assert.equal(results[1].requests[4].cookie, undefined);
  assert.equal(results[1].requests[4].authorization, 'ApiKey local-fixture-key');
  assert.equal(results[1].requests[4].encoding, 'identity');
  assert.equal(results[1].requests[4].body, 'fixture body');
});

test('Kibana timeout/unreachable branches preserve classification and upstream Basic auth', async () => {
  const results = [];
  for (const source of [frozen, compiled]) {
    const calls = []; let message = 'socket timeout';
    class Clock extends Date { static now() { return base; } }
    const api = await load(source['kibana-adapter'], { Date: Clock, transportRequest: async (...args) => { calls.push(args); throw new Error(message); } });
    const config = api.kibanaConfig({ KIBANA_URL: 'http://fixture.invalid', KIBANA_USERNAME: 'fixture', KIBANA_PASSWORD: '{{PASSWORD_a4ak7hg3}}' });
    const timedOut = await api.createKibanaSession({ config }); message = 'connection refused';
    const unreachable = await api.createKibanaSession({ config });
    const forwarded = await api.proxyKibanaRequest('/admin/kibana/', { config });
    results.push({ timedOut, unreachable, forwarded, calls, expectedAuth: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString('base64')}` });
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1].timedOut.code, 'kibana_timeout');
  assert.equal(results[1].unreachable.code, 'kibana_unreachable');
  assert.equal(results[1].forwarded.code, 'kibana_proxy_failed');
  assert.equal(results[1].calls[0][1].headers.authorization, results[1].expectedAuth);
});
