import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

process.env.OAUTH_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("hex");
process.env.LICENSE_ENFORCEMENT = "false";
const { handleExtendedAdminApi } = await import("../../server/dist/routes/extended-api.js");
const { handleConsoleUsageApi } = await import("../../server/dist/domain/console-data.js");
const { handleNewBuildApi } = await import("../../server/dist/routes/new-build-api.js");
const { handleVendorUsageQueries } = await import("../../server/dist/domain/vendor-usage-queries.js");
const { BackendService } = await import("../../server/dist/services/backend-service.js");

const NOW = "2026-10-30T12:00:00.000Z";
const IDS = {
  agent: "11111111-1111-4111-8111-111111111111",
  manager: "22222222-2222-4222-8222-222222222222",
  child: "33333333-3333-4333-8333-333333333333",
  checked: "44444444-4444-4444-8444-444444444444",
  own: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  childAccount: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  agentAccount: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  pool: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  other: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
  archived: "ffffffff-ffff-4fff-8fff-ffffffffffff",
};
const agent = { id: IDS.agent, role: "vendor", vendor_role: "agent", status: "active", username: "agent", can_view_pool_accounts: false };
const manager = { id: IDS.manager, role: "vendor", vendor_role: "admin", status: "active", username: "manager", parent_vendor_id: null, agent_id: IDS.agent, can_view_pool_accounts: false };
const child = { id: IDS.child, role: "vendor", vendor_role: "standard", status: "active", username: "child", parent_vendor_id: IDS.manager, agent_id: IDS.agent, can_view_pool_accounts: false };
const checked = { ...manager, id: IDS.checked, username: "checked", can_view_pool_accounts: true };
const vendors = [agent, manager, child, checked];

function account(id, owner, archived = false) {
  return { id, name: id, label: id, provider: "anthropic", auth_kind: "oauth", inference_backend: "native", status: "active", owner_user_id: owner, created_at: NOW, updated_at: NOW, deleted_at: archived ? NOW : null };
}

class MemoryStore {
  constructor() {
    this.data = {
      users: vendors.map((row) => ({ ...row, email: `${row.username}@local.test` })),
      vendors: vendors.map((row) => ({ ...row })),
      oauthAccounts: [
        account(IDS.own, IDS.manager),
        account(IDS.childAccount, IDS.child),
        account(IDS.agentAccount, IDS.agent),
        account(IDS.pool, null),
        account(IDS.other, IDS.checked),
        account(IDS.archived, IDS.child, true),
      ],
      usage: [{ id: "usage-child", account_id: IDS.childAccount, user_id: IDS.child, created_at: NOW, request_count: 1, total_tokens: 10, cost: "1", request_model: "claude-opus-4-7" }],
      logs: [], groups: [], settings: [], sessions: [], clients: [], auditLogs: [], plans: [], subscriptions: [], orders: [],
      verificationChallenges: [], outboundProxies: [], policyTemplates: [], disguiseTemplates: [], tlsProfiles: [], onboardingQueue: [],
      onboardingTasks: [], onboardingRuns: [], onboardingEvents: [], oauthStates: [], bulkRuns: [], billingFailures: [], modelPricing: [],
      campaigns: [], vendorUsageQueries: [],
    };
  }
  async init() { return this.data; }
  async collection(name) { return structuredClone(this.data[name] || []); }
  async find(name, fn = () => true) { return structuredClone((this.data[name] || []).filter(fn)); }
  async get(name, id) { return structuredClone((this.data[name] || []).find((row) => row.id === id) || null); }
  async insert(name, value) { this.data[name] ||= []; this.data[name].push(structuredClone(value)); return structuredClone(value); }
  async update(name, id, updater) { const rows = this.data[name]; const index = rows.findIndex((row) => row.id === id); rows[index] = typeof updater === "function" ? await updater(structuredClone(rows[index])) : { ...rows[index], ...updater }; return structuredClone(rows[index]); }
  async remove(name, id) { const rows = this.data[name]; const index = rows.findIndex((row) => row.id === id); return rows.splice(index, 1)[0]; }
  async read() { return structuredClone(this.data); }
  async transact(mutator) { return mutator(this.data); }
}

async function call(handler, user, path, { method = "GET", body = null, tail = null } = {}) {
  let payload;
  const store = new MemoryStore();
  const result = await handler({
    req: { method, headers: {} },
    res: {},
    url: new URL(`http://localhost/api${path}`),
    store,
    u: user,
    json: (_res, status, value) => { payload = { status, value }; return payload; },
    error: (_res, status, code, message) => { payload = { status, code, message }; return payload; },
    readJson: async () => body || {},
  }, tail);
  return payload || result;
}

function names(payload) {
  return (payload.value.accounts || payload.value.items || []).map((row) => row.name || row.id).sort();
}

test("an unchecked vendor administrator sees only accounts owned directly by that administrator", async () => {
  const list = await call(handleExtendedAdminApi, manager, "/admin/oauth-accounts");
  assert.deepEqual(names(list), [IDS.own]);
  const detail = await call(handleExtendedAdminApi, manager, `/admin/oauth-accounts/${IDS.childAccount}`);
  assert.equal(detail.value.error, "Account not found");
  const pool = await call(handleExtendedAdminApi, manager, "/admin/oauth-accounts/pool-summary");
  assert.equal(pool.value.can_view_pool_accounts, false);
  assert.equal(pool.value.pool.available_accounts, 0);
  assert.equal(pool.value.own.available_accounts, 1);
});

test("checking 查看总可用账号 reveals only unowned pool accounts, not child or sibling accounts", async () => {
  const list = await call(handleExtendedAdminApi, checked, "/admin/oauth-accounts");
  assert.deepEqual(names(list), [IDS.other, IDS.pool].sort());
  const hidden = await call(handleExtendedAdminApi, checked, `/admin/oauth-accounts/${IDS.childAccount}`);
  assert.equal(hidden.value.error, "Account not found");
});

test("an unchecked agent cannot see member accounts through the account, usage, or archived routes", async () => {
  const list = await call(handleExtendedAdminApi, agent, "/admin/oauth-accounts");
  assert.deepEqual(names(list), [IDS.agentAccount]);
  const usage = await call(handleConsoleUsageApi, agent, "/me/usage");
  assert.deepEqual(usage.value.buckets, []);
  const archived = await call(handleNewBuildApi, agent, `/admin/archived-accounts?owner=${IDS.child}`);
  assert.equal(archived.value.error, "供应商筛选无效");
  const query = await call(handleVendorUsageQueries, agent, "/admin/vendor-usage/queries", { method: "POST", body: { owner_user_id: IDS.child, range: "all", granularity: "day" }, tail: [] });
  assert.equal(query.status, 403);
});

test("the legacy account service applies the same unchecked pool boundary", async () => {
  const service = new BackendService(new MemoryStore(), { env: {}, clock: () => Date.parse(NOW) });
  const hidden = await service.listOAuthAccounts(manager);
  assert.deepEqual(hidden.accounts.map((row) => row.id), [IDS.own]);
  const visible = await service.listOAuthAccounts(checked);
  assert.deepEqual(visible.accounts.map((row) => row.id).sort(), [IDS.other, IDS.pool].sort());
});
