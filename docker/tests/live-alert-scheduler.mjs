#!/usr/bin/env node
/** Live PostgreSQL/background-alert acceptance; no manual evaluation or mocks. */
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

function check(condition, message) {
  if (condition) return;
  const error = new Error(message);
  error.safeDetail = message;
  throw error;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function password(env) {
  if (env.LIVE_OBSERVABILITY_ADMIN_PASSWORD) return env.LIVE_OBSERVABILITY_ADMIN_PASSWORD;
  if (env.LIVE_OBSERVABILITY_ADMIN_PASSWORD_FILE) return (await readFile(env.LIVE_OBSERVABILITY_ADMIN_PASSWORD_FILE, "utf8")).trim();
  return "LocalAdmin@2026";
}
function postgresDependency() {
  for (const anchor of ["/app/package.json", new URL("../../src/package.json", import.meta.url)]) {
    try { return createRequire(anchor)("pg").Pool; } catch {}
  }
  throw new Error("PostgreSQL verification dependency is unavailable");
}

export async function verifyLiveAlertScheduler({ env = process.env, log = console.log } = {}) {
  const base = String(env.LIVE_OBSERVABILITY_URL || env.DEPLOYMENT_VERIFY_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const receiver = String(env.LIVE_OBSERVABILITY_WEBHOOK_URL || "http://webhook-receiver:18081").replace(/\/$/, "");
  const runId = `scheduler-${randomUUID()}`;
  const suffix = randomUUID().replace(/-/g, "");
  const groupId = `grp_live_${suffix}`, channelId = `alert_channel_live_${suffix}`, ruleId = `alert_rule_live_${suffix}`;
  const table = String(env.POSTGRES_STATE_TABLE || "backend_state");
  check(/^[A-Za-z_][A-Za-z0-9_]*$/.test(table), "Invalid PostgreSQL table name");
  check(env.DATABASE_URL, "Run through docker-entrypoint to supply DATABASE_URL");
  check(!["false", "0", "off", "no"].includes(String(env.ALERT_EVALUATION_ENABLED ?? "true").toLowerCase()), "Background alert evaluation is disabled");
  const configuredInterval = Number(env.ALERT_EVALUATION_INTERVAL_MS);
  const intervalMs = Number.isFinite(configuredInterval) && configuredInterval > 0 ? Math.max(10, Math.trunc(configuredInterval)) : 10_000;
  check(intervalMs <= 120_000, "Scheduler interval exceeds this bounded acceptance test; use a shorter test deployment interval");
  const waitMs = Math.min(600_000, Math.max(90_000, intervalMs * 5, Number(env.LIVE_OBSERVABILITY_WAIT_MS) || 0));
  let pool = null, auth = null, stage = "initialization", failure = null;
  const attempted = { group: false, channel: false, rule: false };
  const checks = [];
  const passed = (name) => { checks.push(name); log(`PASS ${name}`); };

  async function request(pathname, { method = "GET", body, authenticated = true } = {}) {
    // These read routes evaluate rules themselves. Never let the test mask a
    // broken background scheduler by invoking them, including during cleanup.
    check(!(method === "GET" && /^\/api\/admin\/alerts\/(rules|summary)(?:\/|\?|$)/.test(pathname)), "Manual rule evaluation endpoint is forbidden in this test");
    const result = await fetch(pathname.startsWith("/") ? `${base}${pathname}` : pathname, {
      method, redirect: "manual", signal: AbortSignal.timeout(12_000),
      headers: { ...(authenticated ? auth : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    let parsed = null;
    try { parsed = await result.json(); } catch {}
    return { status: result.status, body: parsed };
  }
  async function pgRecord(collection, id) {
    const result = await pool.query(`SELECT item - 'channel_config_enc' - 'url_enc' - 'headers_enc' - 'body_template_enc' AS value FROM "${table}", jsonb_array_elements(COALESCE(state->$1, '[]'::jsonb)) AS item WHERE id = 1 AND item->>'id' = $2`, [collection, id]);
    check(result.rows.length <= 1, "Verification record ID was duplicated");
    return result.rows[0]?.value || null;
  }
  async function deliveries() {
    const result = await pool.query(`SELECT item - 'channel_config_enc' AS value FROM "${table}", jsonb_array_elements(COALESCE(state->'monitoring_alert_deliveries', '[]'::jsonb)) AS item WHERE id = 1 AND item->>'rule_id' = $1 AND item->>'channel_id' = $2`, [ruleId, channelId]);
    return result.rows.map((row) => row.value);
  }
  async function scopedAccounts() {
    const result = await pool.query(`SELECT COUNT(*)::integer AS count FROM "${table}", jsonb_array_elements(COALESCE(state->'oauthAccounts', '[]'::jsonb)) AS item WHERE id = 1 AND (item->>'group_id' = $1 OR COALESCE(item->'group_ids', '[]'::jsonb) @> jsonb_build_array($1::text))`, [groupId]);
    return result.rows[0].count;
  }
  async function receipts() {
    const result = await request(`${receiver}/received`, { authenticated: false });
    check(result.status === 200 && Array.isArray(result.body?.items), "Webhook receiver evidence is unavailable");
    return result.body.items.filter((item) => {
      if (item.path !== `/live-observability/${runId}`) return false;
      try { return JSON.parse(item.body).run_id === runId; } catch { return false; }
    });
  }
  async function until(description, sample) {
    const deadline = Date.now() + waitMs;
    while (Date.now() < deadline) {
      const result = await sample();
      if (result) return result;
      await delay(500);
    }
    check(false, `${description} timed out`);
  }

  try {
    stage = "database and receiver readiness";
    const Pool = postgresDependency();
    pool = new Pool({ connectionString: env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
    await pool.query("SELECT 1");
    const receiverHealth = await request(`${receiver}/healthz`, { authenticated: false });
    check(receiverHealth.status === 200 && receiverHealth.body?.ok === true, "Start the test-tools webhook-receiver before running this test");

    stage = "admin login";
    const login = await request("/api/auth/admin-login", { method: "POST", authenticated: false, body: { identifier: env.LIVE_OBSERVABILITY_ADMIN_IDENTIFIER || "admin@local.test", password: await password(env) } });
    check(login.status === 200 && typeof login.body?.accessToken === "string", "Admin login failed");
    auth = { authorization: `Bearer ${login.body.accessToken}` };
    const me = await request("/api/auth/me");
    check(me.status === 200 && me.body?.role === "admin", "Platform administrator role is required");

    stage = "isolated empty group and notification channel creation";
    check(!await pgRecord("groups", groupId) && !await pgRecord("monitoring_alert_channels", channelId) && !await pgRecord("monitoring_alert_rules", ruleId), "Temporary ID collision");
    attempted.group = true;
    const group = await request("/api/admin/groups", { method: "POST", body: { id: groupId, name: runId, description: "Temporary live scheduler acceptance", is_default: false, vendor_assignable: false } });
    check(group.status === 201 && group.body?.id === groupId, "Temporary group creation failed");
    check((await pgRecord("groups", groupId))?.name === runId && await scopedAccounts() === 0, "Temporary group is not persisted and empty");
    attempted.channel = true;
    const channel = await request("/api/admin/alerts/channels", { method: "POST", body: {
      id: channelId, name: runId, type: "webhook", preset: "custom", enabled: true,
      url: `${receiver}/live-observability/${runId}`, headers: { "x-observability-test": runId },
      body_template: JSON.stringify({ run_id: runId, event_id: "{{event_id}}", event_type: "{{event_type}}" }),
    } });
    check(channel.status === 201 && channel.body?.id === channelId, "Temporary channel creation failed");
    check((await pgRecord("monitoring_alert_channels", channelId))?.name === runId, "Temporary channel did not reach PostgreSQL");

    stage = "background rule firing without evaluation GET requests";
    attempted.rule = true;
    const rule = await request("/api/admin/alerts/rules", { method: "POST", body: {
      id: ruleId, name: runId, metric: "available_accounts", scope_type: "group", scope_id: groupId, scope_name: runId,
      operator: "lt", threshold: 1, duration_seconds: 0, enabled: true, severity: "warning", channel_ids: [channelId],
    } });
    check(rule.status === 201 && rule.body?.id === ruleId, "Temporary rule creation failed");
    log(`WAIT background scheduler (${intervalMs}ms configured interval; no GET rules/summary)`);
    const fired = await until("Background firing and delivery persistence", async () => {
      const current = await pgRecord("monitoring_alert_rules", ruleId);
      const sent = await deliveries();
      check(sent.length <= 1, "Background scheduler created duplicate incident deliveries");
      if (sent[0]?.status === "failed") check(false, "Background webhook failed (persisted delivery status=failed)");
      return current?.current_state === "firing" && sent[0]?.status === "sent" ? { rule: current, delivery: sent[0] } : null;
    });
    check(fired.rule.data_status === "ok" && fired.rule.last_value === 0 && fired.rule.scope_id === groupId, "Firing rule did not use the actual empty-group metric");
    check(Number.isFinite(Date.parse(fired.rule.firing_since)) && Number.isFinite(Date.parse(fired.rule.last_evaluated_at)), "Firing timestamps were not persisted");
    check(fired.delivery.event_type === "firing" && fired.delivery.attempts === 1 && fired.delivery.http_status >= 200 && fired.delivery.http_status < 300, "Persisted firing delivery did not receive a real HTTP acknowledgement");
    const received = await until("Firing webhook receipt", async () => { const rows = await receipts(); check(rows.length <= 1, "Duplicate firing webhook receipts"); return rows[0]; });
    const payload = JSON.parse(received.body);
    check(payload.event_id === fired.delivery.id && payload.event_type === "firing", "Webhook receipt does not match PostgreSQL incident delivery");
    passed("background timer fired on a real empty group and persisted the acknowledged webhook in PostgreSQL");

    stage = "ack persistence and subsequent ticks without duplicate delivery";
    const ack = await request(`/api/admin/alerts/rules/${ruleId}/ack`, { method: "POST", body: {} });
    check(ack.status === 200 && ack.body?.current_state === "firing" && Number.isFinite(Date.parse(ack.body.ack_at)), "Acknowledgement did not preserve the firing incident");
    const acknowledgedAt = ack.body.ack_at;
    const persistedAck = await pgRecord("monitoring_alert_rules", ruleId);
    check(persistedAck?.ack_at === acknowledgedAt, "Acknowledgement did not reach PostgreSQL");
    let lastEvaluation = persistedAck.last_evaluated_at, ticks = 0;
    const observeUntil = Date.now() + Math.max(1500, intervalMs * 2.5);
    log("WAIT two subsequent background ticks after ACK; checking database and receiver for duplicates");
    await until("Two post-ACK background ticks", async () => {
      const current = await pgRecord("monitoring_alert_rules", ruleId);
      check(current?.current_state === "firing" && current.ack_at === acknowledgedAt && current.last_value === 0, "Acknowledged firing state was reset or lost");
      if (current.last_evaluated_at !== lastEvaluation) { ticks += 1; lastEvaluation = current.last_evaluated_at; }
      const sent = await deliveries();
      check(sent.length === 1 && sent[0].id === fired.delivery.id && sent[0].attempts === 1 && sent[0].status === "sent", "ACK caused a duplicate or changed delivery");
      const records = await receipts();
      check(records.length === 1 && JSON.parse(records[0].body).event_id === fired.delivery.id, "ACK caused duplicate webhook messages");
      return ticks >= 2 && Date.now() >= observeUntil;
    });
    passed(`ACK persisted across ${ticks} later background ticks without a repeated webhook`);
  } catch (cause) {
    failure = new Error(`Live alert scheduler failed at ${stage}${cause.safeDetail ? `: ${cause.safeDetail}` : " (transport/database failure)"}`, { cause });
  } finally {
    const errors = [];
    if (pool && auth) {
      // Stop the only test rule first; no other rule is read through the API,
      // acknowledged, disabled or deleted. SQL is SELECT-only throughout.
      if (attempted.rule) {
        try {
          const own = await pgRecord("monitoring_alert_rules", ruleId);
          if (own) {
            check(own.name === runId && own.scope_id === groupId, "Unrelated rule collision");
            const removed = await request(`/api/admin/alerts/rules/${ruleId}`, { method: "DELETE" });
            check(removed.status === 200 && removed.body?.ok === true && !await pgRecord("monitoring_alert_rules", ruleId), "Temporary rule cleanup failed");
          }
        } catch { errors.push("temporary rule"); }
      }
      if (attempted.channel) {
        try {
          for (const item of await deliveries()) {
            check(item.rule_id === ruleId && item.channel_id === channelId, "Unrelated delivery collision");
            const removed = await request(`/api/admin/alerts/deliveries/${encodeURIComponent(item.id)}`, { method: "DELETE" });
            check(removed.status === 200 && removed.body?.ok === true, "Temporary delivery cleanup failed");
          }
          check((await deliveries()).length === 0, "Temporary delivery still exists");
          const own = await pgRecord("monitoring_alert_channels", channelId);
          if (own) {
            check(own.name === runId, "Unrelated channel collision");
            const removed = await request(`/api/admin/alerts/channels/${channelId}`, { method: "DELETE" });
            check(removed.status === 200 && removed.body?.ok === true && !await pgRecord("monitoring_alert_channels", channelId), "Temporary channel cleanup failed");
          }
        } catch { errors.push("temporary channel/delivery"); }
      }
      if (attempted.group) {
        try {
          const own = await pgRecord("groups", groupId);
          if (own) {
            check(own.name === runId && own.is_default === false && await scopedAccounts() === 0, "Temporary group ownership/emptiness changed; leave it untouched");
            const removed = await request(`/api/admin/groups/${groupId}`, { method: "DELETE" });
            check(removed.status === 200 && removed.body?.ok === true && !await pgRecord("groups", groupId), "Temporary group cleanup failed");
          }
        } catch { errors.push("temporary group"); }
      }
    }
    if (auth) {
      try {
        const logout = await request("/api/auth/logout", { method: "POST", body: {} });
        check(logout.status === 200 && logout.body?.ok === true && (await request("/api/auth/me")).status === 401, "Verification session cleanup failed");
      } catch { errors.push("verification session"); }
    }
    if (pool) {
      try { await pool.end(); } catch { errors.push("database connection"); }
    }
    if (errors.length) {
      log(`FAIL cleanup: ${errors.join(", ")}; run=${runId}`);
      failure ||= new Error("Live alert scheduler cleanup failed");
    } else if (auth) passed("only this test's group/rule/channel/delivery removed; session revoked; PostgreSQL confirms removal");
  }
  if (failure) throw failure;
  log(`PASS live background alert scheduler (${runId}); receiver/access evidence retained`);
  return { ok: true, runId, checks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await verifyLiveAlertScheduler(); }
  catch (cause) { console.error(cause.message); process.exitCode = 1; }
}
