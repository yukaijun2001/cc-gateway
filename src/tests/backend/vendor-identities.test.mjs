import assert from "node:assert/strict";
import { emptyState, defaultUser } from "../../backend/schema.mjs";
import { createVendorIdentity, deleteVendorIdentity, updateVendorIdentity } from "../../backend/vendor-identities.mjs";

const at = "2026-10-01T00:00:00.000Z";
const state = emptyState();
const makeVendor = (input) => defaultUser({ status: "active", login_kinds: ["user", "admin"], permissions: [], ...input });
const admin = makeVendor({ id: "admin", username: "admin", email: "admin@example.test", role: "admin" });
const manager = makeVendor({
  id: "manager", username: "manager", email: "manager@example.test", role: "vendor", vendor_role: "admin",
  account_policy_access: "edit", account_policy_delegate: true, can_delegate_account_policy: true,
  can_view_pool_accounts: true, group_ids: ["group-a"], cc_template_ids: ["cc-a"], policy_template_ids: ["policy-a"],
  proxy_ids: ["proxy-a"], created_at: at,
});
const sibling = makeVendor({ id: "sibling", username: "sibling", email: "sibling@example.test", role: "vendor", vendor_role: "standard", parent_vendor_id: "manager" });
const otherManager = makeVendor({ id: "other-manager", username: "other", email: "other@example.test", role: "vendor", vendor_role: "admin" });
state.users.push(admin, manager, sibling, otherManager);
state.vendors.push(...[manager, sibling, otherManager].map((row) => ({ ...row })));
state.outboundProxies.push({ id: "proxy-a", owner_user_id: "manager", vendor_ids: [], status: "active" }, { id: "proxy-hidden", owner_user_id: "other-manager", vendor_ids: [], status: "active" });
state.oauthAccounts.push({ id: "account-sibling", owner_user_id: "sibling", status: "active" });
state.sessions.push({ id: "session-manager", user_id: "manager", revoked_at: null }, { id: "session-sibling", user_id: "sibling", revoked_at: null });

const store = {
  state,
  async transact(mutator) {
    const working = structuredClone(this.state);
    const result = await mutator(working);
    this.state = working;
    return result;
  },
};

const created = await createVendorIdentity(store, {
  actor: admin,
  passwordHash: "hash-admin-child",
  input: { username: "supplier-admin", email: "supplier-admin@example.test", password: "ignored", vendor_role: "admin", parent_vendor_id: "manager" },
});
assert.equal(created.vendor.vendor_role, "admin");
assert.equal(created.vendor.parent_vendor_id, null);
assert.equal(created.user.password_hash, "hash-admin-child");
assert.equal("password_hash" in created.vendor, false);
assert.equal(store.state.users.find((row) => row.id === created.user.id).email, created.vendor.email);

const child = await createVendorIdentity(store, {
  actor: manager,
  passwordHash: "hash-child",
  input: {
    username: "supplier-child", email: "supplier-child@example.test", vendor_role: "admin", parent_vendor_id: "other-manager",
    permissions: ["admin"], can_view_pool_accounts: false, group_ids: ["other"], cc_template_ids: [],
    policy_template_ids: [], proxy_ids: ["proxy-hidden"], account_policy_delegate: true,
  },
});
assert.equal(child.vendor.vendor_role, "standard");
assert.equal(child.vendor.parent_vendor_id, manager.id);
assert.deepEqual(child.vendor.group_ids, ["group-a"]);
assert.deepEqual(child.vendor.cc_template_ids, ["cc-a"]);
assert.deepEqual(child.vendor.policy_template_ids, ["policy-a"]);
assert.deepEqual(child.vendor.proxy_ids, ["proxy-a"]);
assert.equal(child.vendor.can_view_pool_accounts, true);
assert.deepEqual(child.user.permissions, []);
assert.equal(child.user.account_policy_delegate, false);
assert.deepEqual(store.state.outboundProxies.find((row) => row.id === "proxy-a").vendor_ids, [child.user.id]);
assert.deepEqual(store.state.outboundProxies.find((row) => row.id === "proxy-hidden").vendor_ids, []);

for (const input of [
  { username: "SIBLING", email: "new@example.test" },
  { username: "new", email: "SIBLING@example.test" },
  { username: "supplier-child@example.test", email: "other-new@example.test" },
]) {
  const conflict = await createVendorIdentity(store, { actor: admin, passwordHash: "hash", input });
  assert.equal(conflict.error, "identity_exists");
}

const countBeforeFailedUpdate = store.state.users.length;
const forbiddenProxy = await updateVendorIdentity(store, { id: child.user.id, actor: manager, patch: { proxy_ids: ["proxy-hidden"] } });
assert.equal(forbiddenProxy.error, "forbidden");
assert.equal(store.state.users.length, countBeforeFailedUpdate);
assert.equal((await updateVendorIdentity(store, { id: sibling.id, actor: otherManager, patch: { status: "suspended" } })).error, "not_found");

const emailChanged = await updateVendorIdentity(store, { id: child.user.id, actor: manager, patch: { email: "updated-child@example.test" } });
assert.equal(emailChanged.user.email, "updated-child@example.test");
assert.equal(emailChanged.vendor.email, "updated-child@example.test");
const usernameAttempt = await updateVendorIdentity(store, { id: child.user.id, actor: admin, patch: { username: "changed" } });
assert.equal(usernameAttempt.user.username, "supplier-child");

const suspended = await updateVendorIdentity(store, { id: child.user.id, actor: manager, patch: { status: "suspended" } });
assert.equal(suspended.user.status, "suspended");
assert.equal(suspended.vendor.status, "suspended");
const activated = await updateVendorIdentity(store, { id: child.user.id, actor: manager, patch: { status: "active" } });
assert.equal(activated.user.status, "active");
assert.equal(activated.vendor.status, "active");

const reset = await updateVendorIdentity(store, { id: child.user.id, actor: manager, passwordHash: "hash-reset", patch: {} });
assert.equal(reset.user.password_hash, "hash-reset");
assert.equal(reset.vendor.password_hash, undefined);
assert.equal(reset.vendor.login_kinds, undefined);

const sessions = store.state.sessions.filter((row) => row.user_id === child.user.id);
assert.equal(sessions.length, 0);
assert.equal(store.state.sessions.find((row) => row.id === "session-sibling").revoked_at, null);

const deleted = await deleteVendorIdentity(store, { id: child.user.id, actor: manager });
assert.equal(deleted.user.status, "disabled");
assert.equal(deleted.vendor.status, "deleted");
assert.equal(store.state.oauthAccounts.find((row) => row.id === "account-sibling").owner_user_id, "sibling");
assert.equal(store.state.outboundProxies.find((row) => row.id === "proxy-a").owner_user_id, "manager");
assert.deepEqual(store.state.outboundProxies.find((row) => row.id === "proxy-a").vendor_ids, []);
assert.equal((await createVendorIdentity(store, { actor: manager, passwordHash: "hash", input: { username: "child2", email: "child2@example.test" } })).vendor.parent_vendor_id, manager.id);

console.log("vendor identities: PASS (atomic identity projection, cross-namespace uniqueness, direct-child authorization, grant inheritance, session revocation, resource retention)");
