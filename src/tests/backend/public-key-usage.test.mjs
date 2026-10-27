import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { handlePublicKeyUsageApi } from "../../backend/console-data.mjs";

/**
 * `/api/public/key-usage*` 的契约测试。
 *
 * 事实来源（不是猜测）：
 *   - 目标站实测：60 秒内第 1-4 次无效 token → 404 not_found，第 5 次起 429
 *     rate_limited + retry_after，罚期线性倒计时到 0 后恢复；紧接着越界升到 300 秒。
 *   - bundle 消费侧（mirror/_pretty/index-CSkK2mlg.js）读取的字段名：
 *     timeline → buckets[].{t,model,count,tokens,input_tokens,output_tokens,
 *     cache_read,cache_write,cost}；logs → items[] + cursor.{createdAt,id}；
 *     429 → retry_after。
 */
const token = "sk-contract-public-key-usage";
const tokenHash = createHash("sha256").update(token).digest("hex");
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();

const collections = {
  clients: [{ id: "cli_key_usage", name: "contract-key", status: "active", deleted_at: null, created_at: iso(now - 86_400_000), token_hash: tokenHash, quota_usd: 10 }],
  logs: [
    { id: "log-1", trace_id: "trace-1", client_id: "cli_key_usage", created_at: iso(now - 3_600_000), request_model: "claude-opus-4-7", input_tokens: 100, output_tokens: 50, cache_read: 10, cache_write: 5, total_tokens: 165, cost: 0.5, response_status: 200, latency_ms: 900 },
    { id: "log-2", trace_id: "trace-2", client_id: "cli_key_usage", created_at: iso(now - 7_200_000), request_model: "claude-opus-4-7", input_tokens: 200, output_tokens: 40, total_tokens: 240, cost: 0.25, response_status: 200, latency_ms: 700 },
    { id: "log-3", trace_id: "trace-3", client_id: "cli_other_client", created_at: iso(now - 3_600_000), request_model: "claude-opus-4-7", total_tokens: 999, cost: 9 },
  ],
  usage: [],
};
const store = { collection: async (name) => collections[name] ?? [], find: async () => [] };

function request(pathname, body, ip = "10.0.0.1") {
  const res = { statusCode: 0, body: null, setHeader() {}, end() {} };
  return handlePublicKeyUsageApi({
    req: { method: "POST", headers: { "x-forwarded-for": ip }, socket: {} },
    res,
    url: new URL(`http://local/api${pathname}`),
    store,
    json: (r, status, payload) => { r.statusCode = status; r.body = payload; },
    error: (r, status, code, message) => { r.statusCode = status; r.body = { error: code, message }; },
    readJson: async () => body,
  }).then(() => res);
}

// 1) 汇总：只统计自己的 client，且三个窗口都在。
const summary = await request("/public/key-usage", { token }, "10.0.0.11");
assert.equal(summary.statusCode, 200);
assert.equal(summary.body.client.name, "contract-key");
assert.deepEqual(Object.keys(summary.body.windows).sort(), ["5h", "7d", "total"]);
assert.equal(summary.body.windows.total.requests, 2);
assert.equal(summary.body.windows.total.tokens, 405);
assert.equal(summary.body.windows.total.cost, 0.75);
assert.equal(summary.body.windows["5h"].requests, 2);
assert.equal(summary.body.windows.total.remaining_usd, 9.25);

// 2) 未知 token 必须是 404 not_found（目标站行为），不能返回空壳 200。
const unknown = await request("/public/key-usage", { token: "sk-not-a-client" }, "10.0.0.12");
assert.equal(unknown.statusCode, 404);
assert.deepEqual(unknown.body, { error: "not_found" });

// 3) timeline：键名按前端读取点，`t` 可用于横轴，只含自己的行。
const timeline = await request("/public/key-usage/timeline", { token, granularity: "hour" }, "10.0.0.13");
assert.equal(timeline.statusCode, 200);
assert.ok(Array.isArray(timeline.body.buckets));
assert.ok(timeline.body.buckets.length >= 1);
for (const bucket of timeline.body.buckets) {
  for (const key of ["t", "model", "count", "tokens", "input_tokens", "output_tokens", "cache_read", "cache_write", "cost"]) {
    assert.ok(key in bucket, `timeline bucket missing ${key}`);
  }
  assert.ok(Date.parse(bucket.t) <= Date.now());
}
const timelineTokens = timeline.body.buckets.reduce((sum, bucket) => sum + bucket.tokens, 0);
assert.equal(timelineTokens, 405, "timeline must exclude other clients' rows");

// 4) timeline 的 model 过滤必须与前端选项一致。
const filteredTimeline = await request("/public/key-usage/timeline", { token, granularity: "day", model: "claude-sonnet-4-6" }, "10.0.0.14");
assert.equal(filteredTimeline.statusCode, 200);
assert.deepEqual(filteredTimeline.body.buckets, []);

// 5) logs：cursor 对象是 {createdAt,id}，因为前端 UK() 读这两个键翻页。
const logs = await request("/public/key-usage/logs", { token, limit: 1 }, "10.0.0.15");
assert.equal(logs.statusCode, 200);
assert.equal(logs.body.items.length, 1);
assert.equal(logs.body.items[0].id, "log-1");
assert.equal(logs.body.items[0].request_model, "claude-opus-4-7");
assert.equal(typeof logs.body.items[0].cost, "number");
assert.equal(logs.body.cursor.createdAt, iso(now - 3_600_000));
assert.equal(logs.body.cursor.id, "log-1");

const nextPage = await request("/public/key-usage/logs", { token, limit: 1, cursor_at: logs.body.cursor.createdAt, cursor_id: logs.body.cursor.id }, "10.0.0.16");
assert.equal(nextPage.body.items.length, 1);
assert.equal(nextPage.body.items[0].id, "log-2");
assert.equal(nextPage.body.cursor, null);

// 6) 限流：同 IP 第 5 次起 429，retry_after 是递减的剩余秒数。
const ip = "10.0.0.20";
const burst = [];
for (let index = 0; index < 6; index += 1) burst.push(await request("/public/key-usage", { token: "sk-invalid" }, ip));
assert.deepEqual(burst.slice(0, 4).map((row) => row.statusCode), [404, 404, 404, 404]);
assert.equal(burst[4].statusCode, 429);
assert.equal(burst[4].body.error, "rate_limited");
assert.ok(burst[4].body.retry_after > 55 && burst[4].body.retry_after <= 60);
assert.equal(burst[5].statusCode, 429);
assert.ok(burst[5].body.retry_after <= burst[4].body.retry_after, "penalty must not be extended by further requests");

// 7) 其它方法不是这三个公开端点的入口。
const wrongRes = { statusCode: 0, body: null, setHeader() {}, end() {} };
const wrongMethod = await handlePublicKeyUsageApi({
  req: { method: "GET", headers: {}, socket: {} },
  res: wrongRes,
  url: new URL("http://local/api/public/key-usage"),
  store,
  json: () => {},
  error: (r, status, code) => { r.statusCode = status; r.body = { error: code }; },
  readJson: async () => ({}),
});
assert.equal(wrongRes.statusCode, 405);

console.log("public key-usage: PASS (summary/404 identity/timeline keys/model filter/logs cursor/rate limit/method)");
