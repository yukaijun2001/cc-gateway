import assert from "node:assert/strict";
import test from "node:test";
import { accountCostWindows, consoleLog, usageWindowEntry } from "../../server/compat/backend/console-data.mjs";
import { ensureDefaultModelPricing } from "../../server/compat/backend/default-model-pricing.mjs";
import { fixedPriceCost, settleRequestBilling } from "../../server/compat/backend/gateway-billing.mjs";
import { publicClient } from "../../server/compat/backend/schema.mjs";

test("default Claude pricing settles the verified Sonnet request", async () => {
  const rows = [];
  const store = {
    async collection(name) { return name === "modelPricing" ? rows : []; },
    async insert(_name, row) { rows.push(row); return row; },
    async find(name, predicate) { return name === "settings" ? [] : rows.filter(predicate); },
    async get() { return { cost_multiplier: "1.000" }; },
  };
  const seeded = await ensureDefaultModelPricing(store);
  assert.equal(seeded.created, 16);
  const usage = { input_tokens: 505, output_tokens: 59, cache_creation_input_tokens: 18044, cache_read_input_tokens: 0 };
  const expected = fixedPriceCost(rows.find((row) => row.model_pattern === "claude-sonnet-4-5*"), usage);
  const settled = await settleRequestBilling({ store, traceId: "trace-1", model: "claude-sonnet-4-5", usage, at: Date.parse("2026-10-29T01:00:00Z") });
  assert.equal(settled.billing_failure, false);
  assert.equal(settled.official_usd, expected);
  assert.equal(settled.spend_usd, expected);
  assert.ok(expected > 0);
});

test("account windows and client usage expose settled amounts", () => {
  const now = new Date().toISOString();
  const row = consoleLog({ created_at: now, account_id: "account-1", request_count: 1, input_tokens: 10, output_tokens: 5, total_tokens: 15, cost_official_usd: 0.03, spend_usd: 0.06 });
  const windows = accountCostWindows({ id: "account-1" }, [row]);
  assert.equal(windows.req_5h, 1);
  assert.equal(windows.cost_official_5h, 0.03);
  assert.equal(windows.cost_5h, 0.06);
  assert.equal(usageWindowEntry({ id: "account-1" }, [row]).cost_7d, 0.06);
  assert.equal(publicClient({ id: "client-1", spend_usd: 0.06 }).used_usd, 0.06);
});

test("historical zero-cost logs are priced from token usage", async () => {
  const now = new Date().toISOString();
  const row = consoleLog({
    created_at: now,
    account_id: "account-1",
    client_id: "client-1",
    request_model: "claude-sonnet-4-5",
    input_tokens: 505,
    output_tokens: 59,
    cache_creation_input_tokens: 18044,
    cache_read_input_tokens: 0,
    total_tokens: 1110,
    cost_official_usd: 0,
    spend_usd: 0,
  });
  assert.ok(row.cost_official > 0);
  assert.equal(row.cost, row.cost_official);
  const windows = accountCostWindows({ id: "account-1" }, [row]);
  assert.equal(windows.cost_official_5h, row.cost_official);
  assert.equal(windows.cost_5h, row.cost);
  assert.equal(publicClient({ id: "client-1", spend_usd: row.cost }).used_usd, row.cost);
});

test("builtin pricing covers a dated model id when the table is empty", async () => {
  const store = {
    async collection() { return [{ model_pattern: "claude-sonnet-4-5", input_mtok: 0, output_mtok: 0, cache_read_mtok: 0, cache_write_mtok: 0, enabled: true, effective_from: "2020-01-01T00:00:00Z" }]; },
    async insert() { throw new Error("failure log should not be written"); },
    async find() { return []; },
    async get() { return null; },
  };
  const settled = await settleRequestBilling({
    store,
    model: "claude-sonnet-4-5-20250929",
    usage: { input_tokens: 1_000_000, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    at: Date.parse("2026-10-29T01:00:00Z"),
  });
  assert.equal(settled.billing_failure, false);
  assert.equal(settled.official_usd, 3);
  assert.equal(settled.spend_usd, 3);
});

test("historical zero-cost logs use the client group multiplier", async () => {
  const now = new Date().toISOString();
  const raw = {
    created_at: now,
    account_id: "account-1",
    client_id: "client-1",
    request_model: "claude-sonnet-4-5",
    input_tokens: 1_000_000,
    output_tokens: 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
    cost_official_usd: 0,
    spend_usd: 0,
  };
  const row = consoleLog(raw, 1.5);
  assert.equal(row.cost_official, 3);
  assert.equal(row.cost, 4.5);
  assert.equal(accountCostWindows({ id: "account-1" }, [row]).cost_5h, 4.5);
  const { BackendService } = await import("../../server/compat/backend/service.mjs");
  const state = {
    clients: [{ id: "client-1", owner_user_id: "admin", name: "11", status: "active", group_id: "group-1", spend_usd: 0, deleted_at: null }],
    groups: [{ id: "group-1", cost_multiplier: "1.500" }],
    logs: [{ ...raw, id: "log-1", trace_id: "trace-1", blocked: false }],
    usage: [],
  };
  const store = {
    async collection(name) {
      return { clients: state.clients, groups: state.groups, logs: state.logs, usage: state.usage }[name] || [];
    },
    async get(name, id) {
      return (await this.collection(name)).find((row) => row.id === id) || null;
    },
  };
  const service = new BackendService(store);
  const clients = await service.listClients({ id: "admin", role: "admin" });
  assert.equal(clients[0].used_usd, 4.5);
});

test("pool dashboard summary uses real cache and multiplier data", async () => {
  const { modelUsage, todaySummary } = await import("../../server/compat/backend/console-data.mjs");
  const now = new Date().toISOString();
  const writeOnly = consoleLog({
    created_at: now,
    account_id: "deleted-account",
    request_model: "claude-sonnet-4-5",
    input_tokens: 505,
    output_tokens: 59,
    cache_creation_input_tokens: 18044,
    cache_read_input_tokens: 0,
    cost_official_usd: 0.2,
    spend_usd: 0.2,
    billing_multiplier: 1,
  });
  const cached = consoleLog({
    created_at: now,
    account_id: "deleted-account",
    request_model: "claude-opus-4-5",
    input_tokens: 100,
    output_tokens: 10,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 300,
    cost_official_usd: 0.08,
    spend_usd: 0.12,
    billing_multiplier: 1.5,
  });
  const summary = todaySummary([writeOnly, cached]);
  assert.equal(summary.total_cost, 0.32);
  assert.equal(summary.cache_hit_rate_upstream, 300 / (605 + 300 + 18044));
  assert.equal(summary.upstream_cache_read, 300);
  assert.equal(summary.upstream_cache_write, 18044);
  assert.equal(summary.avg_multiplier, (0.2 * 1 + 0.08 * 1.5) / 0.28);
  const models = modelUsage([writeOnly, cached], ["deleted-account"]);
  assert.equal(models.summary.today.opus, 0.12);
  assert.ok(models.generated_at);
  const emptyScope = modelUsage([writeOnly, cached], []);
  assert.equal(emptyScope.accounts && Object.keys(emptyScope.accounts).length, 0);
  assert.equal(emptyScope.summary, null);
  assert.equal(emptyScope.generated_at, null);
});

test("a request log and its traceless usage copy count once at the group multiplier", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-10-29T12:00:00.000Z") });
  const { consoleUsageRows, todaySummary, usageSummary } = await import("../../server/compat/backend/console-data.mjs");
  const createdAt = "2026-10-29T07:19:09.680Z";
  const shared = {
    created_at: createdAt,
    user_id: "user-1",
    client_id: "client-1",
    account_id: "account-1",
    oauth_account_id: "account-1",
    request_model: "claude-sonnet-4-5",
    input_tokens: 1000,
    output_tokens: 50,
    cache_creation_input_tokens: 200,
    cache_read_input_tokens: 800,
    total_tokens: 2050,
    cost_official_usd: 0.00474,
    spend_usd: 0.00237,
    billing_multiplier: 0.5,
    status_code: 200,
    blocked: false,
  };
  const state = {
    clients: [{ id: "client-1", group_id: "group-1", spend_usd: 0.00237, deleted_at: null, owner_user_id: "user-1", name: "token", status: "active" }],
    groups: [{ id: "group-1", cost_multiplier: "0.500" }],
    logs: [{ ...shared, id: "log-1", trace_id: "trace-1" }],
    usage: [{ ...shared, id: "use-1", trace_id: null, model: "claude-sonnet-4-5" }],
  };
  const store = {
    async collection(name) { return state[name] || []; },
    async get(name, id) { return (state[name] || []).find((row) => row.id === id) || null; },
  };
  const rows = await consoleUsageRows(store);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, "log-1");
  const summary = usageSummary(rows);
  assert.equal(summary.requests, 1);
  assert.equal(summary.tokens, 2050);
  assert.equal(summary.cost, 0.00237);
  assert.equal(summary.official_cost, 0.00474);
  assert.equal(summary.cache_read, 800);
  assert.equal(summary.cache_write, 200);
  assert.equal(todaySummary(rows).request_count, 1);
  assert.equal(todaySummary(rows).avg_multiplier, 0.5);
  const { BackendService } = await import("../../server/compat/backend/service.mjs");
  const clients = await new BackendService(store).listClients({ id: "admin", role: "admin" });
  assert.equal(clients[0].used_usd, 0.00237);
  assert.equal(clients[0].spend_usd, 0.00237);
});
