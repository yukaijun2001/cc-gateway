import test from "node:test";
import assert from "node:assert/strict";
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "vendor-agent-route-test-key";
const { handleExtendedAdminApi } = await import("../../server/compat/backend/extended-api.mjs");

const COLLECTIONS = ["users", "vendors", "sessions", "oauthAccounts", "outboundProxies", "settings", "groups", "policyTemplates", "disguiseTemplates", "logs", "usage", "clients"];
class MemoryStore {
  constructor(seed = {}) { this.data = Object.fromEntries(COLLECTIONS.map((name) => [name, structuredClone(seed[name] || [])])); }
  async collection(name) { return structuredClone(this.data[name] || []); }
  async get(name, id) { return structuredClone((this.data[name] || []).find((row) => row.id === id) || null); }
  async read() { return structuredClone(this.data); }
  async insert(name, value) { this.data[name] ||= []; this.data[name].push(structuredClone(value)); return structuredClone(value); }
  async update(name, id, updater) { const rows = this.data[name] || []; const index = rows.findIndex((row) => row.id === id); if (index < 0) throw new Error(`missing ${name}/${id}`); const next = typeof updater === "function" ? await updater(structuredClone(rows[index])) : { ...rows[index], ...updater }; rows[index] = structuredClone(next); return structuredClone(next); }
  async transact(mutator) { const state = structuredClone(this.data); const result = await mutator(state); this.data = state; return structuredClone(result); }
}
const at = "2026-10-01T00:00:00.000Z";
const rows = [
  { id: "agent-1", role: "vendor", vendor_role: "agent", status: "active", username: "agent-a", email: "a@local.test", created_at: at, updated_at: at },
  { id: "vendor-admin-1", role: "vendor", vendor_role: "admin", status: "active", username: "vendor-admin", email: "va@local.test", agent_id: "agent-1", created_at: at, updated_at: at },
  { id: "vendor-child-1", role: "vendor", vendor_role: "standard", status: "active", username: "child", email: "c@local.test", parent_vendor_id: "vendor-admin-1", agent_id: "agent-1", created_at: at, updated_at: at },
  { id: "vendor-2", role: "vendor", vendor_role: "standard", status: "active", username: "stranger", email: "s@local.test", created_at: at, updated_at: at },
];
async function call(store, path, method = "GET", payload, user = { id: "admin-1", role: "admin", status: "active" }) {
  let statusCode = 0, body = "";
  const req = { method, headers: {} };
  const res = { req, writeHead(status) { statusCode = status; }, end(value = "") { body = String(value); } };
  await handleExtendedAdminApi({ req, res, url: new URL(`http://localhost/api${path}`), store, u: user, json: (_res, status, value) => { statusCode = status; body = JSON.stringify(value); return true; }, error: (_res, status, code, message = code) => { statusCode = status; body = JSON.stringify({ error: code, message }); return true; }, readJson: async () => payload ?? {}, text: () => {} });
  return { status: statusCode, body: body ? JSON.parse(body) : null };
}

test("the vendor list is scoped to the agent's roster and exposes ownership fields", async () => {
  const store = new MemoryStore({ users: rows, vendors: rows.map((row) => ({ ...row })) });
  const result = await call(store, "/admin/vendors", "GET", null, rows[0]);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.items.map((row) => row.id).sort(), ["vendor-admin-1", "vendor-child-1"]);
  const admin = result.body.items.find((row) => row.id === "vendor-admin-1");
  assert.equal(admin.agent_id, "agent-1");
  assert.equal(admin.agent_name, "agent-a");
  assert.equal(result.body.items.find((row) => row.id === "vendor-child-1").vendor_role, "standard");
  assert.equal(result.body.items.find((row) => row.id === "agent-1"), undefined);
});

test("POST /admin/vendors/agent-assignment returns the target counters", async () => {
  const store = new MemoryStore({ users: [...rows, { id: "agent-2", role: "vendor", vendor_role: "agent", status: "active", username: "agent-b", email: "b@local.test", created_at: at, updated_at: at }], vendors: rows.map((row) => ({ ...row })) });
  const result = await call(store, "/admin/vendors/agent-assignment", "POST", { vendor_ids: ["vendor-admin-1"], agent_id: "agent-2" });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { changed: 1, children_followed: 1 });
  const vendors = await store.collection("vendors");
  assert.equal(vendors.find((row) => row.id === "vendor-child-1").agent_id, "agent-2");
});

test("an agent cannot reassign vendors outside its roster", async () => {
  const store = new MemoryStore({ users: rows, vendors: rows.map((row) => ({ ...row })) });
  const result = await call(store, "/admin/vendors/agent-assignment", "POST", { vendor_ids: ["vendor-2"], agent_id: null }, rows[0]);
  assert.equal(result.status, 403);
});
