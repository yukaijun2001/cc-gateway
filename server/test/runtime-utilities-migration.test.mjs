import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const NOW = Date.parse('2026-10-29T12:00:00.000Z');
const HOUR = 3_600_000;
async function pair(name) {
  const source = JSON.parse(await readFile(new URL(`./fixtures/${name}-before-typescript.json`, import.meta.url), 'utf8'))
    .replaceAll('../package.json', new URL('../../src/package.json', import.meta.url).href)
    .replaceAll('../build-info.json', new URL('../src/build-info.json', import.meta.url).href)
    .replaceAll('./schema.mjs', new URL('../compat/backend/schema.mjs', import.meta.url).href)
    .replaceAll('./monitoring-api.mjs', new URL('../compat/backend/monitoring-api.mjs', import.meta.url).href);
  return Promise.all([
    import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`),
    import(`../dist/domain/${name}.js`),
  ]);
}
const modules = Object.fromEntries(await Promise.all(['system-info', 'system-monitor', 'access-log-sink', 'alert-scheduler'].map(async name => [name, await pair(name)])));
async function compare(name, run) {
  const results = [];
  for (const implementation of modules[name]) results.push(await run(implementation));
  assert.deepEqual(results[1], results[0]);
  return results[1];
}
async function outcome(run) {
  try { return { value: await run() }; } catch (error) { return { error: { name: error.name, code: error.code, message: error.message } }; }
}
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
async function microtasks() { for (let i = 0; i < 12; i++) await Promise.resolve(); }
async function temp(t) { const dir = await mkdtemp(path.join(tmpdir(), 'runtime-migration-')); t.after(() => rm(dir, { recursive: true, force: true })); return dir; }
async function files(dir) {
  const result = {};
  for (const name of (await readdir(dir)).sort()) {
    const file = path.join(dir, name), info = await stat(file);
    if (info.isFile()) result[name] = await readFile(file, 'utf8');
  }
  return result;
}
function entry(n, extra = {}) { return { timestamp: '2026-10-29T12:00:00Z', event: `entry-${n}`, path: `/v1/messages?secret=${n}`, ...extra }; }
function wire(record) { return JSON.stringify({ timestamp: record.timestamp, event: record.event, path: String(record.path || '/').split('?')[0] }) + '\n'; }

// Clock mocking retains and checks generated_at rather than discarding it or
// comparing two wall-clock timestamps taken on opposite sides of a millisecond.
test('system-info retains metadata precedence, exact validation and runtime coercions', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const fixed = { env: {}, packageMetadata: {}, buildMetadata: {}, runtime: { uptime: () => 12.8, version: 'v22.22.3', platform: 'linux', arch: 'x64' }, startedAt: '2026-10-29T11:00:00Z', containerDetected: false };
  for (const version of [undefined, null, '', 2, 'v1.2.3', '1.2', '1.2.3', '01.02.03', '1.2.3-beta.1+build.9', '1.2.3\n', '1.2.3 bad']) {
    await compare('system-info', mod => mod.getSystemInfo({ ...fixed, packageMetadata: { version }, buildMetadata: { version: '4.5.6' } }));
  }
  for (const value of [undefined, null, '', 42, 'A'.repeat(40), 'F'.repeat(64), 'a'.repeat(39), 'g'.repeat(40), ' a'.repeat(20), '2026-10-29T12:00:00Z', '2026-10-29T12:00:00.123Z', '2026-10-29T12:00:00.1Z', '2026-02-30T12:00:00Z', '2028-02-29T12:00:00Z', '2026-10-29T12:00:00+00:00']) {
    await compare('system-info', mod => mod.getSystemInfo({ ...fixed, env: { APP_COMMIT: value, APP_DEPLOYED_AT: value }, buildMetadata: { commit: 'b'.repeat(40), builtAt: value }, startedAt: value }));
  }
  for (const APP_DEPLOYMENT of [undefined, '', ' docker ', 'KUBERNETES', 'native', 'container', 'other', false]) for (const containerDetected of [true, false]) {
    await compare('system-info', mod => mod.getSystemInfo({ ...fixed, env: { APP_DEPLOYMENT }, containerDetected }));
  }
  for (const uptime of [NaN, Infinity, -1, 0, 0.99, 12.8, '2.9', '', null, {}, undefined]) {
    await compare('system-info', mod => mod.getSystemInfo({ ...fixed, runtime: { ...fixed.runtime, uptime: () => uptime } }));
  }
  const defaults = await compare('system-info', mod => mod.getSystemInfo({ env: {}, runtime: fixed.runtime }));
  assert.equal(defaults.deployedAt, null);
  assert.equal(defaults.uptimeSec, 12);
  assert.equal(Number.isFinite(Date.parse(defaults.startedAt)), true);
  assert.equal(defaults.version, JSON.parse(await readFile(new URL('../../src/package.json', import.meta.url), 'utf8')).version);
});

test('network monitor keeps timestamp, flag grammar, intervals and unavailable sampler contract', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const enabled of [undefined, null, false, true, 0, 1, 'true', '1', 'TRUE', ' true ', 'yes', 'false']) {
    for (const raw of [undefined, '', '0', '-1', '0.5', '1.9', '15000', 'Infinity', 'no']) {
      const env = { SYSTEM_MONITOR_ENABLED: enabled, SYSTEM_MONITOR_TCP_INTERVAL_MS: raw, SYSTEM_MONITOR_PROBE_INTERVAL_MS: raw, SYSTEM_MONITOR_CLIENT_PORTS: ' 80, ,443,80,invalid ', SYSTEM_MONITOR_PROBE_URL: ' https://example.test/ping ' };
      const result = await compare('system-monitor', mod => ({ enabled: mod.systemMonitorEnabled(env), view: mod.networkMonitorView(env) }));
      assert.equal(result.view.generated_at, new Date(NOW).toISOString());
      if (result.enabled) {
        assert.deepEqual(result.view.clientPorts, ['80', '443', '80', 'invalid']);
        assert.equal(result.view.tcp.client.available, false);
        assert.deepEqual(result.view.tcpSeries, []);
      }
    }
  }
});

function log(at, extra = {}) { return { created_at: new Date(at).toISOString(), session_id: 'session', client_id: 'client', oauth_account_id: 'account', request_model: 'model', input_tokens: 10, cache_creation_input_tokens: 100, cache_creation_1h_input_tokens: 50, cache_read_input_tokens: 0, spend_usd: 0.25, ...extra }; }
test('cache monitor preserves exact session gaps, inclusive windows and aggregation ratios', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const gaps = [0, 1, 5 * 60000 - 1, 5 * 60000, 10 * 60000 - 1, 10 * 60000, 30 * 60000 - 1, 30 * 60000, HOUR - 1, HOUR, HOUR + 1];
  for (const gap of gaps) {
    const rows = [log(NOW - 2 * HOUR), log(NOW - 2 * HOUR + gap)];
    const result = await compare('system-monitor', mod => mod.cacheMonitorView(rows, { hours: 3, now: NOW }));
    const expected = gap > HOUR ? 'first' : gap < 5 * 60000 ? 'lt5m' : gap < 10 * 60000 ? '5-10m' : gap < 30 * 60000 ? '10-30m' : gap < HOUR ? '30-60m' : 'gt60m';
    assert.equal(result.buckets.find(b => b.bucket === expected).requests, expected === 'first' ? 2 : 1);
    assert.equal(result.waste.staleMissRequests, !['first', 'lt5m'].includes(expected) ? 1 : 0);
    assert.equal(result.waste.totalWriteTokens, 200);
    assert.equal(result.buckets.find(b => b.bucket === 'first').write1hShare, 0.5);
    assert.equal(result.generated_at, new Date(NOW).toISOString());
  }
  const rows = [log(NOW - HOUR - 1), log(NOW - HOUR), log(NOW), log(NOW + 1), { created_at: 'bad' }, { createdAt: new Date(NOW - 30 * 60000).toISOString(), input_tokens: 5 }, { ...log(NOW), created_at: '', createdAt: new Date(NOW).toISOString() }];
  for (const hours of [undefined, null, '', false, 0, -1, 0.5, 1, 1.9, 168, 999, Infinity, NaN, 'bad', '2']) await compare('system-monitor', mod => mod.cacheMonitorView(rows, { hours, now: NOW }));
  const exact = await compare('system-monitor', mod => mod.cacheMonitorView(rows, { hours: 1, now: NOW }));
  assert.equal(exact.buckets.reduce((sum, b) => sum + b.requests, 0), 3);
  const empty = await compare('system-monitor', mod => mod.cacheMonitorView([], { now: NOW }));
  assert.ok(empty.buckets.every(b => b.fullMissRate === null && b.readPct === null && b.write1hShare === null));
});

test('cache monitor retains numeric aliases, session fallback, owner ranking and nonmutation', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const value of [undefined, null, '', '4.9', -2, NaN, Infinity, {}, false, true, 0]) {
    const rows = [log(NOW - 600000), log(NOW, { input_tokens: value, cache_read_input_tokens: value, cache_creation_input_tokens: value, cache_creation_1h_input_tokens: value, spend_usd: value, cache_read: 20, cache_write: 30, cost_usd: 0.9 })];
    await compare('system-monitor', mod => mod.cacheMonitorView(rows, { now: NOW }));
  }
  const rows = [];
  for (let i = 0; i < 14; i++) rows.push(log(NOW - 600000, { session_id: `s-${i}`, client_id: `c-${i}`, oauth_account_id: `a-${i}`, spend_usd: 0 }), log(NOW, { session_id: `s-${i}`, client_id: `c-${i}`, oauth_account_id: `a-${i}`, spend_usd: i === 13 ? 12 : i }));
  const clients = Array.from({ length: 14 }, (_, i) => ({ id: `c-${i}`, name: i % 2 ? `Client ${i}` : null, email: `client-${i}@example.test` }));
  const accounts = clients.map((_, i) => ({ id: `a-${i}`, name: `Account ${i}` }));
  const before = structuredClone({ rows, clients, accounts });
  const ranked = await compare('system-monitor', mod => mod.cacheMonitorView(rows.toReversed(), { now: NOW, clients, accounts }));
  assert.deepEqual({ rows, clients, accounts }, before);
  assert.equal(ranked.topClients.length, 10);
  assert.deepEqual(ranked.topClients.slice(0, 2).map(r => r.id), ['c-13', 'c-12']); // Stable equal-cost insertion order.
  assert.equal(ranked.topClients.find(r => r.id === 'c-12').name, 'client-12@example.test');
  for (const pairRows of [
    [log(NOW - 600000, { session_id: undefined, derived_session_id: 'x' }), log(NOW, { session_id: undefined, derived_session_id: 'x' })],
    [log(NOW - 600000, { session_id: null, session_key: 'x' }), log(NOW, { session_id: null, session_key: 'x' })],
    [log(NOW - 600000, { session_id: '', derived_session_id: 'ignored' }), log(NOW, { session_id: '' })],
    [log(NOW - 600000, { session_id: undefined, oauth_account_id: undefined, account_id: 'legacy', request_model: undefined, model: 'legacy' }), log(NOW, { session_id: undefined, oauth_account_id: undefined, account_id: 'legacy', request_model: undefined, model: 'legacy' })],
    [log(NOW - 600000, { session_id: undefined }), log(NOW, { session_id: undefined, request_model: 'different' })],
  ]) await compare('system-monitor', mod => mod.cacheMonitorView(pairRows, { now: NOW }));
});

test('cache reader preserves collection concurrency, missing store and propagated database failures', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const store of [undefined, null, {}, { collection: false }]) await compare('system-monitor', mod => mod.readCacheMonitor(store, { now: NOW }));
  await compare('system-monitor', async mod => {
    const calls = [], gates = new Map();
    const store = { collection(name) { calls.push(name); const gate = deferred(); gates.set(name, gate); return gate.promise; } };
    const pending = mod.readCacheMonitor(store, { now: NOW });
    assert.deepEqual(calls, ['logs', 'clients', 'oauthAccounts']);
    gates.get('oauthAccounts').resolve([{ id: 'account', name: 'Named account' }]);
    gates.get('clients').resolve([{ id: 'client', name: 'Named client' }]);
    gates.get('logs').resolve([log(NOW)]);
    return { result: await pending, calls };
  });
  for (const throws of [true, false]) await compare('system-monitor', mod => outcome(() => mod.readCacheMonitor({ collection() { if (throws) throw Error('database down'); return Promise.reject(Error('database down')); } })));
});

test('access log sink preserves JSONL sanitization, multibyte lengths, ordering and disabled mode', async t => {
  await compare('access-log-sink', async mod => {
    const dir = await temp(t), file = path.join(dir, 'nested', 'access.jsonl'), errors = [];
    const sink = mod.createAccessLogSink({ file, onError: e => errors.push(e.code) });
    const records = [entry(1, { headers: { authorization: 'secret' }, body: 'secret', method: 'POST', status: 200, extra: 'discard', user_agent: '代理'.repeat(1100) }), entry(2, { path: '/路径?secret=hidden', remote_ip: '127.0.0.1' }), entry(3, { path: '/'.repeat(5000) }), entry(4, { path: '' })];
    const accepted = records.map(row => sink.write(row));
    const queued = sink.stats();
    await Promise.all([sink.flush(), sink.flush()]);
    const content = await readFile(file, 'utf8'), decoded = content.trim().split('\n').map(JSON.parse);
    assert.equal(queued.pendingBytes, Buffer.byteLength(content));
    assert.equal(decoded[0].headers, undefined); assert.equal(decoded[0].body, undefined); assert.equal(decoded[0].extra, undefined);
    assert.equal(decoded[0].user_agent.length, 2048); assert.equal(decoded[1].path, '/路径'); assert.equal(decoded[2].path.length, 4096); assert.equal(decoded[3].path, '/');
    const disabled = mod.createAccessLogSink({ file: '', onError: e => errors.push(e.code) });
    assert.equal(disabled.write(null), false); await disabled.flush();
    const cycle = {}; cycle.self = cycle;
    assert.throws(() => sink.write({ event: cycle }), TypeError);
    assert.throws(() => sink.write({ event: 1n }), TypeError);
    return { accepted, queued, decoded, stats: sink.stats(), disabled: disabled.stats(), errors, mode: (await stat(file)).mode & 0o777 };
  });
});

test('access log sink rotates real files at exact byte threshold and retains configured backups', async t => {
  await compare('access-log-sink', async mod => {
    const dir = await temp(t), file = path.join(dir, 'access.jsonl'), errors = [];
    const one = wire(entry(1)), size = Buffer.byteLength(one);
    await writeFile(file, one);
    const sink = mod.createAccessLogSink({ file, maxBytes: size * 2, backups: 2.9, onError: e => errors.push(e.code) });
    assert.equal(sink.write(entry(2)), true); await sink.flush();
    const exact = await files(dir); assert.deepEqual(Object.keys(exact), ['access.jsonl']); assert.equal(Buffer.byteLength(exact['access.jsonl']), size * 2);
    for (let n = 3; n <= 9; n++) { sink.write(entry(n)); await sink.flush(); }
    const rotated = await files(dir);
    assert.deepEqual(Object.keys(rotated), ['access.jsonl', 'access.jsonl.1', 'access.jsonl.2']);
    assert.equal(rotated['access.jsonl'], wire(entry(9)));
    assert.equal(rotated['access.jsonl.1'], wire(entry(7)) + wire(entry(8)));
    assert.equal(rotated['access.jsonl.2'], wire(entry(5)) + wire(entry(6)));
    return { exact, rotated, stats: sink.stats(), errors };
  });
  for (const backups of [-2, 0, 1, 101]) await compare('access-log-sink', async mod => {
    const dir = await temp(t), file = path.join(dir, 'access.jsonl');
    const sink = mod.createAccessLogSink({ file, maxBytes: 1, backups });
    for (let n = 1; n <= 4; n++) { sink.write(entry(n)); await sink.flush(); }
    return { files: await files(dir), stats: sink.stats() };
  });
});

test('access log sink bounds queued UTF-8 bytes and throttles overflow reporting', async t => {
  await compare('access-log-sink', async mod => {
    const dir = await temp(t), file = path.join(dir, 'access.jsonl'), errors = [];
    const record = entry(1, { path: '/中文' }), bytes = Buffer.byteLength(wire(record));
    const sink = mod.createAccessLogSink({ file, queueBytes: bytes * 2, onError: e => errors.push(e.code) });
    assert.equal(sink.write(record), true); assert.equal(sink.write(record), true);
    for (let n = 0; n < 1001; n++) assert.equal(sink.write(record), false);
    const blocked = sink.stats(); assert.deepEqual(blocked, { queued: 2, pendingBytes: bytes * 2, dropped: 1001 });
    assert.deepEqual(errors, ['queue_full', 'queue_full']);
    await sink.flush(); assert.equal(sink.write(record), true); await sink.flush();
    return { blocked, stats: sink.stats(), errors, files: await files(dir) };
  });
});

test('access log sink drops failed I/O batches, resets state and recovers after path repair', async t => {
  for (const mode of ['parent-file', 'target-directory', 'rotation-directory']) await compare('access-log-sink', async mod => {
    const dir = await temp(t), parent = path.join(dir, 'logs'), file = path.join(parent, 'access.jsonl'), errors = [];
    if (mode === 'parent-file') await writeFile(parent, 'occupied');
    else { await mkdir(parent); if (mode === 'target-directory') await mkdir(file); else { await writeFile(file, wire(entry(0))); await mkdir(`${file}.1`); await writeFile(`${file}.1/keep`, 'occupied'); } }
    const sink = mod.createAccessLogSink({ file, maxBytes: mode === 'rotation-directory' ? 1 : 1e6, backups: 1, onError: e => errors.push(e.code) });
    sink.write(entry(1)); sink.write(entry(2)); await sink.flush();
    const failed = sink.stats(); assert.deepEqual(failed, { queued: 0, pendingBytes: 0, dropped: 2 }); assert.equal(errors.length, 1);
    if (mode === 'parent-file') await rm(parent); else if (mode === 'target-directory') await rm(file, { recursive: true }); else await rm(`${file}.1`, { recursive: true });
    assert.equal(sink.write(entry(3)), true); await sink.flush();
    assert.deepEqual(sink.stats(), { queued: 0, pendingBytes: 0, dropped: 2 });
    return { failed, errors, recovered: await readFile(file, 'utf8'), stats: sink.stats() };
  });
});

test('access log sink keeps environment defaults and sanitized stderr fallback', async t => {
  const saved = Object.fromEntries(['HTTP_ACCESS_LOG_FILE', 'HTTP_ACCESS_LOG_MAX_BYTES', 'HTTP_ACCESS_LOG_BACKUPS'].map(key => [key, process.env[key]]));
  t.after(() => { for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
  const lines = [];
  t.mock.method(process.stderr, 'write', chunk => { lines.push(String(chunk)); return true; });
  await compare('access-log-sink', async mod => {
    lines.length = 0;
    const dir = await temp(t), file = path.join(dir, 'access.jsonl');
    Object.assign(process.env, { HTTP_ACCESS_LOG_FILE: file, HTTP_ACCESS_LOG_MAX_BYTES: '1', HTTP_ACCESS_LOG_BACKUPS: '1' });
    const sink = mod.createAccessLogSink();
    sink.write(entry(1)); await sink.flush(); sink.write(entry(2)); await sink.flush();
    const overflow = mod.createAccessLogSink({ queueBytes: 0 });
    assert.equal(overflow.write(entry(3)), false); await overflow.flush();
    const parent = path.join(dir, 'occupied'); await writeFile(parent, 'file');
    const failing = mod.createAccessLogSink({ file: path.join(parent, 'access.jsonl') });
    failing.write(entry(4)); await failing.flush();
    const stderr = lines.map(JSON.parse);
    assert.equal(stderr[0].code, 'queue_full');
    assert.ok(stderr[1].code);
    assert.ok(stderr.every(row => Object.keys(row).sort().join(',') === 'code,event,level'));
    const raising = mod.createAccessLogSink({ queueBytes: 0, onError() { throw Error('callback error'); } });
    assert.throws(() => raising.write(entry(5)), /callback error/);
    return { stderr, files: await files(dir), stats: sink.stats(), overflow: overflow.stats(), failing: failing.stats(), raising: raising.stats() };
  });
});

test('alert scheduler preserves enable/interval parsing, disabled ticks and stop-before-start', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const enabled of [undefined, '', 'false', ' FALSE ', '0', 'off', 'NO', 'true', '1', false]) for (const period of [undefined, '', null, -1, 0, 0.5, 9, 10, 10.9, '200', Infinity, NaN, 'invalid']) {
    await compare('alert-scheduler', async mod => {
      let calls = 0;
      const scheduler = mod.startAlertScheduler({ env: { ALERT_EVALUATION_ENABLED: enabled, ALERT_EVALUATION_INTERVAL_MS: period }, firstDelayMs: 1e8, evaluate: () => { calls++; return [1, 2]; } });
      const tick = await scheduler.tick(); await scheduler.stop();
      const after = await scheduler.tick();
      assert.deepEqual(after, { skipped: true });
      return { enabled: scheduler.enabled, intervalMs: scheduler.intervalMs, tick, calls, after };
    });
  }
  await compare('alert-scheduler', async mod => {
    let calls = 0;
    const scheduler = mod.startAlertScheduler({ firstDelayMs: 10, evaluate: () => { calls++; return []; } });
    await scheduler.stop(); t.mock.timers.tick(10000); await microtasks();
    assert.equal(calls, 0); return { calls, after: await scheduler.tick() };
  });
});

test('alert scheduler deduplicates concurrent ticks and stop drains exactly one in-flight evaluation', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await compare('alert-scheduler', async mod => {
    const gate = deferred(), repository = { marker: 'store' }; let calls = 0, stoppingDone = false;
    const scheduler = mod.startAlertScheduler({ store: repository, firstDelayMs: 10, intervalMs: 20, evaluate: received => { assert.equal(received, repository); calls++; return gate.promise; } });
    const first = scheduler.tick(), second = scheduler.tick(); assert.equal(first, second);
    await microtasks(); assert.equal(calls, 1);
    t.mock.timers.tick(10000); await microtasks(); assert.equal(calls, 1);
    const stopping = scheduler.stop().then(() => { stoppingDone = true; }); await microtasks(); assert.equal(stoppingDone, false);
    const after = await scheduler.tick(); assert.deepEqual(after, { skipped: true });
    gate.resolve([1, 2, 3]); const result = await first; await stopping;
    t.mock.timers.tick(10000); await microtasks(); assert.equal(calls, 1);
    return { result, after, calls, stoppingDone };
  });
});

test('alert scheduler waits a full period after completion and preserves sanitized error logs', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await compare('alert-scheduler', async mod => {
    let calls = 0; const first = deferred();
    const scheduler = mod.startAlertScheduler({ firstDelayMs: 12, intervalMs: 30, evaluate: () => { calls++; return calls === 1 ? first.promise : []; } });
    t.mock.timers.tick(11); await microtasks(); assert.equal(calls, 0);
    t.mock.timers.tick(1); await microtasks(); assert.equal(calls, 1);
    t.mock.timers.tick(1000); await microtasks(); assert.equal(calls, 1);
    first.resolve([]); await microtasks();
    t.mock.timers.tick(29); await microtasks(); assert.equal(calls, 1);
    t.mock.timers.tick(1); await microtasks(); assert.equal(calls, 2);
    await scheduler.stop(); return calls;
  });
  for (const mode of ['throw', 'reject', 'null-result', 'logger-throws']) await compare('alert-scheduler', async mod => {
    let calls = 0; const logs = [];
    const scheduler = mod.startAlertScheduler({ firstDelayMs: 1e8, evaluate: () => { calls++; if (calls > 1) return [1]; if (mode === 'reject') return Promise.reject(Error('secret webhook token')); if (mode === 'null-result') return null; throw Error('secret database URL'); }, log: row => { logs.push(row); if (mode === 'logger-throws') throw Error('logger failed'); } });
    const failure = await scheduler.tick(), recovery = await scheduler.tick(); await scheduler.stop();
    assert.deepEqual(failure, { ok: false, error: 'alert_evaluation_failed' });
    assert.deepEqual(recovery, { ok: true, evaluated: 1 });
    assert.deepEqual(logs, [{ event: 'alert_evaluation_failed', level: 'error', error: 'alert_evaluation_failed' }]);
    return { failure, recovery, logs, calls };
  });
});

test('alert scheduler keeps default evaluator wiring and first-delay fallback/clamping', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await compare('alert-scheduler', async mod => {
    let reads = 0;
    const store = { async read() { reads++; return {}; } };
    const scheduler = mod.startAlertScheduler({ store, firstDelayMs: 1e8 });
    const result = await scheduler.tick(); await scheduler.stop();
    assert.deepEqual(result, { ok: true, evaluated: 0 });
    assert.equal(reads, 1);
    return { reads, result };
  });
  for (const delay of [undefined, null, '', 0, -1, Infinity, 'bad', 0.5, 9, 10, 10.9, '22']) {
    await compare('alert-scheduler', async mod => {
      let calls = 0;
      const parsed = Number(delay), expected = Number.isFinite(parsed) && parsed > 0 ? Math.max(10, Math.trunc(parsed)) : 31;
      const scheduler = mod.startAlertScheduler({ env: {}, firstDelayMs: delay, intervalMs: 31, evaluate: () => { calls++; return []; } });
      t.mock.timers.tick(expected - 1); await microtasks(); assert.equal(calls, 0);
      t.mock.timers.tick(1); await microtasks(); assert.equal(calls, 1);
      await scheduler.stop();
      return calls;
    });
  }
});
