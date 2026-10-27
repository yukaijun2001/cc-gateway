#!/usr/bin/env node
/**
 * Runtime/source checks for the mirrored admin console.
 *
 * The readable parts are the pinned source of the target bundle. These checks
 * exercise the feature-filtered navigation and current route tree rather than
 * assuming compatibility branches were removed from the shipped bundle.
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const part = (name) => readFile(path.join(ROOT, "source", "parts", name), "utf8");
const source = Object.fromEntries(await Promise.all([
  "071-G9.js", // role/feature-filtered navigation
  "169-hx.js", // account pool policy controls
  "175-Pf.js", // request compatibility controls
  "249-DZ.js", // OAuth refresh confirmation dialog
  "276-fee.js", // account onboarding form
  "285-Tee.js", // account card
  "616-Mbe.js", // router tree
].map(async (name) => [name, await part(name)])));

// The target keeps compatibility branches in the bundle, but the server-side
// feature response controls what an admin can see in the navigation.
const navContext = vm.createContext({});
vm.runInContext(source["071-G9.js"], navContext, { timeout: 1000 });
const menu = (user, features) => vm.runInContext(
  `tK(${JSON.stringify(user)}, "admin", ${JSON.stringify(features)})`,
  navContext,
  { timeout: 1000 },
);
const paths = (groups) => Array.from(groups.flatMap((group) => group.items.map((item) => item.path)));
const vendorPaths = paths(menu({ role: "vendor", vendor_role: "admin" }, { openaiFeaturesEnabled: false }));
assert.deepEqual(vendorPaths, [
  "/admin/accounts",
  "/admin/archived-accounts",
  "/admin/proxies",
  "/admin/vendors",
  "/usage",
  "/admin/vendor-usage",
]);
const adminPaths = paths(menu({ role: "admin" }, { openaiFeaturesEnabled: false }));
assert.ok(adminPaths.includes("/admin/accounts"));
assert.ok(!adminPaths.includes("/admin/claude-openai-model-mappings"));
assert.ok(paths(menu({ role: "admin" }, { openaiFeaturesEnabled: true })).includes("/admin/claude-openai-model-mappings"));
console.log("PASS: role navigation matches /auth/features openaiFeaturesEnabled=false");

// Build the actual router with inert React/loader shims. JSX is represented as
// plain data, so route paths and redirect elements can be inspected without a
// browser or the application runtime.
const element = (type, props) => ({ type, props });
const routeContext = vm.createContext({
  n: { jsx: element, jsxs: element, Fragment: "Fragment" },
  p: { useEffect(fn) { fn(); }, useState: (value) => [typeof value === "function" ? value() : value, () => {}] },
  Or: () => () => {},
  u4: () => () => {},
});
const routeRefs = new Set([
  ...source["616-Mbe.js"].matchAll(/n\.jsx\(([A-Za-z_$][\w$]*),/g),
  ...source["616-Mbe.js"].matchAll(/n\.jsxs\(([A-Za-z_$][\w$]*),/g),
].map((match) => match[1]));
for (const name of routeRefs) if (!(name in routeContext)) routeContext[name] = name;
routeContext.Lt = "Route";
routeContext.Ma = "Navigate";
vm.runInContext(source["616-Mbe.js"], routeContext, { timeout: 1000 });
const routeTree = vm.runInContext("Mbe()", routeContext, { timeout: 1000 });
const nodes = [];
const walk = (value, seen = new Set()) => {
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (value.type) nodes.push(value);
  if (Array.isArray(value)) return value.forEach((item) => walk(item, seen));
  for (const nested of Object.values(value)) walk(nested, seen);
};
walk(routeTree);
const routePaths = nodes.map((node) => node.props?.path).filter(Boolean);
for (const route of [
  "/admin-login",
  "/usage",
  "/admin/accounts",
  "/admin/archived-accounts",
  "/admin/proxies",
  "/admin/vendors",
  "/admin/vendor-usage",
  "/admin/claude-openai-model-mappings",
]) assert.ok(routePaths.includes(route), `router must expose ${route}`);
const loginRedirect = nodes.find((node) => node.props?.path === "/login");
assert.equal(loginRedirect?.props.element.type, "Navigate");
assert.equal(loginRedirect?.props.element.props.to, "/auth?mode=password-login");
console.log("PASS: current router tree exposes target admin routes and login redirect");

// Onboarding, account cards, policy controls and refresh confirmation are all
// present in the mirrored source with the target's visible labels and API
// paths. These checks guard against dropping a source part during source edits.
assert.match(source["276-fee.js"], /value: "oauth_native"/);
assert.match(source["276-fee.js"], /value: "oauth_docker"/);
assert.match(source["276-fee.js"], /label: "Anthropic"/);
assert.match(source["276-fee.js"], /生成授权链接/);
assert.match(source["276-fee.js"], /\/admin\/oauth-accounts\/auth-url/);
assert.match(source["276-fee.js"], /\/admin\/oauth-accounts\/exchange/);
assert.match(source["285-Tee.js"], /function Tee\(/);
for (const label of ["5h", "7d", "Fable 5", "Sonnet", "Opus 已用额度", "Fable 已用额度"]) {
  assert.ok(source["285-Tee.js"].includes(label), `account card must retain ${label}`);
}
assert.match(source["169-hx.js"], /账号类型/);
assert.match(source["169-hx.js"], /最大会话/);
assert.match(source["169-hx.js"], /每日花费上限/);
assert.match(source["175-Pf.js"], /入站校验/);
assert.match(source["175-Pf.js"], /出站清洗/);
assert.match(source["249-DZ.js"], /刷新 OAuth Token/);
console.log("PASS: onboarding, account card, policy and refresh controls retained");
