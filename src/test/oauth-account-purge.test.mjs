import test from "node:test";
import assert from "node:assert/strict";
import { handleExtendedAdminApi } from "../../server/compat/backend/extended-api.mjs";

const COLLECTIONS = ["users", "vendors", "sessions", "oauthAccounts", "outboundProxies", "settings", "groups", "policyTemplates", "disguiseTemplates", "logs", "usage"];

class MemoryStore {
  constructor(seed = {}) {
    this.data = Object.fromEntries(COLLECTIONS.map((name) => [name, structuredClone(seed[name] || [])]));
  }
  async collection(name) { return structuredClone(this.data[name] || []); }
  async get(name, id) { return structuredClone((this.data[name] || []).find((row) => row.id === id) || null); }
  async read() { return structuredClone(this.data); }
  async transact(mutator) {
    const state = structuredClone(this.data);
    const result = await mutator(state);
    this.data = state;
    return structuredClone(result);
  }
  async remove(name, id) {
    return this.transact((state) => {
      const index = state[name].findIndex((row) => row.id === id);
      if (index < 0) throw new Error(`missing ${name}/${id}`);
      const [removed] = state[name].splice(index, 1);
      return removed;
    });
  }
}

const admin = { id: "admin-1", role: "admin" };
const vendor = { id: "vendor-1", role: "vendor", vendor_role: "admin" };

function account(id, overrides = {}) {
  return {
    id,
    provider: "anthropic",
    auth_kind: "oauth",
    inference_backend: "native",
    status: "disabled",
    name: id,
    deleted_at: null,
    ...overrides,
  };
}

async function call(store, id, user, method = "POST") {
  let status;
  let body;
  const handled = await handleExtendedAdminApi({
    req: { method, headers: {} },
    res: { req: null },
    store,
    url: new URL(`http://127.0.0.1/api/admin/oauth-accounts/${id}/purge`),
    u: user,
    readJson: async () => ({}),
    json: (_res, nextStatus, value) => { status = nextStatus; body = structuredClone(value); return true; },
    error: (_res, nextStatus, code, message = code) => { status = nextStatus; body = { error: code, message }; return true; },
    text: () => { throw new Error("Unexpected text response"); },
  });
  assert.equal(handled, true);
  return { status, body };
}

test("super admin permanently deletes only a disabled Claude account", async () => {
  const store = new MemoryStore({ oauthAccounts: [account("disabled-claude"), account("active-claude", { status: "active" })] });
  const removed = await call(store, "disabled-claude", admin);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.deleted, true);
  assert.equal(await store.get("oauthAccounts", "disabled-claude"), null);
  assert.ok(await store.get("oauthAccounts", "active-claude"));

  const rejected = await call(store, "active-claude", admin);
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.error, "account_not_disabled");
  assert.equal((await store.get("oauthAccounts", "active-claude")).status, "active");
});

test("non-admin and non-Claude accounts stay untouched", async () => {
  const store = new MemoryStore({ oauthAccounts: [account("vendor-claude"), account("openai", { provider: "openai" })] });
  const forbidden = await call(store, "vendor-claude", vendor);
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error, "Not available for vendor accounts");
  const unsupported = await call(store, "openai", admin);
  assert.equal(unsupported.status, 404);
  assert.equal(unsupported.body.error, "Account not found");
  assert.equal((await store.collection("oauthAccounts")).length, 2);
});

test("existing archive delete still archives instead of purging", async () => {
  const store = new MemoryStore({ oauthAccounts: [account("archive-me", { status: "active" })] });
  let status;
  let body;
  await handleExtendedAdminApi({
    req: { method: "DELETE", headers: {} },
    res: {},
    store,
    url: new URL("http://127.0.0.1/api/admin/oauth-accounts/archive-me"),
    u: admin,
    readJson: async () => ({}),
    json: (_res, nextStatus, value) => { status = nextStatus; body = value; return true; },
    error: (_res, nextStatus, code, message = code) => { status = nextStatus; body = { error: code, message }; return true; },
    text: () => { throw new Error("Unexpected text response"); },
  });
  assert.equal(status, 200);
  assert.equal(body.status, "archived");
  assert.equal((await store.get("oauthAccounts", "archive-me")).status, "archived");
});
