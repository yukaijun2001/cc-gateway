export interface KibanaOptions {
  config?: ReturnType<typeof kibanaConfig>; env?: NodeJS.ProcessEnv;
  headers?: object; method?: string; body?: RequestInit['body'];
}
interface KibanaTransportResult { response?: Response; body?: string; error?: unknown }
const errorFields = (cause: unknown) => cause as { message?: unknown } | null | undefined;
import { transportRequest } from "./proxy-transport.js";

const numberEnv = (name: string, fallback: number, env = process.env) => {
  const value = Number(env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

function normalizedBasePath(value: unknown) {
  const raw = String(value || "/admin/kibana").trim();
  if (!raw || raw === "/") return "";
  return `/${raw.replace(/^\/+|\/+$/g, "")}`;
}

function normalizedUpstreamPath(value: unknown) {
  const raw = String(value || "").trim();
  if (!raw || raw === "/") return "";
  return `/${raw.replace(/^\/+|\/+$/g, "")}`;
}

export function kibanaConfig(env = process.env) {
  const rawUrl = String(env.KIBANA_URL || "").trim();
  const basePath = normalizedBasePath(env.KIBANA_BASE_PATH || "/admin/kibana");
  let url = null;
  try {
    if (rawUrl) {
      url = new URL(rawUrl);
      if (!["http:", "https:"].includes(url.protocol)) url = null;
    }
  } catch {
    url = null;
  }
  return {
    configured: Boolean(url),
    url: url ? url.origin : "",
    upstreamBasePath: normalizedUpstreamPath(env.KIBANA_UPSTREAM_BASE_PATH || (url?.pathname && url.pathname !== "/" ? url.pathname : "")),
    basePath,
    username: String(env.KIBANA_USERNAME || "").trim(),
    password: String(env.KIBANA_PASSWORD || ""),
    apiKey: String(env.KIBANA_API_KEY || "").trim(),
    proxyUrl: String(env.KIBANA_PROXY_URL || "").trim() || undefined,
    timeoutMs: numberEnv("KIBANA_TIMEOUT_MS", 8000, env),
  };
}

function authHeaders(config: ReturnType<typeof kibanaConfig>) {
  const headers: Record<string, string> = { accept: "application/json", "kbn-xsrf": "true" };
  if (config.apiKey) headers.authorization = `ApiKey ${config.apiKey}`;
  else if (config.username) headers.authorization = `Basic ${Buffer.from(`${config.username}:${config.password}`, "utf8").toString("base64")}`;
  return headers;
}

function notConfigured(message: string, details: Record<string, unknown> = {}) {
  return {
    ok: false,
    status: "not_configured",
    offline: true,
    code: "upstream_not_configured",
    message,
    ...details,
  };
}

function targetUrl(config: ReturnType<typeof kibanaConfig>, suffix = "") {
  if (!config.configured) return null;
  const path = `${config.upstreamBasePath}${suffix.startsWith("/") ? suffix : `/${suffix}`}` || "/";
  return `${config.url}${path}`;
}

/**
 * Probe Kibana's own status endpoint. This is deliberately a real upstream
 * request: a configured URL that is down, unauthorized, or returning an
 * error never becomes a successful browser session.
 */
export async function createKibanaSession(options: KibanaOptions = {}) {
  const config = options.config || kibanaConfig(options.env || process.env);
  if (!config.configured) return notConfigured("Kibana URL is not configured", { session_id: null, expires_in: 0 });
  const started = Date.now();
  const result: KibanaTransportResult = await transportRequest(targetUrl(config, "/api/status")!, {
    method: "GET",
    headers: authHeaders(config),
    proxyUrl: config.proxyUrl,
  }, config.timeoutMs).then(async (response) => ({ response, body: await response.text().catch(() => "") })).catch((error) => ({ error }));
  if (result.error) {
    const timeout = /timeout/i.test(String(errorFields(result.error)?.message || result.error));
    return {
      ok: false,
      status: timeout ? "timeout" : "unreachable",
      code: timeout ? "kibana_timeout" : "kibana_unreachable",
      message: timeout ? "Kibana status request timed out" : `Kibana status request failed: ${errorFields(result.error)?.message || "connection_failed"}`,
      session_id: null,
      expires_in: 0,
      latency_ms: Date.now() - started,
      http_status: null,
    };
  }
  const response = result.response!;
  let body: { version?: { number?: unknown } | string } | null = null;
  try { body = result.body ? JSON.parse(result.body) : null; } catch { body = null; }
  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: "auth_failed",
      code: "kibana_auth_failed",
      message: "Kibana authentication failed",
      session_id: null,
      expires_in: 0,
      latency_ms: Date.now() - started,
      http_status: response.status,
    };
  }
  if (!response.ok) {
    return {
      ok: false,
      status: "upstream_error",
      code: "kibana_status_failed",
      message: `Kibana status endpoint returned HTTP ${response.status}`,
      session_id: null,
      expires_in: 0,
      latency_ms: Date.now() - started,
      http_status: response.status,
    };
  }
  return {
    ok: true,
    status: "ready",
    code: "kibana_session_ready",
    session_id: null,
    expires_in: 300,
    url: `${config.basePath || ""}/`,
    latency_ms: Date.now() - started,
    http_status: response.status,
    version: (body?.version as {number?: unknown} | undefined)?.number || body?.version || null,
    adapter: "kibana-status-and-reverse-proxy",
  };
}

function forwardHeaders(input: object = {}) {
  const output: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    const name = key.toLowerCase();
    // The gateway session belongs only to this application. Never forward it
    // to Kibana; only credentials selected by authHeaders may reach upstream.
    if (["host", "connection", "content-length", "transfer-encoding", "accept-encoding", "authorization", "cookie"].includes(name)) continue;
    if (value == null) continue;
    output[key] = Array.isArray(value) ? value.join(", ") : String(value);
  }
  return output;
}

/** Preserve Kibana's script restrictions: its bootstrap verifies that inline
 * scripts are blocked. Only the authenticated same-origin iframe may differ. */
export function kibanaFramePolicy(upstream: unknown) {
  const fallback = "default-src 'self'; base-uri 'self'; connect-src 'self' ws: wss:; font-src 'self' data:; img-src 'self' data: blob:; object-src 'none'; script-src 'report-sample' 'self'; worker-src 'report-sample' 'self' blob:; style-src 'report-sample' 'self' 'unsafe-inline'";
  // Fetch joins multiple CSP response headers with commas; each policy is
  // independently enforced and must have the same framing exception.
  return String(upstream || fallback).split(",").map((policy) => [
    ...policy.split(";").map((part) => part.trim()).filter((part) => part && !/^frame-ancestors(?:\s|$)/i.test(part)),
    "frame-ancestors 'self'",
  ].join("; ")).join(", ");
}

/** Proxy the iframe and its API/assets through the same authenticated origin. */
export async function proxyKibanaRequest(pathname: string, options: KibanaOptions = {}) {
  const config = options.config || kibanaConfig(options.env || process.env);
  if (!config.configured) return notConfigured("Kibana URL is not configured");
  if (config.basePath && !(pathname === config.basePath || pathname.startsWith(`${config.basePath}/`))) {
    return { ok: false, status: "invalid_path", code: "kibana_path_invalid", message: "Kibana path is outside the configured base path", response: null };
  }
  const suffix = config.basePath ? pathname.slice(config.basePath.length) || "/" : pathname || "/";
  const headers = forwardHeaders(options.headers || {});
  // fetch decodes compressed payloads. Request identity so response headers
  // cannot claim gzip while the browser receives already-decoded bytes.
  headers["accept-encoding"] = "identity";
  const auth = authHeaders(config);
  for (const [key, value] of Object.entries(auth)) headers[key] = value;
  const result: KibanaTransportResult = await transportRequest(targetUrl(config, suffix)!, {
    method: options.method || "GET",
    headers,
    body: options.body,
    proxyUrl: config.proxyUrl,
  }, config.timeoutMs).then((response) => ({ response })).catch((error) => ({ error }));
  if (result.error) {
    return { ok: false, status: "unreachable", code: "kibana_proxy_failed", message: errorFields(result.error)?.message || "Kibana proxy request failed", response: null };
  }
  const body = await result.response!.arrayBuffer().catch(() => new ArrayBuffer(0));
  const responseHeaders: Record<string, string> = {};
  for (const name of ["content-type", "cache-control", "location", "etag", "last-modified", "content-security-policy", "content-security-policy-report-only"]) {
    const value = result.response!.headers.get(name);
    if (value) {
      // Kibana redirects must stay behind the authenticated public prefix.
      if (name === "location") {
        const location = new URL(value, targetUrl(config, suffix)!);
        if (location.origin === config.url && (!config.upstreamBasePath || location.pathname === config.upstreamBasePath || location.pathname.startsWith(`${config.upstreamBasePath}/`))) {
          responseHeaders[name] = `${config.basePath}${location.pathname.slice(config.upstreamBasePath.length)}${location.search}${location.hash}`;
        } else responseHeaders[name] = value;
      } else responseHeaders[name] = value;
    }
  }
  return {
    ok: result.response!.ok,
    status: result.response!.status,
    response: result.response,
    headers: responseHeaders,
    body: Buffer.from(body),
  };
}

