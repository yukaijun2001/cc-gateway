import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { transportAbortError, upstreamError, type UpstreamTimeouts } from './upstream-timeouts.js';

export type TransportHeaders = object;
export interface CurlFetchOptions {
  proxyUrl?: string | null; httpVersion?: unknown; compressed?: boolean; allowConnectionHeader?: boolean;
  method?: string; headers?: TransportHeaders; body?: RequestInit["body"] | Uint8Array; signal?: AbortSignal | null;
  timeouts?: UpstreamTimeouts;
}
export interface UtlsProfile extends Record<string, unknown> {
  cipher_suites?: unknown; extensions?: unknown; curves?: unknown; groups?: unknown; point_formats?: unknown;
  signature_algorithms?: unknown; alpn_protocols?: unknown; supported_versions?: unknown; key_share_groups?: unknown; psk_modes?: unknown;
}
export interface UtlsFetchOptions extends CurlFetchOptions {
  tlsProfile?: UtlsProfile | null; decodeResponse?: boolean; headerOrder?: unknown;
}
interface ParsedHead { status: number; headers: Headers; rest: Buffer }

/**
 * fetch()-compatible transport backed by the system curl binary.
 *
 * Anthropic answers `403 Request not allowed` to the TLS ClientHello emitted by
 * Node's TLS stack for OAuth traffic, while the curl handshake on the same host
 * is accepted. The gateway keeps its fetch contract and performs the outbound
 * call with curl, streaming the response back as a web Response.
 */
const CURL_BIN = process.env.CURL_BIN || "curl";
const SKIPPED_HEADERS = new Set(["content-length", "host", "connection", "transfer-encoding"]);
const PROXY_PROTOCOLS = new Set(["http:", "https:", "socks4:", "socks4a:", "socks5:", "socks5h:"]);

function curlConfigString(value: unknown) {
  const text = String(value);
  if (/[\r\n\0]/.test(text)) throw new Error("proxy_configuration_invalid");
  return `"${text.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

/**
 * Keep per-account proxy credentials out of curl's process arguments. curl's
 * config is mode 0600 in a mode 0700 temporary directory and is unlinked once
 * the subprocess exits. The caller only supplies a proxy for this request;
 * environment proxy settings remain curl's fallback for unbound accounts.
 */
async function privateCurlConfig(proxyUrl: string | undefined | null, headers: TransportHeaders | undefined, { allowConnectionHeader = false } = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "gateway-curl-proxy-"));
  const filename = path.join(directory, "curl.conf");
  try {
    const lines = [];
    if (proxyUrl) {
      let parsed;
      try { parsed = new URL(proxyUrl); } catch { throw new Error("proxy_configuration_invalid"); }
      if (!PROXY_PROTOCOLS.has(parsed.protocol) || !parsed.hostname || parsed.search || parsed.hash) throw new Error("proxy_configuration_invalid");
      let username = "", password = "";
      try { username = decodeURIComponent(parsed.username); password = decodeURIComponent(parsed.password); }
      catch { throw new Error("proxy_configuration_invalid"); }
      parsed.username = "";
      parsed.password = "";
      parsed.pathname = "/";
      lines.push(`proxy = ${curlConfigString(parsed.toString())}`, 'noproxy = ""');
      if (username || password) lines.push(`proxy-user = ${curlConfigString(`${username}:${password}`)}`);
    }
    for (const [name, rawValue] of Object.entries(headers || {})) {
      if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(name)) throw new Error("upstream_header_invalid");
      if (SKIPPED_HEADERS.has(name.toLowerCase()) && !(allowConnectionHeader && name.toLowerCase() === "connection")) continue;
      for (const value of Array.isArray(rawValue) ? rawValue : [rawValue]) {
        if (value === undefined || value === null) continue;
        if (/[\r\n\0]/.test(String(value))) throw new Error("upstream_header_invalid");
        lines.push(`header = ${curlConfigString(`${name}: ${value}`)}`);
      }
    }
    await writeFile(filename, `${lines.join("\n")}\n`, { mode: 0o600, flag: "wx" });
    return { filename, cleanup: () => rm(directory, { recursive: true, force: true }) };
  } catch (cause) {
    await rm(directory, { recursive: true, force: true }).catch(() => undefined);
    throw cause;
  }
}

function parseHead(buffer: Buffer): ParsedHead | null {
  let offset = 0;
  for (;;) {
    const separator = buffer.indexOf("\r\n\r\n", offset);
    if (separator < 0) return null;
    const lines = buffer.subarray(offset, separator).toString("latin1").split("\r\n");
    const statusIndex = lines.findIndex((line) => /^HTTP\/\d(?:\.\d)?\s+\d{3}/.test(line));
    if (statusIndex < 0) return null;
    const statusLine = lines[statusIndex]!;
    const status = Number(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/.exec(statusLine)![1]);
    const headers = new Headers();
    for (let index = statusIndex + 1; index < lines.length; index += 1) {
      const line = lines[index];
      if (!line) continue;
      const colon = line.indexOf(":");
      if (colon <= 0) continue;
      try { headers.append(line.slice(0, colon).trim(), line.slice(colon + 1).trim()); } catch { /* ignore malformed header */ }
    }
    const restStart = separator + 4;
    // curl prints the proxy CONNECT response before the real one when
    // HTTPS_PROXY is in play; interim 1xx blocks are equally not the answer.
    if (/connection established/i.test(statusLine) || (status >= 100 && status < 200)) {
      offset = restStart;
      continue;
    }
    return { status, headers, rest: buffer.subarray(restStart) };
  }
}

export async function curlFetch(url: string | URL, options: CurlFetchOptions = {}): Promise<Response> {
  const { proxyUrl, httpVersion, timeouts, compressed = false, allowConnectionHeader = false, ...requestOptions } = options;
  const method = String(requestOptions.method || "GET").toUpperCase();
  const timeoutMs = timeouts?.totalMs ?? (Number(process.env.CLAUDE_UPSTREAM_TIMEOUT_MS) || 120000);
  const proxyConfig = await privateCurlConfig(proxyUrl, requestOptions.headers, { allowConnectionHeader });
  const args = [
    "-sS",
    "-N",
    "-i",
    ...(String(httpVersion || "2").toLowerCase() === "1.1" ? ["--http1.1"] : ["--http2"]),
    ...(compressed ? ["--compressed"] : []),
    "-X", method,
    "--max-time", String(Math.max(1, Math.ceil(timeoutMs / 1000))),
    ...(timeouts ? ['--connect-timeout', String(timeouts.connectMs / 1000)] : []),
    "--config", proxyConfig.filename,
  ];
  if (requestOptions.body !== undefined && requestOptions.body !== null) args.push("--data-binary", "@-");
  args.push(String(url));

  let child;
  try { child = spawn(CURL_BIN, args, { stdio: ["pipe", "pipe", "pipe"] }); }
  catch (cause) { await proxyConfig.cleanup(); throw cause; }
  let stderr = "";
  child.stderr.on("data", (chunk) => { if (stderr.length < 4000) stderr += chunk.toString(); });
  child.stdin.on("error", () => { /* curl may exit before consuming a body */ });
  child.stdin.end((requestOptions.body ?? undefined) as string | Uint8Array | undefined);

  let status = 0;
  let responseHeaders = new Headers();
  let settled = false;
  let resolveHead!: () => void;
  let rejectHead!: (reason: unknown) => void;
  const headReady = new Promise<void>((resolve, reject) => { resolveHead = resolve; rejectHead = reject; });
  const settle = (error: unknown, head?: ParsedHead) => {
    if (settled) return;
    settled = true;
    if (error) rejectHead(error);
    else { status = head!.status; responseHeaders = head!.headers; resolveHead(); }
  };

  const onAbort = () => { child.kill("SIGKILL"); settle(transportAbortError(requestOptions.signal)); };
  requestOptions.signal?.addEventListener?.("abort", onAbort, { once: true });
  if (requestOptions.signal?.aborted) onAbort();
  let configCleanup: Promise<void> | undefined;
  const cleanupConfig = () => {
    if (!configCleanup) {
      requestOptions.signal?.removeEventListener?.("abort", onAbort);
      configCleanup = proxyConfig?.cleanup() || Promise.resolve();
    }
    return configCleanup;
  };

  let streamFinished = false;
  const body = new ReadableStream({
    start(controller) {
      let buffered = Buffer.alloc(0);
      let head: ParsedHead | null = null;
      child.stdout.on("data", (chunk) => {
        if (streamFinished) return;
        if (head) { controller.enqueue(chunk); return; }
        buffered = Buffer.concat([buffered, chunk]);
        const parsed = parseHead(buffered);
        if (!parsed) return;
        head = parsed;
        settle(null, parsed);
        if (parsed.rest.length) controller.enqueue(parsed.rest);
      });
      const fail = (error: unknown) => {
        streamFinished = true;
        void cleanupConfig();
        settle(error);
        try { controller.error(error); } catch { /* already cancelled */ }
      };
      child.stdout.on("error", fail);
      child.on("error", fail);
      // stdout EOF precedes process exit. curl can emit headers and partial
      // content before reporting a transfer failure; only exit 0 is success.
      child.on("close", async (code, terminationSignal) => {
        await cleanupConfig();
        if (streamFinished) return;
        if (code !== 0 || !head) {
          fail(requestOptions.signal?.aborted ? transportAbortError(requestOptions.signal)
            : timeouts && code === 28 ? upstreamError(head ? 'upstream_total_timeout' : 'upstream_connect_timeout')
            : new Error(stderr.trim() || `curl transfer failed (${terminationSignal || (code ?? "no_headers")})`));
          return;
        }
        streamFinished = true;
        try { controller.close(); } catch { /* already cancelled */ }
      });
    },
    cancel() { streamFinished = true; child.kill("SIGKILL"); return cleanupConfig(); },
  });

  try { await headReady; }
  catch (cause) { await cleanupConfig(); throw cause; }
  return new Response(method === "HEAD" || [204, 205, 304].includes(status) ? null : body, { status, headers: responseHeaders });
}

export function createCurlFetch() {
  return (url: string | URL, options?: CurlFetchOptions) => curlFetch(url, options);
}

const DEFAULT_UTLS_BINARY = "/usr/local/bin/gateway-utls";

async function privateUtlsConfig(value: unknown) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "gateway-utls-request-"));
  const filename = path.join(directory, "request.json");
  try {
    await writeFile(filename, JSON.stringify(value), { mode: 0o600, flag: "wx" });
    return { filename, cleanup: () => rm(directory, { recursive: true, force: true }) };
  } catch (cause) {
    await rm(directory, { recursive: true, force: true }).catch(() => undefined);
    throw cause;
  }
}

/** fetch-compatible uTLS transport. TLS profile, proxy URL and auth headers
 * are written to a private temporary file, never placed in process arguments
 * or environment. The helper's stdout is HTTP status/headers/body, streamed
 * back as a web Response for the gateway's existing JSON/SSE handling.
 */
export async function utlsFetch(url: string | URL, options: UtlsFetchOptions = {}): Promise<Response> {
  const { proxyUrl, tlsProfile, signal, timeouts, decodeResponse = false, headerOrder = [], ...requestOptions } = options;
  if (!tlsProfile || typeof tlsProfile !== "object") throw new Error("tls_profile_not_configured");
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(requestOptions.headers || {})) {
    if (value === undefined || value === null) continue;
    headers[name] = Array.isArray(value) ? value.map(String).join(", ") : String(value);
  }
  const timeoutMs = timeouts?.totalMs ?? (Number(process.env.CLAUDE_UPSTREAM_TIMEOUT_MS) || 120000);
  const config = await privateUtlsConfig({
    url: String(url),
    method: String(requestOptions.method || "GET").toUpperCase(),
    headers,
    proxy_url: proxyUrl || "",
    timeout_ms: timeoutMs,
    ...(timeouts ? { connect_timeout_ms: timeouts.connectMs, header_timeout_ms: timeouts.headerMs, idle_timeout_ms: timeouts.idleMs } : {}),
    decode_response: Boolean(decodeResponse),
    header_order: Array.isArray(headerOrder) ? headerOrder.map(String) : [],
    ca_pem_file: process.env.UTLS_CA_PEM_FILE || "",
    tls: {
      cipher_suites: tlsProfile.cipher_suites || [],
      extensions: tlsProfile.extensions || [],
      groups: tlsProfile.curves || tlsProfile.groups || [],
      point_formats: tlsProfile.point_formats || [],
      signature_algorithms: tlsProfile.signature_algorithms || [],
      alpn_protocols: tlsProfile.alpn_protocols || ["http/1.1"],
      supported_versions: tlsProfile.supported_versions || [],
      key_share_groups: tlsProfile.key_share_groups || [],
      psk_modes: tlsProfile.psk_modes || [],
    },
  });
  const binary = process.env.UTLS_TRANSPORT_BIN || DEFAULT_UTLS_BINARY;
  let child;
  try { child = spawn(binary, ["--config", config.filename], { stdio: ["pipe", "pipe", "pipe"] }); }
  catch (cause) { await config.cleanup(); throw cause; }
  let stderr = "";
  child.stderr.on("data", chunk => { if (stderr.length < 2000) stderr += chunk.toString(); });
  child.stdin.on("error", () => {});
  child.stdin.end((requestOptions.body ?? undefined) as string | Uint8Array | undefined);

  let status = 0;
  let responseHeaders = new Headers();
  let settled = false;
  let resolveHead!: () => void;
  let rejectHead!: (reason: unknown) => void;
  const headReady = new Promise<void>((resolve, reject) => { resolveHead = resolve; rejectHead = reject; });
  const settle = (cause: unknown, head?: ParsedHead) => {
    if (settled) return;
    settled = true;
    if (cause) rejectHead(cause);
    else { status = head!.status; responseHeaders = head!.headers; resolveHead(); }
  };
  let cleanupPromise: Promise<void> | undefined;
  const cleanup = () => {
    if (!cleanupPromise) {
      signal?.removeEventListener?.("abort", abort);
      cleanupPromise = config.cleanup();
    }
    return cleanupPromise;
  };
  const abort = () => { child.kill("SIGKILL"); settle(transportAbortError(signal)); };
  signal?.addEventListener?.("abort", abort, { once: true });
  if (signal?.aborted) abort();

  let streamFinished = false;
  const body = new ReadableStream({
    start(controller) {
      let pending = Buffer.alloc(0);
      let parsedHead = false;
      child.stdout.on("data", chunk => {
        if (streamFinished) return;
        if (parsedHead) { controller.enqueue(chunk); return; }
        pending = Buffer.concat([pending, chunk]);
        const head = parseHead(pending);
        if (!head) return;
        parsedHead = true;
        settle(null, head);
        if (head.rest.length) controller.enqueue(head.rest);
      });
      const fail = (error: unknown) => {
        streamFinished = true;
        void cleanup();
        settle(error);
        try { controller.error(error); } catch { /* already cancelled */ }
      };
      child.stdout.on("error", fail);
      child.on("error", fail);
      // The helper may discover truncated Content-Length/chunked data after
      // it already emitted headers. Do not turn its stdout EOF into success.
      child.on("close", async (code, terminationSignal) => {
        await cleanup();
        if (streamFinished) return;
        if (code !== 0 || !parsedHead) {
          const message = stderr.trim();
          fail(signal?.aborted ? transportAbortError(signal)
            : /^upstream_(?:connect|header|idle|total)_timeout$/.test(message) ? upstreamError(message)
            : new Error(message || `utls_transport_exit_${terminationSignal || (code ?? 1)}`));
          return;
        }
        streamFinished = true;
        try { controller.close(); } catch { /* already cancelled */ }
      });
    },
    cancel() { streamFinished = true; child.kill("SIGKILL"); return cleanup(); },
  });
  try { await headReady; }
  catch (cause) { await cleanup(); throw cause; }
  return new Response(String(requestOptions.method || "GET").toUpperCase() === "HEAD" || [204, 205, 304].includes(status) ? null : body, { status, headers: responseHeaders });
}

export function createUtlsFetch() {
  return (url: string | URL, options?: UtlsFetchOptions) => utlsFetch(url, options);
}
