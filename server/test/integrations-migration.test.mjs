import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHash, createHmac, constants, generateKeyPairSync, sign } from 'node:crypto';
import * as migrated from '../dist/domain/integrations.js';
import * as kafkaRuntime from '../dist/domain/kafka-runtime.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/integrations-before-typescript.json', import.meta.url), 'utf8'));
const originalLocation = new URL('../compat/backend/integrations.mjs', import.meta.url);
const requireOriginal = createRequire(new URL('../../src/package.json', import.meta.url));
const source = frozen.replace(/from (['"])([^'"]+)\1/g, (text, quote, specifier) => specifier.startsWith('node:') ? text : `from ${JSON.stringify(specifier.startsWith('.') ? new URL(specifier, originalLocation).href : pathToFileURL(requireOriginal.resolve(specifier)).href)}`);
const original = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const NOW = Date.parse('2026-10-29T12:00:00.000Z');
const safeEnv = { SECRET_FILES_DIR: '/nonexistent-integrations-test-secrets' };
async function outcome(fn) { try { return { value: await fn() }; } catch (e) { return { error: { name: e.name, message: e.message, code: e.code, status: e.status } }; } }
async function compare(operation) { const a = await outcome(() => operation(original)); const b = await outcome(() => operation(migrated)); assert.deepEqual(b, a); return b; }
function setEnv(t, values) { for (const [key, value] of Object.entries(values)) { const old = process.env[key]; if (value === undefined) delete process.env[key]; else process.env[key] = value; t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old; }); } }

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const ec = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const ed = generateKeyPairSync('ed25519');
const publicPem = pair => pair.publicKey.export({ type: 'spki', format: 'pem' });
function token({ pair = rsa, alg = 'RS256', header = {}, claims = { exp: NOW / 1000 + 1000, iss: 'issuer', aud: 'gateway' } } = {}) {
  const h = Buffer.from(JSON.stringify({ alg, kid: 'test-key', ...header })).toString('base64url');
  const c = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const input = `${h}.${c}`;
  const options = alg.startsWith('PS') ? { key: pair.privateKey, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: constants.RSA_PSS_SALTLEN_DIGEST } : alg.startsWith('ES') ? { key: pair.privateKey, dsaEncoding: 'ieee-p1363' } : pair.privateKey;
  return `${input}.${sign(alg === 'EdDSA' ? null : `sha${alg.slice(2)}`, Buffer.from(input), options).toString('base64url')}`;
}
const config = { mode: 'offline', publicKey: publicPem(rsa), issuer: 'issuer', audience: 'gateway', serverUrl: '', apiKey: '', timeoutMs: 1000, clockSkewSec: 60 };

test('integrations migration preserves secret ciphertext compatibility, PKCE and webhook boundaries', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const options = { env: { ...safeEnv, OAUTH_TOKEN_ENCRYPTION_KEY: 'migration-test-key' } };
  for (const value of ['', null, 0, false, 'secret', 123, {}, ['a']]) {
    const old = original.sealSecret(value, options), next = migrated.sealSecret(value, options);
    if (!value) { assert.equal(old, next); continue; }
    assert.match(next, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    assert.equal(migrated.openSecret(old, options), String(value)); assert.equal(original.openSecret(next, options), String(value));
    await compare(m => m.openSecret(old, { env: { ...safeEnv, OAUTH_TOKEN_ENCRYPTION_KEY: 'wrong' } }));
  }
  for (const value of [undefined, null, '', 'v1.', 'v1.a.b.c', 'not-encrypted', 1]) await compare(m => m.openSecret(value, options));
  await compare(m => m.sealSecret('value', { env: safeEnv }));
  for (const m of [original, migrated]) { const pair = m.createPkcePair(); assert.equal(pair.verifier.length, 43); assert.equal(pair.challenge, createHash('sha256').update(pair.verifier).digest('base64url')); assert.equal(pair.method, 'S256'); }
  const body = '{"event":"test"}', secret = 'webhook-test-key', seconds = NOW / 1000;
  const signatures = [createHmac('sha256', secret).update(body).digest('hex'), `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`, `t=${seconds},v1=${createHmac('sha256', secret).update(`${seconds}.${body}`).digest('hex')}`, '', 'garbage', 't=0,v1=abc'];
  for (const signature of signatures) for (const timestamp of [undefined, seconds, NOW, seconds - 300, seconds - 301, 'invalid']) await compare(m => m.verifyWebhookSignature(body, signature, secret, { timestamp }));
});

test('integrations migration preserves OAuth defaults, env precedence, URLs, headers and TLS selections', async () => {
  assert.deepEqual(Object.keys(migrated), Object.keys(original));
  for (const provider of [undefined, null, '', 'anthropic', ' CLAUDE ', 'external']) for (const flow of ['login', 'setup_token', '', null, ' SETUP_TOKEN ']) {
    for (const env of [safeEnv, { ...safeEnv, OAUTH_TOKEN_URL: 'https://override.example.test/token', OAUTH_LOGIN_TOKEN_ENDPOINT: 'https://login.example.test/token', OAUTH_SCOPES: 'scope', OAUTH_CLIENT_ID: 'id', OAUTH_CLIENT_SECRET: 'secret', OAUTH_TIMEOUT_MS: '42' }]) {
      await compare(m => m.oauthConfig(provider, flow, { env }));
      await compare(m => m.oauthAuthorizeUrl(provider, 'test-state', { env, flow, codeChallenge: 'challenge', codeChallengeMethod: 'S256' }));
    }
  }
  await compare(m => m.claudeOAuthHeaders({ accept: 'custom', extra: true }));
  await compare(m => m.claudeOAuthControlPlaneHeaders('test-access'));
  assert.deepEqual(migrated.claudeOAuthTlsProfile(), original.claudeOAuthTlsProfile());
  for (const template of [null, {}, { profile_label: 'CLIProxyAPI' }, { config: { fingerprint_profile: 'claude-code-cli' } }, { profile_label: 'cliProxyAPI' }]) await compare(m => m.oauthFingerprintForTemplate(template));
  for (const transport of ['curl', 'utls', 'fetch', 'invalid', '']) for (const url of ['http://127.0.0.1/token', 'https://example.test/token', 'https://example.test/api/oauth/profile', 'https://example.test/api/oauth/claude_cli/roles']) for (const method of ['GET', 'POST']) {
    const fetchImpl = async () => new Response('{}');
    await compare(m => m.oauthRequestOptions(url, { env: { ...safeEnv, OAUTH_HTTP_TRANSPORT: transport }, method, oauthFingerprint: 'cliproxyapi', fetchImpl }, 1000));
  }
});

test('integrations migration preserves request decoding, transport failures and exact OAuth exchange bodies', async () => {
  const env = { ...safeEnv, OAUTH_HTTP_TRANSPORT: 'fetch', OAUTH_TOKEN_URL: 'https://upstream.example.test/token', OAUTH_CLIENT_SECRET: 'client-secret' };
  for (const reply of [{ status: 200, text: '{"access_token":"test-access","refresh_token":"test-refresh"}' }, { status: 200, text: '{}' }, { status: 400, text: '{"error":"invalid_grant"}' }, { status: 429, text: '{"message":"rate_limited"}' }, { status: 500, text: '<html>failure</html>' }, { status: 200, text: 'false' }, { status: 200, text: '' }, { error: { name: 'AbortError', message: 'timeout' } }, { error: { name: 'Error', message: 'upstream_timeout' } }, { error: { name: 'Error', message: 'network failure' } }]) {
    const results = [];
    for (const m of [original, migrated]) {
      const calls = []; const fetchImpl = async (url, options) => { calls.push({ url, ...options, signal: { aborted: options.signal.aborted } }); if (reply.error) throw reply.error; return new Response(reply.text, { status: reply.status }); };
      const options = { env, fetchImpl, code: 'test-code', codeVerifier: 'verifier', state: 'state', proxyUrl: 'socks5://proxy.example.test:1080', expiresIn: 30 };
      const exchange = await m.oauthExchange(options); const refresh = await m.oauthRefresh('refresh-token', options);
      const json = await m.requestJson('https://example.test/path', { method: 'POST' }, { fetchImpl, fetchOptions: { headers: { accept: 'custom' } }, timeoutMs: 1000 });
      results.push({ exchange, refresh, calls, json: { ...json, response: json.response && { status: json.response.status, ok: json.response.ok } } });
    }
    assert.deepEqual(results[1], results[0]);
  }
});

test('integrations migration preserves signed-license algorithms, claims, malformed headers and clock skew', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  for (const [pair, alg] of [[rsa, 'RS256'], [rsa, 'RS384'], [rsa, 'RS512'], [rsa, 'PS256'], [rsa, 'PS384'], [rsa, 'PS512'], [ec, 'ES256'], [ed, 'EdDSA']]) {
    const signed = token({ pair, alg }); await compare(m => m.verifyOfflineLicense(signed, { config: { ...config, publicKey: publicPem(pair) } }));
    await compare(m => m.verifyOfflineLicense(signed, { config: { ...config, publicKey: publicPem(pair === rsa ? ec : rsa) } }));
  }
  for (const claims of [{}, { exp: NOW / 1000 - 60 }, { exp: NOW / 1000 - 61 }, { nbf: NOW / 1000 + 60 }, { nbf: NOW / 1000 + 61 }, { exp: 'invalid' }, { iat: null }, { iss: 1 }, { aud: [1] }, { aud: ['gateway', 'other'] }, { iss: 'wrong', aud: 'gateway' }]) await compare(m => m.verifyOfflineLicense(token({ claims }), { config }));
  for (const header of [{ crit: [] }, { crit: ['unknown'] }, { crit: 'bad' }, { b64: false }, { kid: 1 }]) await compare(m => m.verifyOfflineLicense(token({ header }), { config }));
  for (const signed of [undefined, null, '', 1, 'a.b.c', token() + '=', token().slice(0, -4) + 'AAAA', 'x'.repeat(65537), [token().split('.')[0], Buffer.from('[]').toString('base64url'), 'AA'].join('.')]) await compare(m => m.verifyOfflineLicense(signed, { config }));
  const unsupported = Buffer.from('{"alg":"HS256"}').toString('base64url') + '.' + Buffer.from('{}').toString('base64url') + '.AA';
  await compare(m => m.verifyOfflineLicense(unsupported, { config }));
  for (const skew of [-1, 0, 60, 301, 'invalid']) await compare(m => m.verifyOfflineLicense(token({ claims: { exp: NOW / 1000 - 70, iss: 'issuer', aud: 'gateway' } }), { config, clockSkewSec: skew }));
  await compare(m => m.verifyOfflineLicense(token(), { env: safeEnv }));
  for (const env of [safeEnv, { ...safeEnv, NODE_ENV: 'production', LICENSE_MODE: 'offline', LICENSE_CLOCK_SKEW_SEC: '1000' }, { ...safeEnv, LICENSE_PUBLIC_KEY_PEM: publicPem(rsa), LICENSE_SERVER_TOKEN: 'test-token', LICENSE_SERVER_URL: 'https://license.example.test/' }]) await compare(m => m.licenseConfig(env));
});

test('integrations migration preserves real local HTTP identity, Kafka REST acknowledgements and license refresh', async t => {
  let responseStatus = 200, responseBody = {}, requests = [];
  const server = createServer(async (req, res) => { const chunks = []; for await (const chunk of req) chunks.push(chunk); requests.push({ method: req.method, path: req.url, headers: req.headers, body: Buffer.concat(chunks).toString() }); res.writeHead(responseStatus, { 'content-type': 'application/json' }); res.end(JSON.stringify(responseBody)); });
  server.listen(0, '127.0.0.1'); await once(server, 'listening'); t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  setEnv(t, { SECRET_FILES_DIR: safeEnv.SECRET_FILES_DIR, OAUTH_USERINFO_URL: base + '/identity', OAUTH_TIMEOUT_MS: '1000', KAFKA_API_KEY: 'test-api', KAFKA_SASL_PASSWORD: 'test-password', KAFKA_SASL_USERNAME: 'test-user', KAFKA_REST_AUTH_MODE: 'none', NODE_ENV: 'development' });
  const compareWire = async operation => { const results = []; for (const m of [original, migrated]) { requests = []; const result = await outcome(() => operation(m)); results.push({ result, requests }); } assert.deepEqual(results[1], results[0]); };
  for (const [status, body] of [[200, { id: 'identity' }], [401, { error: 'unauthorized' }], [200, null]]) { responseStatus = status; responseBody = body; await compareWire(m => m.oauthIdentity('access')); }
  const cfg = { enabled: true, rest_url: base, brokers: [], tls_enabled: false, sasl: { enabled: false } };
  for (const [status, body] of [[200, { offsets: [{ partition: 0, offset: 42, error_code: 0 }] }], [200, { offsets: [] }], [200, { offsets: [{ offset: -1 }] }], [200, { offsets: [{ offset: 1, error: 'failed' }] }], [500, { message: 'upstream failure' }]]) { responseStatus = status; responseBody = body; await compareWire(m => m.kafkaPublish('test/topic', { field: 1 }, 'key', { config: cfg, recordRuntime: false })); }
  responseStatus = 200; responseBody = { license: token({ claims: { iss: 'issuer', aud: 'gateway' } }), refresh_token: 'replacement' };
  await compareWire(m => m.refreshOnlineLicense({ serverUrl: base + '/license', authorizationCode: 'test-code', config }));
  await compareWire(m => m.refreshOnlineLicense({ serverUrl: base + '/license', refreshToken: 'test-refresh', config }));
  for (const body of [{}, { license: 'invalid' }, { signed_license: responseBody.license, refresh_token: '' }]) { responseBody = body; await compareWire(m => m.refreshOnlineLicense({ serverUrl: base + '/license', authorizationCode: 'test-code', config })); }
  for (const endpoint of ['', 'invalid', 'ftp://host/file', 'https://user:pass@host/license', 'https://host/license?q=1', 'https://host/license#fragment']) await compare(m => m.refreshOnlineLicense({ serverUrl: endpoint, authorizationCode: 'test-code', config }));
});

test('integrations migration preserves Kafka saved settings, missing transport and native option validation', async t => {
  setEnv(t, { SECRET_FILES_DIR: safeEnv.SECRET_FILES_DIR, KAFKA_BROKERS: ' broker-a:9092, broker-b:9092 ', KAFKA_API_KEY: '', KAFKA_SASL_USERNAME: '', KAFKA_SASL_PASSWORD: '', KAFKA_REST_URL: '', NODE_ENV: 'production', KAFKA_ALLOW_INSECURE_REST: undefined });
  for (const config of [undefined, null, {}, { enabled: false, rest_url: '', brokers: [] }, { enabled: true, rest_url: 'http://127.0.0.1:1/', brokers: ['x'], tls_enabled: true }, { sasl: { enabled: true, username: 'u', password_enc: 'v1.bad' } }]) await compare(m => m.kafkaConfig(config));
  for (const config of [null, {}, { brokers: [' a ', '', 1], tlsEnabled: false, timeoutMs: '7' }, { brokers: [], sasl: { enabled: true, mechanism: 'plain', username: 'u' } }, { brokers: ['a'], sasl: { enabled: true, mechanism: 'other', username: 'u', password: 'p' } }]) await compare(m => m.buildNativeKafkaOptions(config));
  for (const [topic, cfg] of [[null, { enabled: false }], ['', { enabled: true }], ['topic', { enabled: false }], ['topic', { enabled: true, brokers: [] }], ['topic', { enabled: true, rest_url: 'http://127.0.0.1:1', tls_enabled: true }]]) await compare(m => m.kafkaPublish(topic, {}, null, { config: cfg, recordRuntime: false }));
  for (const m of [original, migrated]) await m.closeKafkaTransport();
});

test('integrations migration preserves Kafka scope/drop/publish counters and native producer caching', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  setEnv(t, { SECRET_FILES_DIR: safeEnv.SECRET_FILES_DIR, KAFKA_SASL_USERNAME: '', KAFKA_SASL_PASSWORD: '', KAFKA_BROKERS: '', KAFKA_REST_URL: '', KAFKA_TOPIC: '', KAFKA_CLIENT_ID: 'test-client' });
  t.after(() => kafkaRuntime.resetKafkaRuntimeForTests());
  for (const kind of ['request', 'audit', 'moderation', 'license.refresh', 'custom']) for (const enabled of [false, true]) {
    const results = [];
    for (const m of [original, migrated]) {
      kafkaRuntime.resetKafkaRuntimeForTests(); kafkaRuntime.setKafkaRuntimeConfig({ enabled, scopes: { business: true, moderation: false, auxiliary: false }, topic: 'test-topic', brokers: [] });
      const reply = await m.kafkaPublishEvent(kind, { field: 1 }, 'key');
      results.push({ reply, stats: kafkaRuntime.kafkaRuntimeStats() });
    }
    assert.deepEqual(results[1], results[0]);
  }
  const { Kafka } = requireOriginal('kafkajs');
  const previous = Kafka.prototype.producer;
  let events = [], failSend = false, failConnect = false;
  Kafka.prototype.producer = function(options) {
    events.push(['producer', options]);
    return {
      async connect() { events.push(['connect']); if (failConnect) throw new Error('SASL password=secret-value connect failure'); },
      async disconnect() { events.push(['disconnect']); },
      async send(input) { events.push(['send', input]); if (failSend) throw new Error('Authorization password=secret-value failed'); return [{ topicName: input.topic, partition: 0, baseOffset: '7' }]; },
    };
  };
  t.after(() => { Kafka.prototype.producer = previous; });
  const results = [];
  for (const m of [original, migrated]) {
    await m.closeKafkaTransport(); kafkaRuntime.resetKafkaRuntimeForTests(); events = []; failSend = false; failConnect = false;
    const config = { enabled: true, rest_url: '', brokers: ['localhost:9092'], tls_enabled: false, sasl: { enabled: false } };
    const replies = [];
    replies.push(await m.kafkaPublish('topic', { seq: 1 }, 'key', { config }));
    replies.push(await m.kafkaPublish('topic', { seq: 2 }, null, { config }));
    replies.push(await m.kafkaPublish('topic', { seq: 3 }, 'next', { config: { ...config, brokers: ['localhost:9093'] } }));
    failSend = true; replies.push(await m.kafkaPublish('topic', {}, 'failed', { config }));
    failSend = false; failConnect = true; replies.push(await m.kafkaPublish('topic', {}, null, { config }));
    await m.closeKafkaTransport();
    results.push({ replies, events, stats: kafkaRuntime.kafkaRuntimeStats() });
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1].events.filter(([name]) => name === 'producer').length, 4);
  assert.match(results[1].replies[3].error, /password=\[redacted\]/);
});
