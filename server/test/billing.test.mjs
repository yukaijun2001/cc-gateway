import test from "node:test";
import assert from "node:assert/strict";
import { selectModelPricing, fixedPriceCost, expressionCost } from "../dist/services/request-billing.js";

test("exact model and effective-date pricing wins over wildcard", () => {
  const rows = [
    { id: "wild", model_pattern: "claude-*", effective_from: "2026-01-01T00:00:00.000Z" },
    { id: "old", model_pattern: "claude-sonnet", effective_from: "2026-02-01T00:00:00.000Z" },
    { id: "current", model_pattern: "claude-sonnet", effective_from: "2026-03-01T00:00:00.000Z" },
    { id: "future", model_pattern: "claude-sonnet", effective_from: "2027-01-01T00:00:00.000Z" },
  ];
  assert.equal(selectModelPricing(rows, "claude-sonnet", Date.parse("2026-10-29T00:00:00.000Z")).id, "current");
});

test("pricing preserves existing 5m/1h cache and expression length semantics", () => {
  const usage = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 300, cache_creation_input_tokens: 200, cache_creation_1h_input_tokens: 50 };
  const cost = fixedPriceCost({ input_mtok: 3, output_mtok: 15, cache_read_mtok: 0.3, cache_write_mtok: 3.75, cache_write_1h_mtok: 6 }, usage);
  assert.equal(cost, 0.001553);
  const expression = expressionCost({ billing_expression: "v1: len" }, usage);
  assert.equal(expression.cost, 650 / 1_000_000);
});
