import test from "node:test";
import assert from "node:assert/strict";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements, button } from "../support/console-form.mjs";

// Explicit test DTOs only. No production database records are created.
const empty = window => ({
  window, since: "2026-10-25T12:00:00Z", until: "2026-10-26T12:00:00Z",
  errorRate: { total: 0, ok: 0, gw: 0, up: 0, gwRate: 0, upRate: 0, byReason: [] },
  latency: { p50: null, p95: null, n: 0, byModel: [] },
  firstToken: { p50: null, p95: null, n: 0, byModel: [] },
  volume: { byModel: [], byAccount: [] },
});
const sample = window => ({
  ...empty(window),
  errorRate: { total: 4, ok: 2, gw: 1, up: 1, gwRate: .25, upRate: .25, byReason: [{ reason: "policy", source: "gw", n: 1 }, { reason: "upstream_429", source: "up", n: 1 }] },
  latency: { p50: 120, p95: 300, n: 2, byModel: [{ model: "fixture-model", p50: 120, p95: 300, n: 2 }] },
  firstToken: { p50: 20, p95: 20, n: 1, byModel: [{ model: "fixture-model", p50: 20, p95: 20, n: 1 }] },
  volume: { byModel: [{ label: "fixture-model", n: 4 }], byAccount: [{ label: "fixture-account", n: 3 }, { label: "unknown", n: 1 }] },
});
const text = node => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);

async function page(t, respond) {
  const hooks = createHooks(), requests = [], jsx = (type, props) => ({ type, props });
  t.after(() => hooks.unmount());
  const bundle = await createBundle({ local: true, overrides: {
    p: reactModule(hooks.hooks), n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    Q: async (route, options) => {
      requests.push({ route, options });
      assert.match(route, /^\/admin\/metrics\?window=(?:1h|24h|7d)$/);
      return respond(new URL(`http://fixture.test${route}`).searchParams.get("window"));
    },
  } });
  const render = () => hooks.render(bundle.resolve("Wre"));
  const settle = async () => {
    for (let n = 0; n < 5; n++) { await new Promise(resolve => setImmediate(resolve)); render(); }
    return render();
  };
  const select = value => {
    const control = elements(render()).find(node => node.props?.options?.some(item => item.value === "24h"));
    assert.ok(control); control.props.onChange(value); render();
  };
  const summary = label => elements(render()).flatMap(node => Array.isArray(node.props?.items) ? node.props.items : []).find(item => item.label === label);
  const click = label => { const node = button(render(), label); assert.ok(node, `button missing: ${label}`); assert.notEqual(node.props.disabled, true); node.props.onClick(); render(); };
  render();
  return { render, settle, select, summary, click, requests, bundle };
}

test("metrics starts loading, preserves real zero-data empty states and has no invented latency samples", async t => {
  let release;
  const f = await page(t, window => new Promise(resolve => { release = () => resolve(empty(window)); }));
  assert.ok(button(f.render(), "正在获取统计…").props.disabled);
  assert.match(text(f.render()), /Loading/);
  release();
  await f.settle();
  assert.equal(f.summary("总请求").value, "0");
  assert.equal(f.summary("延迟 P50").value, "样本不足");
  assert.equal(f.summary("首 token P50").value, "样本不足");
  assert.equal(f.summary("成功率").value, "—");
  assert.match(text(f.render()), /窗口内无请求/);
  const tables = elements(f.render()).filter(node => Array.isArray(node.props?.rows));
  assert.ok(tables.some(node => node.props.emptyLabel === "窗口内无成功样本" && node.props.rows.length === 0));
  assert.ok(tables.some(node => node.props.emptyLabel === "窗口内无流式样本" && node.props.rows.length === 0));
  assert.deepEqual(f.requests.map(row => row.route), ["/admin/metrics?window=24h"]);
});

test("metrics maps authoritative backend totals, percentiles, distributions and account/model volume", async t => {
  const f = await page(t, window => sample(window)); await f.settle();
  assert.equal(f.summary("总请求").value, "4");
  assert.equal(f.summary("总请求").sub, "成功 2");
  assert.equal(f.summary("延迟 P50").value, "120 ms");
  assert.equal(f.summary("延迟 P95").value, "300 ms");
  assert.equal(f.summary("首 token P50").value, "20 ms");
  assert.equal(f.summary("首 token P50").sub, "流式样本 1");
  assert.equal(f.summary("错误率 (网关)").value, "25.00%");
  assert.equal(f.summary("错误率 (上游)").value, "25.00%");
  assert.equal(f.summary("成功率").value, "50.00%");
  const graph = elements(f.render()).find(node => node.props?.series?.some(row => row.label === "网关拦截"));
  assert.deepEqual(Array.from(graph.props.series, row => Array.from(row.values)), [[2], [1], [1], [0]]);
  const latency = elements(f.render()).find(node => node.props?.emptyLabel === "窗口内无成功样本");
  assert.equal(latency.props.rows[0].model, "fixture-model");
  assert.equal(latency.props.rows[0].n, 2);
  const account = elements(f.render()).find(node => node.props?.labelHeader === "账号");
  assert.equal(account.props.rows[0].n, 3);
});

test("metrics time selection requests each window and refresh fetches fresh data", async t => {
  let count = 0;
  const f = await page(t, window => { const report = sample(window); report.errorRate.total = ++count + 3; return report; });
  await f.settle();
  f.select("1h"); await f.settle(); assert.equal(f.summary("成功率").sub, "窗口 1h");
  f.select("7d"); await f.settle(); assert.equal(f.summary("成功率").sub, "窗口 7d");
  const before = f.summary("总请求").value;
  f.click("刷新统计"); await f.settle();
  assert.notEqual(f.summary("总请求").value, before);
  assert.deepEqual(f.requests.map(row => row.route), ["/admin/metrics?window=24h", "/admin/metrics?window=1h", "/admin/metrics?window=7d", "/admin/metrics?window=7d"]);
});

test("database 503 error clears stale statistics, gives real feedback and retry recovers", async t => {
  let failure = false;
  const f = await page(t, window => { if (failure) throw Object.assign(Error("指标数据读取失败，请检查数据库连接后重试。"), { status: 503 }); return sample(window); });
  await f.settle(); assert.equal(f.summary("总请求").value, "4");
  failure = true; f.click("刷新统计"); await f.settle();
  assert.equal(f.summary("总请求"), undefined);
  assert.match(text(elements(f.render()).find(node => node.props?.role === "alert")), /指标数据读取失败/);
  assert.doesNotMatch(text(f.render()), /窗口内无请求/);
  assert.ok(button(f.render(), "重试统计"));
  failure = false; f.click("重试统计"); await f.settle();
  assert.equal(f.summary("总请求").value, "4");
  assert.equal(elements(f.render()).some(node => node.props?.role === "alert"), false);
});

test("malformed metrics and business-error responses become a retry error instead of render crashes or zeroes", async t => {
  for (const response of [null, {}, { error: "metrics_store_unavailable" }, { ...empty("24h"), firstToken: {} }, { ...empty("24h"), window: "7d" }, { ...empty("24h"), latency: { p50: NaN, p95: null, n: 0, byModel: [] } }]) {
    const f = await page(t, () => response); await f.settle();
    assert.match(text(f.render()), /指标响应格式无效/);
    assert.ok(button(f.render(), "重试统计"));
    assert.equal(f.summary("总请求"), undefined);
    assert.doesNotMatch(text(f.render()), /窗口内无请求/);
  }
});

test("late response from previous window cannot replace the selected window", async t => {
  let release;
  const f = await page(t, window => window === "24h" ? new Promise(resolve => { release = resolve; }) : sample(window));
  f.select("1h"); await f.settle();
  release(sample("24h")); await f.settle();
  assert.equal(f.summary("成功率").sub, "窗口 1h");
  assert.equal(f.requests.length, 2);
});
