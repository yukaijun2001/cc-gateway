import assert from "node:assert/strict";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";

const day = new Date().toISOString();
const collections = {
  vendors: [
    { id: "vendor-parent", username: "parent", email: "parent@example.test", status: "active", vendor_role: "admin", created_at: day },
    { id: "vendor-child", username: "child", email: "child@example.test", password_hash: "must-not-leak", status: "active", parent_vendor_id: "vendor-parent", created_at: day, group_ids: ["g1"], policy_template_ids: ["p1"], can_view_pool_accounts: true },
  ],
  oauthAccounts: [{ id: "acct-1", owner_user_id: "vendor-child", status: "active", provider:"anthropic",auth_kind:"oauth" }],
  outboundProxies: [{ id: "proxy-1", owner_user_id: "vendor-child", status: "active" }],
  logs: [{ id: "log-1", user_id: "vendor-child", account_id: "acct-1", request_model: "claude-opus", created_at: day, request_count: 2, cost_usd: 1.25 }],
  usage: [],
  groups: [{ id: "g1", name: "Group 1" }],
  policyTemplates: [{ id: "p1", name: "Policy 1" }],
};
const store = { collection: async (name) => collections[name] ?? [] };
const user = { id: "vendor-parent", role: "vendor", vendor_role: "admin", account_policy_delegate: true, account_policy_access: "read" };
const result = await handleExtendedAdminApi({
  url: new URL("http://local/api/admin/vendors?include_usage=true"),
  req: { method: "GET" }, res: {}, store, u: user,
  json: (_res, status, body) => ({ status, body }), error: (_res, status, error, message) => ({ status, body: { error, message } }),
  readJson: async () => ({}), text: () => undefined,
});
assert.equal(result.status, 200);
assert.equal(result.body.items.length, 1);
const child = result.body.items.find((item) => item.id === "vendor-child");
assert.equal(child.account_count, 1);
assert.equal(child.proxy_count, 1);
assert.equal(child.parent_vendor_name, "parent");
assert.equal(child.groups[0].name, "Group 1");
assert.equal(child.policy_templates[0].name, "Policy 1");
assert.equal("password_hash" in child, false);
assert.equal(child.usage.today_cost, 1.25);
assert.equal(child.model_usage, null);
assert.equal(result.body.account_policy_manage.can_delegate, true);
assert.equal(result.body.creation_summary.total_created, 0);
assert.equal("creation_history_unknown" in result.body, false);
assert.equal(child.creation_counts.unknown_current, 1);
assert.equal(child.creation_counts.self_created, 0);
assert.equal(child.creation_counts.total_created, 0);
assert.equal(result.body.creation_summary.unknown_current, 1);
console.log("vendor API: PASS (observed list envelope, ownership counts, parent/group/policy links, usage aggregates)");
