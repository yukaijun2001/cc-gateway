#!/usr/bin/env node
/** Per-account, credential-stateless Claude transport worker. */
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import type { RuntimeTransportModule } from "./runtime-contracts.js";
import { errorProperty } from "./runtime-contracts.js";
import { runtimeBackendModule } from "./account-runtime-backend.js";
const { createCurlFetch, createUtlsFetch } = await import(runtimeBackendModule("curl-fetch.mjs")) as RuntimeTransportModule;
import { decodeRuntimeTlsProfile, decodeRuntimeTimeouts } from "./account-runtime-protocol.js";
import { accountUpstreamHeaders } from "../domain/upstream-headers.js";
import { RUNTIME_BODY_LIMIT_BYTES } from "../domain/request-body-limit.js";
import { waitWritable } from "./account-runtime-protocol.js";
import { fetchWithTimeouts, inferenceAbort, inferenceFailure, upstreamTimeouts } from '../domain/upstream-timeouts.js';
import type { GatewayFetch } from '../domain/claude-gateway-contracts.js';

const host = process.env.ACCOUNT_RUNTIME_WORKER_HOST || "0.0.0.0";
const port = Number(process.env.ACCOUNT_RUNTIME_WORKER_PORT || 39092);
const accountHash = String(process.env.ACCOUNT_ID_HASH || "");
const controllerToken = String(process.env.ACCOUNT_RUNTIME_WORKER_TOKEN || "");
if (!/^[a-f0-9]{64}$/.test(accountHash)) throw new Error("ACCOUNT_ID_HASH must be a SHA-256 digest");
if (controllerToken.length < 32) throw new Error("ACCOUNT_RUNTIME_WORKER_TOKEN is required");
const fetchUpstream = createCurlFetch();
const fetchFingerprintUpstream = createUtlsFetch();
const transport = String(process.env.CLAUDE_UPSTREAM_TRANSPORT || "curl").toLowerCase();
if (!["curl", "utls", "fetch"].includes(transport)) throw new Error("account_runtime_transport_invalid");

function sendJson(res: ServerResponse, status: number, value: unknown) {
  const body = JSON.stringify(value);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

function matchesToken(req: IncomingMessage) {
  const expected = Buffer.from(controllerToken);
  const supplied = Buffer.from(String(req.headers["x-account-runtime-token"] || ""));
  return expected.length === supplied.length && expected.length >= 32 && timingSafeEqual(expected, supplied);
}
import { timingSafeEqual } from "node:crypto";

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://runtime-worker");
  if (req.method === "GET" && url.pathname === "/healthz") return sendJson(res, 200, { ok: true, account_id_hash: accountHash });
  if (!matchesToken(req)) return sendJson(res, 401, { error: "unauthorized" });
  if (req.method !== "POST" || url.pathname !== "/v1/messages") return sendJson(res, 404, { error: "not_found" });
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for await (const chunk of req) {
      length += chunk.length;
      if (length > RUNTIME_BODY_LIMIT_BYTES) return sendJson(res, 413, { error: "request_body_too_large" });
      chunks.push(chunk);
    }
  } catch { return sendJson(res, 400, { error: "request_body_invalid" }); }
  const headers = accountUpstreamHeaders(req.headers);
  if (!/^Bearer\s+[^\s]{10,}$/.test(String(headers.authorization || ""))) return sendJson(res, 400, { error: "upstream_authorization_required" });
  let tlsProfile;
  try { tlsProfile = decodeRuntimeTlsProfile(req.headers["x-runtime-tls-profile"]); }
  catch { return sendJson(res, 400, { error: "runtime_tls_profile_invalid" }); }
  if (transport === "utls" && !tlsProfile) return sendJson(res, 503, { error: "tls_profile_not_configured" });
  if (transport !== "utls" && tlsProfile) return sendJson(res, 409, { error: "runtime_transport_mismatch" });
  const proxyUrl = String(req.headers["x-runtime-proxy"] || "");
  if (transport === "fetch" && proxyUrl) return sendJson(res, 409, { error: "fetch_transport_proxy_unsupported" });
  const endpoint = String(req.headers["x-anthropic-endpoint"] || process.env.ANTHROPIC_MESSAGES_URL || "https://api.anthropic.com/v1/messages");
  let parsedEndpoint;
  try { parsedEndpoint = new URL(endpoint); } catch { return sendJson(res, 400, { error: "anthropic_endpoint_invalid" }); }
  if (!/^https:$/.test(parsedEndpoint.protocol) || parsedEndpoint.username || parsedEndpoint.password || parsedEndpoint.search || parsedEndpoint.hash || !/^\/[A-Za-z0-9_./-]+$/.test(parsedEndpoint.pathname)) return sendJson(res, 400, { error: "anthropic_endpoint_invalid" });
  let policy;
  try { policy = decodeRuntimeTimeouts(req.headers['x-runtime-timeouts'], upstreamTimeouts()); }
  catch { return sendJson(res, 400, { error: 'runtime_timeouts_invalid' }); }
  const timeoutController = inferenceAbort(req, res, policy.totalMs);
  let streaming = false;
  try {
    const fetcher = (transport === "utls" ? fetchFingerprintUpstream : transport === "fetch" ? fetch : fetchUpstream) as GatewayFetch;
    const response = await fetchWithTimeouts(fetcher, endpoint, {
      method: "POST", headers, body: Buffer.concat(chunks), signal: timeoutController.signal,
      ...(proxyUrl ? { proxyUrl } : {}),
      ...(tlsProfile ? { tlsProfile } : {}),
    }, policy);
    streaming = Boolean(response.headers.get('content-type')?.includes('text/event-stream'));
    const forwarded: Record<string, string> = {};
    for (const name of ["content-type", "cache-control", "retry-after", "request-id", "anthropic-ratelimit-requests-limit", "anthropic-ratelimit-requests-remaining", "anthropic-ratelimit-requests-reset", "anthropic-ratelimit-tokens-limit", "anthropic-ratelimit-tokens-remaining", "anthropic-ratelimit-tokens-reset"]) {
      const value = response.headers.get(name); if (value) forwarded[name] = value;
    }
    res.writeHead(response.status, forwarded);
    if (response.body) for await (const chunk of response.body) {
      timeoutController.signal.throwIfAborted();
      if (!res.write(chunk)) await waitWritable(res, timeoutController.signal);
    }
    res.end();
  } catch (cause) {
    const error = inferenceFailure(cause, timeoutController.signal);
    const code = String(errorProperty(error, 'code') || 'upstream_request_failed');
    if (code === 'client_cancelled' || res.destroyed) return;
    const status = Number(errorProperty(error, 'status')) || 502;
    if (!res.headersSent) sendJson(res, status, { error: code, message: code });
    else if (streaming) res.end(`\n\nevent: error\ndata: ${JSON.stringify({ type: 'error', error: { type: 'api_error', message: code, code } })}\n\n`);
    else res.destroy();
  } finally { timeoutController.cleanup(); }
});

server.listen(port, host, () => console.log(`Account runtime worker listening on ${host}:${port}`));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
