import assert from "node:assert/strict";
import test from "node:test";
import { consoleLog, todaySummary } from "../../server/compat/backend/console-data.mjs";
import { settleRequestBilling } from "../../server/compat/backend/gateway-billing.mjs";
import { BackendService } from "../../server/compat/backend/service.mjs";

const COLLECTIONS = ["groups", "clients", "logs", "usage", "oauthAccounts", "auditLogs", "modelPricing", "settings", "billingFailures", "users"];
class MemoryStore {
  constructor(seed = {}) { this.data = Object.fromEntries(COLLECTIONS.map((name) => [name, structuredClone(seed[name] || [])])); }
  async collection(name) { return structuredClone(this.data[name] || []); }
  async get(name, id) { return structuredClone((this.data[name] || []).find((row) => row.id === id) || null); }
  async find(name, predicate = () => true) { return (await this.collection(name)).filter(predicate); }
  async insert(name, value) { this.data[name] ||= []; this.data[name].push(structuredClone(value)); return structuredClone(value); }
  async remove(name, id) { const rows = this.data[name] || []; const index = rows.findIndex((row) => row.id === id); if (index < 0) throw new Error("missing"); return rows.splice(index, 1)[0]; }
  async update(name, id, updater) { const rows = this.data[name] || []; const index = rows.findIndex((row) => row.id === id); if (index < 0) throw new Error("missing"); const next = typeof updater === "function" ? await updater(structuredClone(rows[index])) : { ...rows[index], ...updater }; rows[index] = structuredClone(next); return structuredClone(next); }
  async transact(mutator) { const state = structuredClone(this.data); const result = await mutator(state); this.data = state; return structuredClone(result); }
}

const admin = { id: "admin", role: "admin" };
const manager = { id: "vendor-admin", role: "vendor", vendor_role: "admin" };
const standard = { id: "vendor-standard", role: "vendor", vendor_role: "standard" };
const agent = { id: "agent", role: "vendor", vendor_role: "agent" };

test("every supplier role can set its own group multiplier and cannot edit another operator's group", async () => {
  const service = new BackendService(new MemoryStore());
  for (const actor of [admin, manager, standard, agent]) {
    const created = await service.createGroup(actor, { name: `${actor.id}-pool`, cost_multiplier: 1.25 });
    assert.equal(created.cost_multiplier, "1.250");
    assert.equal(created.owner_user_id, actor.role === "admin" ? null : actor.id);
    const updated = await service.updateGroup(actor, created.id, { cost_multiplier: 2 });
    assert.equal(updated.cost_multiplier, "2.000");
  }
  const owned = await service.createGroup(standard, { name: "private", cost_multiplier: 1.5 });
  await assert.rejects(() => service.updateGroup(manager, owned.id, { cost_multiplier: 3 }), (error) => error.status === 403);
  await assert.rejects(() => service.createGroup(agent, { name: "bad", cost_multiplier: 99 }), (error) => error.status === 400);
});

test("settlement and reconciliation keep the multiplier that applied to the request", async () => {
  const store = new MemoryStore({
    groups: [{ id: "group-standard", owner_user_id: standard.id, cost_multiplier: "1.800" }],
    clients: [{ id: "client-standard", owner_user_id: standard.id, group_id: "group-standard" }],
    modelPricing: [],
    settings: [],
  });
  const settled = await settleRequestBilling({
    store,
    traceId: "trace-role",
    model: "claude-sonnet-4-5",
    usage: { input_tokens: 1_000_000, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    clientId: "client-standard",
    groupId: "group-standard",
    at: Date.parse("2026-10-29T01:00:00Z"),
  });
  assert.equal(settled.official_usd, 3);
  assert.equal(settled.spend_usd, 5.4);
  assert.equal(settled.billing_multiplier, 1.8);
  const service = new BackendService(store);
  await service.updateGroup(standard, "group-standard", { cost_multiplier: 3 });
  const row = consoleLog({
    created_at: new Date().toISOString(),
    client_id: "client-standard",
    request_model: "claude-sonnet-4-5",
    input_tokens: 1_000_000,
    cost_official_usd: settled.official_usd,
    spend_usd: settled.spend_usd,
    billing_multiplier: settled.billing_multiplier,
  }, 3);
  assert.equal(row.cost, 5.4);
  assert.equal(row.billing_multiplier, 1.8);
  assert.equal(todaySummary([row]).total_cost, 5.4);
  assert.equal(todaySummary([row]).avg_multiplier, 1.8);
});
