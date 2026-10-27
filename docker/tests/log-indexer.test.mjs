import assert from "node:assert/strict";
import http from "node:http";
import { appendFile, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createLogIndexer } from "../services/log-indexer.mjs";

const root = await mkdtemp(path.join(os.tmpdir(), "gateway-log-indexer-test-"));
const file = path.join(root, "http.ndjson");
const checkpointFile = path.join(root, "state", "checkpoint.json");
const docs = new Map(), batches = [], setup = [];
let failItem = true;
let clusterStatus = "green";
const server = http.createServer(async (req, res) => {
  const parts = [];
  for await (const part of req) parts.push(part);
  const body = Buffer.concat(parts).toString();
  res.setHeader("content-type", "application/json");
  if (req.url === "/_cluster/health") return res.end(JSON.stringify({ status: clusterStatus }));
  if (req.url === "/_bulk") {
    const lines = body.trim().split("\n").map(JSON.parse);
    const ids = [], items = [];
    for (let index = 0; index < lines.length; index += 2) {
      const id = lines[index].index._id;
      ids.push(id);
      if (failItem && index === 2) items.push({ index: { status: 429, error: { type: "too_many_requests" } } });
      else { docs.set(id, lines[index + 1]); items.push({ index: { status: 201 } }); }
    }
    batches.push(ids);
    res.end(JSON.stringify({ errors: failItem, items }));
  } else {
    setup.push({ method: req.method, path: req.url, body: JSON.parse(body), xsrf: req.headers["kbn-xsrf"] });
    res.end('{"acknowledged":true}');
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const options = { file, checkpointFile, elasticsearchUrl: base, kibanaUrl: `${base}/admin/kibana` };
const record = (request_id) => ({ timestamp: "2026-10-26T08:00:00Z", event: "http_request", request_id, path: "/healthz?secret=hidden", status: 200, authorization: "hidden" });
try {
  await writeFile(file, `${JSON.stringify(record("one"))}\n${JSON.stringify(record("two"))}\n`);
  const indexer = createLogIndexer(options);
  await assert.rejects(indexer.runOnce(), /elasticsearch_bulk_items_failed_1/);
  await assert.rejects(readFile(checkpointFile), { code: "ENOENT" });
  assert.equal(indexer.status().ok, false);
  assert.equal(docs.size, 1);

  failItem = false;
  assert.equal(await indexer.runOnce(), 2);
  assert.deepEqual(batches[0], batches[1], "failed batch retry must use identical IDs");
  assert.equal(docs.size, 2, "partial failure retry must not duplicate acknowledged records");
  const initialCheckpoint = JSON.parse(await readFile(checkpointFile, "utf8"));
  assert.equal(Object.keys(initialCheckpoint.files).length, 1);
  assert.equal(indexer.status().ok, true);
  for (const doc of docs.values()) { assert.equal(doc.path, "/healthz"); assert.equal(doc.authorization, undefined); assert.ok(doc["@timestamp"]); }
  assert.ok(setup.some((req) => req.path === "/_index_template/claude-gateway-access" && req.method === "PUT"));
  assert.ok(setup.some((req) => req.path === "/admin/kibana/api/data_views/data_view" && req.xsrf === "true"));

  const restarted = createLogIndexer(options);
  assert.equal(await restarted.runOnce(), 0, "restart resumes the acknowledged byte offset");
  await appendFile(file, JSON.stringify(record("three")));
  assert.equal(await restarted.runOnce(), 0, "incomplete final line must not be consumed");
  await appendFile(file, "\n");
  assert.equal(await restarted.runOnce(), 1);
  await appendFile(file, `${JSON.stringify(record("four"))}\n`);
  await rename(file, `${file}.1`);
  await writeFile(file, `${JSON.stringify(record("five"))}\n`);
  assert.equal(await restarted.runOnce(), 2, "rotation must drain old inode then read new file");
  assert.equal(docs.size, 5);
  assert.equal(await restarted.runOnce(), 0);

  clusterStatus = "red";
  await assert.rejects(restarted.runOnce(), /elasticsearch_cluster_red/);
  assert.equal(restarted.status().ok, false);
  clusterStatus = "green";
  assert.equal(await restarted.runOnce(), 0);
  assert.equal(restarted.status().ok, true);

  const beforeBadLine = await readFile(checkpointFile, "utf8");
  await appendFile(file, "malformed JSON\n");
  await assert.rejects(restarted.runOnce(), /invalid_log_json/);
  assert.equal(await readFile(checkpointFile, "utf8"), beforeBadLine, "malformed records must not silently advance the checkpoint");
  assert.equal(restarted.status().ok, false);
  await new Promise((resolve) => server.close(resolve));
  const unavailable = createLogIndexer(options);
  await assert.rejects(unavailable.runOnce());
  assert.equal(unavailable.status().ok, false);
  console.log("log indexer: PASS (real HTTP bulk requests, item-level failures, stable retry IDs, checkpoints/restart, rotation, incomplete line, redaction, Kibana data view, outage)");
} finally {
  await new Promise((resolve) => server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
