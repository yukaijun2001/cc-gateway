#!/usr/bin/env node
/** Isolated prepare/check/cleanup probes for retained PostgreSQL/Redis volumes. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ACCOUNTS = Object.freeze([
  { email: "admin@local.test", password: "LocalAdmin@2026", role: "admin", vendor_role: null, login: "admin-login" },
  { email: "vendor-admin@local.test", password: "LocalVendorAdmin@2026", role: "vendor", vendor_role: "admin", login: "admin-login" },
  { email: "vendor@local.test", password: "LocalVendor@2026", role: "vendor", vendor_role: "standard", login: "admin-login" },
  { email: "viewer@local.test", password: "LocalViewer@2026", role: "account_viewer", vendor_role: null, login: "login" },
  { email: "user@local.test", password: "LocalUser@2026", role: "user", vendor_role: null, login: "login" },
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

async function loadDependencies() {
  for (const anchor of [new URL("../../src/package.json", import.meta.url), new URL("file:///app/package.json")]) {
    try {
      const require = createRequire(anchor);
      return { Pool: require("pg").Pool, createClient: require("redis").createClient };
    } catch (cause) { if (cause.code !== "MODULE_NOT_FOUND") throw new Error("Dependency resolution failed"); }
  }
  throw new Error("PostgreSQL/Redis packages are required");
}

function markerFor(runId, env) {
  return { settingKey: `deployment_persistence_${runId.replaceAll("-", "")}`, redisKey: `${env.REDIS_KEY_PREFIX || "claude-console:"}deployment-persistence:${runId}` };
}

function validateManifest(value, env) {
  assert.equal(value?.schema, "claude-gateway-persistence-v1");
  assert.match(value.run_id || "", UUID);
  assert.match(value.value || "", UUID);
  assert.deepEqual({ settingKey: value.setting_key, redisKey: value.redis_key }, markerFor(value.run_id, env));
  assert.equal(Array.isArray(value.accounts) && value.accounts.length === ACCOUNTS.length, true);
  for (const [index, account] of ACCOUNTS.entries()) {
    const saved = value.accounts[index];
    assert.equal(saved.email, account.email);
    assert.equal(saved.role, account.role);
    assert.equal(saved.vendor_role, account.vendor_role);
    assert.equal(typeof saved.id, "string");
    assert.ok(saved.id);
  }
  return value;
}

export async function persistenceProbe({ phase, manifest, env = process.env, fetchImpl = fetch, dependencies = loadDependencies, log = (message) => console.error(message) }) {
  assert.ok(["prepare", "check", "cleanup"].includes(phase), "Expected prepare, check or cleanup");
  let stage = "initialization";
  let failure = null;
  let result;
  let pool;
  let redis;
  let marker;
  let ownsMarker = false;
  let cleanupAttempted = false;
  const sessions = [];
  const base = String(env.DEPLOYMENT_VERIFY_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const table = String(env.POSTGRES_STATE_TABLE || "backend_state");
  let settingQuery;

  async function request(pathname, { token, method = "GET", body } = {}) {
    const response = await fetchImpl(`${base}${pathname}`, {
      method, redirect: "manual", signal: AbortSignal.timeout(12_000),
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const parsed = await response.json();
    assert.equal(response.status, 200, "HTTP request failed");
    return parsed;
  }

  async function login(account) {
    const response = await request(`/api/auth/${account.login}`, { method: "POST", body: { identifier: account.email, password: account.password } });
    assert.equal(typeof response.accessToken, "string");
    assert.ok(response.accessToken);
    sessions.push(response.accessToken);
    const me = await request("/api/auth/me", { token: response.accessToken });
    assert.equal(me.email, account.email);
    assert.equal(me.role, account.role);
    assert.equal(me.vendor_role ?? null, account.vendor_role);
    assert.equal(me.status, "active");
    return { token: response.accessToken, id: me.id };
  }

  async function identities() {
    // Only select public identity metadata; never retrieve password hashes.
    const { rows } = await pool.query(`SELECT source, item->>'id' AS id, item->>'email' AS email, item->>'username' AS username, item->>'role' AS role, item->>'vendor_role' AS vendor_role FROM "${table}", LATERAL (SELECT 'users' AS source, value AS item FROM jsonb_array_elements(COALESCE(state->'users', '[]'::jsonb)) UNION ALL SELECT 'vendors' AS source, value AS item FROM jsonb_array_elements(COALESCE(state->'vendors', '[]'::jsonb))) AS records WHERE id = 1 AND (lower(item->>'email') = ANY($1::text[]) OR lower(item->>'username') = ANY($1::text[]))`, [ACCOUNTS.map((account) => account.email)]);
    return ACCOUNTS.map((account) => {
      const matches = (row) => [row.email, row.username].some((value) => String(value || "").toLowerCase() === account.email);
      const users = rows.filter((row) => row.source === "users" && matches(row));
      assert.equal(users.length, 1, "Retained account missing or duplicated");
      const user = users[0];
      assert.equal(user.role, account.role);
      assert.equal(user.vendor_role ?? null, account.vendor_role);
      const vendors = rows.filter((row) => row.source === "vendors" && matches(row));
      assert.equal(vendors.length, account.role === "vendor" ? 1 : 0, "Vendor projection missing or duplicated");
      if (vendors.length) assert.equal(vendors[0].id, user.id, "Vendor projection identity changed");
      return { id: user.id, email: account.email, role: account.role, vendor_role: account.vendor_role };
    });
  }

  async function verifyMarker(token) {
    const sql = await pool.query(settingQuery, [marker.setting_key]);
    assert.equal(sql.rows.length, 1, "PostgreSQL marker missing or duplicated");
    assert.equal(sql.rows[0].value, marker.value, "PostgreSQL marker value changed");
    const api = await request(`/api/admin/settings/${marker.setting_key}`, { token });
    assert.equal(api.value, marker.value, "HTTP setting no longer matches PostgreSQL");
    assert.equal(await redis.get(marker.redis_key), marker.value, "Redis marker missing or changed");
    assert.equal(await redis.ttl(marker.redis_key), -1, "Redis persistence marker must have no TTL");
  }

  async function removeMarker() {
    cleanupAttempted = true;
    const failures = [];
    if (pool && marker) {
      try {
        // Both the unique key and value must match. Concurrent unrelated state
        // updates survive because only this JSONB array item is filtered.
        await pool.query(`UPDATE "${table}" SET state = jsonb_set(state, '{settings}', COALESCE((SELECT jsonb_agg(item ORDER BY ord) FROM jsonb_array_elements(COALESCE(state->'settings', '[]'::jsonb)) WITH ORDINALITY AS entries(item, ord) WHERE item->>'key' IS DISTINCT FROM $1 OR item->'value' IS DISTINCT FROM to_jsonb($2::text)), '[]'::jsonb)), updated_at = NOW() WHERE id = 1`, [marker.setting_key, marker.value]);
        assert.equal((await pool.query(settingQuery, [marker.setting_key])).rows.length, 0, "Marker differs; unrelated record was preserved");
      } catch { failures.push("PostgreSQL marker cleanup"); }
    }
    if (redis?.isOpen && marker) {
      try {
        await redis.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", { keys: [marker.redis_key], arguments: [marker.value] });
        assert.equal(await redis.get(marker.redis_key), null, "Redis marker differs; unrelated key was preserved");
      } catch { failures.push("Redis marker cleanup"); }
    }
    assert.equal(failures.length, 0, failures.join(", "));
  }

  try {
    assert.ok(env.DATABASE_URL && env.REDIS_URL, "Run through docker-entrypoint.mjs for connection configuration");
    assert.match(table, /^[A-Za-z_][A-Za-z0-9_]*$/);
    settingQuery = `SELECT item->'value' AS value FROM "${table}", jsonb_array_elements(COALESCE(state->'settings', '[]'::jsonb)) AS item WHERE id = 1 AND item->>'key' = $1`;
    if (phase !== "prepare") marker = validateManifest(manifest, env);
    const { Pool, createClient } = await dependencies();
    pool = new Pool({ connectionString: env.DATABASE_URL, max: 2, connectionTimeoutMillis: 5000, statement_timeout: 5000 });
    redis = createClient({ url: env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
    redis.on("error", () => undefined);
    await redis.connect();
    assert.equal(await redis.ping(), "PONG");
    stage = "administrator authentication";
    const admin = await login(ACCOUNTS[0]);
    if (phase === "prepare") {
      stage = "prepare unique PostgreSQL and Redis markers";
      const runId = randomUUID();
      const keys = markerFor(runId, env);
      marker = { schema: "claude-gateway-persistence-v1", run_id: runId, created_at: new Date().toISOString(), setting_key: keys.settingKey, redis_key: keys.redisKey, value: randomUUID(), accounts: await identities() };
      assert.equal((await pool.query(settingQuery, [marker.setting_key])).rows.length, 0);
      assert.equal(await redis.get(marker.redis_key), null);
      ownsMarker = true; // A lost API/Redis response may still have committed.
      const saved = await request(`/api/admin/settings/${marker.setting_key}`, { token: admin.token, method: "PUT", body: { value: marker.value } });
      assert.equal(saved.value, marker.value);
      assert.equal(await redis.set(marker.redis_key, marker.value, { NX: true }), "OK");
      await verifyMarker(admin.token);
      result = marker;
    } else if (phase === "check") {
      stage = "retained marker API/PostgreSQL/Redis verification";
      await verifyMarker(admin.token);
      stage = "retained five-role account identity verification";
      assert.deepEqual(await identities(), marker.accounts, "Account identities changed after reinstall");
      assert.equal(admin.id, marker.accounts[0].id);
      for (const [index, account] of ACCOUNTS.slice(1).entries()) {
        const authenticated = await login(account);
        assert.equal(authenticated.id, marker.accounts[index + 1].id);
      }
      result = { ok: true, phase, run_id: marker.run_id, accounts_verified: ACCOUNTS.length };
    } else {
      stage = "targeted marker cleanup";
      await removeMarker();
      result = { ok: true, phase, run_id: marker.run_id };
    }
  } catch {
    failure = new Error(`Persistence ${phase} failed at ${stage}`);
  } finally {
    for (const token of sessions.reverse()) {
      try { assert.equal((await request("/api/auth/logout", { token, method: "POST", body: {} })).ok, true); }
      catch { failure ||= new Error("Persistence verification session cleanup failed"); }
    }
    if (phase === "prepare" && failure && ownsMarker && !cleanupAttempted) {
      try { await removeMarker(); } catch { failure = new Error("Prepare failed and marker rollback failed; operator cleanup required"); }
    }
    if (redis?.isOpen) {
      try { await redis.quit(); } catch { failure ||= new Error("Redis verification connection cleanup failed"); }
    }
    if (pool) {
      try { await pool.end(); } catch { failure ||= new Error("PostgreSQL verification connection cleanup failed"); }
    }
  }
  if (failure) throw failure;
  log(`PASS persistence ${phase}: ${phase === "prepare" ? "API/PostgreSQL marker and non-expiring Redis key created" : phase === "check" ? "retained values and five unique account identities verified" : "only this run's matching markers removed"}`);
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [phase, file = "-"] = process.argv.slice(2);
  try {
    if (phase === "--help") {
      console.log("Usage: node persistence.mjs prepare > manifest.json\n       node persistence.mjs check manifest.json\n       node persistence.mjs cleanup manifest.json\nUse '-' to read the manifest from stdin. Run through docker-entrypoint.mjs.");
    } else {
      let manifest;
      if (phase !== "prepare") {
        let raw;
        if (file === "-") { raw = ""; for await (const chunk of process.stdin) { raw += chunk; if (raw.length > 64 * 1024) throw new Error("Manifest too large"); } }
        else raw = await readFile(file, "utf8");
        manifest = JSON.parse(raw);
      }
      const result = await persistenceProbe({ phase, manifest });
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (cause) {
    console.error(cause.message.startsWith("Persistence") || cause.message.startsWith("Prepare") ? cause.message : "Persistence probe input or initialization failed");
    process.exitCode = 1;
  }
}
