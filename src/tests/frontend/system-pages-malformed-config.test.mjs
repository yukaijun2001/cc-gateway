/**
 * Regression: /admin/system must tolerate settings rows whose persisted value
 * is an empty object, and /admin/kibana must honor the captured session
 * response instead of embedding an unusable iframe.
 *
 * Both pages render the shipped component (local override applied) with the
 * bundle's real JSX helpers; only the HTTP client is faked.
 */
import assert from "node:assert/strict";
import { createBundle } from "../support/bundle.mjs";
import { createHooks, reactModule } from "../support/react.mjs";
import { elements } from "../support/console-form.mjs";

const text = (node) => node == null ? "" : Array.isArray(node) ? node.map(text).join("") : typeof node === "object" ? text(node.props?.children) : String(node);
const settle = async (render) => {
  for (let pass = 0; pass < 8; pass++) {
    await new Promise((resolve) => setImmediate(resolve));
    render();
  }
  return render();
};

// ---- /admin/system with object-valued settings ------------------------------
{
  const hooks = createHooks();
  const jsx = (type, props) => ({ type, props });
  const malformedKeys = [
    "cny_to_usd_rate", "prebill_usd", "client_quota_5h_limit_percent",
    "request_log_detail_mode", "request_log_retention_days", "usage_refresh_enabled",
    "usage_refresh_interval_minutes", "network_error_max_retries",
    "network_error_same_account_retries", "network_error_after_same_account_policy",
    "messages_missing_stream_policy", "force_cache_ttl_5m_all",
    "server_web_search_side_query_normalize_enabled", "server_web_search_side_query_model",
    "network_error_first_token_timeout_seconds", "network_error_header_timeout_seconds",
    "selection_detached_fallback_enabled", "selection_detached_fallback_attempts",
    "auth_enabled_methods",
  ];
  const settings = malformedKeys.map((key, index) => ({ id: `setting_${index}`, key, value: {}, updated_at: "2026-10-25T10:52:18.000Z" }));
  const seen = [];
  const bundle = await createBundle({ local: true, overrides: {
    p: reactModule(hooks.hooks),
    n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    Q: async (route) => {
      seen.push(route);
      if (route === "/admin/settings") return structuredClone(settings);
      throw Object.assign(Error("offline"), { status: 0 });
    },
  } });
  const render = () => hooks.render(bundle.resolve("Kne"), { maxPasses: 40 });
  const tree = await settle(render);
  const rendered = text(tree);
  assert.ok(seen.includes("/admin/settings"), "the system page must load the settings collection");
  assert.ok(!rendered.includes("[object Object]"), "object-valued settings must not be rendered as React children");
  assert.match(rendered, /1 CNY = 1\.0 USD/, "malformed cny_to_usd_rate falls back to the UI default");
  assert.match(rendered, /\$0\.025 \/ 请求/, "malformed prebill_usd falls back to the UI default");
  assert.match(rendered, /100% \/ 客户端/, "malformed client_quota_5h_limit_percent falls back to the UI default");
  for (const node of elements(tree)) {
    if (typeof node.props?.children !== "object" || node.props?.children === null || Array.isArray(node.props?.children)) continue;
    assert.ok(!(node.props.children && typeof node.props.children === "object" && !node.props.children.type),
      "no state value may leak into JSX as a bare object");
  }
  hooks.unmount();
}

// ---- /admin/kibana with no configured adapter -------------------------------
{
  const hooks = createHooks();
  const jsx = (type, props) => ({ type, props });
  const calls = [];
  const bundle = await createBundle({ local: true, overrides: {
    p: reactModule(hooks.hooks),
    n: { jsx, jsxs: jsx, Fragment: "Fragment" },
    Q: async (route, options = {}) => {
      calls.push({ route, method: options.method ?? "GET" });
      if (route === "/admin/kibana/session") {
        return { ok: false, status: "not_configured", offline: true, message: "Kibana session adapter is not configured" };
      }
      throw Object.assign(Error("offline"), { status: 0 });
    },
  } });
  const render = () => hooks.render(bundle.resolve("dbe"), { maxPasses: 40 });
  const tree = await settle(render);
  assert.deepEqual(calls[0], { route: "/admin/kibana/session", method: "POST" });
  assert.ok(!elements(tree).some((node) => node.type === "iframe"), "an unconfigured adapter must not embed /admin/kibana/");
  const rendered = text(tree);
  assert.match(rendered, /Kibana 会话建立失败/, "the existing error state must be shown");
  assert.match(rendered, /Kibana session adapter is not configured/, "the adapter message must be surfaced verbatim");
  const retry = elements(tree).find((node) => node.type === bundle.resolve("F") && text(node) === "重试");
  assert.ok(retry, "the existing retry action must be available");
  await retry.props.onClick();
  await settle(render);
  assert.equal(calls.filter((call) => call.route === "/admin/kibana/session").length, 2, "retry re-attempts the session");
  hooks.unmount();
}

console.log("PASS: /admin/system tolerates malformed settings objects and /admin/kibana shows the captured error state without an iframe");
