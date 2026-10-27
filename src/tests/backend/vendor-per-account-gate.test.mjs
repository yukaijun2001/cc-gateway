import assert from "node:assert/strict";
import { handleExtendedAdminApi } from "../../backend/extended-api.mjs";

/**
 * vendor 在 per-account 子路由上的边界。
 *
 * 期望值全部来自 2026-10-25 对目标站 `wutong_admin@supplier.com` 的逐条实测
 * （active 账号 318fdcd4 / disabled 账号 78fbb0d9）：
 *   403 Not available for vendor accounts：
 *     GET  {cc-template, disguise-template, usage-windows, model-usage,
 *           today-summary, effective-capacity, usage, concurrency, health}
 *     POST {probe, inference-backend}
 *   放行（不是 403）：GET session-slots / disguise-status、POST reauthorize /
 *     clear-error / refresh-usage / pull-identity、PUT cc-template、
 *     DELETE disguise-template
 */
const day = "2026-10-25T00:00:00.000Z";
const account = {
  id: "a0000000-0000-4000-8000-000000000001",
  name: "vendor account",
  owner_user_id: "vendor-1",
  status: "active",
  provider: "anthropic",
  auth_kind: "oauth",
  inference_backend: "native",
  created_at: day,
  updated_at: day,
};
const collections = {
  oauthAccounts: [account],
  vendors: [{ id: "vendor-1", status: "active", vendor_role: "admin" }],
  groups: [],
  disguiseTemplates: [{ id: "22222222-3333-4444-8555-666666666666", name: "cc template", tools: [], system_blocks: [], created_at: day }],
  logs: [],
  usage: [],
};
const store = {
  collection: async (name) => collections[name] ?? [],
  get: async (name, id) => (collections[name] ?? []).find((row) => row.id === id) ?? null,
  find: async () => [],
  update: async (name, id, patch) => {
    const row = (collections[name] ?? []).find((item) => item.id === id);
    if (!row) return null;
    const next = typeof patch === "function" ? patch(row) : { ...row, ...patch };
    Object.assign(row, next);
    return row;
  },
};
const user = { id: "vendor-1", role: "vendor", vendor_role: "admin" };

async function call(method, pathname, body = {}) {
  const res = { statusCode: 0, body: null, setHeader() {}, end() {} };
  const result = await handleExtendedAdminApi({
    req: { method }, res, url: new URL(`http://local/api${pathname}`), store, u: user,
    json: (r, status, payload) => { r.statusCode = status; r.body = payload; return payload; },
    error: (r, status, code, message) => { r.statusCode = status; r.body = { error: code, message }; return r.body; },
    readJson: async () => body,
    text: () => undefined,
  });
  return { status: res.statusCode, body: res.body, result };
}

const base = `/admin/oauth-accounts/${account.id}`;

// 1) vendor 明确被拒的 GET 子资源。
for (const sub of ["cc-template", "disguise-template", "usage-windows", "model-usage", "today-summary", "effective-capacity", "usage", "concurrency", "health"]) {
  const row = await call("GET", `${base}/${sub}`);
  assert.equal(row.status, 403, `GET ${sub} must be 403 for vendor`);
  assert.equal(row.body.error, "Not available for vendor accounts");
}

// 2) vendor 明确被拒的 POST。
for (const sub of ["probe", "inference-backend"]) {
  const row = await call("POST", `${base}/${sub}`, { backend: "native" });
  assert.equal(row.status, 403, `POST ${sub} must be 403 for vendor`);
  assert.equal(row.body.error, "Not available for vendor accounts");
}

// 3) vendor 允许读的两条子资源必须是 200，不能误挡。
const slots = await call("GET", `${base}/session-slots`);
assert.equal(slots.status, 200);
assert.ok("max_sessions" in slots.body && Array.isArray(slots.body.slots));

// 该账号未绑定模板时目标站返回 status=not_learned 与 template_id=null，
// 所以这里只断言“放行 + 十个键的形状”，未绑定状态留给下面的绑定用例。
const disguise = await call("GET", `${base}/disguise-status`);
assert.equal(disguise.status, 200);
assert.equal(disguise.body.status, "not_learned");
assert.equal(disguise.body.template_id, null);
assert.deepEqual(Object.keys(disguise.body).sort(), [
  "learned_at", "source_ua", "status", "system_blocks_count",
  "template_description", "template_id", "template_name", "template_source",
  "tool_names", "tools_count",
]);

// 4) 放行的写操作不应返回 403（它们可能因上游不可用而失败，但不是权限拒绝）。
const reauthorize = await call("POST", `${base}/reauthorize`, {});
assert.notEqual(reauthorize.status, 403, "vendor reauthorize must not be denied");

const clearError = await call("POST", `${base}/clear-error`, {});
assert.equal(clearError.status, 200);
assert.equal(clearError.body.ok, true);

const clearTemplate = await call("DELETE", `${base}/disguise-template`);
assert.equal(clearTemplate.status, 200);
assert.equal(typeof clearTemplate.body.cleared, "boolean");

// 5) PUT cc-template 放行；空 template_id 是 400（不是 403）。
const missingTemplate = await call("PUT", `${base}/cc-template`, { template_id: "" });
assert.equal(missingTemplate.status, 400);
assert.deepEqual(missingTemplate.body, { error: "template_id required" });

// 目标站实测：template_id 直接进 Postgres uuid 比较，非 UUID 文本是 500 原文，
// 合法 UUID 但不存在才是 404 Template not found。
const nonUuidTemplate = await call("PUT", `${base}/cc-template`, { template_id: "does-not-exist" });
assert.equal(nonUuidTemplate.status, 500);
assert.deepEqual(nonUuidTemplate.body, { error: 'invalid input syntax for type uuid: "does-not-exist"' });
const unknownTemplate = await call("PUT", `${base}/cc-template`, { template_id: "11111111-2222-3333-4444-555555555555" });
assert.equal(unknownTemplate.status, 404);
assert.deepEqual(unknownTemplate.body, { error: "Template not found" });

await call("PUT", `${base}/cc-template`, { template_id: "22222222-3333-4444-8555-666666666666" });
const rebound = await call("GET", `${base}/disguise-status`);
assert.equal(rebound.body.template_id, "22222222-3333-4444-8555-666666666666");

console.log("vendor per-account gate: PASS (403 set, allowed reads/writes, cc-template errors)");
