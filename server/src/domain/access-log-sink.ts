import { appendFile, mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

const FIELDS = ["timestamp", "level", "event", "request_id", "method", "path", "status", "duration_ms", "remote_ip", "user_agent"];
export interface AccessLogSinkOptions {
  file?: string; maxBytes?: number; backups?: number; queueBytes?: number;
  onError?: (error: unknown) => unknown;
}
const codeOf = (error: unknown) => (error as { code?: unknown }).code;

/** A bounded, single-writer JSONL sink. No headers, body or query parameters
 * are accepted here. stdout remains the fallback if file I/O is unavailable. */
export function createAccessLogSink({
  file = process.env.HTTP_ACCESS_LOG_FILE || "",
  maxBytes = Number(process.env.HTTP_ACCESS_LOG_MAX_BYTES) || 10 * 1024 * 1024,
  backups = Number(process.env.HTTP_ACCESS_LOG_BACKUPS) || 5,
  queueBytes = 1024 * 1024,
  onError = (error) => process.stderr.write(`${JSON.stringify({ level: "error", event: "access_log_file_error", code: codeOf(error) || "write_failed" })}\n`),
}: AccessLogSinkOptions = {}) {
  const target = file ? path.resolve(file) : null;
  const queue: string[] = [];
  let pendingBytes = 0, size: number | null = null, draining: Promise<void> | null = null, dropped = 0;
  const keep = Math.max(1, Math.min(100, Math.trunc(backups)));

  async function rotate() {
    await rm(`${target}.${keep}`, { force: true });
    for (let index = keep - 1; index >= 1; index -= 1) {
      await rename(`${target}.${index}`, `${target}.${index + 1}`).catch((error) => { if (error.code !== "ENOENT") throw error; });
    }
    await rename(target!, `${target}.1`).catch((error) => { if (error.code !== "ENOENT") throw error; });
    size = 0;
  }

  async function drain() {
    try {
      if (size === null) {
        await mkdir(path.dirname(target!), { recursive: true, mode: 0o750 });
        size = await stat(target!).then((value) => value.size).catch((error) => { if (error.code === "ENOENT") return 0; throw error; });
      }
      while (queue.length) {
        const line = queue[0]!;
        const bytes = Buffer.byteLength(line);
        if (size > 0 && size + bytes > maxBytes) await rotate();
        await appendFile(target!, line, { mode: 0o640 });
        size += bytes;
        queue.shift();
        pendingBytes -= bytes;
      }
    } catch (error) {
      dropped += queue.length;
      queue.length = 0;
      pendingBytes = 0;
      size = null;
      onError(error);
    } finally {
      draining = null;
    }
  }

  return {
    write(record: Record<string, unknown>) {
      if (!target) return false;
      const safe = Object.fromEntries(FIELDS.filter((key) => Object.hasOwn(record, key)).map((key) => [key, record[key]]));
      safe.path = String(safe.path || "/").split("?")[0]!.slice(0, 4096);
      if (safe.user_agent) safe.user_agent = String(safe.user_agent).slice(0, 2048);
      const line = `${JSON.stringify(safe)}\n`;
      const bytes = Buffer.byteLength(line);
      if (pendingBytes + bytes > queueBytes) {
        dropped += 1;
        if (dropped === 1 || dropped % 1000 === 0) onError({ code: "queue_full" });
        return false;
      }
      queue.push(line);
      pendingBytes += bytes;
      if (!draining) draining = drain();
      return true;
    },
    async flush() { while (draining) await draining; },
    stats() { return { queued: queue.length, pendingBytes, dropped }; },
  };
}
