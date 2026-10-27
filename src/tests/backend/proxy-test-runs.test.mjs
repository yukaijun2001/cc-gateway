import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { JsonStore } from '../../backend/store.mjs';
import { handleProxyTestRuns, resumeProxyTestRuns } from '../../backend/proxy-test-runs.mjs';
import { handleOutboundProxyApi, proxyImportUrl } from '../../backend/outbound-proxies.mjs';
import { claudeUpstream, forwardingProxy } from '../support/claude-upstream.mjs';

const root = await mkdtemp(path.join(tmpdir(), 'proxy-test-runs-'));
const upstream = await claudeUpstream(), proxy = await forwardingProxy(), delayedProxy = await forwardingProxy({ delayMs: 700 });
const previousEnv = { ...process.env };
Object.assign(process.env, upstream.env, {
  PROXY_TEST_TIMEOUT_MS: '1500',
  PROXY_QUALITY_LATENCY_URL: `${upstream.base}/v1/models`,
  PROXY_QUALITY_UPLOAD_URL: `${upstream.base}/trace`,
  PROXY_QUALITY_LATENCY_TIMEOUT_MS: '4000',
  PROXY_QUALITY_UPLOAD_TIMEOUT_MS: '4000',
  PROXY_QUALITY_UPLOAD_BYTES: '32768',
  PROXY_QUALITY_MAX_LATENCY_MS: '500',
  PROXY_QUALITY_MIN_UPLOAD_KBPS: '1',
});
const store = new JsonStore(path.join(root, 'state.json'));
const user = { id: 'vendor', username: 'vendor_name', role: 'vendor', vendor_role: 'admin' };
const admin = { id: 'admin', username: 'administrator', role: 'admin' };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
function context({ method = 'POST', body = {}, principal = user, repository = store, pathname = '/admin/outbound-proxies/test-runs', query = '' } = {}) {
  return { req: { method }, res: {}, store: repository, u: principal, url: new URL(`http://local${pathname}${query}`),
    json: (_res, status, value) => ({ status, value }), error: (_res, status, error, message) => ({ status, value: { error, message } }), readJson: async () => body };
}
const invoke = (tail = [], options = {}) => handleProxyTestRuns(context(options), tail);
async function until(check, label) {
  for (let i = 0; i < 250; i++) { const value = await check(); if (value) return value; await delay(20); }
  throw Error(`Timed out: ${label}`);
}
async function complete(id, options = {}) {
  return until(async () => {
    const response = await invoke([id], { ...options, method: 'GET' });
    return ['queued', 'running', 'cancelling'].includes(response.value.run?.status) ? null : response;
  }, id);
}
let inFlight = 0, maximum = 0, slowCalls = 0;
const slowServer = http.createServer((_req, res) => {
  slowCalls++; inFlight++; maximum = Math.max(maximum, inFlight);
  setTimeout(() => { inFlight--; res.end('ip=127.0.0.1\ncolo=SLOW\n'); }, 180);
});
let flakyCalls = 0;
const flakyServer = http.createServer((_req, res) => {
  flakyCalls++; res.statusCode = flakyCalls === 1 ? 503 : 200; res.end('ip=127.0.0.1\ncolo=RETRY\n');
});
slowServer.listen(0, '127.0.0.1'); flakyServer.listen(0, '127.0.0.1');
await Promise.all([once(slowServer, 'listening'), once(flakyServer, 'listening')]);
try {
  const parsedDomain = new URL(proxyImportUrl('us.arxlabs.io:3010:ym7b1108386-region-US-sid-ufxLt7Fs-t-5:kpg67wz4'));
  assert.equal(parsedDomain.protocol, 'http:');
  assert.equal(parsedDomain.hostname, 'us.arxlabs.io');
  assert.equal(parsedDomain.port, '3010');
  assert.equal(parsedDomain.username, 'ym7b1108386-region-US-sid-ufxLt7Fs-t-5');
  assert.equal(parsedDomain.password, 'kpg67wz4');
  assert.equal(new URL(proxyImportUrl('127.0.0.1:8080')).toString(), 'http://127.0.0.1:8080/');
  assert.equal(new URL(proxyImportUrl('http://user:pass@127.0.0.1:8080')).toString(), 'http://user:pass@127.0.0.1:8080/');
  assert.throws(() => proxyImportUrl('not-a-proxy'), /代理协议或地址无效/);
  assert.throws(() => proxyImportUrl('127.0.0.1:0'), /代理协议或地址无效/);
  assert.throws(() => proxyImportUrl('127.0.0.1:8080:user'), /代理协议或地址无效/);
  await store.init();
  assert.deepEqual((await invoke(['latest'], { method: 'GET' })).value, { run: null });
  const empty = await invoke([], { body: { mode: 'invalid', scope: 'invalid', concurrency: 0 } });
  assert.equal(empty.status, 202);
  const run = empty.value.run;
  assert.match(run.id, /^[a-f\d-]{36}$/);
  assert.deepEqual(run, { id: run.id, mode: 'connectivity', scope: 'all', disable_failed: false, mark_slow_unhealthy: false,
    concurrency: 20, status: 'succeeded', total: 0, done: 0, ok: 0, failed: 0, slow: 0, disabled: 0, running: 0,
    notice: null, error: null, requested_by: user.username, created_at: run.created_at, started_at: null, cancel_requested_at: null, completed_at: run.created_at });
  assert.deepEqual((await invoke([run.id], { method: 'GET' })).value, { run, items: [], items_total: 0 });
  assert.deepEqual((await invoke([run.id, 'cancel'])).value, { run });
  assert.deepEqual((await invoke(['latest'], { method: 'GET' })).value, { run });
  assert.equal((await invoke(['missing'], { method: 'GET' })).status, 403);
  assert.equal((await invoke([run.id], { method: 'GET', principal: { id: 'other', role: 'vendor' } })).status, 403);
  assert.equal((await invoke(['missing'], { method: 'GET', principal: admin })).status, 404);
  assert.equal((await invoke([], { principal: { id: 'observer', role: 'account_viewer' } })).status, 403);
  await store.transact(state => {
    state.outboundProxies = [
      { id: 'good', name: 'Good', url: proxy.url, status: 'active', owner_user_id: user.id },
      { id: 'bad', name: 'Bad', url: 'http://127.0.0.1:1', status: 'active', owner_user_id: user.id },
      { id: 'off', name: 'Off', url: proxy.url, status: 'disabled', owner_user_id: user.id },
      { id: 'other', name: 'Other', url: proxy.url, status: 'active', owner_user_id: 'other' },
    ];
    state.oauthAccounts = [{ id: 'bound-account', outbound_proxy_id: 'good', status: 'active' }];
  });
  const all = await invoke([], { body: { scope: 'all', concurrency: 2 } });
  assert.equal(all.value.run.status, 'queued'); assert.equal(all.value.run.total, 3);
  const conflict = await invoke([], { body: { scope: 'all' } });
  assert.equal(conflict.status, 409); assert.equal(conflict.value.run.id, all.value.run.id);
  assert.equal('detail' in conflict.value, false);
  const done = (await complete(all.value.run.id)).value;
  assert.equal(done.run.status, 'succeeded'); assert.equal(done.run.done, 3);
  assert.equal(done.run.ok, 2); assert.equal(done.run.failed, 1); assert.equal(done.run.running, 0);
  assert.ok(proxy.requests() >= 2);
  assert.equal(done.items.find(item => item.proxy_id === 'good').observed_ip, '127.0.0.1');
  assert.equal((await store.get('outboundProxies', 'good')).health_status, 'healthy');
  const failed = (await invoke([all.value.run.id], { method: 'GET', query: '?states=failed,slow,disabled&limit=1' })).value;
  assert.equal(failed.items_total, 1); assert.equal(failed.items[0].proxy_id, 'bad');
  assert.equal((await store.get('outboundProxies', 'other')).last_test, undefined);
  const bound = await invoke([], { body: { scope: 'bound' } });
  assert.equal(bound.value.run.total, 1); await complete(bound.value.run.id);
  const active = await invoke([], { body: { scope: 'active' } });
  assert.equal(active.value.run.total, 2); await complete(active.value.run.id);
  const start = Date.now();
  const disabled = await invoke([], { body: { scope: 'selected', proxy_ids: ['bad'], disable_failed: true } });
  const disabledDone = (await complete(disabled.value.run.id)).value;
  assert.ok(Date.now() - start >= 1950, 'failed proxies require the observed two-second confirmation delay');
  assert.equal(disabledDone.run.disabled, 1); assert.equal(disabledDone.run.failed, 1);
  assert.equal(disabledDone.items[0].state, 'disabled'); assert.equal((await store.get('outboundProxies', 'bad')).status, 'disabled');
  await store.insert('outboundProxies', { id: 'flaky', name: 'Flaky', url: `http://127.0.0.1:${flakyServer.address().port}`, owner_user_id: user.id, status: 'active' });
  const retry = await invoke([], { body: { scope: 'selected', proxy_ids: ['flaky'], disable_failed: true } });
  const retried = (await complete(retry.value.run.id)).value;
  assert.equal(flakyCalls, 2); assert.equal(retried.run.ok, 1); assert.equal(retried.run.disabled, 0);
  assert.equal((await store.get('outboundProxies', 'flaky')).status, 'active');
  for (let i = 0; i < 5; i++) await store.insert('outboundProxies', { id: `slow-${i}`, name: 'Slow', url: `http://127.0.0.1:${slowServer.address().port}`, owner_user_id: user.id, status: 'active' });
  const selected = Array.from({ length: 5 }, (_, i) => `slow-${i}`);
  const cancellable = await invoke([], { body: { scope: 'selected', proxy_ids: selected, concurrency: 2 } });
  await until(() => inFlight === 2, 'two real in-flight requests');
  const cancelling = await invoke([cancellable.value.run.id, 'cancel']);
  assert.equal(cancelling.value.run.status, 'cancelling'); assert.ok(cancelling.value.run.cancel_requested_at);
  const cancelled = (await complete(cancellable.value.run.id)).value;
  assert.equal(cancelled.run.status, 'cancelled'); assert.equal(cancelled.run.running, 0);
  assert.equal(cancelled.run.done, 2); assert.equal(slowCalls, 2); assert.equal(maximum, 2);
  const queued = await invoke([], { body: { scope: 'selected', proxy_ids: selected, concurrency: 1 } });
  assert.equal((await invoke([queued.value.run.id, 'cancel'])).value.run.status, 'cancelled');
  await delay(40); assert.equal(slowCalls, 2, 'queued cancellation must not issue a request');
  const recovered = { ...await store.get('proxyTestRuns', all.value.run.id), id: 'restart-run', status: 'running', completed_at: null,
    items: [{ proxy_id: 'good', name: 'Good', display_url: proxy.url, state: 'running', upload_kbps: null, error: null }], total: 1, running: 1, done: 0 };
  await store.insert('proxyTestRuns', recovered);
  const reopened = new JsonStore(path.join(root, 'state.json')); await reopened.init();
  await resumeProxyTestRuns(reopened);
  assert.equal((await complete(recovered.id, { repository: reopened })).value.run.status, 'succeeded');
  for (const id of ['quality-fast-1', 'quality-fast-2']) {
    await store.insert('outboundProxies', { id, name: id, url: proxy.url, owner_user_id: user.id, status: 'active' });
  }
  await store.insert('outboundProxies', { id: 'quality-slow', name: 'Quality slow', url: delayedProxy.url, owner_user_id: user.id, status: 'active' });
  const quality = await invoke([], { body: { scope: 'selected', proxy_ids: ['good', 'quality-fast-1', 'quality-fast-2', 'quality-slow'], mode: 'quality', mark_slow_unhealthy: true, concurrency: 4 } });
  assert.equal(quality.value.run.status, 'queued');
  const measured = (await complete(quality.value.run.id)).value;
  assert.equal(measured.run.status, 'succeeded');
  assert.equal(measured.run.ok, 3);
  assert.equal(measured.run.slow, 1);
  assert.equal(measured.run.slow_ratio, 0.25);
  assert.equal(measured.run.slow_marking_skipped, false);
  const measuredGood = measured.items.find((item) => item.proxy_id === 'good');
  assert.equal(measuredGood.state, 'ok');
  assert.ok(measuredGood.upload_kbps > 0);
  assert.ok(measuredGood.upstream_latency_ms >= 0);
  const measuredSlow = measured.items.find((item) => item.proxy_id === 'quality-slow');
  assert.equal(measuredSlow.state, 'slow');
  assert.ok(measuredSlow.upstream_latency_ms > 500);
  assert.ok(measuredGood.upload_kbps > (measuredSlow.upload_kbps || 0));
  assert.ok((await store.get('outboundProxies', 'good')).last_quality_upload_kbps > 0);
  const slowProxy = await store.get('outboundProxies', 'quality-slow');
  assert.equal(slowProxy.health_status, 'unhealthy');
  assert.ok(Date.parse(slowProxy.quality_cooldown_until) > Date.now());
  assert.ok(Date.parse(slowProxy.last_quality_marked_at) <= Date.now());
  const onlySlow = await invoke([], { body: { scope: 'selected', proxy_ids: ['quality-slow'], mode: 'quality', mark_slow_unhealthy: true } });
  const onlySlowDone = (await complete(onlySlow.value.run.id)).value;
  assert.equal(onlySlowDone.run.status, 'succeeded');
  assert.equal(onlySlowDone.run.slow, 1);
  assert.equal(onlySlowDone.run.slow_ratio, 1);
  assert.equal(onlySlowDone.run.slow_marking_skipped, true);
  const before = (await store.collection('outboundProxies')).length;
  const imported = await handleOutboundProxyApi(context({ pathname: '/admin/outbound-proxies/import', body: { text: '\nhttp://127.0.0.1:1\n\n' } }), '/admin/outbound-proxies/import');
  assert.deepEqual(imported.value, { imported: 0, failed: 1, errors: [{ line: 2, input: 'http://127.0.0.1:1', error: '经代理连接上游失败：connect ECONNREFUSED 127.0.0.1:1' }], tested: true });
  assert.equal((await store.collection('outboundProxies')).length, before, 'failed import must not insert a proxy');
  const localPort = new URL(proxy.url).port;
  const bareLine = `127.0.0.1:${localPort}:fixture-user:fixture-pass`;
  const importedBare = await handleOutboundProxyApi(context({ pathname: '/admin/outbound-proxies/import', body: { text: bareLine } }), '/admin/outbound-proxies/import');
  assert.equal(importedBare.value.imported, 1);
  assert.equal(importedBare.value.failed, 0);
  const bareRow = (await store.collection('outboundProxies')).find(v => v.name === `127.0.0.1:${localPort}`);
  assert.equal(bareRow.url, `http://127.0.0.1:${localPort}/`);
  assert.ok(bareRow.url_enc, 'credentials must be sealed in url_enc');
  console.log('proxy test runs: PASS (real connectivity/upload quality, slow circuit breaker, scope, conflict, isolation, concurrency, cancellation, restart and failed-import persistence)');
} finally {
  for (const key of Object.keys(process.env)) if (!(key in previousEnv)) delete process.env[key];
  Object.assign(process.env, previousEnv);
  await Promise.all([new Promise(resolve => slowServer.close(resolve)), new Promise(resolve => flakyServer.close(resolve)), proxy.close(), delayedProxy.close(), upstream.close()]);
  await rm(root, { recursive: true, force: true });
}
