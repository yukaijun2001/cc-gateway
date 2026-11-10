#!/usr/bin/env node
/** Deployment acceptance checks. Never print credentials, tokens or response bodies. */
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
const packagedAuth = new URL('./server/dist/runtime/deployment-auth.js', import.meta.url);
const { deploymentAdminLogin, DeploymentAuthError } = await import(existsSync(packagedAuth) ? packagedAuth.href : new URL('../server/dist/runtime/deployment-auth.js', import.meta.url).href);

function verificationAccounts(env, accessToken) {
  let password = env.BOOTSTRAP_ADMIN_PASSWORD || env.ISSUER_BOOTSTRAP_ADMIN_PASSWORD;
  if (!password && !accessToken) {
    try { password = readFileSync(env.BOOTSTRAP_ADMIN_PASSWORD_FILE || "/run/secrets/bootstrap_admin_password", "utf8").trim(); }
    catch { throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD to the current administrator password or mount its secret file"); }
  }
  return [{ id: env.BOOTSTRAP_ADMIN_USERNAME || "sys_wutong", password, accessToken, totp: env.BOOTSTRAP_ADMIN_TOTP || env.ISSUER_BOOTSTRAP_ADMIN_TOTP || "", path: "/api/auth/admin-login", role: "admin" }];
}

function check(condition, message) { if (!condition) throw new Error(message); }
function isObject(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function finite(value) { return typeof value === "number" && Number.isFinite(value); }
function nonnegativeInteger(value) { return Number.isSafeInteger(value) && value >= 0; }
function flag(value, fallback = true) { return value == null || value === "" ? fallback : String(value).toLowerCase() === "true"; }
// Match onboarding-worker.mjs envFalse semantics: only explicit false-like
// values disable the worker; common dotenv values such as "1" and "yes" are
// enabled. Keep this separate from feature flags whose contract is strict true.
function onboardingWorkerEnabled(value, fallback = true) {
  return value == null || value === "" ? fallback
    : !["0", "false", "off", "no", "disabled"].includes(String(value).trim().toLowerCase());
}
function validOffset(value) {
  if (typeof value === "number") return nonnegativeInteger(value);
  if (typeof value !== "string" || !/^\d+$/.test(value)) return false;
  try { return BigInt(value) >= 0n; } catch { return false; }
}
function errorFree(value) {
  return (value?.error == null || value.error === "")
    && (value?.error_code == null || Number(value.error_code) === 0)
    && (value?.errorCode == null || Number(value.errorCode) === 0);
}

/** A broker ACK must contain accepted offsets; an HTTP 200 alone is not an ACK. */
export function verifyKafkaAcknowledgement(result) {
  check(isObject(result) && result.ok === true && result.queued === true && errorFree(result), "Kafka publish was not acknowledged");
  check(["native", "rest_proxy"].includes(result.transport), "Kafka returned an unknown transport");
  const response = result.response;
  const records = result.transport === "native" ? response : response?.offsets;
  check(Array.isArray(records) && records.length > 0, "Kafka acknowledgement contains no record offsets");
  check(errorFree(response), "Kafka acknowledgement contains a top-level error");
  for (const record of records) {
    check(isObject(record) && errorFree(record), "Kafka acknowledgement contains a failed record");
    check(nonnegativeInteger(record.partition), "Kafka acknowledgement contains an invalid partition");
    check(validOffset(result.transport === "native" ? record.baseOffset : record.offset), "Kafka acknowledgement contains an invalid offset");
  }
  return records.length;
}

/** Lifecycle uses `overall`, with null averages for metrics without samples. */
export function verifyAccountLifecycleContract(result) {
  const timestamp = (value) => typeof value === "string" && Number.isFinite(Date.parse(value));
  const nullableTimestamp = (value) => value === null || timestamp(value);
  const counts = ["new_accounts", "banned_accounts", "token_error_accounts", "survival_sample_count", "first_rate_limit_sample_count", "recovery_sample_count", "rate_limited_accounts", "recovered_accounts"];
  const averages = [["avg_survival_ms", "survival_sample_count"], ["avg_first_rate_limit_ms", "first_rate_limit_sample_count"], ["avg_recovery_ms", "recovery_sample_count"]];
  function validSummary(value) {
    if (!isObject(value) || !counts.every((key) => nonnegativeInteger(value[key]))) return false;
    if (!averages.every(([average, samples]) => value[samples] === 0 ? value[average] === null : finite(value[average]) && value[average] >= 0)) return false;
    if (value.recovered_accounts > value.rate_limited_accounts) return false;
    return value.rate_limited_accounts === 0 ? value.recovery_rate === null
      : finite(value.recovery_rate) && Math.abs(value.recovery_rate - value.recovered_accounts / value.rate_limited_accounts) < 1e-9;
  }
  check(isObject(result) && validSummary(result.overall), "Account lifecycle overall statistics are invalid");
  check(Array.isArray(result.groups) && result.groups.every((group) => validSummary(group)
    && (group.group_id === null || typeof group.group_id === "string") && typeof group.group_name === "string"), "Account lifecycle group statistics are invalid");
  check(counts.every((key) => result.groups.reduce((sum, group) => sum + group[key], 0) === result.overall[key]), "Account lifecycle group counts disagree with overall statistics");
  check(timestamp(result.from) && timestamp(result.to) && timestamp(result.as_of) && Date.parse(result.from) < Date.parse(result.to), "Account lifecycle time window is invalid");
  check(typeof result.partial === "boolean" && typeof result.recovery_partial === "boolean"
    && nullableTimestamp(result.tracking_started_at) && nullableTimestamp(result.recovery_tracking_started_at), "Account lifecycle tracking metadata is invalid");
  return true;
}

export async function verifyHostMetrics({ collect, env = process.env, log = console.log, attempts = 3,
  wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)) } = {}) {
  let problem = "Host metrics are unavailable";
  const services = new Set(["gateway", "web", "tls-sidecar", "postgres", "redis", "redpanda", "elasticsearch", "kibana", "issuer", "issuer-postgres", "log-indexer", "docker-metrics-proxy", "account-runtime-controller"]);
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const metrics = await collect();
      check(metrics.current?.host?.available === true && finite(metrics.current.host.memory?.totalBytes) && metrics.current.host.memory.totalBytes > 0, "Host metrics are unavailable");
      check(Array.isArray(metrics.series), "Host metrics series is malformed");
      if (flag(env.DOCKER_METRICS_ENABLED)) {
        const containers = metrics.current?.containers;
        check(containers?.available === true && Array.isArray(containers.containers) && containers.containers.length > 0, "Docker metrics are unavailable");
        const project = String(env.COMPOSE_PROJECT_NAME || "");
        const scoped = containers.containers.filter(row => !project || row.compose_project === project);
        check(scoped.some(row => row.state === "running"), "Deployment has no running containers in Docker metrics");
        for (const container of scoped) {
          const label = String(container.compose_service || container.id || "unknown").replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 80);
          if (container.state !== "running") {
            check(!services.has(container.compose_service) && !["restarting", "dead"].includes(container.state), `Deployment container ${label} is ${String(container.state).replace(/[^a-z_]/g, "_").slice(0, 24)}`);
            continue;
          }
          const reason = /^(docker_api_http_\d{3}|docker_stats_missing|container_not_running|docker_socket_timeout)$/.test(container.stats_error) ? container.stats_error : "stats_unavailable";
          check(!container.stats_error && finite(container.memory_used_bytes) && finite(container.cpu_percent), `Running container metrics could not be collected (${label}: ${reason})`);
        }
      }
      return metrics;
    } catch (cause) {
      problem = cause?.message || "Host metrics are unavailable";
      if (attempt < attempts) {
        log(`WAIT host/container metrics (${attempt}/${attempts}); collecting a fresh sample`);
        await wait(1250);
      }
    }
  }
  throw new Error(problem);
}

async function loadDependencies() {
  // In the image this file sits next to package.json; in a checkout it lives
  // in docker/ and resolves production dependencies through src/package.json.
  for (const anchor of [new URL("./src/package.json", import.meta.url), new URL("./package.json", import.meta.url), new URL("../src/package.json", import.meta.url)]) {
    try {
      const require = createRequire(anchor);
      return { Pool: require("pg").Pool, createClient: require("redis").createClient };
    } catch (cause) {
      if (cause?.code !== "MODULE_NOT_FOUND") throw new Error("Unable to load database/cache verification dependencies");
    }
  }
  throw new Error("Install src production dependencies before running deployment verification");
}

export async function verifyDeployment({ env = process.env, fetchImpl = fetch, dependencies = loadDependencies, log = console.log, adminAccessToken = "" } = {}) {
  const base = String(env.DEPLOYMENT_VERIFY_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const cleanup = [];
  const checks = [];
  let stage = "initialization";
  let failure = null;
  const passed = (label) => { checks.push(label); log(`PASS ${label}`); };
  async function request(url, options = {}) {
    let response;
    try {
      response = await fetchImpl(url.startsWith("/") ? `${base}${url}` : url, {
        ...options, redirect: "manual", signal: AbortSignal.timeout(12_000),
      });
      const text = await response.text();
      let body;
      try { body = text ? JSON.parse(text) : null; } catch { body = null; }
      return { status: response.status, headers: response.headers, body };
    } catch { throw new Error("HTTP request failed or timed out"); }
  }
  async function getJson(url, headers = {}) {
    const result = await request(url, { headers });
    check(result.status === 200 && result.body !== null, `JSON endpoint failed: ${url.startsWith("/") ? url.split("?")[0] : "configured upstream"}`);
    return result.body;
  }
  async function loginAccount(account) {
    const token = await deploymentAdminLogin({ identifier: account.id, password: account.password, totp: account.totp, accessToken: account.accessToken }, { baseUrl: base, fetchImpl });
    return { status: 200, body: { access_token: token } };
  }
  const jsonPost = (body, headers = {}) => ({ method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) });
  try {
    stage = "health/readiness and authentication methods";
    const health = await getJson("/healthz");
    check(health.ok === true, "Gateway liveness failed");
    const ready = await getJson("/readyz");
    check(ready.ok === true && ready.status === "ready", "Database/cache readiness failed");
    const methods = await getJson("/api/auth/methods");
    const enabledMethods = ["magic_code", "password_login", "password_register"];
    check(Array.isArray(methods.methods) && methods.methods.length > 0 && methods.methods.every((method) => enabledMethods.includes(method)), "No supported user login method is enabled in /api/auth/methods");
    passed("gateway readiness and user login configuration");

    const sessions = [];
    for (const account of verificationAccounts(env, adminAccessToken)) {
      stage = `login ${account.id}`;
      const login = await loginAccount(account);
      check(login.status === 200 && typeof login.body?.access_token === "string" && login.body.access_token.length > 0, "Account login failed");
      const headers = { authorization: `Bearer ${login.body.access_token}` };
      cleanup.push({ label: `logout ${account.id}`, action: async () => {
        const result = await request("/api/auth/logout", jsonPost({}, headers));
        check(result.status === 200 && result.body?.ok === true, "Verification session cleanup failed");
      } });
      const me = await getJson("/api/auth/me", headers);
      check(me.role === account.role && (account.vendor_role == null || me.vendor_role === account.vendor_role), "Account role mismatch");
      check(typeof me.username === "string" && me.username.length > 0 && me.status === "active", "Account identity/status mismatch");
      sessions.push({ ...account, headers, userId: me.id });
      passed(`login ${account.id} (${account.role}${account.vendor_role ? `/${account.vendor_role}` : ""})`);
    }
    const authorization = sessions[0].headers;
    const licenseState = await getJson("/api/admin/license/status", authorization);
    const licenseEnforced = licenseState.enforcement === "enforced";
    check(typeof licenseState.ok === "boolean" && typeof licenseState.status === "string"
      && licenseState.signature === null && licenseState.access && typeof licenseState.access.allowed === "boolean"
      && typeof licenseState.access.blocked === "boolean", "License status response is malformed");
    if (licenseEnforced && licenseState.ok !== true) {
      stage = "license activation required";
      check(licenseState.status === "not_configured" && licenseState.code === "license_required"
        && licenseState.access.allowed === false && licenseState.access.blocked === true,
      "License is not active and is not in the expected fresh-install activation state");
      check(typeof licenseState.instanceId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(licenseState.instanceId),
        "Gateway did not expose its stable instance ID for license issuance");

      // On a fresh production deployment the trusted issuer roots are supplied
      // by the operator via environment/secrets. The admin recovery surface is
      // intentionally available before activation, while business endpoints
      // must fail closed. Do this before connecting directly to PostgreSQL or
      // Redis: their write/read checks only make sense after activation.
      const licenseConfig = await getJson("/api/admin/license/config", authorization);
      check(licenseConfig.locked === true && licenseConfig.enforcement === "enforced"
        && licenseConfig.api_key === "" && typeof licenseConfig.api_key_configured === "boolean",
      "Production license trust roots are not locked to deployment configuration");
      const system = await getJson("/api/admin/system/info", authorization);
      check(typeof system.nodeVersion === "string" && finite(system.uptimeSec), "System recovery information is unavailable before activation");
      passed("pre-activation license status/configuration and system recovery surfaces");

      const blockedRead = await request("/api/admin/request-logs?limit=1", { headers: authorization });
      check(blockedRead.status === 402 && ["license_required", "license_invalid", "license_revocation_unavailable"].includes(blockedRead.body?.error),
        "Protected business read did not fail closed before license activation");
      const markerKey = `deployment_verify_${randomUUID().replace(/-/g, "")}`;
      const blockedWrite = await request(`/api/admin/settings/${markerKey}`, { ...jsonPost({ value: randomUUID() }, authorization), method: "PUT" });
      check(blockedWrite.status === 402 && ["license_required", "license_invalid", "license_revocation_unavailable"].includes(blockedWrite.body?.error),
        "Protected business write did not fail closed before license activation");
      const lockedConfigWrite = await request("/api/admin/license/config", { ...jsonPost({ public_key: "" }, authorization), method: "PUT" });
      check(lockedConfigWrite.status === 403 && lockedConfigWrite.body?.error === "license_config_locked",
        "Customer administrator can modify production license trust roots");
      for (const session of sessions.slice(1)) {
        const denied = await request("/api/admin/request-logs?limit=1", { headers: session.headers });
        check(denied.status === 403, "A non-platform role bypassed the pre-activation administrative access boundary");
      }
      passed("pre-activation business read/write denial (402), production trust-root lock (403), and role ACL");
      log(`ACTIVATION REQUIRED: issue a license for Gateway instance ${licenseState.instanceId}; full business/infrastructure acceptance is pending.`);
      return { ok: true, activation_required: true, business_verified: false, instanceId: licenseState.instanceId, checks };
    }
    check(licenseEnforced && licenseState.ok === true && licenseState.access.allowed === true && licenseState.access.blocked === false,
      "Enforced production deployment has no active license");
    passed(`active license gate (${licenseState.status})`);

    stage = "Session Key onboarding worker";
    const onboarding = await getJson("/api/admin/sk-onboarding/tasks", authorization);
    const workerExpected = onboardingWorkerEnabled(env.ONBOARDING_WORKER_ENABLED, true);
    check(typeof onboarding.automatic_worker_enabled === "boolean" && isObject(onboarding.worker), "Onboarding worker status response is malformed");
    check(onboarding.automatic_worker_enabled === workerExpected, workerExpected
      ? "Session Key onboarding worker is not running"
      : "Session Key onboarding worker is unexpectedly enabled");
    if (workerExpected) check(onboarding.worker.running === true && onboarding.worker.enabled === true, "Session Key onboarding worker did not report running");
    passed(`Session Key onboarding worker (${workerExpected ? "enabled" : "disabled by configuration"})`);

    stage = "PostgreSQL and Redis write/read/cleanup";
    check(Boolean(env.DATABASE_URL), "DATABASE_URL is required for actual PostgreSQL verification");
    check(Boolean(env.REDIS_URL), "REDIS_URL is required for actual Redis verification");
    const { Pool, createClient } = await dependencies();
    const pool = new Pool({ connectionString: env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
    cleanup.push({ label: "PostgreSQL connection", action: () => pool.end() });
    const markerKey = `deployment_verify_${randomUUID().replace(/-/g, "")}`;
    const markerValue = randomUUID();
    const markerQuery = "SELECT value FROM settings WHERE key = $1";
    check((await pool.query(markerQuery, [markerKey])).rows.length === 0, "PostgreSQL verification marker collision");
    // Register cleanup before HTTP PUT: even a lost HTTP response may have committed.
    cleanup.push({ label: "PostgreSQL verification marker", action: async () => {
      await pool.query("DELETE FROM settings WHERE key = $1 AND value = $2::jsonb", [markerKey, JSON.stringify(markerValue)]);
      check((await pool.query(markerQuery, [markerKey])).rows.length === 0, "PostgreSQL verification marker was not removed");
    } });
    const written = await request(`/api/admin/settings/${markerKey}`, { ...jsonPost({ value: markerValue }, authorization), method: "PUT" });
    check(written.status === 200 && written.body?.value === markerValue, "HTTP settings write failed");
    const storedMarker = await pool.query(markerQuery, [markerKey]);
    check(storedMarker.rows.length === 1 && storedMarker.rows[0].value === markerValue, "HTTP settings write did not reach PostgreSQL");
    const readBack = await getJson(`/api/admin/settings/${markerKey}`, authorization);
    check(readBack.value === markerValue, "PostgreSQL setting could not be re-read through the API");
    passed("HTTP configuration write/read backed by PostgreSQL");

    const redis = createClient({ url: env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
    redis.on("error", () => undefined);
    cleanup.push({ label: "Redis connection", action: async () => { if (redis.isOpen) await redis.quit(); } });
    await redis.connect();
    check(await redis.ping() === "PONG", "Redis did not answer PING");
    const redisKey = `${env.REDIS_KEY_PREFIX || "claude-console:"}deployment-verify:${randomUUID()}`;
    const redisValue = randomUUID();
    // The TTL is a fallback only; finally performs and verifies deletion.
    cleanup.push({ label: "Redis verification key", action: async () => {
      await redis.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", { keys: [redisKey], arguments: [redisValue] });
      check(await redis.get(redisKey) === null, "Redis verification key was not removed");
    } });
    check(await redis.set(redisKey, redisValue, { NX: true, EX: 120 }) === "OK", "Redis verification SET failed");
    check(await redis.get(redisKey) === redisValue, "Redis verification GET failed");
    passed("Redis real SET/GET with bounded temporary key");

    stage = "component health and TLS fingerprint";
    const components = await getJson("/api/admin/system/components", authorization);
    check(Array.isArray(components.components), "Component response is malformed");
    const byKey = new Map(components.components.map((component) => [component.key, component]));
    for (const key of ["postgres", "redis", "tls_sidecar", "tls_profiles"]) {
      const component = byKey.get(key);
      const reason = component?.error ? `: ${String(component.error).slice(0, 160)}` : component ? ` (status ${component.status})` : " (missing)";
      check(component?.status === "ok", `${key} component is not operational${reason}`);
    }
    const sidecarUrl = new URL(env.TLS_SIDECAR_PROBE_URL || env.TLS_SIDECAR_URL || "http://tls-sidecar:39090/healthz");
    sidecarUrl.pathname = "/fingerprint";
    sidecarUrl.search = "";
    const fingerprint = await getJson(sidecarUrl.toString());
    check(fingerprint.ok === true && isObject(fingerprint.profile), "TLS sidecar fingerprint is unavailable");
    check(Boolean(fingerprint.profile.id) && Boolean(fingerprint.profile.name) && fingerprint.profile.config_yaml_present === true, "TLS sidecar has no stored YAML profile");
    passed("PostgreSQL/Redis/TLS components and stored TLS fingerprint YAML");

    stage = "Kafka publish acknowledgement";
    const kafkaConfig = await getJson("/api/admin/log-export/kafka", authorization);
    check(typeof kafkaConfig.enabled === "boolean" && Array.isArray(kafkaConfig.brokers), "Kafka configuration response is malformed");
    check(kafkaConfig.encryption_ready === true, "Kafka credential encryption is unavailable in the deployed container");
    check(kafkaConfig.sasl?.credentials_readable !== false, "Saved Kafka credentials cannot be decrypted with the deployed key");
    check(!Object.hasOwn(kafkaConfig.sasl || {}, "password_enc") && !kafkaConfig.sasl?.password, "Kafka configuration exposed credentials");
    passed("Kafka container encryption readiness and saved credential readability");
    const kafkaBefore = await getJson("/api/admin/log-export/kafka/status", authorization);
    if (flag(env.KAFKA_ENABLED)) {
      check(kafkaConfig.enabled && kafkaBefore.enabled && kafkaBefore.ok === true, "Kafka export is not enabled/configured");
      check(nonnegativeInteger(kafkaBefore.sent_count), "Kafka sent_count is invalid");
      const published = await request("/api/admin/log-export/kafka/test", jsonPost({ generation: kafkaBefore.desired_generation }, authorization));
      check(published.status === 200, "Kafka test request failed");
      const accepted = verifyKafkaAcknowledgement(published.body);
      const kafkaAfter = await getJson("/api/admin/log-export/kafka/status", authorization);
      check(nonnegativeInteger(kafkaAfter.sent_count) && kafkaAfter.sent_count >= kafkaBefore.sent_count + 1, "Kafka sent_count did not advance after broker acknowledgement");
      check(Boolean(kafkaAfter.last_success_at), "Kafka success timestamp is missing");
      passed(`Kafka ${published.body.transport} publish (${accepted} acknowledged offset${accepted === 1 ? "" : "s"})`);
    } else log("SKIP Kafka publish (KAFKA_ENABLED=false; configuration was read only)");

    stage = "Kibana session and authenticated reverse proxy";
    const kibana = await request("/api/admin/kibana/session", jsonPost({}, authorization));
    check(kibana.status === 200 && kibana.body?.ok === true && kibana.body.status === "ready", "Kibana session probe failed");
    const kibanaStatus = await getJson("/admin/kibana/api/status", authorization);
    check(Boolean(kibanaStatus.version?.number || (typeof kibanaStatus.version === "string" && kibanaStatus.version)), "Kibana proxy did not return a version");
    const overall = kibanaStatus.status?.overall;
    check(overall?.level === "available" || overall?.state === "green", "Kibana overall status is not available");
    const unauthKibana = await request("/admin/kibana/api/status");
    check(unauthKibana.status === 401, "Kibana proxy is accessible without authentication");
    for (const session of sessions.slice(1)) {
      check((await request("/admin/kibana/api/status", { headers: session.headers })).status === 403, "Kibana proxy is accessible to a non-platform role");
      check((await request("/api/admin/system/components", { headers: session.headers })).status === 403, "System components are accessible to a non-platform role");
    }
    passed("Kibana real status, administrator reverse proxy and anonymous access denial");

    stage = "twelve-menu read contracts";
    const menuChecks = [
      ["请求日志", "/api/admin/request-logs?limit=1", (body) => Array.isArray(body.items)],
      ["审核日志", "/api/admin/moderation-logs?limit=1", (body) => Array.isArray(body.items)],
      ["Key 用量", "/api/admin/usage/keys?range=all&page=1&limit=1", (body) => Array.isArray(body.items) && nonnegativeInteger(body.summary?.total_keys)],
      ["指标", "/api/admin/metrics?window=24h", (body) => nonnegativeInteger(body.errorRate?.total) && Array.isArray(body.latency?.byModel)],
      ["账号生命周期", "/api/admin/account-lifecycle", verifyAccountLifecycleContract],
      // GET rules/summary evaluate existing rules and may send notifications.
      // Channel/delivery reads have no such business side effects.
      ["告警中心", "/api/admin/alerts/channels", (body) => Array.isArray(body.items)],
      ["告警投递历史", "/api/admin/alerts/deliveries?limit=1", (body) => Array.isArray(body.items)],
      ["审计日志", "/api/admin/audit?limit=1&offset=0", (body) => Array.isArray(body.items) && nonnegativeInteger(body.total)],
      ["代理配置", "/api/admin/outbound-proxies", (body) => Array.isArray(body.proxies)],
      ["系统", "/api/admin/system/info", (body) => typeof body.nodeVersion === "string" && finite(body.uptimeSec)],
      ["系统配置", "/api/admin/settings", Array.isArray],
      ["授权验证配置", "/api/admin/license/config", (body) => ["database", "environment"].includes(body.source) && typeof body.verifier_configured === "boolean" && body.api_key === "" && Array.isArray(body.warnings)],
      ["授权状态", "/api/admin/license/status", (body) => typeof body.ok === "boolean" && typeof body.status === "string" && body.signature === null && ["status_only", "enforced"].includes(body.enforcement) && body.access && typeof body.access.allowed === "boolean" && (!body.ok || body.signature_present === true)],
    ];
    for (const [name, pathname, valid] of menuChecks) {
      stage = `twelve-menu read contracts (${name})`;
      const recovery = ["系统", "授权验证配置", "授权状态"].includes(name);
      if (licenseEnforced && !licenseState.ok && !recovery) {
        const blocked = await request(pathname, { headers: authorization });
        check(blocked.status === 402 && ["license_required", "license_invalid", "license_revocation_unavailable"].includes(blocked.body?.error), `${name} did not fail closed before activation`);
        passed(`${name} license gate (402 before activation)`);
        continue;
      }
      const result = await getJson(pathname, authorization);
      check(valid(result), `${name} read contract is invalid`);
      passed(`${name} read contract`);
    }
    stage = "twelve-menu read contracts (宿主机监控)";
    await verifyHostMetrics({ collect: () => getJson("/api/admin/host-metrics?intervalMs=1000", authorization), env, log });
    passed("宿主机监控 real runtime/container measurements");
    log("NOTE 12-menu read contracts checked; external proxy, webhook, and inference delivery need their separate integration checks.");
  } catch (cause) {
    // Never echo exception response bodies, connection strings or library messages.
    // Check messages are authored locally and contain no credentials.
    const detail = typeof cause?.message === "string" && cause.message && (cause instanceof DeploymentAuthError || !/postgres(ql)?:\/\/|redis:\/\/|password|secret|token|authorization/i.test(cause.message))
      ? `: ${cause.message.slice(0, 240)}`
      : "";
    failure = new Error(`Deployment verification failed at ${stage}${detail}`, { cause });
  } finally {
    const cleanupFailures = [];
    for (const item of cleanup.reverse()) {
      try { await item.action(); }
      catch { cleanupFailures.push(item.label); }
    }
    if (cleanupFailures.length) {
      log(`FAIL cleanup: ${cleanupFailures.join(", ")}`);
      failure ||= new Error("Deployment verification cleanup failed");
    } else if (cleanup.length) passed("verification resources cleaned up");
  }
  if (failure) throw failure;
  log("PASS container deployment verification (checked contracts and configured infrastructure only)");
  return { ok: true, checks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await verifyDeployment(); }
  catch (cause) { console.error(cause.message); process.exitCode = 1; }
}
