import { createRequire } from 'node:module';
import type { SecretOptions, SecretEnvironment } from './secrets.js';
import type { EnvironmentLicenseConfiguration, LicenseVerification } from './license-contracts.js';
import type { IntegrationRecord, IntegrationRequestOptions, IntegrationFetchOptions, IntegrationTransportOptions, IntegrationFetch, IntegrationRequestResult, OAuthOptions, KafkaRuntimeInput, KafkaClientConfig, NativeKafkaConfig, NativeKafkaOptions, NativeKafkaProducer, KafkaPublishOptions, OfflineLicenseOptions, OnlineLicenseOptions, NotConfiguredDefaults, OAuthHeaderDefaults } from './integrations-contracts.js';
import { constants, createCipheriv, createDecipheriv, createHash, createPublicKey, createHmac, timingSafeEqual, randomBytes, verify as cryptoVerify } from "node:crypto";
const legacyRequire = createRequire(new URL('../../../src/package.json', import.meta.url));
const { Kafka, logLevel } = legacyRequire('kafkajs') as {
  Kafka: new (options: NativeKafkaOptions) => { producer(options: { allowAutoTopicCreation: boolean }): NativeKafkaProducer };
  logLevel: { NOTHING: number };
};
import { transportRequest } from "./proxy-transport.js";
import { getSecret } from "./secrets.js";
import { getKafkaRuntimeConfig, isKafkaRuntimeInitialized, recordKafkaDrop, recordKafkaPublish } from "./kafka-runtime.js";
import { curlFetch, utlsFetch } from "./curl-fetch.js";
import { CLIPROXYAPI_OAUTH_TLS_PROFILE, SUPPLIED_CLAUDE_CODE_TLS_PROFILE } from "./tls-profiles.js";

/** Native fetch based upstream adapters.  Every adapter is opt-in: missing
 * endpoint/credentials returns a structured not_configured result rather than
 * fabricating success.  Secrets are accepted only from environment variables
 * and are never included in returned payloads. */

const numberEnv = (name: string, fallback: number, env: SecretEnvironment = process.env) => {
  const value = Number(env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

function encryptionKey(options: SecretOptions = {}) {
  const raw = String(getSecret("OAUTH_TOKEN_ENCRYPTION_KEY", options) || "").trim();
  return raw ? createHash("sha256").update(raw).digest() : null;
}

export function sealSecret(value: unknown, options: SecretOptions = {}) {
  const key = encryptionKey(options);
  if (!key || !value) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function openSecret(value: unknown, options: SecretOptions = {}) {
  const key = encryptionKey(options);
  if (!key || typeof value !== "string" || !value.startsWith("v1.")) return null;
  try {
    const [, ivRaw, tagRaw, bodyRaw] = value.split(".");
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivRaw!, "base64url"));
    decipher.setAuthTag(Buffer.from(tagRaw!, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(bodyRaw!, "base64url")), decipher.final()]).toString("utf8");
  } catch { return null; }
}

export function notConfigured<T extends IntegrationRecord = Record<never, never>>(message: string, details: T = {} as T): Omit<NotConfiguredDefaults, keyof T> & T {
  return { ok: false, status: "not_configured", code: "upstream_not_configured", offline: true, message, ...details };
}

export async function requestJson(url: string | URL, options: IntegrationRequestOptions = {}, { timeoutMs = 5000, fetchImpl = null, fetchOptions = {} }: IntegrationTransportOptions = {}): Promise<IntegrationRequestResult> {
  try {
    const response = fetchImpl
      ? await fetchImpl(url, { ...options, ...fetchOptions, redirect: "manual", signal: AbortSignal.timeout(timeoutMs as number) })
      : await transportRequest(url, options, timeoutMs as number);
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text.slice(0, 2000) }; }
    return { response, body };
  } catch (cause) {
    const timedOut = ["AbortError", "TimeoutError"].includes((cause as { name?: string } | null | undefined)?.name as string) || (cause as { message?: unknown } | null | undefined)?.message === "upstream_timeout";
    return { response: null, body: null, error: timedOut ? "upstream_timeout" : ((cause as { message?: unknown } | null | undefined)?.message || "upstream_request_failed") };
  }
}

const CLAUDE_OAUTH_DEFAULTS = Object.freeze({
  login: Object.freeze({
    authorizeUrl: "https://claude.ai/oauth/authorize",
    // Match the Claude Code/CLIProxyAPI control-plane flow.  The console
    // endpoint accepts the browser flow intermittently, but Cloudflare can
    // classify the same request as a generic rate-limit before OAuth sees it.
    tokenUrl: "https://platform.claude.com/v1/oauth/token",
    redirectUri: "https://console.anthropic.com/oauth/code/callback",
    scopes: "user:inference user:profile user:sessions:claude_code user:mcp_servers user:file_upload",
  }),
  setup_token: Object.freeze({
    authorizeUrl: "https://claude.com/cai/oauth/authorize",
    tokenUrl: "https://platform.claude.com/v1/oauth/token",
    redirectUri: "https://platform.claude.com/oauth/code/callback",
    scopes: "user:inference",
  }),
});

function normalizeOAuthFlow(flow: unknown) {
  return String(flow || "").trim().toLowerCase() === "setup_token" ? "setup_token" : "login";
}

export function oauthConfig(provider: unknown = "anthropic", flow: unknown = "login", options: OAuthOptions = {}) {
  // Claude OAuth has a stable public authorization client and callback. The
  // deployment can override every value through secrets/env, but local
  // onboarding must still render a usable authorization URL instead of a
  // silent not_configured response.
  const claude = ["anthropic", "claude", ""].includes(String(provider || "").trim().toLowerCase());
  const selectedFlow = normalizeOAuthFlow(flow);
  const defaults = claude ? CLAUDE_OAUTH_DEFAULTS[selectedFlow] : { authorizeUrl: "", tokenUrl: "", redirectUri: "", scopes: "openid profile email" };
  const env = options.env || process.env;
  const flowPrefix = selectedFlow === "setup_token" ? "OAUTH_SETUP_TOKEN_" : "OAUTH_LOGIN_";
  const secret = (name: string) => getSecret(name, { env });
  const value = (name: string) => String(env[name] ?? "").trim();
  return {
    authorizeUrl: String(secret(`${flowPrefix}AUTHORIZE_URL`) || secret("OAUTH_AUTHORIZE_URL") || defaults.authorizeUrl).trim(),
    tokenUrl: String(secret(`${flowPrefix}TOKEN_ENDPOINT`) || secret(`${flowPrefix}TOKEN_URL`) || secret("OAUTH_TOKEN_ENDPOINT") || secret("OAUTH_TOKEN_URL") || defaults.tokenUrl).trim(),
    clientId: String(secret("OAUTH_CLIENT_ID") || (claude ? "9d1c250a-e61b-44d9-88ed-5944d1962f5e" : "")).trim(),
    clientSecret: String(secret("OAUTH_CLIENT_SECRET") || "").trim(),
    redirectUri: String(secret(`${flowPrefix}REDIRECT_URI`) || secret("OAUTH_REDIRECT_URI") || defaults.redirectUri).trim(),
    userInfoUrl: String(value("OAUTH_USERINFO_URL") || value("OAUTH_USERINFO_ENDPOINT") || "").trim(),
    scopes: String(secret(`${flowPrefix}SCOPES`) || secret("OAUTH_SCOPES") || defaults.scopes).trim(),
    flow: selectedFlow,
    timeoutMs: numberEnv("OAUTH_TIMEOUT_MS", 8000, env),
  };
}

function claudeProvider(provider: unknown) { return ["", "anthropic", "claude"].includes(String(provider || "").trim().toLowerCase()); }

export function oauthAuthorizeUrl(provider: unknown, state: string, options: OAuthOptions = {}) {
  const flow = normalizeOAuthFlow(options.oauthFlow || options.flow);
  const cfg = oauthConfig(provider, flow, options);
  if (!cfg.authorizeUrl || !cfg.clientId || !cfg.redirectUri) return notConfigured("OAuth authorization adapter is not configured", { url: null, state, provider, expires_in: 0 });
  const url = new URL(cfg.authorizeUrl);
  // Claude's web flow expects code=true in addition to the standard code
  // response type. URLSearchParams preserves the exact encoded form shown in
  // the onboarding UI.
  if (String(provider).toLowerCase() === "anthropic" || String(provider).toLowerCase() === "claude") url.searchParams.set("code", "true");
  url.searchParams.set("client_id", cfg.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", cfg.redirectUri);
  url.searchParams.set("scope", options.scopes || cfg.scopes);
  if (options.codeChallenge) {
    url.searchParams.set("code_challenge", String(options.codeChallenge));
    url.searchParams.set("code_challenge_method", options.codeChallengeMethod || "S256");
  }
  url.searchParams.set("state", state);
  if (provider && !claudeProvider(provider)) url.searchParams.set("provider", String(provider));
  return {
    ok: true,
    status: "configured",
    url: url.toString(),
    state,
    provider,
    expires_in: 600,
    oauth_flow: flow,
    redirect_uri: cfg.redirectUri,
    scope: options.scopes || cfg.scopes,
    code_challenge: options.codeChallenge || null,
    code_challenge_method: options.codeChallenge ? (options.codeChallengeMethod || "S256") : null,
  };
}

export function createPkcePair() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge, method: "S256" };
}

export function verifyWebhookSignature(rawBody: unknown, signature: unknown, secret: string | null | undefined, { timestamp, toleranceMs = 300000 }: { timestamp?: unknown; toleranceMs?: number } = {}) {
  if (!secret || !signature) return false;
  const raw = String(signature).trim();
  // Accept plain hex/sha256=<hex>, and Stripe-style t=<unix>,v1=<hex>.
  const fields = Object.fromEntries(raw.split(",").map((part) => { const i = part.indexOf("="); return i > 0 ? [part.slice(0, i).trim(), part.slice(i + 1).trim()] : null; }).filter((item): item is [string, string] => item !== null));
  const provided = (fields.v1 || raw).replace(/^sha256=/i, "").trim().toLowerCase();
  const ts = timestamp == null ? (fields.t || "") : String(timestamp);
  if (ts) {
    const n = Number(ts);
    if (!Number.isFinite(n) || Math.abs(Date.now() - (n > 1e12 ? n : n * 1000)) > toleranceMs) return false;
  }
  const expected = createHmac("sha256", secret).update(ts ? `${ts}.${rawBody}` : String(rawBody)).digest("hex");
  try { return provided.length === expected.length && timingSafeEqual(Buffer.from(provided), Buffer.from(expected)); } catch { return false; }
}

function tokenRequestJson(params: IntegrationRecord = {}) {
  return JSON.stringify(Object.fromEntries(
    Object.entries(params).filter(([, value]) => value != null && value !== ""),
  ));
}

// Claude Code's OAuth client uses an Axios-shaped control-plane request.  In
// addition to matching the native client, these headers prevent the generic
// curl fingerprint from being classified as a Cloudflare bot/rate-limit
// request before the authorization code is validated.
export function claudeOAuthHeaders<T extends IntegrationRecord = Record<never, never>>(extra: T = {} as T): Omit<OAuthHeaderDefaults, keyof T> & T {
  return {
    accept: "application/json, text/plain, */*",
    "content-type": "application/json",
    "user-agent": "axios/1.15.2",
    "accept-encoding": "gzip, compress, deflate, br",
    connection: "close",
    ...extra,
  };
}

// The native CLI performs two advisory control-plane lookups immediately
// after a successful login.  Keep their URL configurable for fixtures and
// deployments while defaulting to the first-party endpoint.
export function claudeOAuthControlPlaneHeaders(accessToken: unknown = "") {
  return claudeOAuthHeaders({
    ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    "cache-control": "no-cache",
  });
}

// CLIProxyAPI uses a deliberately compact HelloCustom for Claude's OAuth
// control plane.  In particular it omits ALPN, so the HTTP request is plain
// HTTP/1.1 rather than an HTTP/2 negotiation.  This profile is only used by
// the optional OAuth uTLS transport; the inference profile remains selected
// per account by ClaudeGateway.
const CLAUDE_OAUTH_UTLS_PROFILE = Object.freeze({
  cipher_suites: Object.freeze([4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392, 49161, 49171, 49162, 49172, 156, 157, 47, 53]),
  extensions: Object.freeze([0, 23, 65281, 10, 11, 35, 13, 51, 45, 43]),
  curves: Object.freeze([29, 23, 24]),
  point_formats: Object.freeze([0]),
  signature_algorithms: Object.freeze([1027, 2052, 1025, 1283, 2053, 1281, 2054, 1537, 513]),
  // No ALPN extension is emitted because extension 16 is intentionally absent.
  alpn_protocols: Object.freeze([]),
  supported_versions: Object.freeze([772, 771]),
  key_share_groups: Object.freeze([29]),
  psk_modes: Object.freeze([1]),
});

export function claudeOAuthTlsProfile() {
  return CLAUDE_OAUTH_UTLS_PROFILE;
}

function oauthTransportProfile(fingerprint: unknown) {
  return fingerprint === "cliproxyapi" ? CLIPROXYAPI_OAUTH_TLS_PROFILE : SUPPLIED_CLAUDE_CODE_TLS_PROFILE;
}

export function oauthFingerprintForTemplate(template: IntegrationRecord | null | undefined) {
  const label = String(template?.profile_label || (template?.config as IntegrationRecord | null | undefined)?.profile_label || "").trim();
  const profile = String(template?.fingerprint_profile || (template?.config as IntegrationRecord | null | undefined)?.fingerprint_profile || "").trim();
  return label === "CLIProxyAPI" || profile === "claude-code-cli" ? "cliproxyapi" : "project";
}

// OAuth uses an actual HTTPS transport too. Keep local HTTP fixtures on the
// native adapter; for HTTPS use curl by default, matching the established
// account onboarding transport. This does not claim the inference TLS profile
// applies to OAuth. Operators may explicitly select the native Node adapter.
export function oauthRequestOptions(url: string | URL, options: OAuthOptions = {}, timeoutMs = 8000): IntegrationTransportOptions {
  const env = options.env || process.env;
  const transport = String(env.OAUTH_HTTP_TRANSPORT || "curl").trim().toLowerCase();
  if (!["curl", "fetch", "utls"].includes(transport)) throw new Error("oauth_transport_invalid");
  const https = new URL(url).protocol === "https:";
  const method = String(options.method || "POST").toUpperCase();
  const requestTarget = new URL(url).pathname;
  const isControlPlaneGet = method === "GET" && ["/api/oauth/profile", "/api/oauth/claude_cli/roles", "/api/oauth/usage"].includes(requestTarget);
  const headerOrder = isControlPlaneGet
    ? ["Accept", "Content-Type", "Authorization", "Cache-Control", "User-Agent", "Accept-Encoding", "Host", "Connection"]
    : ["Accept", "Content-Type", "User-Agent", "Content-Length", "Accept-Encoding", "Host", "Connection"];
  const fingerprint = options.oauthFingerprint || "project";
  if (transport === "utls" && https) {
    return {
      timeoutMs,
      fetchImpl: options.fetchImpl || utlsFetch,
      fetchOptions: {
        tlsProfile: options.tlsProfile || oauthTransportProfile(fingerprint),
        allowConnectionHeader: true,
        httpVersion: "1.1",
        decodeResponse: true,
        headerOrder,
      },
    };
  }
  if (transport === "curl" && https) {
    return {
      timeoutMs,
      fetchImpl: options.fetchImpl || curlFetch,
      // curl defaults to HTTP/2 in this project. OAuth's native Axios client
      // is HTTP/1.1 with an explicit Connection: close, so preserve that
      // shape even when the optional uTLS helper is unavailable.
      fetchOptions: { httpVersion: "1.1", allowConnectionHeader: true, compressed: true },
    };
  }
  return { timeoutMs, fetchImpl: options.fetchImpl || null };
}

function oauthTransportFailure(result: IntegrationRequestResult) {
  const timedOut = result.error === "upstream_timeout";
  return {
    ok: false, status: "upstream_error", code: timedOut ? "oauth_timeout" : "oauth_network_error",
    http_status: null, error: timedOut ? "upstream_timeout" : "upstream_request_failed",
    message: timedOut ? "连接 OAuth 服务超时，请检查服务器网络或所选代理后重试" : "无法连接 OAuth 服务，请检查服务器网络、DNS 或所选代理后重试",
  };
}

export async function oauthExchange(params: OAuthOptions = {}) {
  const flow = normalizeOAuthFlow(params.oauthFlow || params.flow);
  const cfg = oauthConfig(params.provider || "anthropic", flow, { env: params.env });
  if (!cfg.tokenUrl || !cfg.clientId || !cfg.redirectUri) return notConfigured("OAuth token adapter is not configured");
  const result = await requestJson(cfg.tokenUrl, {
    method: "POST",
    headers: claudeOAuthHeaders<Record<never, never>>(),
    body: tokenRequestJson({
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: params.redirectUri || cfg.redirectUri,
      client_id: cfg.clientId,
      ...(cfg.clientSecret ? { client_secret: cfg.clientSecret } : {}),
      code_verifier: params.codeVerifier,
      state: params.state,
      expires_in: params.expiresIn,
    }),
    proxyUrl: params.proxyUrl,
  }, oauthRequestOptions(cfg.tokenUrl, params, cfg.timeoutMs));
  if (result.error) return oauthTransportFailure(result);
  if (!result.response?.ok) return { ok: false, status: "upstream_error", code: "oauth_exchange_failed", http_status: result.response?.status ?? null, body: result.body, error: (result.body as IntegrationRecord | null | undefined)?.error || (result.body as IntegrationRecord | null | undefined)?.message || "oauth_exchange_failed" };
  const body = (result.body && typeof result.body === "object" ? result.body : {}) as IntegrationRecord;
  if (!body.access_token) return { ok: false, status: "upstream_error", code: "oauth_invalid_response", error: "access_token_missing" };
  return { ok: true, status: "exchanged", token: body };
}

export async function oauthRefresh(refreshToken: unknown, options: OAuthOptions = {}) {
  const flow = normalizeOAuthFlow(options.oauthFlow || options.flow);
  const cfg = oauthConfig("anthropic", flow, { env: options.env });
  if (!cfg.tokenUrl || !cfg.clientId || !refreshToken) return notConfigured("OAuth refresh adapter is not configured");
  const result = await requestJson(cfg.tokenUrl, {
    method: "POST",
    headers: claudeOAuthHeaders<Record<never, never>>(),
    body: tokenRequestJson({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: cfg.clientId,
      scope: cfg.scopes,
      ...(cfg.clientSecret ? { client_secret: cfg.clientSecret } : {}),
    }),
    proxyUrl: options.proxyUrl,
  }, oauthRequestOptions(cfg.tokenUrl, options, cfg.timeoutMs));
  if (result.error) return oauthTransportFailure(result);
  if (!result.response?.ok) return { ok: false, status: "upstream_error", code: "oauth_refresh_failed", http_status: result.response?.status ?? null, body: result.body, error: (result.body as IntegrationRecord | null | undefined)?.error || (result.body as IntegrationRecord | null | undefined)?.message || "oauth_refresh_failed" };
  const body = (result.body && typeof result.body === "object" ? result.body : {}) as IntegrationRecord;
  if (!body.access_token) return { ok: false, status: "upstream_error", code: "oauth_invalid_response", error: "access_token_missing" };
  return { ok: true, status: "refreshed", token: body };
}

export function kafkaConfig(runtime: KafkaRuntimeInput | null = null): KafkaClientConfig {
  const saved = runtime || (isKafkaRuntimeInitialized() ? getKafkaRuntimeConfig() : null);
  // A saved console configuration is authoritative after the first write.
  // The environment value remains a bootstrap fallback for installations
  // that have never opened the Kafka page.
  const restUrl = String(saved ? (saved.rest_url || "") : (getSecret("KAFKA_REST_URL") || "")).trim().replace(/\/$/, "");
  const brokers = saved
    ? (Array.isArray(saved.brokers) ? saved.brokers : [])
    : String(process.env.KAFKA_BROKERS || "").split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
  const savedSasl: IntegrationRecord = saved?.sasl && typeof saved.sasl === "object" ? saved.sasl : {};
  const saslUsername = String(savedSasl.username || getSecret("KAFKA_SASL_USERNAME") || "").trim();
  const saslPasswordEnc = typeof savedSasl.password_enc === "string" && savedSasl.password_enc.startsWith("v1.") ? savedSasl.password_enc : null;
  const saslPassword = saslPasswordEnc ? openSecret(saslPasswordEnc) : getSecret("KAFKA_SASL_PASSWORD");
  return {
    runtimeConfigured: Boolean(saved),
    enabled: saved ? saved.enabled : Boolean(restUrl || brokers.length),
    restUrl,
    brokers,
    tlsEnabled: saved ? saved.tls_enabled !== false : String(process.env.KAFKA_TLS_ENABLED || "true").toLowerCase() !== "false",
    apiKey: getSecret("KAFKA_API_KEY"),
    timeoutMs: numberEnv("KAFKA_TIMEOUT_MS", 5000),
    sasl: saved ? {
      ...savedSasl,
      username: saslUsername,
      password: saslPassword,
      password_readable: !savedSasl.password_enc || Boolean(saslPassword),
    } : {
      enabled: Boolean(saslUsername || saslPassword),
      mechanism: String(process.env.KAFKA_SASL_MECHANISM || "scram-sha-256").toLowerCase(),
      username: saslUsername,
      password: saslPassword,
      password_readable: Boolean(saslPassword),
    },
  };
}

let nativeProducer: NativeKafkaProducer | null = null;
let nativeProducerKey = "";
let nativeProducerPromise: Promise<NativeKafkaProducer> | null = null;

function nativeKafkaKey(cfg: KafkaClientConfig) {
  const sasl = cfg.sasl?.enabled
    ? `${cfg.sasl.mechanism || ""}:${cfg.sasl.username || ""}:${cfg.sasl.password ? createHash("sha256").update(cfg.sasl.password).digest("hex") : "missing"}`
    : "disabled";
  return JSON.stringify({ brokers: cfg.brokers, tls: cfg.tlsEnabled, sasl });
}

/**
 * Build the KafkaJS client options from the persisted console configuration.
 * The password is materialized only in this in-memory object and is never
 * returned by an HTTP handler or written to logs.
 */
export function buildNativeKafkaOptions(cfg: NativeKafkaConfig | null | undefined): NativeKafkaOptions {
  const brokers = Array.isArray(cfg?.brokers) ? cfg.brokers.map((item) => String(item).trim()).filter(Boolean) : [];
  const options: NativeKafkaOptions = {
    clientId: String(process.env.KAFKA_CLIENT_ID || "claude-console"),
    brokers,
    ssl: cfg?.tlsEnabled !== false,
    connectionTimeout: Number(cfg?.timeoutMs) || 5000,
    authenticationTimeout: Number(cfg?.timeoutMs) || 5000,
    requestTimeout: Number(cfg?.timeoutMs) || 5000,
    logLevel: logLevel.NOTHING,
  };
  if (cfg?.sasl?.enabled) {
    const mechanism = ["plain", "scram-sha-256", "scram-sha-512"].includes(cfg.sasl.mechanism as string)
      ? cfg.sasl.mechanism
      : "scram-sha-256";
    if (!cfg.sasl.username || !cfg.sasl.password) return { ...options, sasl: null, credentialsError: "kafka_sasl_credentials_unavailable" };
    options.sasl = { mechanism, username: cfg.sasl.username, password: cfg.sasl.password };
  }
  return options;
}

async function disconnectNativeProducer() {
  const producer = nativeProducer;
  nativeProducer = null;
  nativeProducerPromise = null;
  nativeProducerKey = "";
  if (producer) await producer.disconnect().catch(() => undefined);
}

async function getNativeProducer(cfg: KafkaClientConfig) {
  const key = nativeKafkaKey(cfg);
  if (nativeProducer && nativeProducerKey === key) return nativeProducer;
  if (nativeProducerPromise && nativeProducerKey === key) return nativeProducerPromise;
  await disconnectNativeProducer();
  const options = buildNativeKafkaOptions(cfg);
  if (options.credentialsError) throw new Error(options.credentialsError);
  if (!options.brokers.length) throw new Error("kafka_brokers_required");
  nativeProducerKey = key;
  nativeProducerPromise = (async () => {
    const client = new Kafka(options);
    const producer = client.producer({ allowAutoTopicCreation: false });
    await producer.connect();
    nativeProducer = producer;
    return producer;
  })();
  try {
    return await nativeProducerPromise;
  } catch (cause) {
    await disconnectNativeProducer();
    throw cause;
  } finally {
    nativeProducerPromise = null;
  }
}

/** Close a cached native producer during a graceful server shutdown. */
export async function closeKafkaTransport() {
  await disconnectNativeProducer();
}

function kafkaErrorMessage(cause: unknown) {
  const message = String((cause as { message?: unknown } | null | undefined)?.message || cause || "kafka_request_failed");
  // KafkaJS may include a broker address and protocol code, but never echo a
  // SASL password. Keep the diagnostic useful while bounding response size.
  return message.replace(/password\s*[:=]\s*[^\s,;]+/ig, "password=[redacted]").slice(0, 500);
}

async function kafkaPublishNative(cfg: KafkaClientConfig, topic: unknown, value: unknown, key: unknown) {
  const started = Date.now();
  try {
    const producer = await getNativeProducer(cfg);
    const records = await producer.send({
      topic,
      messages: [{
        ...(key == null ? {} : { key: String(key) }),
        value: JSON.stringify(value),
      }],
    });
    return {
      ok: true,
      status: "queued",
      queued: true,
      transport: "native",
      response: records,
      latency_ms: Date.now() - started,
    };
  } catch (cause) {
    await disconnectNativeProducer();
    return {
      ok: false,
      status: "configured_but_unreachable",
      code: /auth|sasl|credential|not authorized|authorization/i.test(kafkaErrorMessage(cause)) ? "kafka_auth_failed" : "kafka_transport_unavailable",
      queued: false,
      transport: "native",
      error: kafkaErrorMessage(cause),
    };
  }
}

function kafkaRestHeaders(cfg: KafkaClientConfig) {
  const headers: Record<string, string> = {
    accept: "application/vnd.kafka.v2+json",
    "content-type": "application/vnd.kafka.json.v2+json",
  };
  if (cfg.apiKey) headers.authorization = `Bearer ${cfg.apiKey}`;
  const authMode = String(process.env.KAFKA_REST_AUTH_MODE || "none").trim().toLowerCase();
  if (authMode === "basic") {
    if (!cfg.sasl?.username || !cfg.sasl?.password) return { error: "kafka_rest_credentials_unavailable" };
    headers.authorization = `Basic ${Buffer.from(`${cfg.sasl.username}:${cfg.sasl.password}`, "utf8").toString("base64")}`;
  } else if (authMode !== "none" && authMode !== "bearer") {
    return { error: "kafka_rest_auth_mode_unsupported" };
  } else if (authMode === "bearer" && !cfg.apiKey) {
    return { error: "kafka_rest_api_key_required" };
  }
  return { headers };
}

export async function kafkaPublish(topic: unknown, value: unknown, key: unknown = undefined, options: KafkaPublishOptions = {}) {
  const cfg = kafkaConfig(options.config || null);
  if (!topic) {
    const result = { ok: false, status: cfg.runtimeConfigured && cfg.enabled === false ? "disabled" : "not_configured", code: cfg.runtimeConfigured && cfg.enabled === false ? "kafka_disabled" : "upstream_not_configured", queued: false, message: cfg.runtimeConfigured && cfg.enabled === false ? "Kafka log export is disabled" : "Kafka topic is not configured" };
    if (options.recordRuntime !== false) recordKafkaDrop();
    return result;
  }
  if (!cfg.enabled) {
    const result = { ok: false, status: "disabled", code: "kafka_disabled", queued: false, message: "Kafka log export is disabled" };
    if (options.recordRuntime !== false) recordKafkaDrop();
    return result;
  }
  if (!cfg.restUrl && !cfg.brokers.length) {
    const result = { ok: false, status: "configured_but_unreachable", code: "kafka_transport_not_configured", queued: false, message: "Kafka broker is configured but no Kafka REST/native transport is available" };
    if (options.recordRuntime !== false) recordKafkaPublish(result);
    return result;
  }
  if (!cfg.restUrl) {
    const result = await kafkaPublishNative(cfg, topic, value, key);
    if (options.recordRuntime !== false) recordKafkaPublish(result, result.latency_ms ?? null);
    return result;
  }
  if (cfg.tlsEnabled && cfg.restUrl.startsWith("http://") && String(process.env.NODE_ENV || "").toLowerCase() === "production" && process.env.KAFKA_ALLOW_INSECURE_REST !== "true") {
    const result = { ok: false, status: "configured_but_unreachable", code: "kafka_tls_required", queued: false, transport: "rest_proxy", error: "Kafka REST transport requires HTTPS when TLS is enabled" };
    if (options.recordRuntime !== false) recordKafkaPublish(result);
    return result;
  }
  const restHeaders = kafkaRestHeaders(cfg);
  if (restHeaders.error) {
    const result = { ok: false, status: "configured_but_unreachable", code: restHeaders.error, queued: false, transport: "rest_proxy", error: restHeaders.error };
    if (options.recordRuntime !== false) recordKafkaPublish(result);
    return result;
  }
  const started = Date.now();
  const result = await requestJson(`${cfg.restUrl}/topics/${encodeURIComponent(topic as string)}`, {
    method: "POST",
    headers: restHeaders.headers,
    body: JSON.stringify({ records: [{ ...(key == null ? {} : { key }), value }] }),
  }, { timeoutMs: cfg.timeoutMs });
  if (result.error) {
    const failed = { ok: false, status: "configured_but_unreachable", code: "kafka_transport_unavailable", queued: false, transport: "rest_proxy", error: result.error };
    if (options.recordRuntime !== false) recordKafkaPublish(failed, Date.now() - started);
    return failed;
  }
  if (!result.response?.ok) {
    const failed = { ok: false, status: "upstream_error", code: "kafka_publish_failed", queued: false, transport: "rest_proxy", http_status: result.response?.status ?? null, error: (result.body as IntegrationRecord | null | undefined)?.message || "kafka_publish_failed" };
    if (options.recordRuntime !== false) recordKafkaPublish(failed, Date.now() - started);
    return failed;
  }
  // REST Proxy can return HTTP 200 with a per-record Kafka error. A publish
  // is successful only after every record has a broker-assigned offset.
  const offsets = (result.body as IntegrationRecord | null | undefined)?.offsets;
  if (!Array.isArray(offsets) || offsets.length !== 1 || offsets.some((record) =>
    (record.error_code != null && record.error_code !== 0) || record.error ||
    record.offset == null || Number(record.offset) < 0 || !Number.isFinite(Number(record.offset)))) {
    const failed = { ok: false, status: "upstream_error", code: "kafka_record_not_acknowledged", queued: false, transport: "rest_proxy", http_status: result.response.status, error: "Kafka REST Proxy did not acknowledge every record" };
    if (options.recordRuntime !== false) recordKafkaPublish(failed, Date.now() - started);
    return failed;
  }
  const queued = { ok: true, status: "queued", queued: true, transport: "rest_proxy", response: result.body };
  if (options.recordRuntime !== false) recordKafkaPublish(queued, Date.now() - started);
  return queued;
}

/** Publish a business/audit event when the Kafka REST producer is configured.
 * This is deliberately best-effort: callers must never report a successful
 * transaction solely because an event was queued. */
export async function kafkaPublishEvent(kind: unknown, value: unknown, key: unknown = undefined) {
  const normalizedKind = String(kind || "").toLowerCase();
  const runtime = isKafkaRuntimeInitialized() ? getKafkaRuntimeConfig() : null;
  const scope = normalizedKind.includes("moderation") ? "moderation" : ["request", "audit", "license.refresh", "license.offline", "license.online"].includes(normalizedKind) ? "business" : "auxiliary";
  if (runtime && runtime.scopes?.[scope] !== true) {
    recordKafkaDrop();
    return { ok: false, status: "disabled", code: "kafka_scope_disabled", queued: false, scope };
  }
  const topic = String(runtime?.topic || process.env[`KAFKA_${String(kind).toUpperCase()}_TOPIC`] || process.env.KAFKA_TOPIC || "").trim();
  return kafkaPublish(topic, { schema: "claude-console.event.v1", kind: String(kind), occurred_at: new Date().toISOString(), payload: value }, key, { config: runtime });
}

export function licenseConfig(env: SecretEnvironment = process.env): EnvironmentLicenseConfiguration {
  return {
    mode: String(env.NODE_ENV || "").trim().toLowerCase() === "production" ? "online" : String(env.LICENSE_MODE || "offline").trim().toLowerCase(),
    publicKey: String(getSecret("LICENSE_PUBLIC_KEY", { env }) || getSecret("LICENSE_PUBLIC_KEY_PEM", { env }) || "").trim(),
    issuer: String(env.LICENSE_ISSUER || "").trim(),
    audience: String(env.LICENSE_AUDIENCE || "").trim(),
    serverUrl: String(env.LICENSE_SERVER_URL || "").trim().replace(/\/$/, ""),
    apiKey: String(getSecret("LICENSE_API_KEY", { env }) || getSecret("LICENSE_SERVER_TOKEN", { env }) || "").trim(),
    timeoutMs: numberEnv("LICENSE_TIMEOUT_MS", 8000, env),
    clockSkewSec: Number.isFinite(Number(env.LICENSE_CLOCK_SKEW_SEC)) && Number(env.LICENSE_CLOCK_SKEW_SEC) >= 0 ? Math.min(Number(env.LICENSE_CLOCK_SKEW_SEC), 300) : 60,
  };
}

const plainObject = (value: unknown): value is IntegrationRecord => value !== null && typeof value === "object" && !Array.isArray(value);

function decodeJwtPart(part: unknown): unknown {
  try { return JSON.parse(Buffer.from(String(part), "base64url").toString("utf8")); } catch { return null; }
}

/** Verify a compact JWS/JWT license using an operator-supplied public key. */
export function verifyOfflineLicense(compact: unknown, options: OfflineLicenseOptions = {}): LicenseVerification {
  const env = options.env || process.env;
  const cfg = options.config || licenseConfig(env);
  if (!cfg.publicKey) return notConfigured("Offline license verifier is not configured", { code: "license_verifier_not_configured" });
  const token = typeof compact === "string" ? compact.trim() : "";
  if (!token || token.length > 65536) return { ok: false, status: "invalid", code: "license_malformed", error: "compact_jws_required" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part) || Buffer.from(part, "base64url").toString("base64url") !== part)) return { ok: false, status: "invalid", code: "license_malformed", error: "compact_jws_required" };
  const header = decodeJwtPart(parts[0]);
  const claims = decodeJwtPart(parts[1]);
  if (!plainObject(header) || !plainObject(claims) || typeof header.alg !== "string" || header.alg === "none" || (header.kid != null && typeof header.kid !== "string")) return { ok: false, status: "invalid", code: "license_malformed", error: "invalid_header_or_claims" };
  if ((header.crit !== undefined && (!Array.isArray(header.crit) || header.crit.length)) || (header.b64 !== undefined && header.b64 !== true)) return { ok: false, status: "invalid", code: "license_header_unsupported" };
  const allowed = new Set(["RS256", "RS384", "RS512", "PS256", "PS384", "PS512", "ES256", "ES384", "ES512", "EdDSA"]);
  if (!allowed.has(header.alg)) return { ok: false, status: "invalid", code: "license_algorithm_unsupported", algorithm: header.alg };
  try {
    const key = createPublicKey(cfg.publicKey as string);
    const type = key.asymmetricKeyType;
    const curve = ({ ES256: "prime256v1", ES384: "secp384r1", ES512: "secp521r1" } as Record<string, string>)[header.alg];
    const compatible = header.alg.startsWith("RS") ? type === "rsa"
      : header.alg.startsWith("PS") ? ["rsa", "rsa-pss"].includes(type as string)
      : curve ? type === "ec" && key.asymmetricKeyDetails?.namedCurve === curve
      : header.alg === "EdDSA" && ["ed25519", "ed448"].includes(type as string);
    if (!compatible || ((type === "rsa" || type === "rsa-pss") && (key.asymmetricKeyDetails?.modulusLength as number) < 2048)) return { ok: false, status: "invalid", code: "license_key_algorithm_mismatch" };
    const algorithm = header.alg === "EdDSA" ? null : `sha${header.alg.slice(2)}`;
    const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`);
    const signature = Buffer.from(parts[2]!, "base64url");
    if (curve && signature.length !== ({ ES256: 64, ES384: 96, ES512: 132 } as Record<string, number>)[header.alg]) return { ok: false, status: "invalid", code: "license_signature_invalid" };
    const keyOptions = header.alg.startsWith("PS") ? { key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: constants.RSA_PSS_SALTLEN_DIGEST }
      : curve ? { key, dsaEncoding: "ieee-p1363" as const } : key;
    const valid = cryptoVerify(algorithm, signingInput, keyOptions, signature);
    if (!valid) return { ok: false, status: "invalid", code: "license_signature_invalid" };
    for (const name of ["exp", "nbf", "iat"]) {
      if (Object.hasOwn(claims, name) && (typeof claims[name] !== "number" || !Number.isFinite(claims[name]) || !Number.isFinite(new Date((claims[name] as number) * 1000).getTime()))) return { ok: false, status: "invalid", code: "license_claims_invalid", error: "invalid_numeric_date" };
    }
    if ((claims.iss != null && typeof claims.iss !== "string") || (claims.aud != null && typeof claims.aud !== "string" && !(Array.isArray(claims.aud) && claims.aud.every((value) => typeof value === "string")))) return { ok: false, status: "invalid", code: "license_claims_invalid" };
    if (cfg.issuer && claims.iss !== cfg.issuer) return { ok: false, status: "invalid", code: "license_issuer_mismatch" };
    if (cfg.audience && !([] as unknown[]).concat(claims.aud || []).includes(cfg.audience)) return { ok: false, status: "invalid", code: "license_audience_mismatch" };
    const configuredSkew = Number(options.clockSkewSec ?? cfg.clockSkewSec ?? env.LICENSE_CLOCK_SKEW_SEC ?? 60);
    const skew = Number.isFinite(configuredSkew) && configuredSkew >= 0 ? Math.min(configuredSkew, 300) : 60;
    const now = Date.now() / 1000;
    const verified = { claims, keyId: header.kid || null, algorithm: header.alg, expires_at: claims.exp != null ? new Date((claims.exp as number) * 1000).toISOString() : null };
    if (claims.nbf != null && (claims.nbf as number) > now + skew) return { ...verified, ok: false, status: "invalid", code: "license_not_yet_valid" };
    if (claims.exp != null && (claims.exp as number) <= now - skew) return { ...verified, ok: false, status: "expired", code: "license_expired" };
    return { ...verified, ok: true, status: "active" };
  } catch {
    return { ok: false, status: "invalid", code: "license_verification_error", error: "license_verification_error" };
  }
}

export async function refreshOnlineLicense({ serverUrl, authorizationCode, refreshToken, env = process.env, config }: OnlineLicenseOptions = {}): Promise<LicenseVerification> {
  const cfg = config || licenseConfig(env);
  const endpoint = String(serverUrl || cfg.serverUrl).trim();
  const code = typeof authorizationCode === "string" ? authorizationCode.trim() : "";
  const refresh = typeof refreshToken === "string" ? refreshToken.trim() : "";
  if (!endpoint || (!code && !refresh)) return notConfigured("Online license adapter is not configured", { code: "license_credentials_required" });
  let url;
  try { url = new URL(endpoint); } catch {}
  if (!url || !["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) return { ok: false, status: "invalid", code: "license_server_url_invalid", error: "license_server_url_invalid" };
  if (code.length > 16384 || refresh.length > 16384) return { ok: false, status: "invalid", code: "license_credentials_invalid", error: "license_credentials_invalid" };
  const result = await requestJson(url.toString(), {
    method: "POST", headers: { accept: "application/json", "content-type": "application/json", ...(cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {}) },
    body: JSON.stringify(code ? { authorization_code: code } : { refresh_token: refresh }),
  }, { timeoutMs: cfg.timeoutMs });
  if (result.error) {
    const timeout = /timeout|timed out/i.test(result.error as string);
    return { ok: false, status: timeout ? "timeout" : "unreachable", code: timeout ? "license_timeout" : "license_unreachable", error: timeout ? "license_timeout" : "license_unreachable", http_status: null };
  }
  if (!result.response?.ok) return { ok: false, status: "upstream_error", code: "license_refresh_failed", http_status: result.response?.status ?? null, error: "license_refresh_failed" };
  const body = plainObject(result.body) ? result.body : {};
  const signed = body.license || body.signed_license || body.token || body.jwt;
  if (typeof signed !== "string" || !signed.trim()) return { ok: false, status: "upstream_error", code: "license_invalid_response", error: "signed_license_missing" };
  const verified = verifyOfflineLicense(signed, { env, config: cfg });
  if (!verified.ok) return verified;
  if (Object.hasOwn(body, "refresh_token") && (typeof body.refresh_token !== "string" || !body.refresh_token.trim() || body.refresh_token.length > 16384)) return { ok: false, status: "upstream_error", code: "license_invalid_response", error: "invalid_refresh_token" };
  // This is an internal adapter result. The service seals the refresh token
  // before persistence and removes it and signed_license from public DTOs.
  return { ...verified, signed_license: signed.trim(), ...(body.refresh_token ? { refresh_token: (body.refresh_token as string).trim() } : {}) };
}

export async function oauthIdentity(accessToken: unknown) {
  const cfg = oauthConfig();
  if (!cfg.userInfoUrl || !accessToken) return notConfigured("OAuth identity adapter is not configured");
  const result = await requestJson(cfg.userInfoUrl, { headers: { accept: "application/json", authorization: `Bearer ${accessToken}` } }, { timeoutMs: cfg.timeoutMs });
  if (result.error) return { ...notConfigured("OAuth identity endpoint unavailable"), error: result.error };
  if (!result.response?.ok) return { ok: false, status: "upstream_error", code: "oauth_identity_failed", http_status: result.response?.status ?? null, error: (result.body as IntegrationRecord | null | undefined)?.error || "oauth_identity_failed" };
  return { ok: true, status: "fetched", identity: result.body && typeof result.body === "object" ? result.body : {} };
}
