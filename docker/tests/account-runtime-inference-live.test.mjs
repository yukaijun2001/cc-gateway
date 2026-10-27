/**
 * Opt-in, isolated real Docker transport contract. Uses only a temporary HTTPS
 * fixture and test credentials, never a real Claude account or production proxy.
 * RUN_ACCOUNT_RUNTIME_DOCKER_TEST=1 node --test docker/tests/account-runtime-inference-live.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { accountRuntimeIdentity, accountRuntimeRequest, proxyAccountInference } from "../../src/backend/account-runtime-client.mjs";
import { SUPPLIED_CLAUDE_CODE_TLS_PROFILE as profile } from "../../src/backend/tls-profiles.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Every upstream request, handshake and disconnect is observed by the actual
// network server in another container. The control listener is test-only.
const fixtureSource = String.raw`
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { readFileSync } from 'node:fs';
const state = { requests: [], hellos: [], closed: [], tls: [] };
const pending = new Map();
const server = https.createServer({
  cert: readFileSync('/fixture.pem'), key: readFileSync('/tmp/fixture-key.pem'),
  ALPNProtocols: ['http/1.1'],
}, async (req, res) => {
  let raw = '';
  for await (const part of req) raw += part;
  const body = JSON.parse(raw);
  const id = body.fixtureId;
  state.requests.push({ id, method: req.method, path: req.url, headers: req.headers, body });
  res.on('close', () => { state.closed.push({ id, completed: res.writableEnded }); pending.delete(id); });
  const common = { 'request-id': 'req_fixture_' + id, 'anthropic-ratelimit-requests-limit': '100', 'anthropic-ratelimit-requests-remaining': '99' };
  if (body.fixtureCase === 'truncated-json' || body.fixtureCase === 'truncated-sse') {
    const sse = body.fixtureCase === 'truncated-sse';
    res.writeHead(200, { ...common, 'content-type': sse ? 'text/event-stream' : 'application/json', ...(sse ? {} : { 'content-length': '5000' }) });
    res.write(sse ? 'data: partial\n\n' : '{"partial":true}');
    const timer = setTimeout(() => res.destroy(), 200);
    res.on('close', () => clearTimeout(timer));
    return;
  }
  if (body.fixtureCase === 'sse' || body.fixtureCase === 'abort') {
    res.writeHead(200, { ...common, 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    res.write('event: message_start\ndata: ' + JSON.stringify({ type: 'message_start', message: { id: 'msg_fixture', usage: { input_tokens: 17, cache_creation_input_tokens: 11, cache_read_input_tokens: 7 } } }) + '\n\n');
    pending.set(id, res);
    return;
  }
  if (body.fixtureCase === 'rate-limit') {
    res.writeHead(429, { ...common, 'content-type': 'application/json', 'retry-after': '9' });
    res.end(JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'fixture rate limit' } }));
    return;
  }
  res.writeHead(200, { ...common, 'content-type': 'application/json' });
  if (req.url === '/v1/messages/count_tokens') { res.end(JSON.stringify({ input_tokens: 17 })); return; }
  res.end(JSON.stringify({ id: 'msg_fixture', type: 'message', role: 'assistant', model: body.model,
    content: [{ type: 'text', text: 'fixture inference response' }], stop_reason: 'end_turn',
    usage: { input_tokens: 17, output_tokens: 5, cache_creation_input_tokens: 11, cache_read_input_tokens: 7 } }));
});
server.on('secureConnection', socket => state.tls.push({ version: socket.getProtocol(), alpn: socket.alpnProtocol, servername: socket.servername }));
server.listen(9443, '127.0.0.1');
// Transparent in-container wire recorder, not a TLS terminator. The worker's
// original ClientHello reaches the HTTPS server without modification.
net.createServer(client => {
  const target = net.connect(9443, '127.0.0.1');
  let capture = Buffer.alloc(0), captured = false;
  client.on('data', bytes => {
    if (captured) return;
    capture = Buffer.concat([capture, bytes]);
    if (capture.length >= 5 && capture.length >= 5 + capture.readUInt16BE(3)) {
      state.hellos.push(capture.subarray(0, 5 + capture.readUInt16BE(3)).toString('base64'));
      captured = true;
    }
  });
  client.pipe(target); target.pipe(client);
  client.on('error', () => target.destroy()); target.on('error', () => client.destroy());
  client.on('close', () => target.destroy()); target.on('close', () => client.destroy());
}).listen(8443, '0.0.0.0');
http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/release/')) {
    const response = pending.get(req.url.slice('/release/'.length));
    if (!response) { res.writeHead(404); res.end(); return; }
    response.end('event: message_delta\ndata: {"type":"message_delta","usage":{"output_tokens":5}}\n\nevent: message_stop\ndata: {"type":"message_stop"}\n\n');
    res.end('released'); return;
  }
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ...state, pending: [...pending.keys()] }));
}).listen(8090, '0.0.0.0');
`;

function clientHello(base64) {
  const bytes = Buffer.from(base64, "base64");
  assert.equal(bytes[0], 22); assert.equal(bytes[5], 1);
  const body = bytes.subarray(9);
  const legacyVersion = body.readUInt16BE(0);
  let offset = 34;
  offset += 1 + body[offset];
  const cipherLength = body.readUInt16BE(offset); offset += 2;
  const words = data => { const values = []; for (let i = 0; i < data.length; i += 2) values.push(data.readUInt16BE(i)); return values; };
  const ciphers = words(body.subarray(offset, offset + cipherLength)); offset += cipherLength;
  offset += 1 + body[offset];
  const end = offset + 2 + body.readUInt16BE(offset); offset += 2;
  const extensions = [], extensionData = new Map();
  while (offset < end) {
    const id = body.readUInt16BE(offset), length = body.readUInt16BE(offset + 2);
    extensions.push(id); extensionData.set(id, body.subarray(offset + 4, offset + 4 + length));
    offset += 4 + length;
  }
  const groups = words(extensionData.get(10).subarray(2));
  const points = [...extensionData.get(11).subarray(1)];
  const signatures = words(extensionData.get(13).subarray(2));
  const versions = words(extensionData.get(43).subarray(1));
  const ja3String = [legacyVersion, ciphers.join("-"), extensions.join("-"), groups.join("-"), points.join("-")].join(",");
  const ja3 = createHash("md5").update(ja3String).digest("hex");
  const hex = n => n.toString(16).padStart(4, "0");
  const hash12 = text => createHash("sha256").update(text).digest("hex").slice(0, 12);
  const ja4 = `t13d${String(ciphers.length).padStart(2, "0")}${String(extensions.length).padStart(2, "0")}h1_${hash12(ciphers.map(hex).sort().join(","))}_${hash12(extensions.filter(id => id !== 0 && id !== 16).map(hex).sort().join(",") + "_" + signatures.map(hex).join(","))}`;
  return { ciphers, extensions, groups, points, signatures, versions, ja3String, ja3, ja4 };
}

test("real Docker account inference forwards JSON/SSE/usage over verified uTLS and fails closed", {
  skip: process.env.RUN_ACCOUNT_RUNTIME_DOCKER_TEST !== "1", timeout: 180000,
}, async () => {
  const ns = `gw-inference-test-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const network = `${ns}-net`, image = `${ns}:test`, controller = `${ns}-controller`, fixture = `${ns}-upstream`;
  const accountId = `fixture-account-${randomBytes(8).toString("hex")}`, hash = accountRuntimeIdentity(accountId);
  const controlToken = randomBytes(32).toString("hex"), oauthToken = `test-only-${randomBytes(24).toString("hex")}`;
  const temporary = await mkdtemp(path.join(os.tmpdir(), "gateway-docker-inference-"));
  const build = path.join(temporary, "build");
  const docker = (...args) => execFileSync("docker", args, { cwd: root, encoding: "utf8", timeout: 60000, stdio: ["pipe", "pipe", "pipe"] }).trim();
  let built = false, networkCreated = false, controllerCreated = false, fixtureCreated = false;
  const errors = [];
  try {
    await mkdir(build);
    const certPath = path.join(temporary, "fixture.pem"), keyPath = path.join(temporary, "fixture-key.pem");
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath, "-out", certPath, "-days", "1", "-subj", "/CN=upstream", "-addext", "subjectAltName=DNS:upstream"], { stdio: "pipe", timeout: 15000 });
    await cp(certPath, path.join(build, "fixture.pem"));
    await cp(path.join(root, "docker/services"), path.join(build, "services"), { recursive: true });
    await cp(path.join(root, "src/backend"), path.join(build, "backend"), { recursive: true });
    await writeFile(path.join(build, "fixture.mjs"), fixtureSource);
    await writeFile(path.join(build, "Dockerfile"), "FROM claude-gateway:local\nCOPY services /app/docker-services\nCOPY backend /app/backend\nCOPY fixture.pem /fixture.pem\nCOPY fixture.mjs /fixture.mjs\nENV UTLS_CA_PEM_FILE=/fixture.pem\n");
    docker("build", "-q", "-t", image, build); built = true;
    docker("network", "create", "--label", `gateway.inference-test=${ns}`, network); networkCreated = true;
    docker("create", "--name", fixture, "--user", "0:0", "--network", network, "--network-alias", "upstream", "--label", `gateway.inference-test=${ns}`, "-p", "127.0.0.1::8090", image, "node", "/fixture.mjs"); fixtureCreated = true;
    // The private key is never baked into the image or placed in any worker.
    docker("cp", keyPath, `${fixture}:/tmp/fixture-key.pem`);
    docker("start", fixture);
    docker("run", "-d", "--name", controller, "--user", "0:0", "--network", network, "--label", `gateway.inference-test=${ns}`, "-p", "127.0.0.1::2376", "-v", "/var/run/docker.sock:/var/run/docker.sock:ro", "-e", `ACCOUNT_RUNTIME_CONTROL_TOKEN=${controlToken}`, "-e", `ACCOUNT_RUNTIME_NAMESPACE=${ns}`, "-e", `ACCOUNT_RUNTIME_NETWORK=${network}`, "-e", `ACCOUNT_RUNTIME_IMAGE=${image}`, "-e", "CLAUDE_UPSTREAM_TRANSPORT=utls", "-e", "ANTHROPIC_MESSAGES_URL=https://upstream:8443/v1/messages", image, "node", "/app/docker-services/account-runtime-controller.mjs"); controllerCreated = true;
    const port = (name, value) => JSON.parse(docker("inspect", name))[0].NetworkSettings.Ports[`${value}/tcp`][0].HostPort;
    const base = `http://127.0.0.1:${port(controller, 2376)}`, fixtureBase = `http://127.0.0.1:${port(fixture, 8090)}`;
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 100; attempt++) { if (await predicate()) return; await pause(100); }
      assert.fail(`Timed out waiting for ${label}`);
    };
    for (const url of [`${base}/healthz`, fixtureBase]) await waitFor(async () => {
      try { return (await fetch(url, { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; }
    }, url);
    const observe = async () => (await fetch(fixtureBase, { signal: AbortSignal.timeout(2000) })).json();
    const env = { ACCOUNT_RUNTIME_CONTROLLER_URL: base, ACCOUNT_RUNTIME_CONTROL_TOKEN: controlToken };
    const endpoint = "https://upstream:8443/v1/messages";
    const headers = { authorization: `Bearer ${oauthToken}`, "anthropic-version": "2023-06-01", "anthropic-beta": "oauth-2025-04-20", "user-agent": "claude-cli/2.1.280 (external, cli)", "x-app": "cli", "x-stainless-runtime": "bun", "x-request-trace": "fixture-trace", cookie: "should-not-escape", "proxy-authorization": "Basic should-not-escape", "x-api-key": "should-not-escape", "x-account-runtime-injected": "should-not-escape", "x-runtime-injected": "should-not-escape", connection: "x-hop-fixture", "x-hop-fixture": "should-not-escape" };
    const payload = { model: "fixture-only-model", max_tokens: 8, messages: [{ role: "user", content: "fixture only" }], fixtureId: "json", fixtureCase: "json" };
    const request = (extra = {}) => proxyAccountInference({ accountId, endpoint, payload, headers, tlsProfile: profile, signal: AbortSignal.timeout(15000), env, ...extra });
    const unauthorized = await fetch(`${base}/v1/accounts/${hash}/messages`, { method: "POST", body: "{}" });
    assert.equal(unauthorized.status, 401);
    assert.equal((await accountRuntimeRequest({ accountId, env })).state, "missing");

    const response = await request();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("request-id"), "req_fixture_json");
    assert.equal(response.headers.get("anthropic-ratelimit-requests-remaining"), "99");
    assert.deepEqual(await response.json(), { id: "msg_fixture", type: "message", role: "assistant", model: payload.model, content: [{ type: "text", text: "fixture inference response" }], stop_reason: "end_turn", usage: { input_tokens: 17, output_tokens: 5, cache_creation_input_tokens: 11, cache_read_input_tokens: 7 } });
    let observed = await observe();
    assert.equal(observed.requests.length, 1);
    const received = observed.requests[0];
    assert.equal(received.method, "POST"); assert.equal(received.path, "/v1/messages"); assert.deepEqual(received.body, payload);
    for (const name of ["authorization", "anthropic-version", "anthropic-beta", "user-agent", "x-app", "x-stainless-runtime", "x-request-trace"]) assert.equal(received.headers[name], headers[name], name);
    for (const name of ["cookie", "proxy-authorization", "x-api-key", "x-account-runtime-control-token", "x-account-runtime-token", "x-account-runtime-injected", "x-runtime-tls-profile", "x-runtime-injected", "x-anthropic-endpoint", "x-hop-fixture"]) assert.equal(received.headers[name], undefined, `${name} escaped to upstream`);
    assert.deepEqual(observed.tls[0], { version: "TLSv1.3", alpn: "http/1.1", servername: "upstream" });
    const hello = clientHello(observed.hellos[0]);
    for (const [captured, configured] of [["ciphers", "cipher_suites"], ["extensions", "extensions"], ["groups", "curves"], ["points", "point_formats"], ["signatures", "signature_algorithms"], ["versions", "supported_versions"]]) assert.deepEqual(hello[captured], profile[configured], captured);
    assert.equal(hello.ja3, profile.ja3); assert.equal(hello.ja3String, profile.ja3_string);
    assert.equal(hello.ja4, "t13d1713h1_5b57614c22b0_6a3d802a7139");

    const stream = await request({ payload: { ...payload, stream: true, fixtureId: "stream", fixtureCase: "sse" } });
    assert.equal(stream.headers.get("content-type"), "text/event-stream");
    const reader = stream.body.getReader(), decoder = new TextDecoder();
    const first = decoder.decode((await reader.read()).value);
    assert.match(first, /event: message_start/); assert.match(first, /"cache_read_input_tokens":7/);
    assert.doesNotMatch(first, /message_stop/, "first event was buffered until completion");
    assert.ok((await observe()).pending.includes("stream"));
    assert.equal((await fetch(`${fixtureBase}/release/stream`, { method: "POST" })).status, 200);
    let tail = "";
    for (;;) { const item = await reader.read(); if (item.done) break; tail += decoder.decode(item.value); }
    assert.match(tail, /"output_tokens":5/); assert.match(tail, /event: message_stop/);

    const counted = await request({ endpoint: `${endpoint}/count_tokens`, payload: { ...payload, fixtureId: "count" } });
    assert.equal(counted.status, 200); assert.deepEqual(await counted.json(), { input_tokens: 17 });
    assert.equal((await observe()).requests.find(row => row.id === "count").path, "/v1/messages/count_tokens");
    const limited = await request({ payload: { ...payload, fixtureId: "rate", fixtureCase: "rate-limit" } });
    assert.equal(limited.status, 429); assert.equal(limited.headers.get("retry-after"), "9");
    assert.equal((await limited.json()).error.type, "rate_limit_error");

    const beforeRejected = (await observe()).requests.length;
    for (const [changes, status, code] of [
      [{ tlsProfile: null }, 503, "tls_profile_not_configured"],
      [{ tlsProfile: { ...profile, alpn_protocols: ["h2"] } }, 400, "runtime_tls_profile_invalid"],
      [{ headers: { ...headers, authorization: "" } }, 400, "upstream_authorization_required"],
      [{ endpoint: "https://unapproved.invalid/v1/messages" }, 400, "anthropic_endpoint_invalid"],
    ]) {
      const rejected = await request(changes);
      assert.equal(rejected.status, status); assert.equal((await rejected.json()).error, code);
    }
    assert.equal((await observe()).requests.length, beforeRejected, "rejected input reached upstream");

    for (const mode of ["truncated-json", "truncated-sse"]) {
      const truncated = await request({ payload: { ...payload, fixtureId: mode, fixtureCase: mode } });
      assert.equal(truncated.status, 200, "upstream headers should be retained before the disconnect");
      await assert.rejects(truncated.text(), /terminated|socket|closed|network/i, `${mode} incorrectly became a successful EOF`);
    }
    const abort = new AbortController();
    const abortResponse = await request({ signal: abort.signal, payload: { ...payload, fixtureId: "abort", fixtureCase: "abort" } });
    const abortReader = abortResponse.body.getReader();
    assert.match(decoder.decode((await abortReader.read()).value), /message_start/);
    abort.abort();
    await assert.rejects(abortReader.read(), error => error.name === "AbortError");
    await waitFor(async () => (await observe()).closed.some(row => row.id === "abort" && !row.completed), "client abort to close the actual HTTPS fixture connection");
    const state = await accountRuntimeRequest({ accountId, env });
    assert.equal(state.running, true);
    const inspected = JSON.parse(docker("inspect", state.container_name))[0];
    assert.equal(inspected.Config.User, "node"); assert.equal(inspected.HostConfig.ReadonlyRootfs, true); assert.equal(inspected.HostConfig.Binds, null);
    assert.equal(inspected.Config.Labels["claude-gateway.namespace"], ns);
    assert.ok(inspected.Config.Env.includes("CLAUDE_UPSTREAM_TRANSPORT=utls"));
    assert.ok(inspected.Config.Env.includes("UTLS_CA_PEM_FILE=/fixture.pem"));
    assert.ok(!JSON.stringify(inspected).includes(oauthToken)); assert.ok(!JSON.stringify(inspected.Config).includes(controlToken));
    assert.ok(!docker("logs", state.container_name).includes(oauthToken));
    assert.ok(!docker("logs", controller).includes(oauthToken));
    assert.equal(docker("exec", state.container_name, "sh", "-c", "find /tmp -maxdepth 1 -name 'gateway-utls-request-*' -print"), "", "request config leaked after completion");
    console.log(`Verified isolated real Docker controller → account worker → uTLS → verified HTTPS: JSON, incremental SSE, count_tokens, usage/cache fidelity, 429, header isolation, negative inputs, truncated responses, end-to-end abort; wire JA3=${hello.ja3}, standard JA4=${hello.ja4}. No production Claude request made.`);
  } finally {
    // Stop the creator first, so a cancelled request cannot recreate a worker.
    const cleanup = (label, action) => { try { action(); } catch (error) { errors.push(`${label}: ${error.message}`); } };
    if (controllerCreated) cleanup("controller", () => docker("rm", "-f", controller));
    cleanup("workers", () => { const ids = docker("ps", "-aq", "--filter", `label=claude-gateway.namespace=${ns}`); if (ids) docker("rm", "-f", ...ids.split("\n")); });
    if (fixtureCreated) cleanup("fixture", () => docker("rm", "-f", fixture));
    if (networkCreated) cleanup("network", () => docker("network", "rm", network));
    if (built) cleanup("image", () => docker("image", "rm", image));
    await rm(temporary, { recursive: true, force: true });
    assert.deepEqual(errors, [], "isolated test resources must be removed");
    assert.equal(docker("ps", "-aq", "--filter", `label=claude-gateway.namespace=${ns}`), "");
    assert.equal(docker("ps", "-aq", "--filter", `label=gateway.inference-test=${ns}`), "");
    assert.equal(docker("network", "ls", "-q", "--filter", `label=gateway.inference-test=${ns}`), "");
    assert.equal(docker("image", "ls", "-q", image), "");
  }
});
