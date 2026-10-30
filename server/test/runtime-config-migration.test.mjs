import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import net from 'node:net';
import { once } from 'node:events';
const runtimeDirectory = new URL('../compat/backend/', import.meta.url);
const runtimeRequire = createRequire(new URL('../../src/package.json', import.meta.url));
async function pair(name) {
  let source = JSON.parse(await readFile(new URL(`./fixtures/${name}-before-typescript.json`, import.meta.url), 'utf8'));
  source = source.replace(/from (["'])(\.[^"']+)\1/g, (_match, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, runtimeDirectory).href)}`);
  source = source.replace('import("nodemailer")', `import(${JSON.stringify(pathToFileURL(runtimeRequire.resolve('nodemailer')).href)})`);
  return Promise.all([import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`), import(`../dist/domain/${name}.js`)]);
}
async function outcome(run) {
  try { return { value: await run() }; }
  catch (error) { return { error: { name: error?.name, message: error?.message, code: error?.code, status: error?.status } }; }
}
function memoryStore(initial = []) {
  let state = { settings: structuredClone(initial) };
  return { async collection() { return structuredClone(state.settings); }, async transact(operation) { return operation(state); }, snapshot() { return structuredClone(state); } };
}
const RealDate = Date;
function freezeClock(t) {
  globalThis.Date = class extends RealDate { constructor(...args) { super(...(args.length ? args : ['2026-10-29T12:00:00.000Z'])); } static now() { return RealDate.parse('2026-10-29T12:00:00.000Z'); } };
  t.after(() => { globalThis.Date = RealDate; });
}

test('Kafka desired/effective config preserves coercions, independent snapshots, counters and errors', async (t) => {
  freezeClock(t);
  const modules = await pair('kafka-runtime');
  const cases = [null, undefined, false, 1, 'invalid', [], {}, {
    enabled: '1', brokers: [' a ', 3, null, '', false], rest_url: ' http://rest/ ', topic: ' t ', tls_enabled: 0,
    sasl: { enabled: 1, mechanism: 'scram-sha-512', username: ' user ', password: 'not-persisted', password_enc: 'v1.enc' },
    scopes: { business: false, auxiliary: 'true', moderation: '0' },
    capture: { profile: 'custom', fields: { headers: false, messages: '1' }, mandatory_fields: [null, 4, 'x'] },
    generation: '18ignored', updated_at: { retained: true }, encryption_ready: true,
  }];
  for (const value of [false, true, '0', '1', 0, 1, 'false', 'true', null, [], {}]) {
    cases.push({ enabled: value, tls_enabled: value, sasl: { enabled: value, mechanism: value, username: value, password_enc: value }, scopes: { business: value, auxiliary: value }, capture: { profile: value, fields: { headers: value, messages: value } }, generation: value, updated_at: value });
  }
  for (const input of cases) assert.deepEqual(modules[1].normalizeKafkaRuntime(input), modules[0].normalizeKafkaRuntime(input));
  const results = [];
  for (const mod of modules) {
    mod.resetKafkaRuntimeForTests();
    const before = [mod.getKafkaRuntimeConfig(), mod.isKafkaRuntimeInitialized(), mod.kafkaRuntimeStats()];
    const first = mod.setKafkaRuntimeConfig(cases[8]); first.brokers.push('external mutation');
    const second = mod.getKafkaRuntimeConfig(); second.capture.fields.headers = false;
    for (const result of [{ ok: true }, { ok: 'yes' }, { ok: false, error: { raw: true } }, { message: 'reason' }, { code: 'EFAIL' }, null]) {
      mod.recordKafkaPublish(result, '5.25'); mod.recordKafkaDrop();
    }
    const after = [mod.getKafkaRuntimeConfig(), mod.isKafkaRuntimeInitialized(), mod.kafkaRuntimeStats()];
    mod.resetKafkaRuntimeForTests();
    results.push([before, after, mod.kafkaRuntimeStats(), mod.isKafkaRuntimeInitialized()]);
  }
  assert.deepEqual(results[1], results[0]);
});

test('SMTP configuration validates/defaults/migrates identically and never changes endpoint credential rules', async (t) => {
  freezeClock(t);
  const modules = await pair('smtp');
  const scenarios = [
    { env: {}, rows: [], patch: {} },
    { env: { SMTP_HOST: ' localhost ', SMTP_FROM: ' sender@example.test ', SMTP_REQUIRE_TLS: 'false' }, rows: [], patch: { port: 2525, timeout_ms: 20 } },
    { env: {}, rows: [{ id: 'legacy', key: 'smtp_host', value: 'localhost' }, { key: 'smtp_from', value: 'sender@example.test' }], patch: { from: 'invalid' } },
    { env: {}, rows: [{ id: 'saved', key: 'smtp_config', value: { host: 'localhost', from: 'sender@example.test', password_enc: 'v1.unreadable', username: 'user' } }], patch: { host: 'elsewhere' } },
    { env: {}, rows: [], patch: [] }, { env: {}, rows: [], patch: { host: 'bad/host' } },
    { env: {}, rows: [], patch: { host: 'localhost', from: 'sender@example.test', username: 'user' } },
    { env: {}, rows: [], patch: { port: 65536 } }, { env: {}, rows: [], patch: { password: false } },
  ];
  const stable = value => JSON.parse(JSON.stringify(value, (key, value) => key === 'id' && /^[0-9a-f-]{36}$/.test(value) ? '<uuid>' : value));
  for (const scenario of scenarios) {
    const values = [];
    for (const mod of modules) {
      const store = memoryStore(scenario.rows);
      const read = await outcome(() => mod.readSmtpConfig(store, { env: scenario.env }));
      const pub = read.value && await outcome(() => mod.publicSmtpConfig(read.value));
      const saved = await outcome(() => mod.saveSmtpConfig(store, scenario.patch, { env: scenario.env }));
      values.push(stable({ read, pub, saved, state: store.snapshot() }));
    }
    assert.deepEqual(values[1], values[0]);
  }
});

test('SMTP real implementation preserves transport options, acceptance and failure classifications', async (t) => {
  freezeClock(t);
  const modules = await pair('smtp');
  const config = { host: 'localhost', from: 'sender@example.test', username: 'u', password: ' keep spaces ', require_tls: true };
  for (const cause of [null, { code: 'ETIMEDOUT' }, { code: 'EAUTH' }, { responseCode: 535 }, { code: 'ECONNREFUSED' }, { code: 'ETLS' }, { message: 'certificate failure' }, { responseCode: 550 }, { responseCode: 421 }, { code: 'ERR_MODULE_NOT_FOUND' }, { code: 'other' }]) {
    const results = [];
    for (const mod of modules) {
      const calls = [];
      const driver = { createTransport(options) { calls.push(options); return { async sendMail(message) { calls.push(message); if (cause) throw cause; return { accepted: ['a'], rejected: ['b'], messageId: 'id'.repeat(150) }; }, close() { calls.push('close'); } }; } };
      const value = await mod.sendSmtpMail(config, { to: 'a@example.test;b@example.test', subject: 12, text: false, html: '<p>body</p>', replyTo: 'reply@example.test' }, { nodemailer: driver, timeoutMs: 1500 });
      results.push({ value, calls });
    }
    assert.deepEqual(results[1], results[0]);
  }
  for (const input of [undefined, {}, { host: 'bad/host' }, { host: 'localhost', from: 'sender@example.test' }]) {
    assert.deepEqual(await modules[1].sendSmtpMail(input, { to: 'invalid' }), await modules[0].sendSmtpMail(input, { to: 'invalid' }));
  }
});

test('SMTP moved module resolves existing nodemailer and delivers to an actual loopback SMTP server', async (t) => {
  const sockets = new Set(), delivered = [];
  const server = net.createServer(socket => {
    sockets.add(socket); socket.on('close', () => sockets.delete(socket));
    socket.setEncoding('utf8'); socket.write('220 localhost test SMTP\r\n');
    let buffer = '', data = null;
    socket.on('data', chunk => {
      buffer += chunk;
      while (buffer.includes('\r\n')) {
        const index = buffer.indexOf('\r\n'), line = buffer.slice(0, index); buffer = buffer.slice(index + 2);
        if (data !== null) {
          if (line === '.') { delivered.push(data.join('\r\n')); data = null; socket.write('250 queued\r\n'); }
          else data.push(line);
        } else if (/^(EHLO|HELO)/.test(line)) socket.write('250 localhost\r\n');
        else if (/^(MAIL FROM|RCPT TO|RSET)/.test(line)) socket.write('250 ok\r\n');
        else if (line === 'DATA') { data = []; socket.write('354 send data\r\n'); }
        else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('500 unsupported\r\n');
      }
    });
  });
  t.after(async () => { for (const socket of sockets) socket.destroy(); await new Promise(resolve => server.close(resolve)); });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const { sendSmtpMail } = await import('../dist/domain/smtp.js');
  const result = await sendSmtpMail({ host: '127.0.0.1', port: server.address().port, secure: false, require_tls: false, from: 'sender@example.test' }, { to: 'recipient@example.test', subject: 'Migration loopback', text: 'original transport retained' });
  assert.equal(result.ok, true); assert.equal(result.status, 'accepted_by_smtp'); assert.equal(result.accepted_count, 1);
  assert.equal(delivered.length, 1); assert.match(delivered[0], /original transport retained/); assert.match(delivered[0], /Subject: Migration loopback/);
});
