import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, readFile, writeFile, rm, stat, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createWebhookReceiver } from "../services/webhook-receiver.mjs";

async function fixture(t, options = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), "webhook-receiver-test-"));
  const file = path.join(dir, "received.jsonl");
  const server = await createWebhookReceiver({ file, ...options });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });
  return { server, file, url: `http://127.0.0.1:${server.address().port}` };
}

test("persists test receipt and correlation IDs without authentication or arbitrary payload", async t => {
  const { file, url } = await fixture(t);
  const body = JSON.stringify({ run_id: "run-1", event_id: "event-1", event_type: "test", token: "hidden-body-token", title: "private content" });
  const response = await fetch(`${url}/live-observability/run-1?token=hidden-query`, {
    method: "POST", body,
    headers: { authorization: "Bearer hidden-auth", cookie: "hidden-cookie", "x-api-key": "hidden-api-key", "x-observability-test": "run-1", "content-type": "application/json" },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const persisted = await readFile(file, "utf8");
  for (const secret of ["hidden-body-token", "private content", "hidden-query", "hidden-auth", "hidden-cookie", "hidden-api-key", "authorization", "cookie"]) assert.ok(!persisted.includes(secret));
  const { items, count } = await (await fetch(`${url}/received`)).json();
  assert.equal(count, 1);
  assert.equal(items[0].path, "/live-observability/run-1");
  assert.deepEqual(JSON.parse(items[0].body), { run_id: "run-1", event_id: "event-1", event_type: "test" });
  assert.deepEqual(items[0].headers, { "x-observability-test": "run-1", "content-type": "application/json" });
  assert.equal(items[0].body_bytes, Buffer.byteLength(body));
  assert.match(items[0].body_sha256, /^[a-f0-9]{64}$/);
  assert.equal((await stat(file)).mode & 0o777, 0o600);
});

test("rejects oversized Content-Length before persisting a record", async t => {
  const { file, url } = await fixture(t, { maxBodyBytes: 32 });
  const response = await fetch(`${url}/test`, { method: "POST", body: "x".repeat(33) });
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error, "payload_too_large");
  assert.equal(await readFile(file, "utf8"), "");
});

test("rejects oversized chunked requests without Content-Length", async t => {
  const { file, url } = await fixture(t, { maxBodyBytes: 32 });
  const status = await new Promise((resolve, reject) => {
    const req = http.request(`${url}/test`, { method: "POST" }, res => { res.resume(); res.on("end", () => resolve(res.statusCode)); });
    req.on("error", reject);
    req.write("x".repeat(16));
    req.end("x".repeat(17));
  });
  assert.equal(status, 413);
  assert.equal(await readFile(file, "utf8"), "");
});

test("accepts a bounded non-JSON payload but only stores byte count, hash and empty identifiers", async t => {
  const { file, url } = await fixture(t, { maxBodyBytes: 32 });
  const response = await fetch(`${url}/secret-path?secret=value`, { method: "POST", body: "sensitive text" });
  assert.equal(response.status, 200);
  const record = JSON.parse((await readFile(file, "utf8")).trim());
  assert.equal(record.path, "/webhook");
  assert.equal(record.body, "{}");
  assert.equal(record.body_bytes, 14);
});

test("sanitizes historical full-header receipts on read without changing the file", async t => {
  const { file, url } = await fixture(t);
  const legacy = JSON.stringify({ received_at: "2026-01-01T00:00:00.000Z", path: "/test?key=secret-query", headers: { authorization: "secret-auth", cookie: "secret-cookie" }, body: JSON.stringify({ event_id: "event-legacy", password: "secret-password" }) }) + "\n";
  await writeFile(file, legacy);
  const response = await fetch(`${url}/received`);
  assert.equal(response.status, 200);
  const result = await response.text();
  assert.ok(!result.includes("secret-"));
  assert.equal(JSON.parse(JSON.parse(result).items[0].body).event_id, "event-legacy");
  assert.equal(await readFile(file, "utf8"), legacy);
});

test("storage failure rejects delivery and makes health fail until a successful write", async t => {
  const { file, url } = await fixture(t);
  await rm(file);
  await mkdir(file);
  const response = await fetch(`${url}/test`, { method: "POST", body: "{}" });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "receipt_storage_unavailable");
  assert.equal((await fetch(`${url}/healthz`)).status, 503);
  await rm(file, { recursive: true });
  assert.equal((await fetch(`${url}/test`, { method: "POST", body: "{}" })).status, 200);
  assert.equal((await fetch(`${url}/healthz`)).status, 200);
});

test("invalid methods, malformed receipt files and invalid body limit are explicit errors", async t => {
  const { file, url } = await fixture(t);
  assert.equal((await fetch(`${url}/test`, { method: "DELETE" })).status, 405);
  await writeFile(file, "not-json\n");
  assert.equal((await fetch(`${url}/received`)).status, 503);
  await assert.rejects(createWebhookReceiver({ file, maxBodyBytes: 0 }), /Invalid receiver body limit/);
});
