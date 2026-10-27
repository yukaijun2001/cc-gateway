import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createAccessLogSink } from "../../backend/access-log-sink.mjs";

const root = await mkdtemp(path.join(os.tmpdir(), "gateway-access-log-test-"));
try {
  const errors = [];
  const file = path.join(root, "logs", "http.ndjson");
  const sink = createAccessLogSink({ file, maxBytes: 600, backups: 2, onError: (error) => errors.push(error) });
  for (let index = 0; index < 20; index += 1) {
    assert.equal(sink.write({ timestamp: "2026-10-26T00:00:00Z", event: "http_request", request_id: `id-${index}`, path: "/api/logs?token=private", status: 200, authorization: "Bearer private", body: { password: "private" } }), true);
  }
  await sink.flush();
  const files = await readdir(path.dirname(file));
  assert.deepEqual(files.sort(), ["http.ndjson", "http.ndjson.1", "http.ndjson.2"]);
  const lines = (await Promise.all(files.map((name) => readFile(path.join(path.dirname(file), name), "utf8")))).join("");
  assert.equal(lines.includes("private"), false);
  assert.equal(lines.includes("authorization"), false);
  assert.ok(lines.includes('"request_id":"id-19"'));
  for (const line of lines.trim().split("\n")) assert.equal(JSON.parse(line).path, "/api/logs");
  assert.deepEqual(errors, []);
  assert.deepEqual(sink.stats(), { queued: 0, pendingBytes: 0, dropped: 0 });

  const limited = createAccessLogSink({ file: path.join(root, "limited"), queueBytes: 20, onError: (error) => errors.push(error.code) });
  assert.equal(limited.write({ event: "http_request", path: "/long-path" }), false);
  assert.equal(limited.stats().dropped, 1);
  assert.equal(errors.at(-1), "queue_full");

  const failing = createAccessLogSink({ file: path.join(file, "impossible"), onError: (error) => errors.push(error.code) });
  failing.write({ event: "http_request" });
  await failing.flush();
  assert.equal(failing.stats().dropped, 1);
  assert.ok(["EEXIST", "ENOTDIR"].includes(errors.at(-1)));
  assert.equal(createAccessLogSink({ file: "" }).write({ event: "http_request" }), false);
  console.log("access log sink: PASS (real JSONL writes, bounded queue, rotation, field/query redaction, I/O failure)");
} finally { await rm(root, { recursive: true, force: true }); }
