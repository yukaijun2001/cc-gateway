import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer as createHttpServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import net from "node:net";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { curlFetch } from "../../backend/curl-fetch.mjs";

const curl = spawnSync(process.env.CURL_BIN || "curl", ["--version"], { encoding: "utf8" });
assert.equal(curl.status, 0, "curl is required for the Claude upstream transport");

const tempRoot = await mkdtemp(path.join(os.tmpdir(), "claude-curl-fetch-test-"));
const certPath = path.join(tempRoot, "server.crt");
const keyPath = path.join(tempRoot, "server.key");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyPath, "-out", certPath, "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost"], { stdio: "ignore" });

const cert = await readFile(certPath);
const key = await readFile(keyPath);
const upstream = createHttpsServer({ cert, key }, (req, res) => {
  let body = "";
  req.setEncoding("utf8");
  req.on("data", chunk => { body += chunk; });
  req.on("end", () => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ path: req.url, auth: req.headers.authorization, body: JSON.parse(body) }));
  });
});
upstream.listen(0, "127.0.0.1");
await once(upstream, "listening");
const upstreamPort = upstream.address().port;

const proxyUser = "gateway test";
const proxyPass = "secret:pass\"word";
const expectedAuth = `Basic ${Buffer.from(`${proxyUser}:${proxyPass}`).toString("base64")}`;
let unauthenticatedConnects = 0;
let authenticatedConnects = 0;
const proxy = createHttpServer();
proxy.on("connect", (req, client, head) => {
  if (req.headers["proxy-authorization"] !== expectedAuth) {
    unauthenticatedConnects++;
    client.write("HTTP/1.1 407 Proxy Authentication Required\r\nProxy-Authenticate: Basic realm=\"local-test\"\r\nConnection: close\r\n\r\n");
    client.destroy();
    return;
  }
  authenticatedConnects++;
  const [host, portText] = req.url.split(":");
  const target = net.connect(Number(portText), host);
  target.once("connect", () => {
    client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    if (head.length) target.write(head);
    client.pipe(target);
    target.pipe(client);
  });
  target.on("error", () => client.destroy());
  client.on("error", () => target.destroy());
});
proxy.listen(0, "127.0.0.1");
await once(proxy, "listening");
const proxyPort = proxy.address().port;

const tmpBefore = new Set(await readdir(os.tmpdir()));
const envBefore = process.env.CURL_CA_BUNDLE;
process.env.CURL_CA_BUNDLE = certPath;
try {
  const body = { model: "claude-sonnet-4", messages: [{ role: "user", content: "local fixture" }] };
  const response = await curlFetch(`https://localhost:${upstreamPort}/v1/messages`, {
    method: "POST",
    headers: { authorization: "Bearer local-fixture-token", "content-type": "application/json" },
    body: JSON.stringify(body),
    proxyUrl: `http://${encodeURIComponent(proxyUser)}:${encodeURIComponent(proxyPass)}@127.0.0.1:${proxyPort}`,
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { path: "/v1/messages", auth: "Bearer local-fixture-token", body });
  assert.equal(unauthenticatedConnects, 0, "curl attempted an unauthenticated CONNECT despite configured credentials");
  assert.equal(authenticatedConnects, 1, "curl did not tunnel through the authenticated proxy");
  const tmpAfter = new Set(await readdir(os.tmpdir()));
  const leaked = [...tmpAfter].filter(name => !tmpBefore.has(name) && name.startsWith("gateway-curl-proxy-"));
  assert.deepEqual(leaked, [], "per-request proxy config was not removed after curl exited");
  console.log("curl-fetch: PASS (real HTTPS CONNECT, authenticated per-account proxy, streamed response and temporary credential cleanup)");
} finally {
  if (envBefore === undefined) delete process.env.CURL_CA_BUNDLE;
  else process.env.CURL_CA_BUNDLE = envBefore;
  proxy.closeAllConnections();
  upstream.closeAllConnections();
  await Promise.all([new Promise(resolve => proxy.close(resolve)), new Promise(resolve => upstream.close(resolve))]);
  await rm(tempRoot, { recursive: true, force: true });
}
