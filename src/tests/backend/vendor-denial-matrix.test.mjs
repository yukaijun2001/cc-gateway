import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The two denial strings a vendor administrator can receive were captured from
// the target on 2026-10-25.  They are not interchangeable:
//   * platform-only consoles  -> "Admin access required"
//   * everything else supplier -> "Not available for vendor accounts"
// Route classification lives in server.mjs, so this test drives the exported
// behaviour through a source assertion plus the proxy module's own split.

const HERE = path.dirname(fileURLToPath(import.meta.url));
const source = await readFile(path.join(HERE, "../../server.mjs"), "utf8");

assert.match(source, /function adminRouteAllowed\(user, pathname, method\)/, "adminRouteAllowed must exist");
assert.match(source, /if \(PLATFORM_ADMIN_ONLY\.some\(\(re\) => re\.test\(pathname\)\)\) return "Admin access required";/);
assert.match(source, /return vendorCatalogRead\(pathname, method\) \|\| "Not available for vendor accounts";/);
assert.match(source, /const allowed = adminRouteAllowed\(u, p, req\.method\);\s*\n\s*if \(allowed !== true\) return json\(res, 403, \{ error: allowed \}\);/);

// Platform-only prefixes must stay in the generic bucket.
const platformOnly = [
  "/admin/settings",
  "/admin/system/info",
  "/admin/users",
  "/admin/plans",
  "/admin/campaigns",
  "/admin/alerts/rules",
  "/admin/invoices/model-pricing",
  "/admin/license/status",
  "/admin/log-export/kafka",
  "/admin/network-quality",
  "/admin/sk-onboarding/tasks",
  "/admin/clients",
  "/admin/docker-console/x/sessions",
  "/admin/tls-profiles",
  "/admin/claude-openai-model-mappings",
  "/admin/proxy-error-events/settings",
];
const block = source.slice(source.indexOf("const PLATFORM_ADMIN_ONLY"), source.indexOf("function adminRouteAllowed"));
for (const prefix of platformOnly) {
  const segment = prefix.split("/")[2];
  assert.ok(
    block.includes(segment) || block.includes(prefix),
    `${prefix} must be platform-only (segment "${segment}" missing from PLATFORM_ADMIN_ONLY)`,
  );
}

// Supplier-reachable consoles must NOT be platform-only.
for (const shared of ["oauth-accounts", "archived-accounts", "outbound-proxies", "vendor-usage", "vendors", "groups", "cc-disguise-templates", "account-policy-templates"]) {
  assert.ok(!new RegExp(`\\|${shared}\\b`).test(block), `${shared} must stay reachable for vendors`);
}

// Proxy module: vendors may read the collection and test-runs, nothing else.
const proxySource = await readFile(path.join(HERE, "../../backend/outbound-proxies.mjs"), "utf8");
assert.match(proxySource, /const vendorDenied=\(\)=>json\(res,403,\{error:'Not available for vendor accounts'\}\);/);
assert.match(proxySource, /if\(isVendor&&!tail\.length&&\['POST','PUT','PATCH','DELETE'\]\.includes\(req\.method\)\)return vendorDenied\(\);/);
assert.match(proxySource, /if\(isVendor&&tail\.length&&req\.method==='GET'&&tail\[0\]!=='test-runs'\)return vendorDenied\(\);/);
assert.match(proxySource, /const proxyNotFound=\(\)=>json\(res,404,\{error:'Proxy not found'\}\);/);

console.log("vendor denials: PASS (platform-only vs supplier messages, proxy GET/POST matrix)");
