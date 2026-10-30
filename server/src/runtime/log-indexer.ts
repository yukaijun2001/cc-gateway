#!/usr/bin/env node
import type { Stats } from "node:fs";
import { errorProperty } from "./runtime-contracts.js";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, open, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const allowedFields = ["timestamp", "level", "event", "request_id", "method", "path", "status", "duration_ms", "remote_ip", "user_agent"];
const fileId = (stat: Stats) => `${stat.dev}:${stat.ino}:${stat.birthtimeMs}`;

/** At-least-once tailing with deterministic Elasticsearch IDs: retries after
 * network failures or a crash between bulk and checkpoint do not duplicate
 * records. Numeric rotated files retain their inode/checkpoint identity. */
export function createLogIndexer({
  file = process.env.LOG_FILE || "/source/logs/http.ndjson",
  checkpointFile = process.env.CHECKPOINT_FILE || "/state/checkpoint.json",
  elasticsearchUrl = process.env.ELASTICSEARCH_URL || "http://elasticsearch:9200",
  kibanaUrl = process.env.KIBANA_URL || "",
  indexPrefix = process.env.LOG_INDEX_PREFIX || "claude-gateway-access",
  retentionDays = Number(process.env.LOG_RETENTION_DAYS || 14),
  maxReadBytes = 1024 * 1024,
  fetchImpl = fetch,
}: LogIndexerOptions = {}) {
  if (!/^[a-z][a-z0-9_-]*$/.test(indexPrefix)) throw new Error("invalid_log_index_prefix");
  if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650) throw new Error("invalid_log_retention_days");
  const es = elasticsearchUrl.replace(/\/$/, "");
  const kibana = kibanaUrl.replace(/\/$/, "");
  let checkpoints: Record<string, unknown> = {}, initialized = false, loaded = false;
  let indexed = 0;
  let lastSuccessAt: string | null = null;
  let lastError: unknown = null;

  async function jsonRequest(url: string, method: string, value?: unknown, extra: Record<string, string> = {}): Promise<Record<string, unknown>> {
    const response = await fetchImpl(url, {
      method, signal: AbortSignal.timeout(10_000),
      headers: { "content-type": "application/json", ...extra },
      ...(value === undefined ? {} : { body: JSON.stringify(value) }),
    });
    const text = await response.text();
    let body: Record<string, unknown>;
    try { body = JSON.parse(text); } catch { throw new Error(`invalid_json_response_http_${response.status}`); }
    if (!response.ok) throw new Error(`upstream_http_${response.status}`);
    return body;
  }

  async function initialize() {
    if (!loaded) {
      const saved = await readFile(checkpointFile, "utf8").catch((error) => { if (error.code === "ENOENT") return null; throw error; });
      if (saved !== null) {
        const parsed: { version?: unknown; files?: unknown } = JSON.parse(saved);
        if (parsed.version !== 1 || typeof parsed.files !== "object" || parsed.files === null) throw new Error("invalid_checkpoint");
        checkpoints = parsed.files as Record<string, unknown>;
      }
      loaded = true;
    }
    if (initialized) return;
    await jsonRequest(`${es}/_ilm/policy/${indexPrefix}`, "PUT", {
      policy: { phases: { delete: { min_age: `${retentionDays}d`, actions: { delete: {} } } } },
    });
    await jsonRequest(`${es}/_index_template/${indexPrefix}`, "PUT", {
      index_patterns: [`${indexPrefix}-*`],
      template: {
        settings: { number_of_shards: 1, number_of_replicas: 0, "index.lifecycle.name": indexPrefix },
        mappings: { dynamic: false, properties: {
          "@timestamp": { type: "date" }, timestamp: { type: "date" }, level: { type: "keyword" }, event: { type: "keyword" },
          request_id: { type: "keyword" }, method: { type: "keyword" }, path: { type: "keyword" }, status: { type: "integer" },
          duration_ms: { type: "double" }, remote_ip: { type: "keyword" }, user_agent: { type: "keyword", ignore_above: 2048 },
        } },
      },
    });
    if (kibana) {
      await jsonRequest(`${kibana}/api/data_views/data_view`, "POST", {
        data_view: { id: indexPrefix, name: "Claude Gateway 请求日志", title: `${indexPrefix}-*`, timeFieldName: "@timestamp", allowNoIndex: true },
        override: true,
      }, { "kbn-xsrf": "true" });
    }
    initialized = true;
  }

  async function checkpoint(id: string, offset: number) {
    const next = { ...checkpoints, [id]: offset };
    await mkdir(path.dirname(checkpointFile), { recursive: true, mode: 0o700 });
    const temporary = `${checkpointFile}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify({ version: 1, files: next }), { mode: 0o600 });
    await rename(temporary, checkpointFile);
    checkpoints = next;
  }

  async function processFile(filename: string) {
    const handle = await open(filename, "r").catch((error) => { if (error.code === "ENOENT") return null; throw error; });
    if (!handle) return 0;
    try {
      const stat = await handle.stat();
      const id = fileId(stat);
      const offset = Number(checkpoints[id] || 0);
      if (stat.size < offset) throw new Error("source_truncated_before_checkpoint");
      if (stat.size === offset) return 0;
      const buffer = Buffer.alloc(Math.min(maxReadBytes, stat.size - offset));
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, offset);
      const complete = buffer.subarray(0, bytesRead).lastIndexOf(10) + 1;
      if (!complete) {
        if (bytesRead >= maxReadBytes) throw new Error("log_line_exceeds_batch_limit");
        return 0; // An in-progress final line is retried without advancing.
      }
      const body = [], records = [];
      let lineStart = 0;
      for (let index = 0; index < complete; index += 1) {
        if (buffer[index] !== 10) continue;
        const line = buffer.subarray(lineStart, index);
        const at = offset + lineStart;
        lineStart = index + 1;
        if (!line.length) continue;
        let record: Record<string, unknown>;
        try { record = JSON.parse(line.toString("utf8")); } catch { throw new Error("invalid_log_json"); }
        const timestamp = new Date(record.timestamp as string);
        if (!Number.isFinite(timestamp.getTime())) throw new Error("invalid_log_timestamp");
        const document = Object.fromEntries(allowedFields.filter((key) => Object.hasOwn(record, key)).map((key) => [key, record[key]]));
        document["@timestamp"] = timestamp.toISOString();
        document.path = String(document.path || "/").split("?")[0]!.slice(0, 4096);
        const documentId = createHash("sha256").update(`${id}:${at}:`).update(line).digest("hex");
        body.push(JSON.stringify({ index: { _index: `${indexPrefix}-${timestamp.toISOString().slice(0, 10)}`, _id: documentId } }), JSON.stringify(document));
        records.push(documentId);
      }
      if (records.length) {
        const response = await fetchImpl(`${es}/_bulk`, {
          method: "POST", headers: { "content-type": "application/x-ndjson" },
          body: `${body.join("\n")}\n`, signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`elasticsearch_bulk_http_${response.status}`);
        const result = await response.json() as { items?: unknown; errors?: unknown };
        if (!Array.isArray(result.items) || result.items.length !== records.length) throw new Error("elasticsearch_bulk_invalid_ack");
        const failed = (result.items as Array<{ index?: { status: number; error?: unknown } }>).filter((item) => !item.index || item.index.status < 200 || item.index.status >= 300 || item.index.error);
        if (result.errors || failed.length) throw new Error(`elasticsearch_bulk_items_failed_${failed.length}`);
      }
      // Commit only after EVERY bulk item succeeded; replays use stable IDs.
      await checkpoint(id, offset + complete);
      indexed += records.length;
      return records.length;
    } finally { await handle.close(); }
  }

  return {
    async runOnce() {
      try {
        await initialize();
        const cluster = await jsonRequest(`${es}/_cluster/health`, "GET");
        if (cluster.status === "red") throw new Error("elasticsearch_cluster_red");
        if (!["green", "yellow"].includes(cluster.status as string)) throw new Error("elasticsearch_cluster_invalid_status");
        const directory = path.dirname(file), basename = path.basename(file);
        const names = await readdir(directory).catch((error) => { if (error.code === "ENOENT") return []; throw error; });
        const matches = names.filter((name) => name === basename || (name.startsWith(`${basename}.`) && /^\d+$/.test(name.slice(basename.length + 1))));
        // Oldest numbered rotation first, then active file.
        matches.sort((a, b) => Number(b.slice(basename.length + 1) || 0) - Number(a.slice(basename.length + 1) || 0));
        let count = 0;
        for (const name of matches) count += await processFile(path.join(directory, name));
        lastSuccessAt = new Date().toISOString();
        lastError = null;
        return count;
      } catch (error) {
        lastError = errorProperty(error, "code") || errorProperty(error, "message") || "indexing_failed";
        throw error;
      }
    },
    status() { return { ok: initialized && lastError === null && Boolean(lastSuccessAt) && Date.now() - Date.parse(lastSuccessAt!) < 60_000, indexed, last_success_at: lastSuccessAt, error: lastError }; },
  };
}

export async function runLogIndexer() {
  const indexer = createLogIndexer();
  let stopping = false;
  const server = createServer((req, res) => {
    if (req.method !== "GET" || req.url !== "/healthz") { res.writeHead(404); return res.end(); }
    const state = indexer.status();
    res.writeHead(state.ok ? 200 : 503, { "content-type": "application/json" });
    res.end(JSON.stringify(state));
  });
  server.listen(Number(process.env.PORT || 18100), "0.0.0.0");
  for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => { stopping = true; server.close(); });
  while (!stopping) {
    try { await indexer.runOnce(); }
    catch (error) { console.error(JSON.stringify({ level: "error", event: "log_indexer_failed", code: errorProperty(error, "code") || errorProperty(error, "message") })); }
    if (!stopping) await new Promise((resolve) => setTimeout(resolve, Number(process.env.POLL_INTERVAL_MS || 2000)));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await runLogIndexer();

export interface LogIndexerOptions {
  file?: string; checkpointFile?: string; elasticsearchUrl?: string; kibanaUrl?: string;
  indexPrefix?: string; retentionDays?: number; maxReadBytes?: number; fetchImpl?: typeof fetch;
}
