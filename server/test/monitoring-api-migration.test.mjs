import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { emptyState } from '../dist/domain/schema.js';
import { transportRequest } from '../dist/domain/proxy-transport.js';

const before = JSON.parse(await readFile(new URL('./fixtures/monitoring-api-before-typescript.json', import.meta.url), 'utf8'));
const after = await readFile(new URL('../dist/domain/monitoring-api.js', import.meta.url), 'utf8');
const NOW = Date.UTC(2026, 9, 30, 0, 0, 0);
const copy = value => structuredClone(value);
let unique = 0;
async function fixture(source, initial = {}, overrides = {}) {
  const dependencies = {};
  for (const match of before.matchAll(/^import \{ ([^}]+) \} from "([^"]+)";/gm)) {
    const imported = match[2].startsWith('node:') ? await import(match[2]) : await import(new URL(`../dist/domain/${match[2].slice(2).replace('.mjs', '.js')}`, import.meta.url));
    for (const name of match[1].split(',').map(value => value.trim())) dependencies[name] = imported[name];
  }
  let serial = 0, workers = 1, kafka = null, encryption = true;
  const state = { ...emptyState(), ...copy(initial) };
  const calls = [], exceptions = new Map();
  const store = {
    read: async () => { if (exceptions.has('read')) throw exceptions.get('read'); return copy(state); },
    collection: async name => { if (exceptions.has(name)) throw exceptions.get(name); return copy(state[name] || []); },
    transact: async operation => { const draft = copy(state); const value = await operation(draft); Object.assign(state, draft); return copy(value); },
  };
  const delegated = name => async (...args) => { calls.push({ name, args: args.map(arg => arg === store ? 'store' : copy(arg)) }); return { ok: true, status: 'fixture', delegate: name }; };
  Object.assign(dependencies, {
    randomUUID: () => `uuid-${++serial}`, makeId: () => `id-${++serial}`,
    sealSecret: value => encryption ? `v1.fixture.${Buffer.from(String(value)).toString('base64')}` : null,
    openSecret: value => typeof value === 'string' && value.startsWith('v1.fixture.') ? Buffer.from(value.slice(11), 'base64').toString() : null,
    getGatewayWorkers: () => workers, setGatewayWorkers: value => { workers = value; },
    getKafkaRuntimeConfig: () => copy(kafka), setKafkaRuntimeConfig: value => { kafka = copy(value); },
    kafkaRuntimeStats: () => ({ sent_count: 2, failed_count: 1, dropped_count: 0, truncated_count: 0, ack_latency_ms: 3, last_success_at: 'success', last_failure_at: 'failure', last_error: null }),
    getSystemInfo: () => ({ deployment: 'docker', fixture: true }),
    hostMetricsView: delegated('hostMetricsView'), networkQualityView: delegated('networkQualityView'), createKibanaSession: delegated('createKibanaSession'),
    readLicenseConfiguration: delegated('readLicenseConfiguration'), publicLicenseConfiguration: value => value, saveLicenseConfiguration: delegated('saveLicenseConfiguration'),
    getLicenseStatus: delegated('getLicenseStatus'), refreshLicense: delegated('refreshLicense'), applyOfflineLicense: delegated('applyOfflineLicense'), applyOnlineLicense: delegated('applyOnlineLicense'),
    readSmtpConfig: async () => ({ configured: true, from: 'local@example.invalid' }), publicSmtpConfig: value => value, saveSmtpConfig: delegated('saveSmtpConfig'), testSmtpConfig: delegated('testSmtpConfig'), sendSmtpMail: async (_config, message) => { calls.push({ name: 'sendSmtpMail', message: copy(message) }); return { ok: true, retryable: false, latency_ms: 0 }; },
    ...overrides,
  });
  const key = `__monitoringMigration${++unique}`; globalThis[key] = dependencies;
  const code = `const { ${Object.keys(dependencies).join(', ')} } = globalThis[${JSON.stringify(key)}];\n` + source.replace(/^import .*?;\r?\n/gm, '');
  let api;
  try { api = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`); } finally { delete globalThis[key]; }
  async function request(pathname, method = 'GET', body = {}, options = {}) {
    const responses = [], headers = {};
    const res = { setHeader: (key, value) => { headers[key] = value; }, writeHead: (status, heads) => { responses.push({ status, headers: heads }); }, end: body => { responses.at(-1).raw = body; } };
    const ctx = { req: { method, body }, res, u: options.user === undefined ? { id: 'admin', role: 'admin' } : options.user, url: options.rawUrl ? pathname : new URL(pathname, 'http://localhost'), store, json: (_res, status, body) => { responses.push({ status, body: copy(body) }); }, error: (_res, status, error, message, details) => { responses.push({ status, body: { error, message, ...(details === undefined ? {} : { details: copy(details) }) } }); }, readJson: async () => { if (options.invalidJson) throw new Error('fixture invalid JSON'); return copy(body); }, cache: options.cache };
    if (options.fallback) { delete ctx.json; delete ctx.error; delete ctx.readJson; }
    try { const handled = await api.handleMonitoringApi(ctx); return { handled, responses, headers }; }
    catch (error) { return { thrown: { message: error.message, code: error.code, status: error.status }, responses, headers }; }
  }
  return { api, request, store, state, calls, exceptions, encryption: value => { encryption = value; }, runtime: () => ({ kafka: copy(kafka), workers }) };
}
async function compare(initial, run, overrides = {}) {
  const values = [];
  for (const source of [before, after]) values.push(await run(await fixture(source, initial, overrides)));
  assert.deepEqual(values[1], values[0]);
  return values[1];
}
const reply = result => result.responses.at(-1);
function log(id, ago, fields = {}) { return { id, trace_id: `trace-${id}`, created_at: new Date(NOW - ago).toISOString(), client_id: 'client', user_id: 'user', oauth_account_id: 'account', request_model: 'claude-sonnet-4-5', response_status: 200, latency_ms: 20, first_token_ms: 5, streaming: true, total_tokens: 30, spend_usd: 0.5, ...fields }; }
const data = {
  users: [{ id: 'user', email: 'user@example.invalid' }], clients: [{ id: 'client', name: 'Client', status: 'active' }, { id: 'unused', name: 'Unused', status: 'disabled' }], groups: [{ id: 'group', name: 'Group', color: 'blue' }],
  oauthAccounts: [{ id: 'account', name: 'Account', status: 'active', group_ids: ['group'], created_at: new Date(NOW - 86400000).toISOString() }],
  logs: [log('a', 1000), log('b', 2000, { response_status: 429, block_source: 'up', error_code: 'rate_limited', latency_ms: 999 }), log('c', 3000, { response_status: 403, blocked: true, block_reason: 'quota' }), log('d', 4000, { latency_ms: 100, first_token_ms: 10 })],
  moderationLogs: [{ id: 'mod', trace_id: 'trace-a', created_at: new Date(NOW - 1000).toISOString(), decision: 'allow', flagged: false, matched_categories: ['fixture', 123], latency_ms: 3, upstream_status: 200, request_body: 'must not leak', authorization: 'must not leak' }],
  monitoring_moderation_logs: [{ id: 'mod', trace_id: 'trace-a', decision: 'block' }, { id: 'legacy', trace_id: 'trace-a', cache_hit: true, decision: 'allow', created_at: new Date(NOW).toISOString() }],
  auditLogs: [{ id: 'audit', actor_user_id: 'user', action: 'update', resource: 'client', created_at: new Date(NOW).toISOString(), details: { count: 2 } }],
};

test('monitoring mount preserves ownership, role gates, unknown paths and fallback JSON errors', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({}, async f => ({
    outside: await f.request('/v1/messages'), unknown: await f.request('/admin/unknown'),
    noUser: await f.request('/admin/metrics', 'GET', {}, { user: null }),
    role: await Promise.all(['/admin/settings/smtp', '/admin/alerts/rules', '/admin/license/status', '/admin/log-export/kafka'].map(path => f.request(path, 'GET', {}, { user: { role: 'vendor' } }))),
    raw: await f.request('api/admin/system/gateway', 'GET', {}, { rawUrl: true }),
    invalid: await f.request('/api/admin/settings/example', 'PUT', {}, { invalidJson: true }),
    fallback: await f.request('/admin/settings/example', 'PUT', '{bad', { fallback: true }),
  }));
  assert.equal(result.outside.handled, false); assert.equal(result.unknown.handled, false);
  assert.equal(reply(result.noUser).status, 401); assert.ok(result.role.every(row => reply(row).status === 403));
  assert.equal(JSON.parse(reply(result.invalid).raw).error, 'invalid_json'); assert.equal(reply(result.fallback).status, 400);
});

test('metrics, usage, audit and request-log DTOs retain percentiles, filters, cursor and moderation privacy', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare(data, async f => {
    const paths = ['/admin/metrics?window=24h', '/admin/metrics?since=invalid', '/admin/usage/keys?range=all&sort=cost', '/admin/usage/keys?range=all&status=disabled&direction=asc', '/admin/audit?actor=user&action=update', '/admin/moderation-logs?limit=1', '/admin/request-logs?limit=2', '/admin/request-logs?cursor=b', '/admin/request-logs?group_id=group&response_status=429', '/admin/request-logs?status=blocked', '/admin/request-logs/a', '/admin/request-logs/missing'];
    const output = [];
    for (const path of paths) output.push(await f.request(path));
    f.exceptions.set('logs', new Error('storage unavailable')); output.push(await f.request('/admin/metrics'));
    f.exceptions.delete('logs'); output.push(await f.request('/admin/request-logs?status=blocked', 'DELETE'));
    return { output, logs: f.state.logs };
  });
  const metrics = reply(result.output[0]).body;
  assert.equal(metrics.errorRate.total, 4); assert.equal(metrics.errorRate.gw, 1); assert.equal(metrics.errorRate.up, 1);
  assert.equal(metrics.latency.p50, 60); assert.equal(metrics.latency.p95, 96);
  assert.equal(reply(result.output[1]).status, 400);
  assert.equal(reply(result.output[2]).body.summary.total_requests, 4);
  assert.equal(reply(result.output[4]).body.items[0].actor_email, 'user@example.invalid');
  assert.equal(reply(result.output[6]).body.cursor.id, 'b');
  assert.deepEqual(reply(result.output[7]).body.logs.map(row => row.id), ['c', 'd']);
  const detail = reply(result.output[10]).body;
  assert.equal(detail.moderation_decisions.length, 2); assert.equal(detail.moderation_requests.length, 1);
  assert.equal(JSON.stringify(detail).includes('must not leak'), false);
  assert.equal(reply(result.output[12]).status, 503);
  assert.equal(reply(result.output[13]).body.deleted, 1); assert.deepEqual(result.logs, []);
});

test('settings preserve scalar validation, managed keys, worker limits, reload and delegated adapters', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({ settings: [{ key: 'smtp_pass', value: 'hidden' }] }, async f => {
    const out = [];
    for (const [url, method, body] of [
      ['/admin/settings/cny_to_usd_rate', 'PUT', { value: {} }], ['/admin/settings/cny_to_usd_rate', 'PUT', { value: '7.2' }],
      ['/admin/settings/custom', 'PUT', { nested: { enabled: true } }], ['/admin/settings/custom', 'GET'],
      ['/admin/settings/request-log-categories', 'PUT', { record_message_requests: false }], ['/admin/settings/request-log-categories', 'GET'],
      ['/admin/settings/inbound-moderation', 'GET'], ['/admin/settings/inbound-moderation', 'PUT', { api_base_url: 'bad' }],
      ['/admin/settings/console_identifier', 'PUT', { value: 'Fixture' }], ['/admin/settings/console-identifier', 'GET'],
      ['/admin/system/gateway/workers', 'PUT', { workers: 0 }], ['/admin/system/gateway/workers', 'PATCH', { workers: 4 }], ['/admin/system/gateway/workers', 'GET'], ['/admin/system/reload', 'POST'],
      ['/admin/settings/monitoring_kafka_config', 'PUT', {}], ['/admin/settings/smtp_pass', 'GET'], ['/admin/settings/smtp_host', 'PATCH', { value: 'x' }],
      ['/admin/settings', 'GET'], ['/admin/host-metrics', 'GET'], ['/admin/network-quality', 'GET'], ['/admin/kibana/session', 'POST'],
      ['/admin/system-monitor/cache', 'GET'], ['/admin/system-monitor/network', 'GET'], ['/admin/account-lifecycle?from=invalid', 'GET'], ['/admin/claude-openai-model-mappings', 'GET'], ['/admin/system/info', 'GET'], ['/admin/system/gateway', 'GET'],
    ]) out.push(await f.request(url, method, body));
    return { out, calls: f.calls, state: f.state, runtime: f.runtime() };
  });
  assert.equal(reply(result.out[0]).status, 400); assert.equal(reply(result.out[1]).status, 200);
  assert.equal(reply(result.out[5]).body.record_message_requests, false);
  assert.equal(reply(result.out[7]).status, 400);
  assert.equal(reply(result.out[9]).body.value, 'Fixture');
  assert.equal(reply(result.out[10]).status, 400); assert.equal(reply(result.out[12]).body.workers, 4);
  assert.equal(reply(result.out[13]).body.workersApplied, false);
  assert.equal(reply(result.out[14]).body.error, 'kafka_settings_managed');
  assert.equal(reply(result.out[17]).body.some(row => row.key === 'smtp_pass'), false);
  assert.deepEqual(result.calls.map(row => row.name), ['hostMetricsView', 'networkQualityView', 'createKibanaSession']);
});

test('license and SMTP routes retain delegation, invalid body checks and management boundaries', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({}, async f => {
    const out = [];
    for (const [path, method, body] of [
      ['/admin/license/config', 'GET'], ['/admin/license/config', 'PUT', { issuer: 'local' }], ['/admin/license/config', 'DELETE'],
      ['/admin/license/status', 'GET'], ['/admin/license/status', 'POST'], ['/admin/license/refresh', 'POST'],
      ['/admin/license/offline', 'POST', []], ['/admin/license/offline', 'POST', { license: 'fixture' }], ['/admin/license/online', 'POST', { code: 'fixture' }],
      ['/admin/settings/smtp', 'GET'], ['/admin/settings/smtp', 'PUT', { host: 'local.invalid' }], ['/admin/settings/smtp/test', 'POST', { recipient: 'fixture@example.invalid' }],
    ]) out.push(await f.request(path, method, body));
    return { out, calls: f.calls };
  });
  assert.equal(reply(result.out[2]).status, 405); assert.equal(result.out[2].headers.Allow, 'GET, PUT, PATCH');
  assert.equal(reply(result.out[6]).body.error, 'invalid_license_body');
  assert.deepEqual(result.calls.map(row => row.name), ['readLicenseConfiguration', 'saveLicenseConfiguration', 'getLicenseStatus', 'getLicenseStatus', 'refreshLicense', 'applyOfflineLicense', 'applyOnlineLicense', 'saveSmtpConfig', 'testSmtpConfig']);
});

test('Kafka retains encryption readiness, generation conflicts, SASL validation and runtime hydration', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({}, async f => {
    const out = [await f.request('/admin/log-export/kafka')];
    for (const body of [
      { enabled: true }, { enabled: true, brokers: ['local:9092'] },
      { enabled: true, brokers: ['local:9092'], topic: 'logs', sasl: { enabled: true } },
      { enabled: true, brokers: ['local:9092'], topic: 'logs', sasl: { enabled: true, username: 'fixture', password: 'fixture', mechanism: 'plain' }, tls_enabled: false },
      { enabled: true, brokers: ['local:9092'], topic: 'logs', sasl: { enabled: true, username: 'fixture', password: 'fixture' } },
      { expected_generation: 0 }, { expected_generation: 1, sasl: { username: 'changed' } },
      { expected_generation: 1, sasl: { enabled: false, clear_password: true } },
    ]) out.push(await f.request('/admin/log-export/kafka', 'PUT', body));
    out.push(await f.request('/admin/log-export/kafka/status'));
    out.push(await f.api.hydrateKafkaRuntime(f.store));
    f.encryption(false); out.push(await f.request('/admin/log-export/kafka', 'PATCH', { sasl: { password: 'new fixture' } }));
    return { out, state: f.state, runtime: f.runtime() };
  });
  assert.deepEqual(result.out.slice(1, 5).map(row => reply(row).body.error), ['kafka_brokers_required', 'kafka_topic_required', 'kafka_sasl_username_required', 'kafka_plain_requires_tls']);
  assert.equal(reply(result.out[5]).body.generation, 1); assert.equal('password_enc' in reply(result.out[5]).body.sasl, false);
  assert.equal(reply(result.out[6]).status, 409); assert.equal(reply(result.out[7]).status, 400);
  assert.equal(reply(result.out[8]).body.sasl.password_configured, false);
  assert.equal(reply(result.out[9]).body.status, 'configured');
  assert.equal(reply(result.out[11]).status, 503);
  assert.equal(JSON.stringify(result.state).includes('"password":"fixture"'), false);
});

async function listen(t, handler) {
  const server = http.createServer(handler); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('alert webhook CRUD sends actual HTTP, seals credentials and retries stored delivery snapshots', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  let status = 503, requests = [];
  const origin = await listen(t, async (req, res) => { const parts = []; for await (const part of req) parts.push(part); requests.push({ path: req.url, method: req.method, auth: req.headers.authorization, body: JSON.parse(Buffer.concat(parts)) }); res.statusCode = status; res.end('fixture'); });
  const result = await compare({}, async f => {
    requests = []; status = 503;
    const created = await f.request('/admin/alerts/channels', 'POST', { name: 'Webhook', type: 'webhook', url: `${origin}/old`, headers: { authorization: 'fixture-only' }, body_template: '{"title":"{{alert_title}}","event":"{{event_id}}"}' });
    const id = reply(created).body.id;
    const first = await f.request(`/admin/alerts/channels/${id}/test`, 'POST'); const deliveryId = reply(first).body.delivery.id;
    const unsafeChange = await f.request(`/admin/alerts/channels/${id}`, 'PATCH', { url: `${origin}/new` });
    const changed = await f.request(`/admin/alerts/channels/${id}`, 'PATCH', { url: `${origin}/new`, headers: {}, body_template: '{"new":true}' });
    status = 200;
    const retried = await f.request(`/admin/alerts/deliveries/${deliveryId}/retry`, 'POST');
    const terminalRetry = await f.request(`/admin/alerts/deliveries/${deliveryId}/retry`, 'POST');
    const list = await f.request('/admin/alerts/deliveries?limit=1');
    const removed = await f.request(`/admin/alerts/channels/${id}`, 'DELETE');
    return { created, first, unsafeChange, changed, retried, terminalRetry, list, removed, requests: copy(requests), state: f.state };
  }, { transportRequest });
  assert.equal(reply(result.created).status, 201); assert.equal('url_enc' in reply(result.created).body, false);
  assert.equal(reply(result.first).body.status, 'failed'); assert.equal(reply(result.first).body.delivery.retryable, true);
  assert.equal(reply(result.unsafeChange).status, 400); assert.equal(reply(result.retried).body.status, 'sent');
  assert.equal(reply(result.retried).body.delivery.attempts, 2); assert.equal(reply(result.terminalRetry).status, 409);
  assert.deepEqual(result.requests.map(row => row.path), ['/old', '/old']);
  assert.ok(result.requests.every(row => row.auth === 'fixture-only'));
  assert.equal('channel_config_enc' in reply(result.list).body.items[0], false);
});

test('Kafka test route publishes real loopback REST records and requires broker acknowledgements', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  let status = 200, acknowledged = true, requests = [];
  const origin = await listen(t, async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    requests.push({ path: req.url, method: req.method, type: req.headers['content-type'], body: JSON.parse(Buffer.concat(chunks)) });
    res.statusCode = status; res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ offsets: [{ partition: 0, offset: acknowledged ? 7 : -1, error_code: acknowledged ? 0 : 1 }] }));
  });
  const result = await compare({}, async f => {
    requests = []; status = 200; acknowledged = true;
    const disabled = await f.request('/admin/log-export/kafka/test', 'POST');
    await f.request('/admin/log-export/kafka', 'PUT', { enabled: true, rest_url: origin, topic: 'fixture-logs' });
    const success = await f.request('/admin/log-export/kafka/test', 'POST', { generation: 42 });
    acknowledged = false; const rejected = await f.request('/admin/log-export/kafka/test', 'POST');
    status = 503; const unavailable = await f.request('/admin/log-export/kafka/test', 'POST');
    return { disabled, success, rejected, unavailable, requests: copy(requests) };
  });
  assert.equal(reply(result.disabled).body.status, 'not_configured');
  assert.equal(reply(result.success).body.queued, true);
  assert.equal(reply(result.rejected).body.code, 'kafka_record_not_acknowledged');
  assert.equal(reply(result.unavailable).body.ok, false);
  assert.equal(result.requests.length, 3);
  assert.ok(result.requests.every(row => row.path === '/topics/fixture-logs' && row.method === 'POST'));
  assert.equal(result.requests[0].body.records[0].value.generation, 42);
});

test('monitoring entry works through actual HTTP request/response helpers and serialized DTOs', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  let active;
  const origin = await listen(t, async (req, res) => {
    const json = (_res, status, value) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };
    try {
      const handled = await active.api.handleMonitoringApi({ req, res, store: active.store, u: { role: 'admin' }, url: new URL(req.url, origin), json,
        error: (_res, status, error, message) => json(res, status, { error, message }),
        readJson: async request => { const bytes = []; for await (const part of request) bytes.push(part); return JSON.parse(Buffer.concat(bytes).toString()); },
      });
      if (!handled) json(res, 404, { error: 'unmatched' });
    } catch (cause) { json(res, 500, { error: cause.message }); }
  });
  const results = [];
  for (const source of [before, after]) {
    active = await fixture(source, data); const rows = [];
    for (const [path, options] of [
      ['/api/admin/metrics?range=all', {}], ['/api/admin/request-logs?limit=1', {}],
      ['/api/admin/settings/console_identifier', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{"value":"HTTP fixture"}' }],
      ['/api/admin/settings/console-identifier', {}], ['/not-owned', {}],
    ]) { const response = await fetch(origin + path, options); rows.push({ status: response.status, body: await response.json() }); }
    results.push(rows);
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1][0].body.errorRate.total, 4);
  assert.equal(results[1][1].body.logs.length, 1);
  assert.equal(results[1][3].body.value, 'HTTP fixture');
  assert.equal(results[1][4].status, 404);
});

test('alert evaluation preserves pending/firing/ack/recovery, email delivery and unavailable data', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({ oauthAccounts: [], groups: [{ id: 'group' }] }, async f => {
    const channel = reply(await f.request('/admin/alerts/channels', 'POST', { name: 'Email', type: 'email', recipients: ['ops@example.invalid', 'ops@example.invalid'], subject: '{{rule_name}}', body_template: '{{current_value}}' })).body;
    const rule = reply(await f.request('/admin/alerts/rules', 'POST', { name: 'Empty pool', threshold: 1, duration_seconds: 60, channel_ids: [channel.id] })).body;
    const pending = await f.api.evaluateAlertRules(f.store);
    f.state.monitoring_alert_rules[0].pending_since = new Date(NOW - 60001).toISOString();
    const firing = await f.api.evaluateAlertRules(f.store); const acknowledged = await f.request(`/admin/alerts/rules/${rule.id}/ack`, 'POST');
    await f.api.evaluateAlertRules(f.store); const sendCount = f.calls.filter(row => row.name === 'sendSmtpMail').length;
    f.state.oauthAccounts.push({ id: 'active', status: 'active' }); const recovered = await f.api.evaluateAlertRules(f.store);
    await f.request('/admin/alerts/rules', 'POST', { name: 'Missing scope', scope_type: 'group', scope_id: 'missing', threshold: 1 });
    const unavailable = await f.api.evaluateAlertRules(f.store);
    const summary = await f.request('/admin/alerts/summary');
    f.exceptions.set('read', new Error('database offline'));
    let failure; try { await f.api.evaluateAlertRules(f.store); } catch (cause) { failure = cause.message; }
    return { channel, pending, firing, acknowledged, sendCount, recovered, unavailable, summary, failure, calls: f.calls, state: f.state };
  });
  assert.equal(result.channel.recipient_count, 1); assert.equal(result.channel.recipients_configured, true);
  assert.equal(result.pending[0].current_state, 'pending'); assert.equal(result.firing[0].current_state, 'firing');
  assert.equal(reply(result.acknowledged).body.current_state, 'firing'); assert.equal(result.sendCount, 1);
  assert.equal(result.recovered[0].current_state, 'normal'); assert.equal(result.recovered[0].ack_at, null);
  assert.equal(result.unavailable[1].data_status, 'unavailable'); assert.equal(reply(result.summary).body.summary.data_unavailable, 1);
  assert.equal(result.failure, 'database offline');
});

test('invalid alert channels and configuration errors preserve status and messages', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const result = await compare({}, async f => {
    const out = [];
    for (const body of [{}, { name: 'x', type: 'other' }, { name: 'x', type: 'email', recipients: ['not email'] }, { name: 'x', type: 'webhook', url: 'ftp://wrong', body_template: '{}' }, { name: 'x', type: 'webhook', url: 'http://local.invalid', headers: { 'bad header': 'x' }, body_template: '{}' }, { name: 'x', type: 'webhook', url: 'http://local.invalid', headers: {}, body_template: 'bad json' }]) out.push(await f.request('/admin/alerts/channels', 'POST', body));
    f.encryption(false); out.push(await f.request('/admin/alerts/channels', 'POST', { name: 'Email', type: 'email', recipients: 'ops@example.invalid' }));
    out.push(await f.request('/admin/alerts/channels/missing/test', 'POST'));
    return out;
  });
  assert.ok(result.slice(0, 6).every(row => reply(row).status === 400));
  assert.equal(reply(result[6]).status, 503); assert.equal(reply(result[7]).status, 404);
});
