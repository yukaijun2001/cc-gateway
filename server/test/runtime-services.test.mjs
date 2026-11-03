import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { EventEmitter } from 'node:events';

const run = promisify(execFile);
const repo = fileURLToPath(new URL('../../', import.meta.url));
const frozen = JSON.parse(await readFile(new URL('./fixtures/runtime-before-typescript.json', import.meta.url), 'utf8'));
const token = 'runtime-test-token-not-production-00000001';
const hash = 'a'.repeat(64);
const id = 'b'.repeat(64);
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'gateway-runtime-ts-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  for (const [name, source] of Object.entries(frozen)) {
    let text = source;
    if (name === 'account-runtime-backend') text = `export function runtimeBackendModule(name) {return ${JSON.stringify(pathToFileURL(path.join(repo, 'server/compat/backend/')).href)}+name;}`;
    if (name === 'tls-sidecar') text = text.replace('"../server/compat/backend/adapters.mjs"', JSON.stringify(pathToFileURL(path.join(repo, 'server/compat/backend/adapters.mjs')).href));
    await writeFile(path.join(directory, `${name}.mjs`), text);
  }
  return directory;
}
async function listen(t, server, socket) {
  await new Promise((resolve, reject) => { server.once('error', reject); socket ? server.listen(socket, resolve) : server.listen(0, '127.0.0.1', resolve); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  return socket || server.address().port;
}
async function launch(t, file, env) {
  const reserve = http.createServer(); await new Promise(resolve => reserve.listen(0, '127.0.0.1', resolve));
  const port = reserve.address().port; await new Promise(resolve => reserve.close(resolve));
  const child = spawn(process.execPath, [file], { cwd: repo, env: { ...process.env, ...env, ACCOUNT_RUNTIME_CONTROLLER_PORT: String(port), ACCOUNT_RUNTIME_WORKER_PORT: String(port), DOCKER_METRICS_PROXY_PORT: String(port), TLS_SIDECAR_PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; child.stdout.on('data', chunk => output += chunk); child.stderr.on('data', chunk => output += chunk);
  const stopped = new Promise(resolve => child.once('exit', resolve));
  t.after(async () => { if (child.exitCode === null) child.kill('SIGTERM'); await stopped; });
  const until = Date.now() + 10000;
  while (!/listening/i.test(output)) {
    if (child.exitCode !== null || Date.now() > until) throw new Error(`runtime startup failed: ${output}`);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  return { base: `http://127.0.0.1:${port}`, async stop() { child.kill('SIGTERM'); await stopped; } };
}
async function call(base, target, { method = 'GET', headers = {}, body } = {}) {
  const res = await fetch(base + target, { method, headers, body });
  const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}
const tls = { cipher_suites: [4865], extensions: [0, 10], curves: [29], supported_versions: [772], alpn_protocols: ['http/1.1'] };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');

test('runtime metadata codec and writable wait preserve validation/abort semantics', async t => {
  const directory = await fixture(t);
  const old = await import(pathToFileURL(path.join(directory, 'account-runtime-protocol.mjs')));
  const next = await import('../dist/runtime/account-runtime-protocol.js');
  for (const input of [undefined, null, '', false, 23, 'bad!', encode(null), encode([]), encode({}), encode(tls), encode({ ...tls, alpn_protocols: ['h2'] }), encode({ ...tls, curves: [-1] }), encode({ ...tls, point_formats: [256] }), encode({ ...tls, extensions: Array(257).fill(0) })]) {
    const values = [];
    for (const mod of [old, next]) { try { values.push({ value: mod.decodeRuntimeTlsProfile(input) }); } catch (error) { values.push({ error: error.message }); } }
    assert.deepEqual(values[1], values[0]);
  }
  for (const event of ['drain', 'close', 'abort', 'preaborted']) for (const mod of [old, next]) {
    const response = new EventEmitter(); response.destroyed = false;
    const abort = new AbortController(); if (event === 'preaborted') abort.abort();
    const promise = mod.waitWritable(response, abort.signal);
    if (event === 'abort') abort.abort(); else if (event !== 'preaborted') response.emit(event);
    if (event === 'drain') await promise; else await assert.rejects(promise, { name: 'AbortError' });
    assert.equal(response.eventNames().length, 0);
  }
});

test('controller real HTTP preserves Docker management envelope, ownership and responses', async t => {
  const directory = await fixture(t), socket = path.join(directory, 'docker.sock');
  let existing = false, running = false, labels = {}, received = [], unavailable = false;
  const engine = http.createServer(async (req, res) => {
    let text = ''; for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : null;
    received.push({ url: req.url, method: req.method, body });
    const json = (status, value) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };
    if (unavailable) return json(500, { error: 'offline' });
    if (req.url.startsWith('/containers/json?')) return json(200, existing ? [{ Id: id, Labels: labels, State: running ? 'running' : 'exited' }] : []);
    if (req.url.startsWith('/containers/create?')) { existing = true; labels = body.Labels; return json(201, { Id: id }); }
    if (req.url.endsWith('/json')) return json(200, { Id: id, Name: '/runtime-test', RestartCount: 0, Config: { Labels: labels }, State: { Running: running, Status: running ? 'running' : 'exited', Health: { Status: running ? 'healthy' : 'stopped' }, ExitCode: 0, Pid: running ? 123 : 0 } });
    if (req.url.includes('/logs?')) { res.writeHead(200); return res.end('2026-10-29T00:00:00.000Z first\nsecond\n'); }
    if (req.method === 'DELETE') { existing = false; running = false; res.writeHead(204); return res.end(); }
    if (/\/(start|restart)/.test(req.url)) running = true;
    if (/\/stop/.test(req.url)) running = false;
    res.writeHead(204); res.end();
  });
  await listen(t, engine, socket);
  const results = [];
  for (const file of [path.join(directory, 'account-runtime-controller.mjs'), path.join(repo, 'server/dist/runtime/account-runtime-controller.js')]) {
    existing = false; running = false; received = []; unavailable = false;
    const child = await launch(t, file, { DOCKER_SOCKET_PATH: socket, ACCOUNT_RUNTIME_CONTROL_TOKEN: token, ACCOUNT_RUNTIME_NAMESPACE: 'runtime-ts-test', ACCOUNT_RUNTIME_CONTROLLER_HOST: '127.0.0.1' });
    const auth = { 'x-account-runtime-control-token': token };
    const replies = [];
    for (const [target, method, headers] of [['/healthz', 'GET', {}], [`/v1/accounts/${hash}`, 'GET', {}], ['/not-a-route', 'GET', auth], [`/v1/accounts/${hash}`, 'GET', auth], [`/v1/accounts/${hash}/start`, 'POST', auth], [`/v1/accounts/${hash}/restart`, 'POST', auth], [`/v1/accounts/${hash}/logs?tail=3`, 'GET', auth], [`/v1/accounts/${hash}/stop`, 'POST', auth], [`/v1/accounts/${hash}/remove`, 'POST', auth], [`/v1/accounts/${hash}`, 'PUT', auth]]) replies.push(await call(child.base, target, { method, headers }));
    unavailable = true;
    replies.push(await call(child.base, `/v1/accounts/${hash}`, { headers: auth }));
    const config = received.find(item => item.body?.Image)?.body;
    assert.equal(config.HostConfig.ReadonlyRootfs, true);
    assert.deepEqual(config.HostConfig.CapDrop, ['ALL']);
    assert.equal(config.HostConfig.Init, true);
    assert.equal(config.Env.some(value => value.includes('Bearer')), false);
    if (results.length === 1) {
      for (const setting of ['CLAUDE_UPSTREAM_TIMEOUT_MS=600000', 'CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS=30000', 'CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS=120000', 'CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS=120000']) assert.ok(config.Env.includes(setting));
    }
    // Assert the new budgets above; keep comparing all remaining Docker
    // lifecycle and isolation settings with the historical implementation.
    config.Env = config.Env.filter(value => !/^CLAUDE_UPSTREAM_.*TIMEOUT_MS=/.test(value));
    config.Cmd[1] = '<same-worker-entry>';
    results.push({ replies, received });
    await child.stop();
  }
  assert.deepEqual(results[1], results[0]);
  assert.equal(results[1].replies[4].data.running, true);
  assert.equal(results[1].replies[8].data.running, false);
});

test('metrics proxy real HTTP retains inventory-only socket allowlist', async t => {
  const directory = await fixture(t), socket = path.join(directory, 'metrics.sock');
  const engineRequests = [];
  await listen(t, http.createServer((req, res) => { engineRequests.push(req.url); res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(req.url.includes('/stats') ? { cpu_stats: { count: 1 } } : [{ Id: id }])); }), socket);
  const outputs = [];
  for (const file of [path.join(directory, 'docker-metrics-proxy.mjs'), path.join(repo, 'server/dist/runtime/docker-metrics-proxy.js')]) {
    const child = await launch(t, file, { DOCKER_SOCKET_PATH: socket, DOCKER_METRICS_PROXY_HOST: '127.0.0.1' });
    const replies = [];
    for (const [target, method] of [['/_ping','GET'], [`/containers/${id}/stats?stream=false`,'GET'], ['/containers/json?all=1','GET'], [`/containers/${id}/stats?stream=false`,'GET'], ['/containers/json?all=0','GET'], ['/containers/create','POST'], ['/version','GET']]) replies.push(await call(child.base, target, { method }));
    outputs.push(replies); await child.stop();
  }
  assert.deepEqual(outputs[1], outputs[0]);
  assert.deepEqual(outputs[1].map(item => item.status), [200,404,200,200,403,405,403]);
  assert.equal(engineRequests.length, 4);
});

test('worker authenticates and forwards to actual local HTTPS with matching stream/header behavior', async t => {
  const directory = await fixture(t), cert = path.join(directory,'cert.pem'), key = path.join(directory,'key.pem');
  await run('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1']);
  const observed = [];
  const port = await listen(t, https.createServer({ cert: await readFile(cert), key: await readFile(key) }, async (req,res) => { let body=''; for await(const chunk of req) body+=chunk; observed.push({ url:req.url,body,auth:req.headers.authorization,cookie:req.headers.cookie }); res.writeHead(200, {'content-type':'text/event-stream','request-id':'local-upstream','x-not-forwarded':'no'});res.write('event: message_start\ndata: {}\n\n');res.end('event: message_stop\ndata: {}\n\n'); }));
  const outputs=[];
  for(const file of [path.join(directory,'account-runtime-worker.mjs'),path.join(repo,'server/dist/runtime/account-runtime-worker.js')]) {
    const child=await launch(t,file,{ACCOUNT_ID_HASH:hash,ACCOUNT_RUNTIME_WORKER_TOKEN:token,ACCOUNT_RUNTIME_WORKER_HOST:'127.0.0.1',CLAUDE_UPSTREAM_TRANSPORT:'fetch',NODE_EXTRA_CA_CERTS:cert});
    const headers={'x-account-runtime-token':token,authorization:'Bearer locally-generated-test-access','x-anthropic-endpoint':`https://127.0.0.1:${port}/v1/messages`};
    const replies=[];
    replies.push(await call(child.base,'/healthz'));
    replies.push(await call(child.base,'/v1/messages',{method:'POST',body:'{}'}));
    replies.push(await call(child.base,'/v1/messages',{method:'POST',headers:{...headers,authorization:'invalid'},body:'{}'}));
    replies.push(await call(child.base,'/v1/messages',{method:'POST',headers:{...headers,'x-runtime-tls-profile':encode(tls)},body:'{}'}));
    replies.push(await call(child.base,'/v1/messages',{method:'POST',headers:{...headers,'x-runtime-proxy':'socks5://local.invalid:10'},body:'{}'}));
    replies.push(await call(child.base,'/v1/messages',{method:'POST',headers:{...headers,'x-anthropic-endpoint':'http://127.0.0.1/v1/messages'},body:'{}'}));
    const response=await fetch(child.base+'/v1/messages',{method:'POST',headers:{...headers,cookie:'drop-this'},body:JSON.stringify({model:'local-test',stream:true})});
    replies.push({status:response.status,data:await response.text(),requestId:response.headers.get('request-id'),extra:response.headers.get('x-not-forwarded')});
    outputs.push(replies);await child.stop();
  }
  assert.deepEqual(outputs[1],outputs[0]);assert.deepEqual(observed[1],observed[0]);
  assert.equal(outputs[1].at(-1).status,200);assert.equal(outputs[1].at(-1).extra,null);assert.equal(observed[1].cookie,undefined);
});

test('Docker worker uses the same budgets for real uTLS streaming and returns explicit timeout events', async t => {
  const directory = await fixture(t), cert = path.join(directory, 'cert.pem'), key = path.join(directory, 'key.pem'), binary = path.join(directory, 'gateway-utls');
  await run('openssl', ['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1']);
  await run('go', ['build', '-mod=vendor', '-o', binary, '.'], { cwd: path.join(repo, 'docker/tls-transport'), env: { ...process.env, GOTOOLCHAIN: 'local' }, timeout: 120000 });
  const seen = [];
  const port = await listen(t, https.createServer({ cert: await readFile(cert), key: await readFile(key) }, async (req, res) => {
    seen.push(req.url);
    for await (const _chunk of req) { /* consume the POST body before responding */ }
    if (req.url === '/headers') return;
    res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('event: message_start\ndata: {}\n\n');
    if (req.url === '/idle') return;
    const interval = setInterval(() => { if (!res.writableEnded && !res.destroyed) res.write('event: ping\ndata: {}\n\n'); }, 25);
    const finish = setTimeout(() => { clearInterval(interval); if (!res.destroyed) res.end('event: message_stop\ndata: {}\n\n'); }, req.url === '/total' ? 5000 : 1400);
    res.on('close', () => { clearInterval(interval); clearTimeout(finish); });
  }));
  const profile = { cipher_suites:[4865,4866,49199],extensions:[0,10,11,13,16,43,45,51],curves:[29,23],point_formats:[0],signature_algorithms:[2052,1027,1025],alpn_protocols:['http/1.1'],supported_versions:[772,771],key_share_groups:[29],psk_modes:[1] };
  const child = await launch(t, path.join(repo, 'server/dist/runtime/account-runtime-worker.js'), { ACCOUNT_ID_HASH:hash,ACCOUNT_RUNTIME_WORKER_TOKEN:token,ACCOUNT_RUNTIME_WORKER_HOST:'127.0.0.1',CLAUDE_UPSTREAM_TRANSPORT:'utls',UTLS_TRANSPORT_BIN:binary,UTLS_CA_PEM_FILE:cert,CLAUDE_UPSTREAM_TIMEOUT_MS:'4000',CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS:'1000',CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS:'300',CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS:'1000' });
  const invoke = route => call(child.base, '/v1/messages', { method:'POST',headers:{'x-account-runtime-token':token,authorization:'Bearer locally-generated-test-access','x-runtime-tls-profile':encode(profile),'x-anthropic-endpoint':`https://127.0.0.1:${port}${route}`},body:JSON.stringify({ stream:true }) });
  const active = await invoke('/active'); assert.match(active.data, /message_stop/, JSON.stringify({ active, seen })); assert.doesNotMatch(active.data, /event: error/);
  const idle = await invoke('/idle'); assert.match(idle.data, /event: error/); assert.match(idle.data, /upstream_idle_timeout/);
  const headers = await invoke('/headers'); assert.equal(headers.status,504); assert.equal(headers.data.message,'upstream_header_timeout');
  const total = await invoke('/total'); assert.match(total.data,/upstream_total_timeout/);
  assert.equal((await call(child.base, '/healthz')).status,200);
  await child.stop();
});

test('log indexer actual local HTTP preserves deterministic bulk IDs, redaction, partial lines and checkpoints', async t => {
  const directory=await fixture(t), file=path.join(directory,'http.ndjson');
  let requests=[], badAck=false;
  const port=await listen(t,http.createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;requests.push({url:req.url,method:req.method,body});res.setHeader('content-type','application/json');
    if(req.url==='/_cluster/health')return res.end(JSON.stringify({status:'yellow'}));
    if(req.url==='/_bulk'){const count=body.trim().split('\n').length/2;return res.end(JSON.stringify({errors:badAck,items:Array.from({length:count},()=>({index:{status:badAck?429:201}}))}));}res.end('{}');
  }));
  const modules=[await import(pathToFileURL(path.join(directory,'log-indexer.mjs'))),await import('../dist/runtime/log-indexer.js')];const outputs=[];
  for(let index=0;index<modules.length;index++){
    requests=[];badAck=false;
    await writeFile(file,JSON.stringify({timestamp:'2026-10-29T00:00:00.000Z',event:'request',path:'/api/test?private=yes',secret:'drop',status:200})+'\npartial');
    const checkpointFile=path.join(directory,`checkpoint-${index}.json`);
    const indexer=modules[index].createLogIndexer({file,checkpointFile,elasticsearchUrl:`http://127.0.0.1:${port}`,kibanaUrl:`http://127.0.0.1:${port}`,indexPrefix:'runtime-test'});
    assert.equal(await indexer.runOnce(),1);assert.equal(await indexer.runOnce(),0);
    const check=JSON.parse(await readFile(checkpointFile,'utf8'));
    assert.equal(indexer.status().indexed,1);assert.equal(indexer.status().ok,true);
    // Failed bulk acknowledgements must neither advance the checkpoint nor
    // lose records; the subsequent retry uses the identical deterministic ID.
    await writeFile(file,JSON.stringify({timestamp:'2026-10-29T00:00:00.000Z',event:'request',path:'/api/test?private=yes',secret:'drop',status:200})+'\n'+JSON.stringify({timestamp:'2026-10-29T00:00:01.000Z',event:'second',path:'/api/second',status:201})+'\n');
    badAck=true;await assert.rejects(indexer.runOnce(),{message:'elasticsearch_bulk_items_failed_1'});
    assert.deepEqual(JSON.parse(await readFile(checkpointFile,'utf8')),check);assert.equal(indexer.status().ok,false);
    badAck=false;assert.equal(await indexer.runOnce(),1);assert.equal(indexer.status().indexed,2);
    const bulks=requests.filter(item=>item.url==='/_bulk');assert.equal(bulks.at(-1).body,bulks.at(-2).body);
    const finalCheck=JSON.parse(await readFile(checkpointFile,'utf8'));
    await writeFile(file,'');await assert.rejects(indexer.runOnce(),{message:'source_truncated_before_checkpoint'});
    outputs.push({requests,check,finalCheck});
  }
  assert.deepEqual(outputs[1],outputs[0]);
  const bulk=outputs[1].requests.find(item=>item.url==='/_bulk').body;
  assert(!bulk.includes('private=yes'));assert(!bulk.includes('"secret"'));assert(bulk.includes('"path":"/api/test"'));
});

test('TLS sidecar actual HTTP preserves profile selection, unavailable state and method responses', async t=>{
  const directory=await fixture(t),file=path.join(directory,'state.json');const outputs=[];
  for(const executable of [path.join(directory,'tls-sidecar.mjs'),path.join(repo,'server/dist/runtime/tls-sidecar.js')]){
    await writeFile(file,JSON.stringify({tlsProfiles:[{id:'not-default'},{id:'chosen',is_default:true,name:'preserved',ja3:'test-ja3',alpn_protocols:['h2'],config_yaml:'source'}]}));
    const env={TLS_SIDECAR_STATE_FILE:file,TLS_SIDECAR_HOST:'127.0.0.1',STORAGE_BACKEND:'json',PERSISTENCE_BACKEND:'json',DATABASE_URL:''};
    const child=await launch(t,executable,env);const replies=[];
    replies.push(await call(child.base,'/fingerprint'));
    const health=await call(child.base,'/healthz');delete health.data.pid;delete health.data.uptime_s;replies.push(health);
    replies.push(await call(child.base,'/fingerprint',{method:'POST'}));
    await writeFile(file,'{}');replies.push(await call(child.base,'/fingerprint'));
    await writeFile(file,'broken');replies.push(await call(child.base,'/healthz'));
    replies.push(await call(child.base,'/unknown'));outputs.push(replies);await child.stop();
  }
  assert.deepEqual(outputs[1],outputs[0]);assert.equal(outputs[1][0].data.profile.id,'chosen');
});
