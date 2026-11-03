import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { gzipSync } from 'node:zlib';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm, access } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const run = promisify(execFile);
const repo = fileURLToPath(new URL('../../', import.meta.url));
const source = new URL('../compat/backend/', import.meta.url);
const require = createRequire(new URL('../../src/package.json', import.meta.url));
const frozen = JSON.parse(await readFile(new URL('./fixtures/transport-before-typescript.json', import.meta.url), 'utf8'));
async function baseline(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'gateway-transport-ts-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const [name, raw] of Object.entries(frozen)) {
    let text = raw.replaceAll("'./integrations.mjs'", JSON.stringify(new URL('integrations.mjs', source).href));
    for (const dep of ['http-proxy-agent', 'https-proxy-agent', 'socks-proxy-agent']) text = text.replaceAll(`'${dep}'`, JSON.stringify(pathToFileURL(require.resolve(dep)).href));
    await writeFile(path.join(directory, `${name}.mjs`), text);
  }
  return directory;
}
async function variants(t, name) {
  const dir = await baseline(t);
  return [await import(pathToFileURL(path.join(dir, `${name}.mjs`))), await import(`../dist/domain/${name}.js`)];
}
async function listen(t, server) {
  const sockets = new Set();
  server.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  t.after(async () => { for (const socket of sockets) socket.destroy(); await new Promise(resolve => server.close(resolve)); });
  return server.address().port;
}
async function outcome(action) { try { return { value: await action() }; } catch (e) { return { error: e.message, name: e.name }; } }
async function reply(response) { const headers = Object.fromEntries(response.headers); delete headers.date; delete headers['keep-alive']; delete headers.connection; return { status: response.status, headers, text: await response.text() }; }
async function cert(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'gateway-transport-cert-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const key = path.join(dir, 'key.pem'), ca = path.join(dir, 'cert.pem');
  await run('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', ca, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1']);
  return { key: await readFile(key), cert: await readFile(ca), ca, dir };
}
async function forwardProxy(t) {
  const requests = [];
  const port = await listen(t, http.createServer((req, res) => {
    requests.push({ url: req.url, method: req.method, auth: req.headers['proxy-authorization'] });
    const target = new URL(req.url);
    const upstream = http.request(target, { method: req.method, headers: req.headers }, response => { res.writeHead(response.statusCode, response.headers); response.pipe(res); });
    upstream.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(upstream);
  }));
  return { port, url: `http://fixture:secret@127.0.0.1:${port}`, requests };
}
async function socksProxy(t) {
  const destinations = [];
  const upstreams = new Set();
  const port = await listen(t, net.createServer(socket => {
    let stage = 0, pending = Buffer.alloc(0);
    const data = chunk => {
      pending = Buffer.concat([pending, chunk]);
      if (stage === 0) { if (pending.length < 2 || pending.length < 2 + pending[1]) return; pending = pending.subarray(2 + pending[1]); socket.write(Buffer.from([5, 0])); stage = 1; }
      if (stage === 1) {
        if (pending.length < 5) return;
        const length = pending[3] === 1 ? 4 : pending[3] === 3 ? pending[4] + 1 : 16;
        if (pending.length < 4 + length + 2) return;
        const host = pending[3] === 1 ? [...pending.subarray(4, 8)].join('.') : pending.subarray(5, 4 + length).toString();
        const targetPort = pending.readUInt16BE(4 + length), rest = pending.subarray(6 + length);
        destinations.push({ host, port: targetPort }); stage = 2; socket.removeListener('data', data);
        const upstream = net.connect(targetPort, host, () => { socket.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, 0, 0])); if (rest.length) upstream.write(rest); socket.pipe(upstream); upstream.pipe(socket); });
        upstreams.add(upstream); upstream.on('close', () => upstreams.delete(upstream)); upstream.on('error', () => socket.destroy()); socket.on('error', () => upstream.destroy()); socket.on('close', () => upstream.destroy());
      }
    }; socket.on('data', data);
  }));
  t.after(() => { for (const s of upstreams) s.destroy(); });
  return { port, url: `socks5h://127.0.0.1:${port}`, destinations };
}
async function connectProxy(t, { newline = '\r\n', response, stall = false } = {}) {
  const headers = [], upstreams = new Set();
  const port = await listen(t, net.createServer(socket => {
    let pending = '';
    const collect = chunk => {
      pending += chunk;
      if (!pending.includes('\r\n\r\n')) return;
      socket.removeListener('data', collect); headers.push(pending);
      if (stall) return;
      if (response) { socket.end(response); return; }
      const [, host, targetPort] = /^CONNECT ([^:]+):(\d+)/.exec(pending);
      const upstream = net.connect(Number(targetPort), host, () => { socket.write(`HTTP/1.1 200 Connection established${newline}${newline}`); upstream.pipe(socket); socket.pipe(upstream); });
      upstreams.add(upstream); upstream.on('close', () => upstreams.delete(upstream)); upstream.on('error', () => socket.destroy()); socket.on('error', () => upstream.destroy()); socket.on('close', () => upstream.destroy());
    }; socket.on('data', collect);
  }));
  t.after(() => { for (const s of upstreams) s.destroy(); });
  return { port, url: `http://user%20name:p%40ss@127.0.0.1:${port}`, headers };
}
function env(t, patch) { const saved = Object.fromEntries(Object.keys(patch).map(k => [k, process.env[k]])); Object.assign(process.env, patch); t.after(() => { for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }); }

test('transport proxy selection and persisted URL decoding retain exact values/errors', async t => {
  const mods = await variants(t, 'proxy-transport');
  for (const target of ['bad', 'http://localhost/a', 'http://10.1.1.2/a', 'https://[::1]/', 'https://public.example/a', 'http://public.example/']) for (const config of [{}, { HTTP_PROXY: 'http://h:1', HTTPS_PROXY: 'http://s:2', ALL_PROXY: 'socks5://a:3' }, { HTTPS_PROXY: 'http://s:2', NO_PROXY: '.example:443' }, { ALL_PROXY: 'http://p:3', no_proxy: '*' }]) assert.equal(mods[1].environmentProxyUrl(target, config), mods[0].environmentProxyUrl(target, config));
  for (const value of [{ scheme: 'http', host: '127.0.0.1', port: 3210, username: 'u @', password: 'p:@/' }, { url: 'socks5h://host:1080' }, { proxy_url: 'https://host:443' }, { url: 'ftp://host' }, { url: 'bad' }, {}]) {
    const results = []; for (const m of mods) results.push(await outcome(() => m.proxyConnectionUrl(value))); assert.deepEqual(results[1], results[0]);
  }
});

test('actual direct HTTP, authenticated forward proxy and SOCKS requests keep status/body/header/timeout behavior', async t => {
  const mods = await variants(t, 'proxy-transport');
  const port = await listen(t, http.createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    if (req.url === '/slow') return;
    if (req.url === '/large') { res.writeHead(200); res.end(Buffer.alloc(8 * 1024 * 1024 + 1)); return; }
    if (req.url === '/none') { res.writeHead(204); res.end(); return; }
    if (req.url === '/redirect') { res.writeHead(307, { location: '/echo' }); res.end(); return; }
    res.writeHead(201, { 'content-type': 'application/json', 'x-repeated': ['a', 'b'] }); res.end(JSON.stringify({ method: req.method, body: Buffer.concat(chunks).toString(), test: req.headers['x-test'] }));
  }));
  const proxy = await forwardProxy(t), socks = await socksProxy(t), base = `http://127.0.0.1:${port}`;
  for (const proxyUrl of [undefined, proxy.url, socks.url]) for (const [route, options] of [['/echo', { method: 'POST', headers: { 'x-test': 'value' }, body: 'payload' }], ['/none', {}], ['/redirect', {}], ['/echo', { method: 'HEAD' }]]) {
    const results = []; for (const mod of mods) results.push(await reply(await mod.transportRequest(base + route, { ...options, proxyUrl }, 2000))); assert.deepEqual(results[1], results[0]);
  }
  assert(proxy.requests.every(r => r.auth === `Basic ${Buffer.from('fixture:secret').toString('base64')}`)); assert.equal(socks.destinations.length, 8);
  for (const route of ['/slow', '/large']) { const results = []; for (const mod of mods) results.push(await outcome(async () => reply(await mod.transportRequest(base + route, { proxyUrl: proxy.url }, route === '/slow' ? 40 : 2000)))); assert.deepEqual(results[1], results[0]); assert.match(results[0].error, route === '/slow' ? /upstream_timeout/ : /upstream_response_too_large/); }
});

test('CONNECT agent retains LF/CRLF TLS tunnel and proxy rejection/timeout diagnostics', async t => {
  const mods = await variants(t, 'http-connect-agent'), keys = await cert(t);
  const port = await listen(t, https.createServer(keys, (req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('tunnel-ok'); }));
  const perform = (mod, proxy) => new Promise((resolve, reject) => { const agent = new mod.TolerantHttpProxyAgent(proxy.url, { ca: keys.cert, connectTimeout: proxy.timeout ?? 2000 }); const req = https.get(`https://127.0.0.1:${port}/`, { agent }, async response => { let body = ''; for await (const chunk of response) body += chunk; agent.destroy(); resolve({ status: response.statusCode, body }); }); req.on('error', e => { agent.destroy(); reject(e); }); });
  for (const settings of [{ newline: '\n' }, { newline: '\r\n' }, { response: 'HTTP/1.1 407 No\n\nfixture denial' }, { response: 'INVALID\n\n' }, { response: 'x'.repeat(17000) }, { stall: true }]) {
    const proxy = await connectProxy(t, settings), result = []; if (settings.stall) proxy.timeout = 40;
    for (const mod of mods) result.push(await outcome(() => perform(mod, proxy)));
    assert.deepEqual(result[1], result[0]);
    if (settings.newline) assert.deepEqual(result[0].value, { status: 200, body: 'tunnel-ok' }); else assert.match(result[0].error, /proxy_(http_407|invalid_response|response_too_large|connect_timeout)/);
    assert(proxy.headers.every(x => x.includes(`Proxy-Authorization: Basic ${Buffer.from('user name:p@ss').toString('base64')}`)));
  }
});

test('curl uses real loopback HTTP and proxy with preserved decompression, non-2xx, HEAD, truncation and abort', async t => {
  const mods = await variants(t, 'curl-fetch');
  env(t, { CLAUDE_UPSTREAM_TIMEOUT_MS: '3000' });
  const port = await listen(t, http.createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    if (req.method === 'HEAD') { res.writeHead(200, { connection: 'close' }); res.end(); return; }
    if (req.url === '/slow') return;
    if (req.url === '/truncated') { res.writeHead(200, { 'content-length': '100' }); res.flushHeaders(); res.write('short'); setTimeout(() => res.destroy(), 10); return; }
    const result = JSON.stringify({ method: req.method, body, test: req.headers['x-test'], connection: req.headers.connection });
    if (req.url === '/gzip') { res.writeHead(400, { 'content-type': 'application/json', 'content-encoding': 'gzip' }); res.end(gzipSync(result)); return; }
    res.writeHead(429, { 'content-type': 'application/json' }); res.end(result);
  }));
  const proxy = await forwardProxy(t), base = `http://127.0.0.1:${port}`;
  for (const proxyUrl of [undefined, proxy.url]) for (const route of ['/json', '/gzip']) {
    const result = []; for (const mod of mods) result.push(await reply(await mod.curlFetch(base + route, { method: 'POST', headers: { 'x-test': 'test', connection: 'close', host: 'ignored.invalid', 'content-length': '999' }, body: 'request', httpVersion: '1.1', compressed: true, allowConnectionHeader: true, proxyUrl })));
    assert.deepEqual(result[1], result[0]); assert.equal(result[0].status, route === '/json' ? 429 : 400); assert.equal(JSON.parse(result[0].text).body, 'request'); assert.equal(JSON.parse(result[0].text).connection, 'close');
  }
  for (const mod of mods) {
    const head = await mod.curlFetch(base + '/json', { method: 'HEAD', httpVersion: '1.1' }); assert.equal(head.body, null);
    await assert.rejects(async () => (await mod.curlFetch(base + '/truncated', { httpVersion: '1.1' })).text(), /transfer|closed|bytes remaining/i);
    const controller = new AbortController(); const pending = mod.curlFetch(base + '/slow', { signal: controller.signal, httpVersion: '1.1' }); setTimeout(() => controller.abort(), 25); await assert.rejects(pending, { name: 'AbortError' });
    for (const invalid of [{ headers: { 'bad header': 'x' } }, { headers: { authorization: 'x\ny' } }, { proxyUrl: 'ftp://invalid' }]) await assert.rejects(mod.curlFetch(base, invalid), /configuration_invalid|header_invalid/);
  }
});

test('curl/uTLS subprocess options, secret-file permissions and cleanup remain byte-equivalent', async t => {
  const directory = await baseline(t), executable = path.join(directory, 'helper.mjs');
  await writeFile(executable, `#!/usr/bin/env node\nimport {readFileSync,writeFileSync,statSync} from 'node:fs';import path from 'node:path';const a=process.argv.slice(2),f=a[a.indexOf('--config')+1];let body='';for await(const c of process.stdin)body+=c;writeFileSync(process.env.CAPTURE,JSON.stringify({args:a.map(x=>x===f?'CONFIG':x),file:f,config:readFileSync(f,'utf8'),body,mode:statSync(f).mode&511,dirMode:statSync(path.dirname(f)).mode&511}));process.stdout.write('HTTP/1.1 200 Connection established\\r\\n\\r\\nHTTP/1.1 100 Continue\\r\\n\\r\\nHTTP/1.1 429 Limited\\r\\nContent-Type: application/json\\r\\n\\r\\n{"limited":true}');\n`, { mode: 0o700 });
  for (const method of ['curlFetch', 'utlsFetch']) {
    const results = [];
    for (const file of [path.join(directory, 'curl-fetch.mjs'), fileURLToPath(new URL('../dist/domain/curl-fetch.js', import.meta.url))]) {
      const capture = path.join(directory, `${method}-${results.length}.json`);
      const code = `const m=await import(${JSON.stringify(pathToFileURL(file).href)});const r=await m.${method}('https://unused.invalid/a',{method:'POST',headers:{authorization:'Bearer fixture',connection:'close','x-multi':['a','b']},body:'body',proxyUrl:'socks5://user:pass@host:5',tlsProfile:{cipher_suites:[4865],extensions:[0,10],curves:[29],supported_versions:[772]},httpVersion:'1.1',compressed:true,allowConnectionHeader:true,decodeResponse:true,headerOrder:['authorization','x-multi']});console.log(JSON.stringify({status:r.status,body:await r.json()}));`;
      const { stdout, stderr } = await run(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, CURL_BIN: executable, UTLS_TRANSPORT_BIN: executable, UTLS_CA_PEM_FILE: '/fixture/ca', CAPTURE: capture }, timeout: 10000 });
      assert.equal(stderr, ''); const data = JSON.parse(await readFile(capture, 'utf8')); await assert.rejects(access(data.file), { code: 'ENOENT' }); delete data.file;
      assert.equal(data.mode, 0o600); assert.equal(data.dirMode, 0o700); assert(!JSON.stringify(data.args).includes('Bearer')); assert(!JSON.stringify(data.args).includes('pass'));
      results.push({ capture: data, result: JSON.parse(stdout) });
    }
    assert.deepEqual(results[1], results[0]); assert.equal(results[0].result.status, 429);
  }
});

test('actual vendored Go uTLS binary retains local trusted HTTPS request and response behavior', async t => {
  const mods = await variants(t, 'curl-fetch'), keys = await cert(t), executable = path.join(keys.dir, 'gateway-utls');
  await run('go', ['build', '-mod=vendor', '-o', executable, '.'], { cwd: path.join(repo, 'docker/tls-transport'), env: { ...process.env, GOTOOLCHAIN: 'local' }, timeout: 120000 });
  env(t, { UTLS_TRANSPORT_BIN: executable, UTLS_CA_PEM_FILE: keys.ca });
  const requests = [];
  const port = await listen(t, https.createServer(keys, async (req, res) => { let body = ''; for await (const c of req) body += c; requests.push({ method: req.method, body, auth: req.headers.authorization }); res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"transport":"utls"}'); }));
  const profile = { cipher_suites: [4865,4866,49199], extensions: [0,10,11,13,16,43,45,51], curves: [29,23], point_formats: [0], signature_algorithms: [2052,1027,1025], alpn_protocols: ['http/1.1'], supported_versions: [772,771], key_share_groups: [29], psk_modes: [1] };
  const results = []; for (const mod of mods) results.push(await reply(await mod.utlsFetch(`https://127.0.0.1:${port}/`, { method: 'POST', tlsProfile: profile, headers: { authorization: 'Bearer local-test' }, body: 'test', headerOrder: ['authorization'] })));
  assert.deepEqual(results[1], results[0]); assert.deepEqual(requests[1], requests[0]); assert.deepEqual(JSON.parse(results[0].text), { transport: 'utls' });
});

test('real uTLS transfer resets idle deadlines and classifies connect, headers, idle and total timeouts', async t => {
  const { utlsFetch } = await import('../dist/domain/curl-fetch.js');
  const keys = await cert(t), executable = path.join(keys.dir, 'gateway-utls');
  await run('go', ['build', '-mod=vendor', '-o', executable, '.'], { cwd: path.join(repo, 'docker/tls-transport'), env: { ...process.env, GOTOOLCHAIN: 'local' }, timeout: 120000 });
  env(t, { UTLS_TRANSPORT_BIN: executable, UTLS_CA_PEM_FILE: keys.ca });
  const port = await listen(t, https.createServer(keys, (req, res) => {
    if (req.url === '/headers') return;
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('data: start\n\n');
    if (req.url === '/idle') return;
    const timer = setInterval(() => { if (!res.writableEnded && !res.destroyed) res.write('data: ping\n\n'); }, 25);
    const end = setTimeout(() => { clearInterval(timer); if (!res.destroyed) res.end('data: complete\n\n'); }, 400);
    res.on('close', () => { clearInterval(timer); clearTimeout(end); });
  }));
  const profile = { cipher_suites: [4865,4866,49199], extensions: [0,10,11,13,16,43,45,51], curves: [29,23], point_formats: [0], signature_algorithms: [2052,1027,1025], alpn_protocols: ['http/1.1'], supported_versions: [772,771], key_share_groups: [29], psk_modes: [1] };
  const policy = { connectMs: 150, headerMs: 150, idleMs: 150, totalMs: 1000 };
  const call = (route, timeouts = policy) => utlsFetch(`https://127.0.0.1:${port}${route}`, { tlsProfile: profile, timeouts });
  assert.match(await (await call('/active')).text(), /complete/);
  await assert.rejects(async () => (await call('/headers')).text(), { code: 'upstream_header_timeout', status: 504 });
  await assert.rejects(async () => (await call('/idle')).text(), { code: 'upstream_idle_timeout', status: 504 });
  await assert.rejects(async () => (await call('/total', { ...policy, totalMs: 220 })).text(), { code: 'upstream_total_timeout', status: 504 });
  const stalled = await listen(t, net.createServer(() => {}));
  await assert.rejects(utlsFetch(`https://127.0.0.1:${stalled}/`, { tlsProfile: profile, timeouts: { ...policy, connectMs: 80 } }), { code: 'upstream_connect_timeout', status: 504 });
  const proxy = await connectProxy(t, { stall: true });
  await assert.rejects(utlsFetch(`https://127.0.0.1:${port}/active`, { tlsProfile: profile, proxyUrl: proxy.url, timeouts: { ...policy, connectMs: 80 } }), { code: 'upstream_connect_timeout', status: 504 });
});

test('proxy quality scoring performs all three loopback requests and preserves failure classification', async t => {
  const mods = await variants(t, 'proxy-transport'), seen = [];
  let broken = false;
  const port = await listen(t, http.createServer(async (req, res) => {
    let bytes = 0; for await (const c of req) bytes += c.length;
    seen.push({ route: req.url, method: req.method, bytes });
    if (broken && req.url === '/trace') { res.writeHead(429); res.end('no'); return; }
    if (req.url === '/trace') { res.end('ip=127.0.0.1\ncolo=LOCAL\n'); return; }
    if (req.url === '/latency') { res.writeHead(401); res.end('{}'); return; }
    res.writeHead(204); res.end();
  }));
  const proxy = await forwardProxy(t), base = `http://127.0.0.1:${port}`;
  env(t, { PROXY_TEST_URL: base + '/trace', PROXY_QUALITY_LATENCY_URL: base + '/latency', PROXY_QUALITY_UPLOAD_URL: base + '/upload', PROXY_QUALITY_UPLOAD_BYTES: '4096', PROXY_QUALITY_MAX_LATENCY_MS: '5000', PROXY_QUALITY_MIN_UPLOAD_KBPS: '0.00001' });
  const stabilize = row => { const copy = structuredClone(row); for (const k of ['latency_ms', 'quality_checked_at', 'upstream_latency_ms', 'upload_kbps', 'upload_elapsed_ms']) if (copy[k] !== undefined && copy[k] !== null) copy[k] = '<measured>'; return copy; };
  for (const mode of [false, true]) {
    broken = mode; const results = [], calls = [];
    for (const mod of mods) { seen.length = 0; const data = await mod.probeProxyQuality({ url: proxy.url }); if (!broken) { assert(data.upstream_latency_ms >= 0); assert(data.upload_kbps > 0); assert.equal(data.upload_bytes, 4096); } results.push(stabilize(data)); calls.push(structuredClone(seen)); }
    assert.deepEqual(results[1], results[0]); assert.deepEqual(calls[1], calls[0]); assert.equal(calls[0].length, broken ? 1 : 3); assert.equal(results[0].quality_ok, !broken);
  }
});
