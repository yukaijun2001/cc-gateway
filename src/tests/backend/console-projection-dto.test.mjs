import assert from "node:assert/strict";
import { usageWindowEntry, accountConsoleView, accountListDto, accountDetailDto } from "../../backend/console-data.mjs";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";
import { handleNewBuildApi } from "../../backend/new-build-api.mjs";

// Contract captured from the live target on 2026-10-25.  This file locks the
// narrow projections so a future refactor cannot re-widen (or re-narrow) them.

// --- 1. usage window entry: exactly 9 keys, no detail-only cost fields --------
const now = Date.now();
const iso = (msAgo) => new Date(now - msAgo).toISOString();
const account = { id: "oa_proj", name: "proj", provider: "anthropic", auth_kind: "oauth" };
const rows = [
  { id: "u1", account_id: "oa_proj", created_at: iso(60_000), status_code: 200, total_tokens: 100, cost: 0.5, cost_official: 0.6, cache_credit_loss: 0.1 },
  { id: "u2", account_id: "oa_proj", created_at: iso(8 * 86400000), status_code: 200, total_tokens: 200, cost: 1.0 },
];
const entry = usageWindowEntry(account, rows);
assert.deepEqual(Object.keys(entry).sort(), [
  "cost_30d", "cost_5h", "cost_7d", "req_30d", "req_5h", "req_7d", "tokens_30d", "tokens_5h", "tokens_7d",
]);
assert.equal(entry.req_5h, 1);
assert.equal(entry.req_7d, 1);
assert.equal(entry.req_30d, 2);
assert.equal(entry.tokens_30d, 300);
for (const key of Object.keys(entry)) assert.equal(typeof entry[key], "number", `${key} must be numeric`);

// The card view embeds that same 9-key object, never the 15-key detail set.
const view = accountConsoleView({ ...account, stats: {} }, rows, []);
assert.deepEqual(Object.keys(view.usage_windows).sort(), Object.keys(entry).sort());
assert.equal("cost_official_5h" in view.usage_windows, false);
assert.equal("cache_credit_loss_5h" in view.usage_windows, false);

// Missing group IDs are stale references, not labels to expose in the console.
const groupFixture = [{ id: "g1", name: "wutong", color: null }];
const staleGroupAccount = { ...account, group_id: "nope", group_ids: ["nope", "g1"] };
const staleGroupView = accountConsoleView({ ...staleGroupAccount, stats: {} }, [], []);
const listWithStaleGroup = accountListDto(staleGroupView, staleGroupAccount, { groups: groupFixture });
assert.equal(listWithStaleGroup.group_id, "g1");
assert.equal(listWithStaleGroup.group_name, "wutong");
assert.deepEqual(listWithStaleGroup.group_ids, ["g1"]);
const detailWithStaleGroup = accountDetailDto(staleGroupView, staleGroupAccount, { groups: groupFixture });
assert.equal(detailWithStaleGroup.group_id, "g1");
assert.deepEqual(detailWithStaleGroup.group_ids, ["g1"]);

// --- 2. stats.disguise: exactly the 6 target keys ---------------------------
const template = { id: "cc-1", name: "cc-2.1.280-405", source: "imported", learned_at: 1791980248845, tools: [1, 2, 3] };
// The card binds the template through cc_template_id; that is the only link the
// target exposes, so the fixture has to carry the same foreign key.
const withTemplate = accountConsoleView({ ...account, cc_template_id: "cc-1", stats: {} }, [], [template]);
assert.deepEqual(Object.keys(withTemplate.stats.disguise).sort(), [
  "learned", "learned_at", "template_id", "template_name", "template_source", "tools_count",
]);
assert.equal(withTemplate.stats.disguise.learned, true);
assert.equal(withTemplate.stats.disguise.tools_count, 3);

// --- 3. /admin/vendors nested rows are 3-key projections ---------------------
const collections = {
  users: [],
  vendors: [
    { id: "v1", username: "parent", role: "vendor", vendor_role: "admin", status: "active", group_ids: ["g1"], policy_template_ids: ["p1"] },
    { id: "v2", username: "child", role: "vendor", vendor_role: "standard", status: "active", parent_vendor_id: "v1" },
  ],
  oauthAccounts: [], logs: [], usage: [], outboundProxies: [], policyTemplates: [
    { id: "p1", name: "default", description: null, rules: { secret: true }, policy: { secret: true }, account_colors: [], account_options: {} },
  ],
  groups: [{ id: "g1", name: "wutong", cost_multiplier: "1.000", created_at: "2026-01-01T00:00:00.000Z", color: "#fff", vendor_assignable: true }],
};
const store = {
  collection: async (name) => collections[name] ?? [],
  get: async (name, id) => (collections[name] ?? []).find((row) => row.id === id) ?? null,
  find: async (name) => collections[name] ?? [],
};
const json = (_r, status, value) => ({ status, value });
const error = (_r, status, code, message) => ({ status, value: { code, message } });
const admin = { id: "root", role: "admin", vendor_role: "admin" };
const call = (url) => handleExtendedAdminApi({ url: new URL(url), req: { method: "GET" }, res: {}, store, u: admin, json, error, readJson: async () => ({}), text: () => null });

const vendors = await call("http://local/api/admin/vendors");
assert.equal(vendors.status, 200);
const parent = vendors.value.items.find((row) => row.id === "v1");
assert.deepEqual(parent.groups, [{ id: "g1", name: "wutong", vendor_assignable: true }]);
assert.deepEqual(parent.policy_templates, [{ id: "p1", name: "default", description: null }]);
assert.equal(vendors.value.items.every((row) => Object.keys(row).length === 21), true);

// --- 4. archived-account owners for a vendor admin = whole child roster -----
const vendorsStore = {
  ...collections,
  users: [{ id: "root", username: "root" }],
  vendors: [
    { id: "root", username: "root", role: "vendor", vendor_role: "admin" },
    { id: "c1", username: "esc2", role: "vendor", parent_vendor_id: "root" },
    { id: "c2", username: "escA", role: "vendor", parent_vendor_id: "root" },
    { id: "stranger", username: "stranger", role: "vendor", parent_vendor_id: "other" },
  ],
  oauthAccounts: [
    { id: "a1", owner_user_id: "c1", deleted_at: "2026-10-20T00:00:00.000Z", created_at: "2026-10-19T00:00:00.000Z" },
  ],
};
const nstore = {
  collection: async (name) => vendorsStore[name] ?? [],
  get: async (name, id) => (vendorsStore[name] ?? []).find((row) => row.id === id) ?? null,
  find: async (name) => vendorsStore[name] ?? [],
};
const vendorAdmin = { id: "root", role: "vendor", vendor_role: "admin" };
const owners = await handleNewBuildApi({ url: new URL("http://local/api/admin/archived-accounts/owners"), req: { method: "GET" }, res: {}, store: nstore, u: vendorAdmin, json, error, readJson: async () => ({}) });
assert.equal(owners.status, 200);
assert.deepEqual(owners.value.items.map((row) => row.id).sort(), ["c1", "c2"]);

console.log("console projections: PASS (9-key usage windows, 6-key disguise, 3-key vendor nesting, child-roster owners)");
