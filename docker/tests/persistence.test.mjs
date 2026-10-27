import assert from "node:assert/strict";
import test from "node:test";
import { persistenceProbe } from "./persistence.mjs";

const profiles = [
  ["admin@local.test", "admin", null], ["vendor-admin@local.test", "vendor", "admin"],
  ["vendor@local.test", "vendor", "standard"], ["viewer@local.test", "account_viewer", null], ["user@local.test", "user", null],
];

function fixture() {
  const settings = new Map([["existing", "unchanged"]]);
  const keys = new Map([["existing-cache", "unchanged"]]);
  const identities = profiles.flatMap(([email, role, vendor_role], index) => {
    const row = { id: `account-${index}`, email, role, vendor_role, source: "users" };
    return role === "vendor" ? [row, { ...row, source: "vendors" }] : [row];
  });
  const events = [];
  const log = [];
  let lostSet = false;
  let ttl = -1;
  class Pool {
    async query(sql, parameters) {
      events.push({ type: "sql", sql });
      if (sql.startsWith("SELECT source")) return { rows: structuredClone(identities) };
      if (sql.startsWith("SELECT item")) return { rows: settings.has(parameters[0]) ? [{ value: settings.get(parameters[0]) }] : [] };
      if (sql.startsWith("UPDATE")) {
        assert.match(sql, /IS DISTINCT FROM/);
        if (settings.get(parameters[0]) === parameters[1]) settings.delete(parameters[0]);
        return { rowCount: 1 };
      }
      throw new Error("unexpected sql");
    }
    async end() { events.push({ type: "pool-close" }); }
  }
  function createClient() {
    return {
      isOpen: false,
      on() {},
      async connect() { this.isOpen = true; },
      async ping() { return "PONG"; },
      async get(key) { return keys.get(key) ?? null; },
      async ttl() { return ttl; },
      async set(key, value, options) {
        assert.deepEqual(options, { NX: true }, "marker must not expire across reinstall");
        if (keys.has(key)) return null;
        keys.set(key, value);
        if (lostSet) throw Error("secret=NEVER_PRINT");
        return "OK";
      },
      async eval(sql, { keys: [key], arguments: [value] }) {
        assert.match(sql, /redis.call\('get'/);
        if (keys.get(key) === value) keys.delete(key);
        return 1;
      },
      async quit() { this.isOpen = false; events.push({ type: "redis-close" }); },
    };
  }
  async function fetchImpl(input, options) {
    const pathname = new URL(input).pathname;
    events.push({ type: "http", pathname, method: options.method });
    const body = options.body ? JSON.parse(options.body) : {};
    const email = options.headers.authorization?.replace("Bearer SESSION:", "");
    let result;
    if (pathname.endsWith("/admin-login") || pathname.endsWith("/login")) result = { accessToken: `SESSION:${body.identifier}` };
    else if (pathname.endsWith("/me")) result = { ...identities.find((row) => row.email === email), status: "active" };
    else if (pathname.endsWith("/logout")) result = { ok: true };
    else if (pathname.startsWith("/api/admin/settings/")) {
      const key = pathname.split("/").at(-1);
      if (options.method === "PUT") settings.set(key, body.value);
      result = { value: settings.get(key) };
    } else throw Error("unexpected request");
    return new Response(JSON.stringify(result), { status: 200 });
  }
  return {
    run: (phase, manifest) => persistenceProbe({ phase, manifest, env: { DATABASE_URL: "postgres://private", REDIS_URL: "redis://private" }, fetchImpl, dependencies: async () => ({ Pool, createClient }), log: (row) => log.push(row) }),
    settings, keys, identities, events, log,
    loseSet() { lostSet = true; },
    setTtl(value) { ttl = value; },
  };
}

test("prepare/check/cleanup preserve unrelated data and output only non-sensitive markers", async () => {
  const f = fixture();
  const manifest = await f.run("prepare");
  assert.equal(f.settings.get(manifest.setting_key), manifest.value);
  assert.equal(f.keys.get(manifest.redis_key), manifest.value);
  assert.equal(manifest.accounts.length, 5);
  assert.doesNotMatch(JSON.stringify(manifest), /SESSION|password|postgres:\/\/|redis:\/\//i);
  assert.equal((await f.run("check", manifest)).accounts_verified, 5);
  await f.run("cleanup", manifest);
  await f.run("cleanup", manifest);
  assert.deepEqual([...f.settings], [["existing", "unchanged"]]);
  assert.deepEqual([...f.keys], [["existing-cache", "unchanged"]]);
  assert.equal(f.events.filter((event) => event.pathname === "/api/auth/logout").length, 8);
  assert.equal(f.events.filter((event) => event.type === "pool-close").length, 4);
  assert.equal(f.events.filter((event) => event.type === "redis-close").length, 4);
});

test("check rejects lost PostgreSQL state, expiring Redis and duplicate identities", async () => {
  for (const failure of ["postgres", "redis", "ttl", "duplicate"]) {
    const f = fixture();
    const manifest = await f.run("prepare");
    if (failure === "postgres") f.settings.delete(manifest.setting_key);
    if (failure === "redis") f.keys.delete(manifest.redis_key);
    if (failure === "ttl") f.setTtl(60);
    if (failure === "duplicate") f.identities.push({ ...f.identities[0] });
    await assert.rejects(f.run("check", manifest), /Persistence check failed/);
    assert.equal(f.settings.get("existing"), "unchanged");
    assert.equal(f.keys.get("existing-cache"), "unchanged");
  }
});

test("cleanup refuses arbitrary keys and does not delete changed marker values", async () => {
  const f = fixture();
  const manifest = await f.run("prepare");
  await assert.rejects(f.run("cleanup", { ...manifest, setting_key: "existing" }), /initialization/);
  f.settings.set(manifest.setting_key, "operator-changed");
  f.keys.set(manifest.redis_key, "operator-changed");
  await assert.rejects(f.run("cleanup", manifest), /targeted marker cleanup/);
  assert.equal(f.settings.get(manifest.setting_key), "operator-changed");
  assert.equal(f.keys.get(manifest.redis_key), "operator-changed");
  assert.equal(f.settings.get("existing"), "unchanged");
});

test("lost Redis SET response rolls back both committed markers and sanitizes error output", async () => {
  const f = fixture();
  f.loseSet();
  await assert.rejects(f.run("prepare"), (cause) => {
    assert.match(cause.message, /Persistence prepare failed/);
    assert.doesNotMatch(cause.message, /NEVER_PRINT/);
    return true;
  });
  assert.deepEqual([...f.settings], [["existing", "unchanged"]]);
  assert.deepEqual([...f.keys], [["existing-cache", "unchanged"]]);
  assert.doesNotMatch(f.log.join("\n"), /NEVER_PRINT/);
});
