import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { signConsoleToken, verifyConsoleToken, jwtSecret, createPasswordHash, checkPassword } from "../dist/services/console-auth.js";
import { BackendService } from "../compat/backend/service.mjs";

const env = { NODE_ENV: "test", JWT_SECRET: "test-secret-32-bytes-long-not-production" };
const user = { id: randomUUID(), username: "operator", role: "vendor", permissions: ["account_pool_view"], status: "active" };
const now = Date.UTC(2026, 9, 29, 12);

test("bcrypt is salted and verifies exact passwords without 72-byte truncation", async () => {
  const [a, b] = await Promise.all([createPasswordHash("unit-test-password"), createPasswordHash("unit-test-password")]);
  assert.match(a, /^\$2b\$12\$/);
  assert.notEqual(a, b);
  assert.equal(await checkPassword("unit-test-password", a), true);
  assert.equal(await checkPassword("wrong", a), false);
  await assert.rejects(createPasswordHash("界".repeat(25)), /72 UTF-8/);
  assert.equal(await checkPassword("password", "f".repeat(64)), false);
});

test("JWT is HS256 with required typed claims and fails closed", () => {
  const token = signConsoleToken(user, { env, now, ttlMs: 10000 });
  const claims = verifyConsoleToken(token, { env, now });
  assert.equal(claims.userId, user.id);
  assert.equal(claims.username, user.username);
  assert.equal(claims.iat, now / 1000);
  assert.equal(claims.exp, now / 1000 + 10);
  assert.deepEqual(claims.permissions, user.permissions);
  assert.equal(jwt.decode(token, { complete: true }).header.alg, "HS256");
  const alteredAlgorithm = jwt.sign({ ...claims }, env.JWT_SECRET, { algorithm: "HS384" });
  for (const invalid of ["sess_old", "sk_not_a_console_token", `${token.slice(0, -12)}123456789012`, alteredAlgorithm]) {
    assert.throws(() => verifyConsoleToken(invalid, { env, now }), /Invalid or expired token/);
  }
  assert.throws(() => verifyConsoleToken(token, { env, now: now + 10000 }), /Invalid or expired token/);
  assert.throws(() => verifyConsoleToken(token, { env: { ...env, JWT_SECRET: "different-32-byte-secret-for-validation" }, now }), /Invalid or expired token/);
  assert.throws(() => jwtSecret({ NODE_ENV: "production" }), /required in production/);
  assert.throws(() => jwtSecret({ NODE_ENV: "production", JWT_SECRET: "short" }), /32 bytes/);
});

test("JWT does not bypass revocation, disablement or live role updates", async () => {
  const data = { users: [structuredClone(user)], sessions: [] };
  const store = {
    async transact(mutator) { return mutator(data); },
    async get(name, id) { return structuredClone(data[name].find(item => item.id === id)); },
    async insert(name, item) { data[name].push(structuredClone(item)); return item; },
    async find(name, predicate) { return structuredClone(data[name].filter(predicate)); },
    async update(name, id, updater) { const index = data[name].findIndex(item => item.id === id); data[name][index] = updater(data[name][index]); return data[name][index]; },
  };
  const service = new BackendService(store, { env, clock: () => now });
  const token = await service.createSession(user.id);
  assert.equal((await service.resolveSession(token)).id, user.id);
  data.users[0].role = "user";
  assert.equal((await service.resolveSession(token)).role, "user");
  data.users[0].status = "disabled";
  assert.equal(await service.resolveSession(token), null);
  data.users[0].status = "active";
  const renewed = await service.refreshSession(token);
  assert.notEqual(renewed, token);
  assert.equal(await service.resolveSession(token), null);
  assert.equal((await service.resolveSession(renewed)).id, user.id);
  await service.revokeSession(renewed);
  assert.equal(await service.resolveSession(renewed), null);
});

test("six console roles preserve administrative permission boundaries", async () => {
  const { authorizeAdminRoute } = await import("../dist/services/console-authorization.js");
  const roles = [
    { role: "admin" }, { role: "vendor", vendor_role: "agent" },
    { role: "vendor", vendor_role: "admin" }, { role: "vendor", vendor_role: "standard" },
    { role: "account_viewer" }, { role: "user" },
  ];
  assert.deepEqual(roles.map(user => authorizeAdminRoute(user, "/admin/users", "GET") === true), [true, false, false, false, false, false]);
  assert.deepEqual(roles.map(user => authorizeAdminRoute(user, "/admin/oauth-accounts", "GET") === true), [true, true, true, true, true, false]);
  assert.deepEqual(roles.map(user => authorizeAdminRoute(user, "/admin/oauth-accounts/id/purge", "POST") === true), [true, true, true, true, false, false]);
  assert.deepEqual(roles.map(user => authorizeAdminRoute(user, "/admin/vendors", "POST") === true), [true, true, true, false, false, false]);
  assert.deepEqual(roles.map(user => authorizeAdminRoute(user, "/admin/groups", "PATCH") === true), [true, false, false, false, false, false]);
});

test("login failures expire and reset without retaining identifiers", async () => {
  const { LoginLimiter } = await import("../dist/services/login-limiter.js");
  const limiter = new LoginLimiter({ windowMs: 1000, maximumFailures: 2, lockMs: 5000 });
  const key = limiter.key("127.0.0.1", "admin", "Operator");
  assert.equal(key, limiter.key("127.0.0.1", "admin", " operator "));
  assert.equal(limiter.fail(key, 1000), null);
  assert.equal(limiter.fail(key, 1001), 5);
  assert.equal(limiter.retryAfter(key, 2001), 4);
  assert.equal(limiter.retryAfter(key, 6001), null);
  assert.equal(limiter.fail(key, 6001), null);
  limiter.clear(key);
  assert.equal(limiter.retryAfter(key, 6001), null);
});
