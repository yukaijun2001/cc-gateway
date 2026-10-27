#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { verifyDeployment, verifyKafkaAcknowledgement, verifyAccountLifecycleContract } from "../verify-deployment.mjs";
import { accountLifecycleView } from "../../src/backend/account-lifecycle.mjs";

const expectedProfiles = [
  ["admin@local.test", "admin", null],
  ["vendor-admin@local.test", "vendor", "admin"],
  ["vendor@local.test", "vendor", "standard"],
  ["viewer@local.test", "account_viewer", null],
  ["user@local.test", "user", null],
];
const INSTANCE_ID = "782bde5f-e034-4cc4-9298-40e6e63c2419";

function fixture(overrides = {}) {
  const settings = new Map([["existing_user_setting", "preserve-me"]]);
  const redisKeys = new Map([["existing_user_cache", "preserve-cache"]]);
  const events = [];
  const logs = [];
  let sentCount = 4;
  let ended = false;
  let quit = false;
  let dependencyLoads = 0;
  const validKafka = { ok: true, queued: true, transport: "rest_proxy", response: { offsets: [{ partition: 0, offset: 10, error_code: null, error: null }] } };
  class Pool {
    async query(sql, params) {
      events.push({ type: "sql", sql, params });
      if (sql.startsWith("SELECT item")) {
        return { rows: settings.has(params[0]) ? [{ value: settings.get(params[0]) }] : [] };
      }
      if (sql.startsWith("UPDATE")) {
        assert.match(params[0], /^deployment_verify_[0-9a-f]{32}$/);
        assert.match(sql, /IS DISTINCT FROM \$1/);
        settings.delete(params[0]);
        return { rowCount: 1 };
      }
      throw new Error("unexpected SQL");
    }
    async end() { ended = true; }
  }
  const redis = {
    isOpen: false,
    on() {},
    async connect() { this.isOpen = true; },
    async ping() { return "PONG"; },
    async set(key, value, options) {
      assert.deepEqual(options, { NX: true, EX: 120 });
      if (redisKeys.has(key)) return null;
      redisKeys.set(key, value);
      if (overrides.redisWriteThrows) throw new Error("REDIS_URL=password-must-not-leak");
      return "OK";
    },
    async get(key) { return redisKeys.get(key) ?? null; },
    async eval(sql, { keys, arguments: args }) {
      assert.match(sql, /redis.call\('get', KEYS\[1\]\) == ARGV\[1\]/);
      if (redisKeys.get(keys[0]) === args[0]) return Number(redisKeys.delete(keys[0]));
      return 0;
    },
    async quit() { this.isOpen = false; quit = true; },
  };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = async (rawUrl, options = {}) => {
    const url = new URL(rawUrl);
    const pathname = url.pathname;
    const body = options.body ? JSON.parse(options.body) : null;
    const token = options.headers?.authorization || "";
    const profile = expectedProfiles.find(([id]) => token === `Bearer private-session-${id}`);
    events.push({ type: "http", pathname, method: options.method || "GET" });
    if (pathname === "/healthz") return json({ ok: true });
    if (pathname === "/readyz") return json({ ok: true, status: "ready" });
    if (pathname === "/api/auth/methods") return json({ methods: overrides.methods || ["password_login"] });
    if (["/api/auth/admin-login", "/api/auth/login"].includes(pathname)) {
      assert.ok(expectedProfiles.some(([id]) => id === body.identifier));
      return json({ accessToken: `private-session-${body.identifier}` });
    }
    if (pathname === "/api/auth/me") return json({ email: profile[0], role: profile[1], vendor_role: profile[2], id: `local-${profile[0]}`, status: "active" });
    if (pathname === "/api/auth/logout") return json({ ok: true });
    if (pathname.startsWith("/api/admin/settings/deployment_verify_")) {
      if (overrides.pendingLicense) return json({ error: "license_required" }, profile?.[1] === "admin" ? 402 : 403);
      const key = pathname.split("/").at(-1);
      if (options.method === "PUT") {
        settings.set(key, body.value);
        if (overrides.markerWriteThrows) throw new Error("a lost response containing private-session-secrets");
        return json({ value: body.value });
      }
      return json({ value: settings.get(key) });
    }
    if (pathname === "/api/admin/request-logs" && overrides.pendingLicense) return json({ error: profile?.[1] === "admin" ? "license_required" : "forbidden" }, profile?.[1] === "admin" ? 402 : 403);
    if (pathname === "/api/admin/system/components") {
      if (profile?.[1] !== "admin") return json({ error: "forbidden" }, 403);
      return json({ components: ["postgres", "redis", "tls_sidecar", "tls_profiles"].map((key) => ({ key, status: "ok" })) });
    }
    if (pathname === "/fingerprint") return json({ ok: true, profile: { id: "bundled", name: "claude-code 2.1.280", config_yaml_present: overrides.profileYaml !== false } });
    if (pathname === "/api/admin/log-export/kafka") return json({ enabled: true, brokers: ["test:9092"], encryption_ready: overrides.kafkaEncryption !== false, sasl: { credentials_readable: overrides.kafkaReadable !== false } });
    if (pathname === "/api/admin/log-export/kafka/status") return json({ enabled: true, ok: true, sent_count: sentCount, desired_generation: 2, last_success_at: "2026-10-26T00:00:00.000Z" });
    if (pathname === "/api/admin/log-export/kafka/test") {
      assert.equal(body.generation, 2);
      if (!overrides.kafkaCounterStalls) sentCount += 1;
      return json(overrides.kafka || validKafka);
    }
    if (pathname === "/api/admin/kibana/session") return json({ ok: true, status: "ready", url: "/admin/kibana/" });
    if (pathname === "/admin/kibana/api/status") {
      if (!profile) return json({ error: "unauthorized" }, overrides.publicKibana ? 200 : 401);
      if (profile[1] !== "admin") return json({ error: "forbidden" }, overrides.vendorKibana ? 200 : 403);
      return json({ version: { number: "8.15.3" }, status: { overall: { level: "available" } } });
    }
    if (["/api/admin/request-logs", "/api/admin/moderation-logs", "/api/admin/alerts/channels", "/api/admin/alerts/deliveries"].includes(pathname)) return json({ items: [] });
    if (pathname === "/api/admin/usage/keys") return json({ items: [], summary: { total_keys: 0 } });
    if (pathname === "/api/admin/metrics") return json({ errorRate: { total: 0 }, latency: { byModel: [] } });
    if (pathname === "/api/admin/account-lifecycle") return json(overrides.lifecycle || accountLifecycleView({ groups: [{ id: "test-group", name: "Test group" }], now: Date.parse("2026-10-26T00:00:00.000Z") }));
    if (pathname === "/api/admin/audit") return json({ total: 0, items: [] });
    if (pathname === "/api/admin/outbound-proxies") return json({ proxies: [] });
    if (pathname === "/api/admin/system/info") return json({ nodeVersion: "v22.0.0", uptimeSec: 10 });
    if (pathname === "/api/admin/license/config") {
      if (options.method === "PUT" || options.method === "PATCH") return json({ error: "license_config_locked" }, 403);
      return json({ source: "environment", locked: true, enforcement: "enforced", verifier_configured: true, api_key: "", api_key_configured: true, warnings: [] });
    }
    if (pathname === "/api/admin/license/status") return json(overrides.pendingLicense ? {
      ok: false, status: "not_configured", code: "license_required", signature: null, enforcement: "enforced", signature_present: false,
      instanceId: INSTANCE_ID, access: { allowed: false, blocked: true, reason: "license_required" },
    } : {
      ok: true, status: "active", code: null, signature: null, enforcement: "enforced", signature_present: true,
      instanceId: INSTANCE_ID, access: { allowed: true, blocked: false, reason: "active" },
    });
    if (pathname === "/api/admin/settings") return json([...settings.entries()].map(([key, value]) => ({ key, value })));
    if (pathname === "/api/admin/host-metrics") return json({ current: { host: { available: true, memory: { totalBytes: 1000 } }, containers: { available: true, containers: [{ state: "running", memory_used_bytes: 500, cpu_percent: 0, ...(overrides.dockerStatsFail ? { stats_error: "unavailable" } : {}) }] } }, series: [] });
    throw new Error(`unexpected request: ${pathname}`);
  };
  return {
    run: () => verifyDeployment({
      env: { DEPLOYMENT_VERIFY_URL: "http://gateway.test", DATABASE_URL: "postgres://private", REDIS_URL: "redis://private", TLS_SIDECAR_PROBE_URL: "http://sidecar.test:39090/healthz" },
      fetchImpl, dependencies: async () => { dependencyLoads++; return { Pool, createClient: () => redis }; }, log: (line) => logs.push(line),
    }),
    settings, redisKeys, events, logs, closed: () => ended && quit,
    dependencyLoads: () => dependencyLoads,
  };
}

test("Kafka acknowledgement rejects HTTP success with missing or failed offsets", () => {
  const accepted = { ok: true, queued: true, transport: "rest_proxy", response: { offsets: [{ partition: 0, offset: 0, error_code: 0 }] } };
  assert.equal(verifyKafkaAcknowledgement(accepted), 1);
  assert.equal(verifyKafkaAcknowledgement({ ok: true, queued: true, transport: "native", response: [{ partition: 2, baseOffset: "9223372036854775807", errorCode: 0 }] }), 1);
  for (const response of [undefined, {}, { offsets: [] }, { offsets: [{ partition: 0, offset: -1 }] }, { offsets: [{ partition: 0, offset: 1, error_code: 3 }] }, { offsets: [{ partition: 0, offset: 1, error: "topic does not exist" }] }]) {
    assert.throws(() => verifyKafkaAcknowledgement({ ...accepted, response }));
  }
  assert.throws(() => verifyKafkaAcknowledgement({ ...accepted, transport: "unknown" }));
});

test("lifecycle verification follows the actual overall DTO for both empty and populated pools", () => {
  const now = Date.parse("2026-10-26T00:00:00.000Z");
  const empty = accountLifecycleView({ groups: [{ id: "default", name: "Default" }], now });
  assert.equal(verifyAccountLifecycleContract(empty), true);
  assert.equal(empty.overall.avg_survival_ms, null);
  assert.equal(Object.hasOwn(empty, "summary"), false);
  const populated = accountLifecycleView({
    accounts: [{ id: "account-1", group_ids: ["default"], created_at: new Date(now - 120_000).toISOString(), archived_at: new Date(now - 5000).toISOString() }],
    groups: [{ id: "default", name: "Default" }],
    logs: [{ account_id: "account-1", created_at: new Date(now - 90_000).toISOString(), status_code: 429 }, { account_id: "account-1", created_at: new Date(now - 30_000).toISOString(), status_code: 200 }],
    now,
  });
  assert.equal(verifyAccountLifecycleContract(populated), true);
  assert.equal(populated.overall.recovery_rate, 1);
  for (const mutation of [
    (value) => { value.summary = value.overall; delete value.overall; },
    (value) => { value.overall = {}; },
    (value) => { value.overall.new_accounts = -1; },
    (value) => { value.groups[0].new_accounts += 1; },
    (value) => { value.overall.recovery_rate = 2; },
    (value) => { value.to = value.from; },
    (value) => { value.partial = "false"; },
  ]) {
    const malformed = structuredClone(populated);
    mutation(malformed);
    assert.throws(() => verifyAccountLifecycleContract(malformed));
  }
  empty.overall.avg_survival_ms = 0;
  assert.throws(() => verifyAccountLifecycleContract(empty), /overall statistics/);
});

test("successful verification exercises APIs and removes only its own state/cache/session objects", async () => {
  const fixtureState = fixture();
  const result = await fixtureState.run();
  assert.equal(result.ok, true);
  assert.deepEqual([...fixtureState.settings], [["existing_user_setting", "preserve-me"]]);
  assert.deepEqual([...fixtureState.redisKeys], [["existing_user_cache", "preserve-cache"]]);
  assert.equal(fixtureState.events.filter((event) => event.pathname === "/api/auth/logout").length, 5, "all verification sessions must be logged out");
  assert.equal(fixtureState.events.filter((event) => event.pathname === "/api/auth/logout").length, 5);
  assert.equal(fixtureState.events.some((event) => event.pathname === "/api/admin/kibana/api/status"), false);
  assert.equal(fixtureState.events.some((event) => event.pathname === "/api/admin/alerts/rules" || event.pathname === "/api/admin/alerts/summary"), false);
  const unsafeWrites = fixtureState.events.filter((event) => event.type === "http" && ["PUT", "PATCH", "DELETE"].includes(event.method) && !event.pathname.startsWith("/api/admin/settings/deployment_verify_"));
  assert.deepEqual(unsafeWrites, []);
  assert.doesNotMatch(fixtureState.logs.join("\n"), /private-session|LocalAdmin@2026|LocalVendor(?:Admin)?@2026|LocalViewer@2026|LocalUser@2026/i);
});

test("fresh production install reports activation required and verifies fail-closed gates without DB/Redis writes", async () => {
  const fixtureState = fixture({ pendingLicense: true });
  const result = await fixtureState.run();
  assert.equal(result.ok, true);
  assert.equal(result.activation_required, true);
  assert.equal(result.business_verified, false);
  assert.equal(result.instanceId, INSTANCE_ID);
  assert.ok(result.checks.some((label) => label.includes("trust-root lock")));
  assert.equal(fixtureState.dependencyLoads(), 0, "unlicensed preflight must not claim PostgreSQL/Redis business acceptance");
  assert.deepEqual(fixtureState.events.filter((event) => event.pathname === "/api/admin/request-logs").map((event) => event.method), ["GET", "GET", "GET", "GET", "GET"]);
  assert.equal(fixtureState.events.filter((event) => event.pathname.startsWith("/api/admin/settings/")).length, 1);
  assert.equal(fixtureState.events.filter((event) => event.pathname.startsWith("/api/admin/settings/") && ["PUT", "PATCH", "DELETE"].includes(event.method)).length, 1);
  assert.equal(fixtureState.events.filter((event) => event.pathname === "/api/admin/license/config" && ["PUT", "PATCH"].includes(event.method)).length, 1);
  assert.equal(fixtureState.events.filter((event) => event.pathname === "/api/auth/logout").length, 5);
  assert.deepEqual([...fixtureState.settings], [["existing_user_setting", "preserve-me"]]);
  assert.deepEqual([...fixtureState.redisKeys], [["existing_user_cache", "preserve-cache"]]);
  assert.match(fixtureState.logs.join("\n"), new RegExp(`ACTIVATION REQUIRED: issue a license for Gateway instance ${INSTANCE_ID}`));
  assert.doesNotMatch(fixtureState.logs.join("\n"), /full acceptance passed|container deployment verification \(/i);
});

for (const [label, override, stage] of [
  ["wrong auth methods", { methods: ["magic_code"] }, "authentication methods"],
  ["missing TLS YAML", { profileYaml: false }, "TLS fingerprint"],
  ["failed broker record", { kafka: { ok: true, queued: true, transport: "rest_proxy", response: { offsets: [{ partition: 0, offset: 1, error_code: 29 }] } } }, "Kafka publish acknowledgement"],
  ["Kafka counter does not advance", { kafkaCounterStalls: true }, "Kafka publish acknowledgement"],
  ["Kafka missing encryption", { kafkaEncryption: false }, "Kafka publish acknowledgement"],
  ["Kafka unreadable saved credential", { kafkaReadable: false }, "Kafka publish acknowledgement"],
  ["unauthenticated Kibana exposed", { publicKibana: true }, "authenticated reverse proxy"],
  ["vendor can access Kibana", { vendorKibana: true }, "authenticated reverse proxy"],
  ["Docker stats unavailable", { dockerStatsFail: true }, "twelve-menu read contracts"],
  ["lifecycle invented summary DTO", { lifecycle: { summary: {}, groups: [] } }, "twelve-menu read contracts"],
  ["lost PostgreSQL HTTP response after commit", { markerWriteThrows: true }, "PostgreSQL and Redis"],
  ["lost Redis SET reply after write", { redisWriteThrows: true }, "PostgreSQL and Redis"],
]) {
  test(`${label} fails without leaking secrets or leaving verification records`, async () => {
    const fixtureState = fixture(override);
    await assert.rejects(fixtureState.run(), (cause) => {
      assert.match(cause.message, new RegExp(stage));
      assert.doesNotMatch(cause.message, /private-session|password-must-not-leak/);
      return true;
    });
    assert.deepEqual([...fixtureState.settings], [["existing_user_setting", "preserve-me"]]);
    assert.deepEqual([...fixtureState.redisKeys], [["existing_user_cache", "preserve-cache"]]);
    assert.doesNotMatch(fixtureState.logs.join("\n"), /private-session|password-must-not-leak/);
  });
}
