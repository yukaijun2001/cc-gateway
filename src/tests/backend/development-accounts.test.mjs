import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { JsonStore } from "../../backend/store.mjs";
import { defaultGroup, defaultUser } from "../../backend/schema.mjs";
import { BackendService, hashPassword, verifyPassword } from "../../backend/service.mjs";
import { createBackendRouter } from "../../backend/router.mjs";
import {
  DEVELOPMENT_ACCOUNT_PROFILES,
  developmentAccountsPolicy,
  initializeDevelopmentAccounts,
} from "../../backend/development-accounts.mjs";

const execFileAsync = promisify(execFile);
const root = await mkdtemp(path.join(tmpdir(), "claude-development-accounts-"));
const env = { NODE_ENV: "test", ENABLE_DEVELOPMENT_ACCOUNTS: "true" };
const profile = (key) => DEVELOPMENT_ACCOUNT_PROFILES.find((item) => item.key === key);
let testCount = 0;

async function test(name, run) {
  await run();
  testCount += 1;
  console.log(`PASS ${name}`);
}

function storeAt(name, options) {
  return new JsonStore(path.join(root, `${name}.json`), options);
}

try {
  await test("explicit opt-in and separate production guard do not touch storage", async () => {
    const throwingStore = { init() { throw new Error("must not initialize"); }, transact() { throw new Error("must not transact"); } };
    assert.equal(developmentAccountsPolicy({}).enabled, false);
    assert.equal(developmentAccountsPolicy({ ENABLE_DEVELOPMENT_ACCOUNTS: "1" }).enabled, false);
    const disabled = await initializeDevelopmentAccounts(throwingStore, { env: {} });
    assert.deepEqual(disabled.accounts, []);
    assert.equal(disabled.reason, "explicit_enable_required");
    const production = await initializeDevelopmentAccounts(throwingStore, { env: { ...env, NODE_ENV: "production" } });
    assert.equal(production.reason, "production_disabled");
    assert.equal(developmentAccountsPolicy({ ...env, NODE_ENV: "production", ALLOW_DEVELOPMENT_ACCOUNTS_IN_PRODUCTION: "true" }).enabled, true);
  });

  await test("all five profiles persist salted hashes and supplier parent/read-model links", async () => {
    const store = storeAt("all-profiles");
    await store.init();
    await store.insert("groups", defaultGroup({ id: "grp_local_default", is_default: true }));
    const result = await initializeDevelopmentAccounts(store, { env });
    assert.equal(result.created, 5);
    assert.equal(result.conflicts, 0);
    assert.equal(result.vendor_projections_created, 2);
    assert.equal(result.accounts.every((item) => item.password_matches && item.role_matches && item.parent_matches), true);
    const state = await new JsonStore(store.filePath).read();
    assert.equal(state.users.length, 5);
    assert.equal(state.vendors.length, 2);
    assert.equal(new Set(state.users.map((user) => user.password_hash)).size, 5);
    const serialized = await readFile(store.filePath, "utf8");
    for (const expected of DEVELOPMENT_ACCOUNT_PROFILES) {
      const user = state.users.find((item) => item.id === expected.id);
      assert.equal(user.role, expected.role);
      assert.equal(user.vendor_role, expected.vendor_role);
      assert.deepEqual(user.login_kinds, [expected.login_kind]);
      assert.match(user.password_hash, /^scrypt\$[\w-]+\$[\w-]+$/);
      assert.equal(await verifyPassword(expected.password, user.password_hash), true);
      assert.equal(serialized.includes(expected.password), false);
      assert.equal(JSON.stringify(result).includes(expected.password), false);
      assert.equal(JSON.stringify(result).includes(user.password_hash), false);
      assert.equal(Object.hasOwn(user, "password"), false);
      if (user.role === "vendor") {
        const projection = state.vendors.find((item) => item.id === user.id);
        assert.deepEqual(projection, user);
        assert.deepEqual(user.group_ids, ["grp_local_default"]);
      }
    }
    assert.equal(state.users.find((item) => item.id === profile("vendor").id).parent_vendor_id, profile("vendor-admin").id);
  });

  await test("correct login endpoints work, wrong endpoint kinds are denied", async () => {
    const store = storeAt("all-profiles");
    const service = new BackendService(store, { env });
    await service.init();
    const router = createBackendRouter(service);
    for (const expected of DEVELOPMENT_ACCOUNT_PROFILES) {
      const pathname = expected.login_kind === "admin" ? "/api/auth/admin-login" : "/api/auth/login";
      const result = await router({ method: "POST", pathname, body: { identifier: expected.identifier, password: expected.password } });
      assert.equal(result.status, 200, `${expected.key}: ${JSON.stringify(result)}`);
      assert.equal(result.body.user.role, expected.role);
      assert.equal(Object.hasOwn(result.body.user, "password_hash"), false);
      const resolved = await service.resolveSession(result.body.accessToken);
      assert.equal(resolved.id, expected.id);
      await assert.rejects(
        () => service.login({ identifier: expected.identifier, password: expected.password, kind: expected.login_kind === "admin" ? "user" : "admin" }),
        (error) => error.code === "invalid_credentials" && error.status === 401,
      );
    }
  });

  await test("repeated initialization preserves every existing fixture record", async () => {
    const store = storeAt("all-profiles");
    const before = await store.read();
    const result = await initializeDevelopmentAccounts(store, { env });
    const after = await store.read();
    assert.equal(result.created, 0);
    assert.equal(result.existing, 5);
    assert.equal(result.vendor_projections_created, 0);
    assert.deepEqual(after.users, before.users);
    assert.deepEqual(after.vendors, before.vendors);
  });

  await test("changed fixture passwords, roles, status and identifiers are not reset", async () => {
    const store = storeAt("changed-fixture");
    await initializeDevelopmentAccounts(store, { env });
    const newHash = await hashPassword("NewPrivatePassword@2026");
    await store.update("users", profile("admin").id, (user) => ({ ...user, role: "user", email: "changed@example.test", username: "changed", status: "disabled", password_hash: newHash, login_kinds: ["user"] }));
    const before = await store.read();
    const result = await initializeDevelopmentAccounts(store, { env });
    const after = await store.read();
    assert.deepEqual(after.users, before.users);
    assert.deepEqual(after.vendors, before.vendors);
    const changed = result.accounts.find((item) => item.profile === "admin");
    assert.equal(changed.status, "existing");
    assert.equal(changed.password_matches, false);
    assert.equal(changed.role_matches, false);
    assert.equal(changed.identifier_matches, false);
    assert.equal(changed.login_kind_enabled, false);
    assert.equal(changed.actual_status, "disabled");
  });

  await test("case-insensitive cross-field identities and occupied ids are conflicts, not overwrites", async () => {
    const store = storeAt("identity-conflicts");
    await store.init();
    const existingHash = await hashPassword("ExistingSecret@2026");
    const existing = defaultUser({ id: "existing_real_user", username: "ADMIN@LOCAL.TEST", email: "someone@example.test", role: "user", password_hash: existingHash });
    const occupied = defaultUser({ id: profile("viewer").id, username: "real-viewer", email: "viewer@example.test", role: "admin", password_hash: existingHash });
    await store.insert("users", existing);
    await store.insert("users", occupied);
    const result = await initializeDevelopmentAccounts(store, { env });
    assert.equal(result.conflicts, 2);
    assert.equal(result.created, 3);
    assert.equal(result.accounts.find((item) => item.profile === "admin").conflicts[0].code, "identifier_in_use");
    assert.equal(result.accounts.find((item) => item.profile === "viewer").conflicts[0].code, "reserved_id_in_use");
    assert.deepEqual(await store.get("users", existing.id), existing);
    assert.deepEqual(await store.get("users", occupied.id), occupied);
    assert.equal(await store.get("users", profile("admin").id), null);
  });

  await test("foreign supplier identities block parent-dependent creation without altering them", async () => {
    const store = storeAt("parent-conflict");
    await store.init();
    const foreign = defaultUser({ id: "real_supplier", email: profile("vendor-admin").identifier, role: "vendor", vendor_role: "standard" });
    await store.insert("vendors", foreign);
    const result = await initializeDevelopmentAccounts(store, { env });
    assert.equal(result.conflicts, 1);
    assert.equal(result.blocked, 1);
    assert.equal(result.created, 3);
    assert.equal(result.accounts.find((item) => item.profile === "vendor").reason, "parent_vendor_admin_unavailable");
    assert.deepEqual(await store.get("vendors", foreign.id), foreign);
    assert.equal(await store.get("users", profile("vendor-admin").id), null);
    assert.equal(await store.get("users", profile("vendor").id), null);
  });

  await test("an orphan supplier projection never restores a deleted login/password", async () => {
    const store = storeAt("orphan");
    await initializeDevelopmentAccounts(store, { env });
    await store.remove("users", profile("vendor").id);
    const before = await store.read();
    const result = await initializeDevelopmentAccounts(store, { env });
    assert.equal(result.conflicts, 1);
    assert.equal(result.accounts.find((item) => item.profile === "vendor").conflicts[0].code, "orphan_vendor_projection");
    const after = await store.read();
    assert.deepEqual(after.users, before.users);
    assert.deepEqual(after.vendors, before.vendors);
  });

  await test("missing supplier read-model repair is additive and preserves login credentials", async () => {
    const store = storeAt("projection-repair");
    await initializeDevelopmentAccounts(store, { env });
    await store.remove("vendors", profile("vendor").id);
    const before = await store.read();
    const result = await initializeDevelopmentAccounts(store, { env });
    const after = await store.read();
    assert.equal(result.created, 0);
    assert.equal(result.vendor_projections_created, 1);
    assert.deepEqual(after.users, before.users);
    assert.deepEqual(after.vendors.find((item) => item.id === profile("vendor").id), before.users.find((item) => item.id === profile("vendor").id));
  });

  await test("two concurrent initializers create exactly five logins and two projections", async () => {
    const first = storeAt("concurrent");
    const second = new JsonStore(first.filePath);
    const results = await Promise.all([
      initializeDevelopmentAccounts(first, { env }),
      initializeDevelopmentAccounts(second, { env }),
    ]);
    const state = await first.read();
    assert.equal(results.reduce((sum, result) => sum + result.created, 0), 5);
    assert.equal(results.reduce((sum, result) => sum + result.existing, 0), 5);
    assert.equal(state.users.length, 5);
    assert.equal(state.vendors.length, 2);
  });

  await test("CLI uses the same opt-in policy and persists no plaintext passwords", async () => {
    const cli = fileURLToPath(new URL("../../backend/seed-development-accounts.mjs", import.meta.url));
    const dataFile = path.join(root, "cli.json");
    const cliEnv = { ...process.env, NODE_ENV: "test", STORAGE_BACKEND: "json", DATA_FILE: dataFile, ENABLE_DEVELOPMENT_ACCOUNTS: "false", DATABASE_URL: "" };
    const disabled = await execFileAsync(process.execPath, [cli, "--json"], { env: cliEnv });
    assert.equal(JSON.parse(disabled.stdout).enabled, false);
    await assert.rejects(() => access(dataFile), (error) => error.code === "ENOENT");
    const enabled = await execFileAsync(process.execPath, [cli, "--json"], { env: { ...cliEnv, ENABLE_DEVELOPMENT_ACCOUNTS: "true" } });
    assert.equal(JSON.parse(enabled.stdout).created, 5);
    const again = await execFileAsync(process.execPath, [cli, "--json"], { env: { ...cliEnv, ENABLE_DEVELOPMENT_ACCOUNTS: "true" } });
    assert.equal(JSON.parse(again.stdout).existing, 5);
    for (const expected of DEVELOPMENT_ACCOUNT_PROFILES) {
      assert.equal(enabled.stdout.includes(expected.password), false);
      assert.equal((await readFile(dataFile, "utf8")).includes(expected.password), false);
    }
  });

  console.log(`development accounts: PASS (${testCount} cases)`);
} finally {
  await rm(root, { recursive: true, force: true });
}
