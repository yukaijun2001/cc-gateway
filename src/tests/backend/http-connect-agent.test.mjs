import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import tls from "node:tls";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { probeProxy } from "../../backend/proxy-transport.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const key = await readFile(path.join(HERE, "..", "fixtures", "localhost-key.pem"));
const cert = await readFile(path.join(HERE, "..", "fixtures", "localhost-cert.pem"));
const openSockets = new Set();
const track = (socket) => {
  openSockets.add(socket);
  socket.once("close", () => openSockets.delete(socket));
};

const tlsServer = tls.createServer({ key, cert }, (socket) => {
  socket.end("HTTP/1.1 200 OK\r\nContent-Length: 23\r\n\r\nip=127.0.0.1\ncolo=TEST\n");
});
tlsServer.on("connection", track);
tlsServer.listen(0, "127.0.0.1");
await once(tlsServer, "listening");
const tlsPort = tlsServer.address().port;

let deny = false;
let connectCalls = 0;
const proxy = http.createServer();
proxy.on("connection", track);
proxy.on("connect", (request, client, head) => {
  connectCalls++;
  if (deny) {
    client.end("HTTP/1.1 403 Forbidden\nContent-Type: text/plain\n\nmsg: forbidden ip=127.0.0.1 not supported");
    return;
  }
  const target = new URL(`http://${request.url}`);
  const upstream = net.connect(Number(target.port), target.hostname, () => {
    client.write("HTTP/1.1 200 Connection established\n\n");
    if (head.length) upstream.write(head);
    client.pipe(upstream);
    upstream.pipe(client);
  });
  track(upstream);
  upstream.on("error", () => client.destroy());
  client.on("error", () => upstream.destroy());
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const proxyPort = proxy.address().port;

const previous = { ...process.env };
process.env.PROXY_TEST_URL = `https://127.0.0.1:${tlsPort}/trace`;
process.env.PROXY_TEST_TIMEOUT_MS = "3000";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
try {
  const result = await probeProxy({ url: `http://127.0.0.1:${proxyPort}` });
  assert.equal(result.ok, true);
  assert.equal(result.observed_ip, "127.0.0.1");
  assert.equal(result.cloudflare_colo, "TEST");
  assert.equal(connectCalls, 1);

  deny = true;
  const rejected = await probeProxy({ url: `http://127.0.0.1:${proxyPort}` });
  assert.equal(rejected.ok, false);
  assert.match(rejected.error, /proxy_http_403/);
  assert.match(rejected.error, /forbidden ip=127\.0\.0\.1/);
  console.log("http connect agent: PASS (LF-only CONNECT response, TLS upgrade, rejection body)");
} finally {
  for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
  Object.assign(process.env, previous);
  for (const socket of openSockets) socket.destroy();
  await Promise.all([
    new Promise((resolve) => proxy.close(resolve)),
    new Promise((resolve) => tlsServer.close(resolve)),
  ]);
}
