#!/usr/bin/env node
import http from "node:http";
import { createHash } from "node:crypto";
import { appendFile, mkdir, open } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RECEIPT_FIELDS = ["run_id", "event_id", "event_type"];
const IDENTIFIER = /^[A-Za-z0-9._:-]{1,160}$/;
const responseHeaders = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...responseHeaders, ...headers });
  res.end(JSON.stringify(body));
}

function bodyError(code) {
  return Object.assign(new Error(code), { code });
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    let failed = false;
    req.on("data", (chunk) => {
      if (failed) return;
      bytes += chunk.length;
      if (bytes > limit) {
        failed = true;
        chunks.length = 0;
        reject(bodyError("payload_too_large"));
      } else chunks.push(chunk);
    });
    req.once("end", () => { if (!failed) resolve(Buffer.concat(chunks)); });
    req.once("aborted", () => reject(bodyError("request_aborted")));
    req.once("error", () => reject(bodyError("request_aborted")));
  });
}

// Only correlation identifiers are persisted. Authentication, arbitrary message
// content, query parameters and caller-supplied headers are never logged.
function receipt(req, raw) {
  let payload;
  try { payload = JSON.parse(raw.toString("utf8")); } catch { payload = null; }
  const identifiers = {};
  for (const key of RECEIPT_FIELDS) {
    if (typeof payload?.[key] === "string" && IDENTIFIER.test(payload[key])) identifiers[key] = payload[key];
  }
  const pathname = new URL(req.url, "http://receiver.local").pathname;
  const safePath = pathname === "/test" || /^\/live-observability\/[A-Za-z0-9._:-]{1,160}$/.test(pathname)
    ? pathname : "/webhook";
  const headers = {};
  if (typeof req.headers["x-observability-test"] === "string" && IDENTIFIER.test(req.headers["x-observability-test"])) {
    headers["x-observability-test"] = req.headers["x-observability-test"];
  }
  if (/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] || "")) headers["content-type"] = "application/json";
  return {
    received_at: new Date().toISOString(), method: "POST", path: safePath, headers,
    body: JSON.stringify(identifiers), body_bytes: raw.length,
    body_sha256: createHash("sha256").update(raw).digest("hex"),
  };
}

// Read a bounded tail rather than loading the complete persistent receipt file.
async function readReceipts(file) {
  const handle = await open(file, "r");
  try {
    const { size } = await handle.stat();
    const start = Math.max(0, size - 2 * 1024 * 1024);
    const buffer = Buffer.alloc(size - start);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, start);
    let text = buffer.subarray(0, bytesRead).toString("utf8");
    if (start) text = text.slice(text.indexOf("\n") + 1);
    return text.split(/\r?\n/).filter(Boolean).slice(-1000).map(line => {
      const old = JSON.parse(line);
      // Sanitize older records too: historical versions saved full headers/body.
      const raw = Buffer.from(typeof old.body === "string" ? old.body : "");
      const sanitized = receipt({ url: typeof old.path === "string" ? old.path : "/webhook", headers: old.headers || {} }, raw);
      return { ...sanitized, received_at: old.received_at, ...(typeof old.body_sha256 === "string" && /^[a-f0-9]{64}$/.test(old.body_sha256) ? { body_sha256: old.body_sha256, body_bytes: old.body_bytes } : {}) };
    });
  } finally { await handle.close(); }
}

export async function createWebhookReceiver({ file, maxBodyBytes = 65536 }) {
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1 || maxBodyBytes > 1048576) throw new Error("Invalid receiver body limit");
  await mkdir(path.dirname(file), { recursive: true });
  const handle = await open(file, "a", 0o600);
  await handle.close();
  let storageFailure = false;
  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === "GET" && req.url === "/healthz") {
        return send(res, storageFailure ? 503 : 200, { ok: !storageFailure, receiver: "local-webhook" });
      }
      if (req.method === "GET" && req.url === "/received") {
        const items = await readReceipts(file);
        return send(res, 200, { items, count: items.length, limit: 1000 });
      }
      if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" }, { allow: "GET, POST" });
      const contentLength = Number(req.headers["content-length"]);
      if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
        req.resume();
        return send(res, 413, { error: "payload_too_large", max_bytes: maxBodyBytes }, { connection: "close" });
      }
      const raw = await readBody(req, maxBodyBytes);
      const record = receipt(req, raw);
      await appendFile(file, `${JSON.stringify(record)}\n`, { mode: 0o600 });
      storageFailure = false;
      return send(res, 200, { ok: true, received_at: record.received_at });
    } catch (error) {
      if (error.code === "payload_too_large") return send(res, 413, { error: "payload_too_large", max_bytes: maxBodyBytes }, { connection: "close" });
      if (error.code === "request_aborted") return;
      storageFailure = true;
      console.error("Webhook receipt storage failed");
      if (!res.headersSent) send(res, 503, { error: "receipt_storage_unavailable" });
      else res.end();
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  return server;
}

export async function runWebhookReceiver(env = process.env) {
  const host = env.WEBHOOK_RECEIVER_HOST || "127.0.0.1";
  const port = Number(env.WEBHOOK_RECEIVER_PORT || 18081);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error("Invalid receiver port");
  const file = path.resolve(env.WEBHOOK_RECEIVER_FILE || path.join(process.cwd(), ".data", "webhook-received.jsonl"));
  const server = await createWebhookReceiver({ file, maxBodyBytes: Number(env.WEBHOOK_RECEIVER_MAX_BODY_BYTES || 65536) });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(port, host, resolve); });
  console.log(`Webhook receiver listening on port ${port}`);
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runWebhookReceiver().catch(() => { console.error("Webhook receiver startup failed; check port and receipt-volume permissions"); process.exitCode = 1; });
}
