#!/usr/bin/env node
/**
 * Narrow Docker control plane for isolated per-Claude-account inference
 * workers. This process is the only service besides the read-only metrics
 * adapter that mounts docker.sock. It does not expose Docker API paths.
 *
 * Every managed container has a fixed image, entrypoint, resource envelope,
 * no host mounts, no extra capabilities and a hash-only account identity.
 * OAuth/proxy credentials are forwarded only in a single inference request;
 * they are never placed in container configuration, labels or logs.
 */
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { errorProperty } from "./runtime-contracts.js";
import { inferenceAbort, inferenceFailure, upstreamTimeouts } from '../domain/upstream-timeouts.js';
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { decodeRuntimeTlsProfile, decodeRuntimeTimeouts, waitWritable } from "./account-runtime-protocol.js";
import { accountUpstreamHeaders } from "../domain/upstream-headers.js";
import { RUNTIME_BODY_LIMIT_BYTES } from "../domain/request-body-limit.js";

const host = process.env.ACCOUNT_RUNTIME_CONTROLLER_HOST || "0.0.0.0";
const port = Number(process.env.ACCOUNT_RUNTIME_CONTROLLER_PORT || 2376);
const socketPath = process.env.DOCKER_SOCKET_PATH || "/var/run/docker.sock";
const network = process.env.ACCOUNT_RUNTIME_NETWORK || "claude-gateway-account-runtime";
const image = process.env.ACCOUNT_RUNTIME_IMAGE || "claude-gateway:local";
const namespace = String(process.env.ACCOUNT_RUNTIME_NAMESPACE || "claude-gateway");
if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(namespace)) throw new Error("account_runtime_namespace_invalid");
const anthropicEndpoint = process.env.ANTHROPIC_MESSAGES_URL || "https://api.anthropic.com/v1/messages";
const transport = String(process.env.CLAUDE_UPSTREAM_TRANSPORT || "curl").toLowerCase();
if (!["curl", "utls", "fetch"].includes(transport)) throw new Error("account_runtime_transport_invalid");
const sharedKey = (process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN || await readFile(process.env.ACCOUNT_RUNTIME_CONTROL_TOKEN_FILE || "/run/secrets/account_runtime_control_token", "utf8")).trim();
if (sharedKey.length < 32) throw new Error("account_runtime_control_token must contain at least 32 characters");

const json = (res: ServerResponse, status: number, value: unknown) => {
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-length": Buffer.byteLength(body) });
  res.end(body);
};
const accountHash = (accountId: unknown) => {
  if (typeof accountId !== "string" || !/^[A-Za-z0-9._:-]{1,160}$/.test(accountId)) return null;
  return createHash("sha256").update(accountId).digest("hex");
};
const containerName = (hash: string) => `${namespace}-account-${hash}`;
const ownLabels = (hash: string) => ({ "claude-gateway.managed": "true", "claude-gateway.namespace": namespace, "claude-gateway.account": hash, "claude-gateway.component": "account-inference-runtime" });

function authorized(req: IncomingMessage) {
  const header = String(req.headers["x-account-runtime-control-token"] || req.headers.authorization || "");
  const match = /^Bearer ([A-Za-z0-9_-]{32,})$/.exec(header);
  const candidate = match ? match[1]! : header;
  if (!/^[A-Za-z0-9_-]{32,}$/.test(candidate)) return false;
  const supplied = Buffer.from(candidate); const expected = Buffer.from(sharedKey);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function workerToken(hash: string) {
  return createHmac("sha256", sharedKey).update(`claude-account-worker:${namespace}:${hash}`).digest("base64url");
}

function dockerRequest(pathname: string, { method = "GET", body, timeoutMs = 10000 }: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<DockerReply> {
  return new Promise((resolve, reject) => {
    const request = http.request({ socketPath, path: pathname, method, headers: body === undefined ? {} : { "content-type": "application/json", "content-length": Buffer.byteLength(JSON.stringify(body)) }, timeout: timeoutMs }, (upstream) => {
      const chunks: Buffer[] = [];
      upstream.on("data", chunk => chunks.push(chunk));
      upstream.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let value: unknown;
        try { value = text ? JSON.parse(text) : null; } catch { value = text; }
        resolve({ status: upstream.statusCode || 502, headers: upstream.headers, value, text: Buffer.concat(chunks) });
      });
    });
    request.on("timeout", () => request.destroy(new Error("docker_api_timeout")));
    request.on("error", reject);
    if (body !== undefined) request.write(JSON.stringify(body));
    request.end();
  });
}

async function findContainer(hash: string) {
  const filters = encodeURIComponent(JSON.stringify({ label: [`claude-gateway.managed=true`, `claude-gateway.namespace=${namespace}`, `claude-gateway.account=${hash}`, "claude-gateway.component=account-inference-runtime"] }));
  const result = await dockerRequest(`/containers/json?all=1&filters=${filters}`);
  if (result.status !== 200 || !Array.isArray(result.value)) throw Object.assign(new Error("docker_runtime_unavailable"), { status: 503 });
  const item = (result.value as DockerContainerListItem[]).find(row => Object.entries(ownLabels(hash)).every(([key, value]) => row.Labels?.[key] === value));
  return item || null;
}

async function inspect(id: string) {
  const result = await dockerRequest(`/containers/${encodeURIComponent(id)}/json`);
  return result.status === 200 ? result.value as DockerContainer | null : null;
}

async function ensureContainer(hash: string) {
  let row = await findContainer(hash);
  let created = false;
  if (!row) {
    const config = {
      Image: image,
      Cmd: ["node", "/app/server/dist/runtime/account-runtime-worker.js"],
      Env: [`NODE_ENV=production`, `ACCOUNT_ID_HASH=${hash}`, `ACCOUNT_RUNTIME_WORKER_TOKEN=${workerToken(hash)}`, `CLAUDE_UPSTREAM_TRANSPORT=${transport}`, "ACCOUNT_RUNTIME_WORKER_PORT=39092",
        `CLAUDE_UPSTREAM_TIMEOUT_MS=${upstreamTimeouts().totalMs}`, `CLAUDE_UPSTREAM_CONNECT_TIMEOUT_MS=${upstreamTimeouts().connectMs}`,
        `CLAUDE_UPSTREAM_HEADER_TIMEOUT_MS=${upstreamTimeouts().headerMs}`, `CLAUDE_UPSTREAM_IDLE_TIMEOUT_MS=${upstreamTimeouts().idleMs}`],
      Labels: ownLabels(hash),
      ExposedPorts: { "39092/tcp": {} },
      Tty: true,
      Healthcheck: { Test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:39092/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"], Interval: 5000000000, Timeout: 2000000000, StartPeriod: 3000000000, Retries: 3 },
      HostConfig: {
        NetworkMode: network,
        // Forward startup-time signals and reap transport subprocesses rather
        // than making Node the namespace's special signal-ignoring PID 1.
        Init: true,
        AutoRemove: false,
        RestartPolicy: { Name: "unless-stopped" },
        ReadonlyRootfs: true,
        CapDrop: ["ALL"],
        SecurityOpt: ["no-new-privileges:true"],
        PidsLimit: 128,
        Memory: 536870912,
        NanoCpus: 1000000000,
        Tmpfs: { "/tmp": "rw,noexec,nosuid,size=64m" },
        LogConfig: { Type: "json-file", Config: { "max-size": "10m", "max-file": "3" } },
      },
    };
    const made = await dockerRequest(`/containers/create?name=${encodeURIComponent(containerName(hash))}`, { method: "POST", body: config });
    if (made.status === 404) throw Object.assign(new Error("account_runtime_image_missing"), { status: 503 });
    if (![201, 409].includes(made.status)) throw Object.assign(new Error("account_runtime_create_failed"), { status: 503 });
    row = await findContainer(hash);
    if (!row) throw Object.assign(new Error("account_runtime_create_failed"), { status: 503 });
    created = made.status === 201;
  }
  if (row.State !== "running") {
    const started = await dockerRequest(`/containers/${encodeURIComponent(row.Id)}/start`, { method: "POST" });
    if (![204, 304].includes(started.status)) throw Object.assign(new Error("account_runtime_start_failed"), { status: 503 });
  }
  const current = await inspect(row.Id);
  return { container: current, created };
}

async function waitWorker(hash: string, container: DockerContainer | null) {
  const ip = Object.values(container?.NetworkSettings?.Networks || {}).map(value => value.IPAddress).find(Boolean);
  if (!ip) throw Object.assign(new Error("account_runtime_network_unavailable"), { status: 503 });
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://${ip}:39092/healthz`, { signal: AbortSignal.timeout(500) });
      const body = await response.json() as { account_id_hash?: unknown };
      if (response.ok && body.account_id_hash === hash) return ip;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw Object.assign(new Error("account_runtime_worker_unhealthy"), { status: 503 });
}

async function act(hash: string, action: string) {
  const row = await findContainer(hash);
  if (!row) {
    if (action === "start" || action === "restart") return ensureContainer(hash);
    return null;
  }
  if (action === "start") return ensureContainer(hash);
  if (action === "restart") {
    // Docker may spend the complete 10s grace period stopping PID 1 before
    // restarting it. The HTTP deadline must also allow Engine processing.
    const result = await dockerRequest(`/containers/${encodeURIComponent(row.Id)}/restart?t=10`, { method: "POST", timeoutMs: 20000 });
    if (result.status !== 204) throw Object.assign(new Error("account_runtime_restart_failed"), { status: 503 });
  } else if (action === "stop") {
    const result = await dockerRequest(`/containers/${encodeURIComponent(row.Id)}/stop?t=10`, { method: "POST", timeoutMs: 20000 });
    if (![204, 304].includes(result.status)) throw Object.assign(new Error("account_runtime_stop_failed"), { status: 503 });
  } else if (action === "remove") {
    const inspected = await inspect(row.Id);
    if (!inspected || !Object.entries(ownLabels(hash)).every(([key, value]) => inspected.Config?.Labels?.[key] === value)) throw Object.assign(new Error("account_runtime_not_owned"), { status: 404 });
    const result = await dockerRequest(`/containers/${encodeURIComponent(row.Id)}?force=true&v=false`, { method: "DELETE" });
    if (result.status !== 204) throw Object.assign(new Error("account_runtime_remove_failed"), { status: 503 });
    return null;
  }
  const after = await findContainer(hash);
  return after ? await inspect(after.Id) : null;
}

function runtimeView(hash: string, container: ContainerResult, created = false) {
  const actual = (container && "container" in container ? container.container : null) || container as DockerContainer | null;
  const state = actual?.State || {};
  return { ok: true, available: true, namespace, account_id_hash: hash, container_id: String(actual?.Id || "").slice(0, 12) || null, container_name: actual?.Name?.replace(/^\//, "") || containerName(hash), state: state.Status || "missing", running: state.Running === true, ready: state.Running === true && state.Health?.Status === "healthy", health: state.Health?.Status || null, restart_count: Number.isInteger(actual?.RestartCount) ? actual!.RestartCount : null, created: Boolean(created || (container && "created" in container && container.created)), started_at: state.StartedAt || null, finished_at: state.FinishedAt || null, exit_code: Number.isInteger(state.ExitCode) ? state.ExitCode : null, worker_pid: state.Pid || null, inference: "gateway-mediated" };
}

async function runtimeLogs(hash: string, tail: unknown = 500) {
  const row = await findContainer(hash);
  if (!row) return { available: false, entries: [], next_cursor: null };
  const amount = Math.max(1, Math.min(2000, Number(tail) || 500));
  const result = await dockerRequest(`/containers/${encodeURIComponent(row.Id)}/logs?stdout=1&stderr=1&timestamps=1&tail=${amount}`);
  if (result.status !== 200) throw Object.assign(new Error("account_runtime_logs_unavailable"), { status: 503 });
  const lines = result.text.toString("utf8").split(/\r?\n/).filter(Boolean);
  return { available: true, entries: lines.map((line, index) => ({ id: `${index}`, message: line.slice(0, 4000), level: "info", timestamp: line.slice(0, 30) })), next_cursor: null };
}

async function proxyInference(hash: string, req: IncomingMessage, res: ServerResponse) {
  const policy = decodeRuntimeTimeouts(req.headers['x-runtime-timeouts'], upstreamTimeouts());
  const tlsProfileHeader = req.headers["x-runtime-tls-profile"];
  try { decodeRuntimeTlsProfile(tlsProfileHeader); }
  catch { throw Object.assign(new Error("runtime_tls_profile_invalid"), { status: 400 }); }
  const found = await ensureContainer(hash);
  const ip = await waitWorker(hash, found.container);
  const chunks: Buffer[] = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > RUNTIME_BODY_LIMIT_BYTES) throw Object.assign(new Error("request_body_too_large"), { status: 413 }); chunks.push(chunk); }
  const headers = accountUpstreamHeaders(req.headers);
  if (!/^Bearer\s+[^\s]{10,}$/.test(String(headers.authorization || ""))) throw Object.assign(new Error("upstream_authorization_required"), { status: 400 });
  const proxyUrl = String(req.headers["x-runtime-proxy"] || "");
  if (proxyUrl) {
    let parsed; try { parsed = new URL(proxyUrl); } catch { throw Object.assign(new Error("proxy_configuration_invalid"), { status: 400 }); }
    if (!["http:", "https:", "socks4:", "socks4a:", "socks5:", "socks5h:"].includes(parsed.protocol) || !parsed.hostname || parsed.search || parsed.hash) throw Object.assign(new Error("proxy_configuration_invalid"), { status: 400 });
    headers["x-runtime-proxy"] = proxyUrl;
  }
  const incomingEndpoint = String(req.headers["x-anthropic-endpoint"] || anthropicEndpoint);
  let targetUrl, configuredUrl;
  try { targetUrl = new URL(incomingEndpoint); configuredUrl = new URL(anthropicEndpoint); } catch { throw Object.assign(new Error("anthropic_endpoint_invalid"), { status: 400 }); }
  if (targetUrl.origin !== configuredUrl.origin || targetUrl.username || targetUrl.password || targetUrl.search || targetUrl.hash || ![configuredUrl.pathname, configuredUrl.pathname.replace(/\/messages\/?$/, "/messages/count_tokens")].includes(targetUrl.pathname)) throw Object.assign(new Error("anthropic_endpoint_invalid"), { status: 400 });
  const configuredEndpoint = targetUrl.toString();
  const workerHeaders = {
    ...headers,
    "x-account-runtime-token": workerToken(hash),
    "x-anthropic-endpoint": configuredEndpoint,
    'x-runtime-timeouts': JSON.stringify(policy),
    ...(proxyUrl ? { "x-runtime-proxy": proxyUrl } : {}),
    ...(tlsProfileHeader ? { "x-runtime-tls-profile": tlsProfileHeader } : {}),
  };
  const abort = inferenceAbort(req, res, policy.totalMs > 0 ? Math.min(2_147_483_647, policy.totalMs + 5000) : 0);
  try {
    const upstream = await fetch(`http://${ip}:39092/v1/messages`, { method: "POST", headers: workerHeaders as Record<string, string>, body: Buffer.concat(chunks), signal: abort.signal, redirect: "manual" });
    res.writeHead(upstream.status, Object.fromEntries(["content-type", "cache-control", "retry-after", "request-id", "anthropic-ratelimit-requests-limit", "anthropic-ratelimit-requests-remaining", "anthropic-ratelimit-requests-reset", "anthropic-ratelimit-tokens-limit", "anthropic-ratelimit-tokens-remaining", "anthropic-ratelimit-tokens-reset"].filter(name => upstream.headers.has(name)).map(name => [name, upstream.headers.get(name)!])));
    if (!upstream.body) return res.end();
    for await (const chunk of upstream.body) {
      abort.signal.throwIfAborted();
      if (!res.write(chunk)) await waitWritable(res, abort.signal);
    }
    res.end();
  } catch (cause) {
    throw inferenceFailure(cause, abort.signal);
  } finally { abort.cleanup(); }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://account-runtime-controller");
  if (req.method === "GET" && url.pathname === "/healthz") return json(res, 200, { ok: true, service: "account-runtime-controller" });
  if (!authorized(req)) return json(res, 401, { error: "unauthorized" });
  const match = /^\/v1\/accounts\/([a-f0-9]{64})(?:\/(start|restart|stop|remove|logs|messages))?$/.exec(url.pathname);
  if (!match) return json(res, 404, { error: "not_found" });
  const hash = match[1]!;
  const action = match[2] || "status";
  try {
    if (action === "messages" && req.method === "POST") return await proxyInference(hash, req, res);
    if (action === "logs" && ["GET", "HEAD"].includes(req.method || "")) return json(res, 200, await runtimeLogs(hash, url.searchParams.get("tail")));
    if (action === "status" && ["GET", "HEAD"].includes(req.method || "")) {
      const row = await findContainer(hash);
      return json(res, 200, runtimeView(hash, row ? await inspect(row.Id) : null));
    }
    if (["start", "restart", "stop", "remove"].includes(action) && req.method === "POST") {
      const result = await act(hash, action);
      return json(res, 200, runtimeView(hash, result, Boolean(result && "Created" in result && result.Created === "created")));
    }
    return json(res, 405, { error: "method_not_allowed" });
  } catch (cause) {
    if (res.headersSent || res.destroyed) return res.destroy();
    const rawStatus = errorProperty(cause, "status");
    const status = typeof rawStatus === "number" && [400, 413, 503, 504].includes(rawStatus) ? rawStatus : 503;
    const message = errorProperty(cause, "message") || "account_runtime_unavailable";
    return json(res, status, { error: message, ...(status === 504 ? { message } : {}) });
  }
});
server.listen(port, host, () => console.log(`Account runtime controller listening on ${host}:${port}`));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));

interface DockerReply { status: number; headers: http.IncomingHttpHeaders; value: unknown; text: Buffer }
interface DockerContainerListItem { Id: string; State?: string; Labels?: Record<string, unknown> }
interface DockerContainer {
  Id?: string; Name?: string; RestartCount?: unknown; Created?: unknown;
  Config?: { Labels?: Record<string, unknown> };
  NetworkSettings?: { Networks?: Record<string, { IPAddress?: string }> };
  State?: { Status?: string; Running?: boolean; Health?: { Status?: string }; StartedAt?: unknown; FinishedAt?: unknown; ExitCode?: unknown; Pid?: unknown };
}
type ContainerResult = DockerContainer | { container: DockerContainer | null; created: boolean } | null;
