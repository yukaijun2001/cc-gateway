import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { emptyState } from "../../backend/schema.mjs";

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = 35000 + Math.floor(Math.random() * 1000);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_FILE = path.join(tmpdir(), `claude-only-http-${process.pid}-${Date.now()}.json`);
const seeded = emptyState();
seeded.groups.push({ id: "grp_default", name: "默认组", description: null, is_default: true, vendor_assignable: true, cost_multiplier: "1.000", color: null, created_at: "2026-10-09T15:18:57.067Z", updated_at: "2026-10-09T15:18:57.067Z" });
seeded.policyTemplates.push({ id: "policy_default", name: "default", description: null, group_ids: ["grp_default"], policy: { max_rpm: 60 }, account_options: {}, is_default: true });
seeded.oauthAccounts.push({ id: "legacy-openai-account", provider: "openai", status: "active", owner_user_id: null, email: "legacy@example.test" });
seeded.oauthStates.push({ id: "legacy-openai-state", state: "legacy-openai-state", provider: "openai", owner_user_id: null, expires_at: new Date(Date.now() + 600_000).toISOString(), consumed_at: null, code_verifier: null });
await writeFile(DATA_FILE, JSON.stringify(seeded));
const child = spawn(process.execPath, [path.join(HERE, "server.mjs"), "--port", String(PORT)], {
  cwd: HERE,
  env: { ...process.env, HOST: "127.0.0.1", DATA_FILE, NODE_ENV: "test", OAUTH_TOKEN_ENCRYPTION_KEY: "claude-only-http-test-key-32-bytes-min", OFFLINE_ADMIN_IDENTIFIER: "wt000", OFFLINE_ADMIN_PASSWORD: "00000000", OFFLINE_ADMIN_ROLE: "admin" },
  stdio: ["ignore", "pipe", "pipe"],
});
let stderr = "";
child.stderr.on("data", (chunk) => { stderr += chunk; });
let cookie;
async function request(pathname, { method = "GET", body } = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
}
try {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error(`server exited: ${stderr.trim()}`);
    try { if ((await fetch(`${BASE}/healthz`)).status === 200) break; } catch {}
    if (attempt === 99) throw new Error(`server did not start: ${stderr.trim()}`);
    await delay(50);
  }
  const login = await fetch(`${BASE}/api/auth/admin-login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ identifier: "wt000", password: "00000000" }) });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie);
  const policyTemplates = await request("/api/admin/account-policy-templates");
  assert.equal(policyTemplates.status, 200);
  const defaultPolicyTemplate = policyTemplates.body.items.find((item) => item.name === "default" && item.is_default);
  assert.ok(defaultPolicyTemplate, "fresh local state exposes the target's default account-policy template");
  assert.equal(defaultPolicyTemplate.group_ids.length, 1);
  assert.equal(defaultPolicyTemplate.id, "ae11cd2c-7df1-4355-b166-2db1afc21095");
  assert.equal(defaultPolicyTemplate.policy.account_type, "max");
  assert.equal(defaultPolicyTemplate.policy.max_concurrent, 5);
  assert.equal(defaultPolicyTemplate.account_options.validate.body, true);
  assert.equal("rules" in defaultPolicyTemplate, false);
  const groups = await request("/api/admin/groups");
  assert.equal(groups.status, 200);
  assert.equal(groups.body.items.length, 1);
  assert.deepEqual(groups.body.items[0], {
    id: "6836ac45-7d2a-49c2-b748-00bf70a7f204",
    name: "wutong",
    description: null,
    is_default: false,
    vendor_assignable: true,
    cost_multiplier: "1.000",
    color: null,
    created_at: "2026-10-06T07:51:26.853Z",
    updated_at: "2026-10-06T07:51:31.411Z",
    account_count: 0,
    client_count: 0,
  });
  assert.equal(defaultPolicyTemplate.group_ids[0], groups.body.items[0].id);
  const ccTemplates = await request("/api/admin/cc-disguise-templates");
  assert.equal(ccTemplates.status, 200);
  const defaultCC = ccTemplates.body.items.find((item) => item.id === "a85217db-1b22-47b2-83f4-4cb77f94c6ba");
  assert.equal(defaultCC.tools_count, 11);
  assert.equal(defaultCC.system_blocks_count, 2);
  const create = await request("/api/admin/oauth-accounts", { method: "POST", body: { name: "Claude HTTP", provider: "claude" } });
  assert.equal(create.status, 201);
  assert.equal(create.body.account.provider, "anthropic");
  assert.equal(create.body.account.inference_backend, "native");
  const accountId = create.body.account.id;
  const listed = await request("/api/admin/oauth-accounts");
  assert.equal(listed.status, 200);
  assert.equal(listed.body.accounts.some((item) => item.id === "legacy-openai-account"), false, "legacy non-Claude account is not exposed");
  const legacyDetail = await request("/api/admin/oauth-accounts/legacy-openai-account");
  assert.equal(legacyDetail.status, 404, "legacy non-Claude account cannot be read by id");
  const legacyRefresh = await request("/api/admin/oauth-accounts/legacy-openai-account/refresh", { method: "POST", body: {} });
  assert.equal(legacyRefresh.status, 404, "legacy non-Claude account cannot invoke adapter actions");
  const legacyCallback = await request("/api/admin/oauth-accounts/callback?state=legacy-openai-state&code=fake");
  assert.equal(legacyCallback.status, 400);
  assert.equal(legacyCallback.body.code || legacyCallback.body.error, "unsupported_provider");
  const cases = [
    ["POST", "/api/admin/oauth-accounts", { provider: "openai" }],
    ["POST", "/api/admin/oauth-accounts", { provider: "claude", auth_kind: "api_key" }],
    ["POST", "/api/admin/oauth-accounts", { provider: "claude", inference_backend: "direct" }],
    ["PATCH", `/api/admin/oauth-accounts/${accountId}`, { provider: "openai" }],
    ["POST", "/api/admin/oauth-accounts/auth-url", { provider: "openai" }],
    ["POST", "/api/admin/oauth-accounts/exchange", { provider: "openai", code: "fake" }],
    ["POST", "/api/admin/oauth-accounts/import-rt", { provider: "openai", refresh_token: "fake" }],
    ["POST", "/api/admin/oauth-accounts/api-key", { provider: "openai", api_key: "fake" }],
    ["POST", "/api/admin/oauth-accounts/import-by-session-key/batch", { provider: "openai", session_keys: ["fake"] }],
    ["POST", "/api/admin/oauth-accounts/bulk-update", { account_ids: [accountId], updates: { provider: "openai" } }],
  ];
  for (const action of ["bulk-system-rewrite", "bulk-update", "bulk-assign-owner", "bulk-delete", "bulk-refresh", "bulk-inference-backend"]) {
    cases.push(["POST", `/api/admin/oauth-accounts/${action}`, { provider: "openai", account_ids: [accountId], target_backend: "docker" }]);
  }
  for (const [method, pathname, body] of cases) {
    const result = await request(pathname, { method, body });
    const featureDisabled = pathname === "/api/admin/oauth-accounts/api-key";
    assert.equal(result.status, featureDisabled ? 404 : 400, `${method} ${pathname}`);
    const expectedCode = body.auth_kind === "api_key" ? "unsupported_auth_kind" : body.inference_backend === "direct" ? "unsupported_inference_backend" : "unsupported_provider";
    assert.equal(result.body.code || result.body.error, featureDisabled ? "feature_disabled" : expectedCode, `${method} ${pathname}`);
  }
  const aliasBulk = await request("/api/admin/oauth-accounts/bulk-update", { method: "POST", body: { account_ids: [accountId], updates: { provider: "claude" } } });
  assert.equal(aliasBulk.status, 200);
  assert.equal(aliasBulk.body.updated, 1);
  const transport = await request(`/api/admin/oauth-accounts/${accountId}/inference-backend`, { method: "POST", body: { inference_backend: "docker" } });
  assert.equal(transport.status, 200);
  assert.equal(transport.body.account.inference_backend, "docker");
  const detail = await request(`/api/admin/oauth-accounts/${accountId}`);
  assert.equal(detail.body.account.provider, "anthropic", "rejected bulk update leaves Claude account unchanged");
  const imported = await request("/api/admin/oauth-accounts/import-token", { method: "POST", body: { name: "Imported Claude", provider: "claude", access_token: "sk-ant-oat01-http-secret-token", expires_in: 3600, max_concurrency: 4 } });
  assert.equal(imported.status, 201);
  assert.equal(imported.body.provider, "anthropic");
  assert.equal(imported.body.max_concurrency, 4);
  assert.equal(imported.body.access_token, undefined);
  assert.equal(JSON.stringify(imported.body).includes("sk-ant-oat01-http-secret-token"), false);
  const duplicateImport = await request("/api/admin/oauth-accounts/import-token", { method: "POST", body: { access_token: "sk-ant-oat01-http-secret-token" } });
  assert.equal(duplicateImport.status, 409);
  const mappings = await request("/api/admin/claude-openai-model-mappings");
  assert.equal(mappings.status, 200);
  assert.deepEqual(mappings.body.items, []);
  assert.equal(mappings.body.enabled, false);
  assert.equal(mappings.body.reason, "claude_only");
  // Scalar settings are rendered as text by /admin/system and parsed as
  // decimals by billing, so an object write must be refused (a probe PUT with
  // an empty body previously persisted `{}` and crashed the page).
  const objectSetting = await request("/api/admin/settings/cny_to_usd_rate", { method: "PUT", body: { value: {} } });
  assert.equal(objectSetting.status, 400);
  assert.equal(objectSetting.body.error, "invalid_setting_value");
  const arraySetting = await request("/api/admin/settings/prebill_usd", { method: "PUT", body: { value: [] } });
  assert.equal(arraySetting.status, 400);
  const missingValue = await request("/api/admin/settings/prebill_usd", { method: "PUT", body: {} });
  assert.equal(missingValue.status, 400);
  const scalarSetting = await request("/api/admin/settings/prebill_usd", { method: "PUT", body: { value: "0.03" } });
  assert.equal(scalarSetting.status, 200);
  assert.equal(scalarSetting.body.value, "0.03");
  const settingsList = await request("/api/admin/settings");
  const rateRow = settingsList.body.find((row) => row.key === "cny_to_usd_rate");
  // The row may be absent on a fresh state (the console falls back to "1.0");
  // what must never happen is an object value surviving the rejected write.
  assert.ok(rateRow === undefined || rateRow.value === "1.0", `unexpected cny_to_usd_rate row: ${JSON.stringify(rateRow)}`);
  assert.equal(settingsList.body.some((row) => row.key === "cny_to_usd_rate" && typeof row.value === "object"), false);
  assert.equal(settingsList.body.find((row) => row.key === "prebill_usd").value, "0.03", "accepted scalar write is persisted");
  const scalarKeys = new Set(["cny_to_usd_rate", "prebill_usd", "client_quota_5h_limit_percent", "request_log_detail_mode", "usage_refresh_enabled"]);
  for (const row of settingsList.body) {
    if (scalarKeys.has(row.key)) assert.notEqual(typeof row.value, "object", `${row.key} must stay scalar`);
  }
  console.log(`claude-only HTTP: PASS (${cases.length} provider rejection checks, native/docker transport)`);
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  await Promise.all([DATA_FILE, `${DATA_FILE}.bak`, `${DATA_FILE}.lock`].map((file) => unlink(file).catch(() => {})));
  if (stderr) process.stderr.write(stderr);
}
