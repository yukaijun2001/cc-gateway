#!/usr/bin/env node
/** Live container acceptance only. No mocks; never print credentials or payloads. */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

function check(condition, message) {
  if (!condition) {
    const error = new Error(message);
    error.safeDetail = message;
    throw error;
  }
}
function finite(value) { return typeof value === "number" && Number.isFinite(value); }
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function secret(env, name, fallback) {
  if (env[name]) return String(env[name]);
  if (env[`${name}_FILE`]) return (await readFile(env[`${name}_FILE`], "utf8")).trim();
  return fallback;
}

/** Run via docker-entrypoint so the deployed environment/secrets are retained. */
export async function verifyLiveObservability({ env = process.env, log = console.log } = {}) {
  const base = String(env.LIVE_OBSERVABILITY_URL || env.DEPLOYMENT_VERIFY_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const receiver = String(env.LIVE_OBSERVABILITY_WEBHOOK_URL || "http://webhook-receiver:18081").replace(/\/$/, "");
  const elasticsearch = String(env.LIVE_OBSERVABILITY_ELASTICSEARCH_URL || env.ELASTICSEARCH_URL || "http://elasticsearch:9200").replace(/\/$/, "");
  const indexPrefix = String(env.LOG_INDEX_PREFIX || "claude-gateway-access");
  const kibanaPath = String(env.KIBANA_BASE_PATH || "/admin/kibana").replace(/\/$/, "");
  check(/^[a-z][a-z0-9_-]*$/.test(indexPrefix), "Invalid access log index prefix");
  check(/^\/[A-Za-z0-9_/-]+$/.test(kibanaPath), "Invalid Kibana proxy base path");
  const waitMs = Math.min(300_000, Math.max(10_000, Number(env.LIVE_OBSERVABILITY_WAIT_MS) || 90_000));
  const runId = `observability-${randomUUID()}`;
  const channelId = `alert_channel_${randomUUID().replace(/-/g, "")}`;
  const ownedDeliveries = new Set();
  const checks = [];
  let authorization = null, channelMayExist = false, stage = "configuration", failure = null;
  const passed = (name) => { checks.push(name); log(`PASS ${name}`); };

  async function request(url, { method = "GET", headers = {}, body } = {}) {
    const response = await fetch(url.startsWith("/") ? `${base}${url}` : url, {
      method, headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect: "manual", signal: AbortSignal.timeout(12_000),
    });
    let parsed = null;
    try { parsed = await response.json(); } catch {}
    return { status: response.status, headers: response.headers, body: parsed };
  }
  async function admin(url, options = {}) {
    return request(url, { ...options, headers: { ...authorization, ...options.headers } });
  }
  async function poll(label, sample) {
    const deadline = Date.now() + waitMs;
    do {
      const result = await sample();
      if (result !== null) return result;
      await delay(1000);
    } while (Date.now() < deadline);
    check(false, `${label} was not observed before the timeout`);
  }
  async function readDelivery(id) {
    const result = await admin(`/api/admin/alerts/deliveries/${encodeURIComponent(id)}`);
    check(result.status === 200 && result.body?.channel_id === channelId, "Test delivery was not persisted for this channel");
    return result.body;
  }

  try {
    stage = "admin login";
    const identifier = env.LIVE_OBSERVABILITY_ADMIN_IDENTIFIER || "admin@local.test";
    const password = await secret(env, "LIVE_OBSERVABILITY_ADMIN_PASSWORD", "LocalAdmin@2026");
    const login = await request("/api/auth/admin-login", { method: "POST", body: { identifier, password } });
    check(login.status === 200 && typeof login.body?.accessToken === "string" && login.body.accessToken, "Admin login failed");
    authorization = { authorization: `Bearer ${login.body.accessToken}` };
    const me = await admin("/api/auth/me");
    check(me.status === 200 && me.body?.role === "admin", "Platform administrator role is required");

    stage = "live webhook receiver readiness";
    const health = await request(`${receiver}/healthz`);
    check(health.status === 200 && health.body?.ok === true && health.body.receiver === "local-webhook", "Start the test-tools webhook-receiver service before this test");

    stage = "temporary alert channel save and readback";
    // An explicit unique ID permits cleanup even when a create response is lost.
    channelMayExist = true;
    const created = await admin("/api/admin/alerts/channels", {
      method: "POST",
      body: {
        id: channelId, name: runId, type: "webhook", preset: "custom", enabled: true,
        url: `${receiver}/live-observability/${runId}`,
        headers: { "x-observability-test": runId },
        body_template: JSON.stringify({ run_id: runId, event_id: "{{event_id}}", event_type: "{{event_type}}", title: "{{alert_title}}" }),
      },
    });
    check(created.status === 201 && created.body?.id === channelId, "Temporary notification channel could not be created");
    const saved = await admin(`/api/admin/alerts/channels/${channelId}`);
    check(saved.status === 200 && saved.body?.name === runId && saved.body.enabled === true, "Saved notification channel readback mismatch");
    for (const field of ["url", "headers", "body_template", "url_enc", "headers_enc", "body_template_enc"]) check(!Object.hasOwn(saved.body, field), "Channel response exposed protected configuration");

    stage = "real alert webhook delivery";
    const sent = await admin(`/api/admin/alerts/channels/${channelId}/test`, { method: "POST", body: {} });
    if (typeof sent.body?.delivery?.id === "string") ownedDeliveries.add(sent.body.delivery.id);
    check(sent.status === 200 && sent.body?.ok === true && sent.body.status === "sent", "Actual webhook delivery failed");
    check(sent.body.http_status >= 200 && sent.body.http_status < 300, "Webhook receiver did not acknowledge delivery");
    const deliveryId = sent.body.delivery?.id;
    check(typeof deliveryId === "string" && deliveryId, "Webhook delivery ID is missing");
    const delivery = await readDelivery(deliveryId);
    check(delivery.status === "sent" && delivery.attempts === 1 && delivery.last_error == null, "Persisted webhook outcome is not successful");
    const received = await poll("Webhook receiver record", async () => {
      const result = await request(`${receiver}/received`);
      if (result.status !== 200 || !Array.isArray(result.body?.items)) return null;
      const matches = result.body.items.filter((row) => {
        if (row.path !== `/live-observability/${runId}` || row.method !== "POST") return false;
        try { const body = JSON.parse(row.body); return body.run_id === runId && body.event_id === deliveryId && body.event_type === "test"; } catch { return false; }
      });
      check(matches.length <= 1, "The test webhook was delivered more than once");
      return matches[0] || null;
    });
    check(received.headers?.["x-observability-test"] === runId && Number.isFinite(Date.parse(received.received_at)), "Receiver evidence does not match this test");
    passed("real alert channel persistence, webhook delivery and receiver evidence");

    stage = "HTTP access event ingestion into Elasticsearch";
    const markerId = `access-${randomUUID()}`;
    const markerStart = Date.now();
    const marker = await request(`/healthz?observability=${runId}`, { headers: { "x-request-id": markerId, "user-agent": "claude-gateway-live-observability" } });
    check(marker.status === 200 && marker.body?.ok === true && marker.headers.get("x-request-id") === markerId, "Unique access request failed");
    const esHeaders = {};
    const esApiKey = await secret(env, "LIVE_OBSERVABILITY_ELASTICSEARCH_API_KEY", "");
    if (esApiKey) esHeaders.authorization = `ApiKey ${esApiKey}`;
    const source = await poll("Elasticsearch access event", async () => {
      const result = await request(`${elasticsearch}/${indexPrefix}-*/_search`, {
        method: "POST", headers: esHeaders,
        body: { size: 2, track_total_hits: true, query: { term: { request_id: markerId } } },
      });
      if (result.status === 404) return null;
      check(result.status === 200 && Array.isArray(result.body?.hits?.hits), "Elasticsearch access search failed");
      check(result.body.timed_out !== true && !(result.body._shards?.failed > 0), "Elasticsearch access search was incomplete");
      const total = typeof result.body.hits.total === "number" ? result.body.hits.total : result.body.hits.total?.value;
      check(Number.isSafeInteger(total) && total >= 0 && total <= 1, "Unique access event has invalid or duplicate Elasticsearch hits");
      if (total === 0) return null;
      check(result.body.hits.hits.length === 1, "Elasticsearch hit count mismatch");
      return result.body.hits.hits[0]._source;
    });
    check(source.request_id === markerId && source.method === "GET" && source.path === "/healthz" && source.status === 200 && source.event === "http_request", "Indexed access event does not match the actual request");
    check(finite(source.duration_ms) && source.duration_ms >= 0, "Indexed access event has no measured duration");
    check(Date.parse(source["@timestamp"]) >= markerStart - 1000, "Indexed access event is not from this run");
    for (const field of ["authorization", "cookie", "body", "headers", "password"]) check(!Object.hasOwn(source, field), "Indexed access log contains a protected field");
    passed("unique real HTTP access event indexed once in Elasticsearch");

    stage = "Kibana authenticated data view";
    const session = await admin("/api/admin/kibana/session", { method: "POST", body: {} });
    check(session.status === 200 && session.body?.ok === true && session.body.status === "ready", "Kibana session is unavailable");
    const dataView = await admin(`${kibanaPath}/api/data_views/data_view/${encodeURIComponent(indexPrefix)}`);
    check(dataView.status === 200 && dataView.body?.data_view?.id === indexPrefix, "Kibana access-log data view does not exist");
    check(dataView.body.data_view.title === `${indexPrefix}-*` && dataView.body.data_view.timeFieldName === "@timestamp", "Kibana access-log data view points at the wrong data");
    const anonymous = await request(`${kibanaPath}/api/data_views/data_view/${encodeURIComponent(indexPrefix)}`);
    check(anonymous.status === 401, "Kibana data view is accessible without authentication");
    passed("authenticated Kibana data view exists and matches the indexed access logs");

    stage = "live Docker Engine container statistics";
    async function metrics() {
      const result = await admin("/api/admin/host-metrics?intervalMs=1000");
      check(result.status === 200 && result.body?.current?.host?.available === true, "Runtime metrics are unavailable");
      const view = result.body;
      check(view.current.host.scope === "container" && typeof view.current.host.scope_note === "string", "Container/host metric scopes are not identified");
      check(Date.now() - Date.parse(view.generated_at) < 30_000, "Runtime metrics are stale");
      const containers = view.current.containers;
      check(containers?.available === true && containers.adapter === "docker-engine-readonly-api", "Read-only Docker Engine adapter is unavailable");
      const running = containers.containers?.filter((row) => row.state === "running");
      check(Array.isArray(running) && running.length > 0, "Docker returned no running containers");
      for (const row of running) {
        check(row.available === true && !row.stats_error, "A running container has unavailable statistics");
        check(finite(row.cpuPercent) && row.cpuPercent >= 0 && finite(row.memoryUsedBytes) && row.memoryUsedBytes > 0 && finite(row.memoryLimitBytes) && row.memoryLimitBytes > 0, "Docker returned invalid measured CPU/memory statistics");
      }
      return running;
    }
    const before = await metrics();
    await delay(1200); // Exceed the real Redis snapshot TTL before rate sampling.
    const after = await metrics();
    const beforeIds = new Set(before.map((row) => row.id));
    check(after.some((row) => beforeIds.has(row.id) && finite(row.rxBytesPerSec) && row.rxBytesPerSec >= 0 && finite(row.txBytesPerSec) && row.txBytesPerSec >= 0), "Docker network rates were not calculated from two real counter samples");
    passed(`Docker Engine CPU/memory and sampled network rates (${after.length} running containers)`);
  } catch (cause) {
    // Do not expose upstream bodies, URLs, tokens or dependency exception text.
    failure = new Error(`Live observability verification failed at ${stage}${cause.safeDetail ? `: ${cause.safeDetail}` : " (request/transport failure)"}`, { cause });
  } finally {
    const errors = [];
    if (authorization && channelMayExist) {
      // Recover a delivery ID if the test response was lost after persistence.
      try {
        const received = await request(`${receiver}/received`);
        if (received.status === 200 && Array.isArray(received.body?.items)) {
          for (const item of received.body.items) {
            if (item.path !== `/live-observability/${runId}`) continue;
            try {
              const body = JSON.parse(item.body);
              if (body.run_id === runId && typeof body.event_id === "string") ownedDeliveries.add(body.event_id);
            } catch {}
          }
        }
      } catch {}
      try {
        const deliveries = await admin("/api/admin/alerts/deliveries?limit=1000");
        check(deliveries.status === 200 && Array.isArray(deliveries.body?.items), "Delivery cleanup lookup failed");
        for (const item of deliveries.body.items) if (item.channel_id === channelId && typeof item.id === "string") ownedDeliveries.add(item.id);
      } catch { errors.push("temporary delivery lookup"); }
      for (const id of ownedDeliveries) {
        try {
          const existing = await admin(`/api/admin/alerts/deliveries/${encodeURIComponent(id)}`);
          if (existing.status === 404) continue;
          check(existing.status === 200 && existing.body?.channel_id === channelId, "Refusing to delete an unrelated delivery");
          const removed = await admin(`/api/admin/alerts/deliveries/${encodeURIComponent(id)}`, { method: "DELETE" });
          check(removed.status === 200 && removed.body?.ok === true, "Temporary delivery cleanup failed");
          check((await admin(`/api/admin/alerts/deliveries/${encodeURIComponent(id)}`)).status === 404, "Temporary delivery still exists");
        } catch { errors.push("temporary delivery"); }
      }
      try {
        const existing = await admin(`/api/admin/alerts/channels/${channelId}`);
        if (existing.status !== 404) {
          check(existing.status === 200 && existing.body?.name === runId, "Refusing to delete an unrelated channel");
          const removed = await admin(`/api/admin/alerts/channels/${channelId}`, { method: "DELETE" });
          check(removed.status === 200 && removed.body?.ok === true, "Temporary channel cleanup failed");
          check((await admin(`/api/admin/alerts/channels/${channelId}`)).status === 404, "Temporary channel still exists");
        }
      } catch { errors.push("temporary channel"); }
    }
    if (authorization) {
      try {
        const logout = await admin("/api/auth/logout", { method: "POST", body: {} });
        check(logout.status === 200 && logout.body?.ok === true, "Verification logout failed");
        check((await admin("/api/auth/me")).status === 401, "Verification session was not revoked");
      } catch { errors.push("verification session"); }
    }
    if (errors.length) {
      log(`FAIL cleanup: ${[...new Set(errors)].join(", ")}`);
      failure ||= new Error("Live observability verification cleanup failed");
    } else if (authorization) passed("temporary alert channel/deliveries removed and test session revoked");
  }
  if (failure) throw failure;
  log(`PASS live observability verification (${runId}); access/receiver evidence retained`);
  return { ok: true, runId, checks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await verifyLiveObservability(); }
  catch (cause) { console.error(cause.message); process.exitCode = 1; }
}
