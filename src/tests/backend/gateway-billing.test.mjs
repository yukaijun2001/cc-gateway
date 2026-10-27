import assert from "node:assert/strict";
import {
  expressionCost,
  fixedPriceCost,
  selectModelPricing,
  settleRequestBilling,
} from "../../backend/gateway-billing.mjs";

const at = Date.parse("2026-10-24T12:00:00.000Z");
const rows = [
  { id: "old", model_pattern: "claude-sonnet-4", input_mtok: 1, effective_from: "2026-01-01", created_at: "2026-01-01T00:00:00Z" },
  { id: "new", model_pattern: "claude-sonnet-4", input_mtok: 2, effective_from: "2026-06-01", created_at: "2026-06-01T00:00:00Z" },
  { id: "future", model_pattern: "claude-sonnet-4", input_mtok: 9, effective_from: "2027-01-01", created_at: "2027-01-01T00:00:00Z" },
  { id: "wild", model_pattern: "claude-*", input_mtok: 5, effective_from: "2026-01-01", created_at: "2026-01-01T00:00:00Z" },
  { id: "disabled", model_pattern: "claude-sonnet-4", input_mtok: 7, effective_from: "2026-08-01", enabled: false },
];
assert.equal(selectModelPricing(rows, "claude-sonnet-4", at).id, "new");
assert.equal(selectModelPricing(rows, "claude-opus-4", at).id, "wild");
assert.equal(selectModelPricing(rows, "claude-opus-4", Date.parse("2025-01-01")), null);

const fixed = fixedPriceCost({
  input_mtok: 2,
  output_mtok: 10,
  cache_read_mtok: 0.2,
  cache_write_mtok: 2.5,
  cache_write_1h_mtok: 0,
}, {
  input_tokens: 100000,
  output_tokens: 1000,
  cache_read_input_tokens: 50000,
  cache_creation_input_tokens: 2000,
  cache_creation_1h_input_tokens: 500,
});
assert.equal(fixed, 0.22575);

const expression = expressionCost({
  billing_expression: 'v1:stream ? tier("stream", p*2+c*10) : tier("standard", p*3+c*10)',
}, {
  input_tokens: 100000,
  output_tokens: 1000,
}, { stream: true });
assert.deepEqual(expression, { cost: 0.21, tier: "stream" });

function storeFixture() {
  const state = {
    modelPricing: [{
      id: "price_test",
      model_pattern: "claude-sonnet-4",
      input_mtok: 2,
      output_mtok: 10,
      cache_read_mtok: 0.2,
      cache_write_mtok: 2.5,
      cache_write_1h_mtok: 4,
      effective_from: "2026-01-01",
      created_at: "2026-01-01T00:00:00Z",
    }],
    settings: [{ id: "setting_prebill", key: "prebill_usd", value: "0.025" }],
    groups: [{ id: "grp_paid", cost_multiplier: "1.250" }],
    billingFailures: [],
  };
  return {
    state,
    async collection(name) { return structuredClone(state[name] || []); },
    async find(name, predicate) { return structuredClone((state[name] || []).filter(predicate)); },
    async get(name, id) { return structuredClone((state[name] || []).find((row) => row.id === id) || null); },
    async insert(name, row) { state[name].push(structuredClone(row)); return structuredClone(row); },
  };
}

const store = storeFixture();
const settled = await settleRequestBilling({
  store,
  traceId: "trace_bill",
  model: "claude-sonnet-4",
  usage: { input_tokens: 100000, output_tokens: 1000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  payload: {},
  userId: "usr",
  clientId: "cli",
  groupId: "grp_paid",
  at,
});
assert.deepEqual(settled, { spend_usd: 0.2625, billing_multiplier: 1.25, billing_failure: false });
assert.equal(store.state.billingFailures.length, 0);

const missing = await settleRequestBilling({
  store,
  traceId: "trace_missing",
  model: "claude-unknown",
  usage: { input_tokens: 1, output_tokens: 1 },
  at,
});
assert.equal(missing.billing_failure, true);
assert.equal(store.state.billingFailures.length, 1);
assert.equal(store.state.billingFailures[0].trace_id, "trace_missing");
assert.equal(store.state.billingFailures[0].prebill_usd, "0.025");
assert.equal(store.state.billingFailures[0].usage_snapshot.model, "claude-unknown");
assert.match(store.state.billingFailures[0].error, /No effective model pricing/);

const bad = storeFixture();
bad.state.modelPricing[0].billing_expression = "v1:1/0";
const failed = await settleRequestBilling({
  store: bad,
  traceId: "trace_bad",
  model: "claude-sonnet-4",
  usage: { input_tokens: 10, output_tokens: 1 },
  at,
});
assert.equal(failed.billing_failure, true);
assert.equal(bad.state.billingFailures.length, 1);
assert.match(bad.state.billingFailures[0].error, /Division by zero/);

console.log("gateway-billing: PASS (effective pricing, fixed/expression cost, multiplier, failure persistence)");
