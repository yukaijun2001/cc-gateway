import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { createServer as createHttpServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { curlFetch, utlsFetch } from "../../backend/curl-fetch.mjs";
import { SUPPLIED_CLAUDE_CODE_TLS_PROFILE } from "../../backend/tls-profiles.mjs";

// This runs the actual compiled helper, not a mocked subprocess or network.
const temporary = await mkdtemp(path.join(os.tmpdir(), "gateway-utls-test-"));
const helper = path.join(temporary, "gateway-utls");
const certPath = path.join(temporary, "cert.pem");
const keyPath = path.join(temporary, "key.pem");
execFileSync("go", ["build", "-o", helper, "."], { cwd: fileURLToPath(new URL("../../../docker/tls-transport/", import.meta.url)), stdio: "pipe" });
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath, "-out", certPath, "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost"], { stdio: "pipe" });
const previousEnv = Object.fromEntries(["UTLS_TRANSPORT_BIN", "UTLS_CA_PEM_FILE", "CURL_CA_BUNDLE"].map(name => [name, process.env[name]]));
process.env.UTLS_TRANSPORT_BIN = helper;
process.env.UTLS_CA_PEM_FILE = certPath;
process.env.CURL_CA_BUNDLE = certPath;
const token = "local-test-only-token";
const proxyPassword = "test-only:quoted-password";
const expectedAuth = `Basic ${Buffer.from(`fixture:${proxyPassword}`).toString("base64")}`;
const connections = new Set();
const track = socket => { connections.add(socket); socket.on("close", () => connections.delete(socket)); };
let requests = 0;
const upstream = createHttpsServer({ cert: await readFile(certPath), key: await readFile(keyPath), ALPNProtocols: ["http/1.1"] }, (req, res) => {
  requests++;
  let body = "";
  req.setEncoding("utf8");
  req.on("data", chunk => { body += chunk; });
  req.on("end", () => {
    if (req.url === "/empty") { res.writeHead(204); res.end(); return; }
    if (req.url === "/truncated-json" || req.url === "/truncated-sse") {
      const sse = req.url === "/truncated-sse";
      res.writeHead(200, sse ? { "content-type": "text/event-stream" }
        : { "content-type": "application/json", "content-length": "1000" });
      // Never res.end(): close before the declared length / terminal chunk.
      res.write(sse ? "data: partial\n\n" : '{"partial":true}');
      const timer = setTimeout(() => res.destroy(), 75);
      res.on("close", () => clearTimeout(timer));
      return;
    }
    if (req.url === "/sse") {
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write("data: first\n\n");
      const timer = setTimeout(() => res.end("data: last\n\n"), 75);
      res.on("close", () => clearTimeout(timer));
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ path: req.url, method: req.method, auth: req.headers.authorization, body }));
  });
});
upstream.on("connection", track);
upstream.listen(0, "127.0.0.1");
await once(upstream, "listening");
const upstreamPort = upstream.address().port;
const connectTargets = [];
const proxy = createHttpServer();
proxy.on("connection", track);
proxy.on("connect", (req, client, head) => {
  connectTargets.push(req.url);
  if (req.headers["proxy-authorization"] !== expectedAuth) {
    client.end("HTTP/1.1 407 Proxy Authentication Required\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
    return;
  }
  // Always tunnel to the fixture while recording the original authority. This
  // verifies default :443 without needing a privileged local listener.
  const target = net.connect(upstreamPort, "127.0.0.1");
  track(target);
  target.once("connect", () => {
    client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    if (head.length) target.write(head);
    client.pipe(target); target.pipe(client);
  });
  target.on("error", () => client.destroy());
  client.on("error", () => target.destroy());
  client.on("close", () => target.destroy());
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const proxyURL = `http://fixture:${encodeURIComponent(proxyPassword)}@127.0.0.1:${proxy.address().port}`;
const options = { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ model: "fixture", messages: [] }), tlsProfile: SUPPLIED_CLAUDE_CODE_TLS_PROFILE };
const before = new Set(await readdir(os.tmpdir()));
try {
  const direct = await utlsFetch(`https://localhost:${upstreamPort}/v1/messages`, options);
  assert.equal(direct.status, 200);
  assert.deepEqual(await direct.json(), { path: "/v1/messages", method: "POST", auth: `Bearer ${token}`, body: options.body });
  const proxied = await utlsFetch("https://localhost/v1/messages", { ...options, proxyUrl: proxyURL });
  assert.equal(proxied.status, 200);
  assert.equal((await proxied.json()).auth, `Bearer ${token}`);
  assert.deepEqual(connectTargets, ["localhost:443"]);
  const stream = await utlsFetch(`https://localhost:${upstreamPort}/sse`, options);
  const reader = stream.body.getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), "data: first\n\n");
  let rest = "";
  for (;;) { const item = await reader.read(); if (item.done) break; rest += new TextDecoder().decode(item.value); }
  assert.equal(rest, "data: last\n\n");
  const empty = await utlsFetch(`https://localhost:${upstreamPort}/empty`, options);
  assert.equal(empty.status, 204);
  assert.equal(await empty.text(), "");
  for (const [name, transport] of [["utls", utlsFetch], ["curl", curlFetch]]) {
    const truncated = await transport(`https://localhost:${upstreamPort}/truncated-json`, options);
    assert.equal(truncated.status, 200, `${name} must expose the already received headers`);
    await assert.rejects(truncated.text(), /upstream_response_body_failed|curl|transfer|closed/i,
      `${name} accepted a truncated Content-Length payload`);
    const interrupted = await transport(`https://localhost:${upstreamPort}/truncated-sse`, options);
    const streamReader = interrupted.body.getReader();
    assert.equal(new TextDecoder().decode((await streamReader.read()).value), "data: partial\n\n");
    await assert.rejects(streamReader.read(), /upstream_response_body_failed|curl|transfer|closed/i,
      `${name} accepted EOF after an incomplete chunked SSE response`);
  }
  await assert.rejects(utlsFetch("https://localhost/messages", { ...options, proxyUrl: proxyURL.replace(encodeURIComponent(proxyPassword), "wrong") }), /proxy_connect_http_407/);
  delete process.env.UTLS_CA_PEM_FILE;
  await assert.rejects(utlsFetch(`https://localhost:${upstreamPort}/messages`, options), /tls_handshake_failed/);
  process.env.UTLS_CA_PEM_FILE = certPath;
  await assert.rejects(utlsFetch(`https://localhost:${upstreamPort}/messages`, { ...options, tlsProfile: { ...options.tlsProfile, alpn_protocols: ["h2"] } }), /tls_profile_alpn_unsupported/);
  await assert.rejects(utlsFetch(`https://localhost:${upstreamPort}/messages`, { ...options, signal: AbortSignal.abort() }), error => error.name === "AbortError");
  assert.equal(requests, 8, "negative cases must not reach an authenticated application request");
  const leaked = (await readdir(os.tmpdir())).filter(name => !before.has(name) && name.startsWith("gateway-utls-request-"));
  assert.deepEqual(leaked, [], "uTLS request secrets were not cleaned up");
  console.log("utls-fetch: PASS (real helper HTTPS, certificate validation, CONNECT auth/default 443, SSE, 204, truncated Content-Length/chunked-SSE rejected by both uTLS/curl, ALPN rejection, abort and private-config cleanup)");
} finally {
  for (const [name, value] of Object.entries(previousEnv)) { if (value === undefined) delete process.env[name]; else process.env[name] = value; }
  for (const connection of connections) connection.destroy();
  await Promise.all([new Promise(resolve => proxy.close(resolve)), new Promise(resolve => upstream.close(resolve))]);
  await rm(temporary, { recursive: true, force: true });
}
