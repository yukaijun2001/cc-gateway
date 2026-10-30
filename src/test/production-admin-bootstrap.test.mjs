import test from "node:test";
import assert from "node:assert/strict";
import { initializeDevelopmentAccounts, initializeProductionAdmin, PRODUCTION_ADMIN_USERNAME } from "../../server/compat/backend/development-accounts.mjs";
import { verifyPassword } from "../../server/compat/backend/service.mjs";

class MemoryStore {
  constructor(seed = {}) { this.data = { users: [], vendors: [], groups: [], ...seed }; }
  async init() { return this; }
  async transact(mutator) {
    const state = structuredClone(this.data);
    const result = await mutator(state);
    this.data = state;
    return result;
  }
}

const productionEnv = { NODE_ENV: "production", ENABLE_DEVELOPMENT_ACCOUNTS: "false" };

test("an empty production database receives only the platform administrator", async () => {
  const store = new MemoryStore();
  const created = await initializeProductionAdmin(store, { env: productionEnv });
  assert.equal(created.created, 1);
  assert.equal(store.data.users.length, 1);
  assert.equal(store.data.vendors.length, 0);
  const admin = store.data.users[0];
  assert.equal(admin.username, PRODUCTION_ADMIN_USERNAME);
  assert.equal(admin.role, "admin");
  assert.equal(await verifyPassword("f3RggbXHH6d5T8UKKakg", admin.password_hash), true);

  const retained = await initializeProductionAdmin(store, { env: productionEnv });
  assert.equal(retained.created, 0);
  assert.equal(store.data.users.length, 1);

  const development = await initializeDevelopmentAccounts(store, { env: productionEnv });
  assert.equal(development.enabled, false);
  assert.equal(store.data.users.length, 1);
});

test("existing production logins are not replaced or supplemented", async () => {
  const store = new MemoryStore({ users: [{ id: "kept", username: "existing", role: "user" }] });
  const result = await initializeProductionAdmin(store, { env: productionEnv });
  assert.deepEqual(result, { enabled: true, created: 0, existing: 1 });
  assert.deepEqual(store.data.users.map((user) => user.username), ["existing"]);
});
