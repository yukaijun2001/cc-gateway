import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { BillingExpressionError, previewBillingExpression as preview, recentBillingFailures } from "../../backend/billing-expression.mjs";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";
import { JsonStore } from "../../backend/store.mjs";

// Exact form example and boundary in source/parts/330-Jte.js:354, 4–15.
const expression = 'v1:len <= 100000 ? tier("standard", p*2+c*10) : tier("long", p*4+c*20)';
const sample = { billing_expression: expression, tokens: { p: 100000, c: 1000, len: 100000, cr: 0, cc: 0, cc1h: 0 } };
assert.deepEqual(preview(sample), { cost: 0.21, tier: "standard" });
assert.deepEqual(preview({ ...sample, tokens: { ...sample.tokens, len: 100001 } }), { cost: 0.42, tier: "long" });
assert.deepEqual(preview({ billing_expression: "v1:p*2+c*10+cr*0.2+cc*2.5+cc1h*4", tokens: { p: 100, c: 10, cr: 50, cc: 20, cc1h: 5 } }), { cost: 0.00038, tier: null });
assert.deepEqual(preview({ billing_expression: "v1:max(0,min(p,c*2))*3", tokens: { p: 100, c: 10 } }), { cost: 0.00006, tier: null });
assert.deepEqual(preview({ billing_expression: "v1:(p+cr+cc+cc1h)==len ? 1e6 : 0", tokens: { p: 5, cr: 3, cc: 2, cc1h: 1 } }), { cost: 1, tier: null });
assert.deepEqual(preview({ billing_expression: 'v1:request.speed == "fast" && output_config.effort == "high" && !stream ? tier("fast",p*4) : tier("normal",p*2)', tokens: { p: 100000 }, request: { speed: "fast", output_config: { effort: "high" }, stream: false } }), { cost: 0.4, tier: "fast" });
assert.deepEqual(preview({ billing_expression: 'v1:service_tier == "priority" || thinking.type == "enabled" ? 1e6 : 0', request: { thinking: { type: "enabled" } } }), { cost: 1, tier: null });
assert.deepEqual(preview({ billing_expression: 'v1:tier("标\\u51c6", 1e6)' }), { cost: 1, tier: "标准" });
assert.deepEqual(preview({ billing_expression: "v1:true ? 10 : 1/0" }), { cost: 0.00001, tier: null });
assert.deepEqual(preview({ billing_expression: "v1:(false && 1/0) ? 1 : 2" }), { cost: 0.000002, tier: null });
assert.deepEqual(preview({ billing_expression: "v1:(true || 1/0) ? 2 : 1" }), { cost: 0.000002, tier: null });
assert.deepEqual(preview({ billing_expression: "v1:-0" }), { cost: 0, tier: null });

for (const billing_expression of [
  "", "p*2", "v2:p*2", "v1:", "v1:1/0", "v1:-1", "v1:1e309", "v1:1e308*1e308", "v1:true", "v1:'1'",
  "v1:Math.max(p,0)", "v1:process.exit()", "v1:request.constructor.constructor('return process')()",
  "v1:p;globalThis.test=1", "v1:p=1", "v1:p[0]", "v1:[]", "v1:unknown", "v1:true ? 1 : unknown",
  "v1:request.model", "v1:tier(1,2)", "v1:tier('',2)", "v1:tier('x')", "v1:tier('x',tier('y',1))",
  "v1:tier('x',2)+1", "v1:min()", "v1:max('a',1)", "v1:1 2", 'v1:"unterminated', 'v1:"bad\\q"',
  'v1:"line\nbreak"', 'v1:"bad\\uXX00"', `v1:${"(".repeat(70)}1${")".repeat(70)}`, `v1:${"1+".repeat(1500)}1`,
  `v1:${" ".repeat(4096)}1`,
]) {
  assert.throws(() => preview({ billing_expression }), BillingExpressionError, billing_expression.slice(0, 70));
}
for (const tokens of [[], "wrong", { p: -1 }, { p: 0.5 }, { p: "10" }, { c: NaN }, { cr: Infinity }, { cc1h: Number.MAX_SAFE_INTEGER + 1 }, { p: Number.MAX_SAFE_INTEGER, cr: 1 }]) {
  assert.throws(() => preview({ billing_expression: "v1:p", tokens }), (error) => error instanceof BillingExpressionError && error.code === "invalid_tokens");
}
for (const request of [[], "wrong", { output_config: { effort: {} } }, { stream: [] }]) {
  assert.throws(() => preview({ billing_expression: "v1:p", request }), BillingExpressionError);
}

const directory = await mkdtemp(path.join(tmpdir(), "billing-expression-test-"));
try {
  const dataFile = path.join(directory, "state.json");
  const store = new JsonStore(dataFile);
  await store.init();
  assert.deepEqual(await store.collection("billingFailures"), []);
  const failures = Array.from({ length: 103 }, (_, index) => ({
    id: `failure-${index}`, trace_id: `trace-${index}`, usage_snapshot: { model: "claude-sonnet-4-6", p: index },
    prebill_usd: "0.01", error: "Invalid pricing expression", created_at: new Date(Date.UTC(2026, 9, 1, 0, index)).toISOString(),
  }));
  failures.push({ ...failures.at(-1), id: "deleted", deleted_at: new Date().toISOString() });
  await store.transact((state) => { state.billingFailures.push(...failures); });
  const reloaded = new JsonStore(dataFile);
  await reloaded.init();
  assert.equal((await reloaded.collection("billingFailures")).length, 104);
  const expected = recentBillingFailures(failures);
  assert.equal(expected.length, 100);
  assert.equal(expected[0].trace_id, "trace-102");
  assert.equal(expected.at(-1).trace_id, "trace-3");
  const call = (pathname, body, user = { id: "admin", role: "admin" }) => handleExtendedAdminApi({
    url: new URL(`http://local/api${pathname}`), req: { method: body ? "POST" : "GET" }, res: {}, store: reloaded, u: user,
    readJson: async () => body, json: (_res, status, value) => ({ status, body: value }),
    error: (_res, status, error, message) => ({ status, body: { error, message } }),
  });
  const result = await call("/admin/invoices/billing-evaluation-failures");
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { failures: expected });
  assert.deepEqual(await call("/admin/invoices/model-pricing/preview", sample), { status: 200, body: { cost: 0.21, tier: "standard" } });
  assert.equal((await call("/admin/invoices/model-pricing/preview", { billing_expression: "v1:1/0" })).status, 400);
  assert.equal(await call("/admin/invoices/model-pricing/preview", sample, { role: "vendor" }), false);
  assert.equal((await reloaded.collection("billingFailures")).length, 104, "preview never changes failures or settles charges");
  console.log("billing expression: PASS (target form example, tiers, cache/request variables, parser rejection, persisted failure list)");
} finally { await rm(directory, { recursive: true, force: true }); }
