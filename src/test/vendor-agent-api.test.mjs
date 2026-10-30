import test from "node:test";
import assert from "node:assert/strict";
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "vendor-agent-api-test-key";
const { assignVendorsToAgent, createVendorIdentity, deleteVendorIdentity, updateVendorIdentity } = await import("../../server/compat/backend/vendor-identities.mjs");

const COLLECTIONS = ["users", "vendors", "sessions", "clients", "oauthAccounts", "outboundProxies", "settings", "groups", "policyTemplates", "disguiseTemplates"];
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
const admin = { id: "admin-1", role: "admin", status: "active", username: "root", email: "root@local.test", created_at: at, updated_at: at };
const agent = { id: "agent-1", role: "vendor", vendor_role: "agent", status: "active", username: "agent-a", email: "agent@local.test", parent_vendor_id: null, agent_id: null, account_policy_delegate: true, created_at: at, updated_at: at };
const manager = { id: "vendor-admin-1", role: "vendor", vendor_role: "admin", status: "active", username: "vendor-admin", email: "va@local.test", parent_vendor_id: null, agent_id: "agent-1", created_at: at, updated_at: at };
const child = { id: "vendor-child-1", role: "vendor", vendor_role: "standard", status: "active", username: "child", email: "child@local.test", parent_vendor_id: "vendor-admin-1", agent_id: "agent-1", created_at: at, updated_at: at };
const stranger = { id: "vendor-2", role: "vendor", vendor_role: "standard", status: "active", username: "stranger", email: "stranger@local.test", parent_vendor_id: null, agent_id: null, created_at: at, updated_at: at };

function seed() {
  return new MemoryStore({ users: [admin, agent, manager, child, stranger], vendors: [agent, manager, child, stranger].map((row) => ({ ...row, role: "vendor" })) });
}

test("an agent can create a member that is automatically owned by that agent", async () => {
  const store = seed();
  const result = await createVendorIdentity(store, { actor: agent, input: { username: "new-member", email: "new@local.test", vendor_role: "standard" }, passwordHash: "hash" });
  assert.equal(result.error, undefined);
  assert.equal(result.vendor.vendor_role, "standard");
  assert.equal(result.vendor.agent_id, agent.id);
  assert.equal(result.vendor.parent_vendor_id, null);
});

test("an agent cannot create another agent", async () => {
  const store = seed();
  const result = await createVendorIdentity(store, { actor: agent, input: { username: "agent-2", email: "agent2@local.test", vendor_role: "agent" }, passwordHash: "hash" });
  assert.equal(result.error, undefined);
  assert.equal(result.vendor.vendor_role, "standard");
  assert.equal(result.vendor.agent_id, agent.id);
});

test("agent-assignment moves an administrator and its child vendors together", async () => {
  const store = seed();
  const secondAgent = { ...agent, id: "agent-2", username: "agent-b", email: "agent-b@local.test" };
  await store.transact((state) => { state.users.push(secondAgent); state.vendors.push(secondAgent); });
  const result = await assignVendorsToAgent(store, { actor: admin, vendorIds: [manager.id], agentId: secondAgent.id });
  assert.deepEqual(result, { changed: 1, children_followed: 1 });
  const vendors = await store.collection("vendors");
  assert.equal(vendors.find((row) => row.id === manager.id).agent_id, secondAgent.id);
  assert.equal(vendors.find((row) => row.id === child.id).agent_id, secondAgent.id);
  const users = await store.collection("users");
  assert.equal(users.find((row) => row.id === child.id).agent_id, secondAgent.id);
});

test("agent-assignment rejects a batch that contains an agent or a child vendor", async () => {
  const store = seed();
  const agentBatch = await assignVendorsToAgent(store, { actor: admin, vendorIds: [agent.id], agentId: null });
  assert.equal(agentBatch.error, "invalid_vendor");
  const childBatch = await assignVendorsToAgent(store, { actor: admin, vendorIds: [child.id], agentId: "agent-1" });
  assert.equal(childBatch.error, "invalid_parent_vendor");
});

test("suspending an agent can cascade to every member", async () => {
  const store = seed();
  const result = await updateVendorIdentity(store, { id: agent.id, actor: admin, patch: { status: "suspended", apply_status_to_members: true } });
  assert.equal(result.members_updated, 2);
  const vendors = await store.collection("vendors");
  assert.equal(vendors.find((row) => row.id === manager.id).status, "suspended");
  assert.equal(vendors.find((row) => row.id === child.id).status, "suspended");
  assert.equal(vendors.find((row) => row.id === stranger.id).status, "active");
});

test("deleting an agent releases its members back to 未归属总代理", async () => {
  const store = seed();
  const result = await deleteVendorIdentity(store, { id: agent.id, actor: admin });
  assert.equal(result.counts.released_members, 2);
  const vendors = await store.collection("vendors");
  assert.equal(vendors.find((row) => row.id === manager.id).agent_id, null);
  assert.equal(vendors.find((row) => row.id === child.id).agent_id, null);
  assert.equal(vendors.find((row) => row.id === child.id).parent_vendor_id, manager.id, "the surviving manager remains the child's direct superior");
  assert.equal((await store.get("users", child.id)).agent_id, null);
});

test("deleting a supplier administrator unassigns its children until an administrator reassigns them", async () => {
  const store = seed();
  const replacement = { ...manager, id: "vendor-admin-2", username: "replacement", email: "replacement@local.test" };
  await store.transact(state => { state.users.push(replacement); state.vendors.push({ ...replacement }); });
  const result = await deleteVendorIdentity(store, { id: manager.id, actor: admin });
  assert.equal(result.counts.released_members, 1);
  for (const collection of ["users", "vendors"]) {
    const unassigned = await store.get(collection, child.id);
    assert.equal(unassigned.parent_vendor_id, null);
    assert.equal(unassigned.agent_id, null);
    assert.equal(unassigned.status, "active");
    assert.equal((await store.get(collection, stranger.id)).status, "active");
  }
  const denied = await updateVendorIdentity(store, { id: child.id, actor: agent, patch: { email: "attempt@local.test" } });
  assert.equal(denied.error, "not_found");
  const reassigned = await updateVendorIdentity(store, { id: child.id, actor: admin, patch: { parent_vendor_id: replacement.id } });
  assert.equal(reassigned.error, undefined);
  for (const collection of ["users", "vendors"]) {
    assert.equal((await store.get(collection, child.id)).parent_vendor_id, replacement.id);
    assert.equal((await store.get(collection, child.id)).agent_id, agent.id);
  }
});

test("assigning an unassigned manager to an agent also assigns the manager's children", async () => {
  const store = seed();
  await deleteVendorIdentity(store, { id: agent.id, actor: admin });
  const replacement = { ...agent, id: "agent-2", username: "agent-b", email: "agent-b@local.test" };
  await store.transact(state => { state.users.push(replacement); state.vendors.push({ ...replacement }); });
  const result = await updateVendorIdentity(store, { id: manager.id, actor: admin, patch: { agent_id: replacement.id } });
  assert.equal(result.error, undefined);
  for (const collection of ["users", "vendors"]) {
    assert.equal((await store.get(collection, manager.id)).agent_id, replacement.id);
    assert.equal((await store.get(collection, child.id)).agent_id, replacement.id);
    assert.equal((await store.get(collection, child.id)).parent_vendor_id, manager.id);
  }
});

test("a vendor administrator cannot manage an agent and an agent cannot manage strangers", async () => {
  const store = seed();
  const managerEdit = await updateVendorIdentity(store, { id: agent.id, actor: manager, patch: { email: "x@local.test" } });
  assert.equal(managerEdit.error, "not_found");
  const agentEdit = await updateVendorIdentity(store, { id: stranger.id, actor: agent, patch: { email: "x@local.test" } });
  assert.equal(agentEdit.error, "not_found");
});

test("a deleted supplier username and email can be created again", async () => {
  const store = seed();
  const created = await createVendorIdentity(store, { actor: admin, input: { username: "ykj", email: "ykj@supplier.com", vendor_role: "admin" }, passwordHash: "hash" });
  assert.equal(created.error, undefined);
  await store.transact(state => {
    state.sessions.push({id:'old-session',user_id:created.vendor.id,revoked_at:null});
    state.clients.push({id:'old-key',owner_user_id:created.vendor.id,status:'active'});
    state.clients.push({id:'unrelated-key',owner_user_id:stranger.id,status:'active'});
  });
  const removed = await deleteVendorIdentity(store, { id: created.vendor.id, actor: admin });
  assert.equal(removed.error, undefined);
  assert.ok(removed.vendor.deleted_at);
  assert.equal(await store.get("users", created.vendor.id), null, "deleted supplier login must be physically removed");
  assert.equal(await store.get("vendors", created.vendor.id), null, "deleted supplier projection must be physically removed");
  assert.ok((await store.get("sessions", "old-session")).revoked_at);
  assert.equal((await store.get("clients", "old-key")).status, "suspended");
  assert.equal((await store.get("clients", "unrelated-key")).status, "active");
  const recreated = await createVendorIdentity(store, { actor: admin, input: { username: "ykj", email: "ykj@supplier.com", vendor_role: "admin" }, passwordHash: "hash" });
  assert.equal(recreated.error, undefined);
  assert.notEqual(recreated.vendor.id, created.vendor.id);
  const active = await createVendorIdentity(store, { actor: admin, input: { username: "YKJ", email: "other@supplier.com", vendor_role: "standard" }, passwordHash: "hash" });
  assert.equal(active.error, "identity_exists");
  assert.equal(active.message, "用户名已存在");
  const emailOnly = await createVendorIdentity(store, { actor: admin, input: { username: "another-vendor", email: "ykj@supplier.com", vendor_role: "standard" }, passwordHash: "hash" });
  assert.equal(emailOnly.message, "邮箱已存在");
  const both = await createVendorIdentity(store, { actor: admin, input: { username: "ykj", email: "ykj@supplier.com", vendor_role: "standard" }, passwordHash: "hash" });
  assert.equal(both.message, "用户名和邮箱已存在");
});
