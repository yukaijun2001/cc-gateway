import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const HOST = "127.0.0.1";
const PORT = 34000 + Math.floor(Math.random() * 1000);
const BASE = `http://${HOST}:${PORT}`;
const DATA_FILE = path.join(tmpdir(), `claude-gateway-strict-routing-${process.pid}-${Date.now()}.json`);
const child = spawn(process.execPath, [path.join(APP_ROOT, "server.mjs"), "--port", String(PORT)], {
  cwd: APP_ROOT,
  env: {
    ...process.env,
    HOST,
    DATA_FILE,
    NODE_ENV: "test",
    OFFLINE_ADMIN_IDENTIFIER: "wt000",
    OFFLINE_ADMIN_PASSWORD: "00000000",
    OFFLINE_ADMIN_ROLE: "admin",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let stderr = "";
child.stderr.on("data", (chunk) => { stderr += chunk; });

async function waitUntilReady() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) break;
    try {
      if ((await fetch(`${BASE}/healthz`)).status === 200) return;
    } catch { /* server is still binding */ }
    await delay(50);
  }
  throw new Error(`strict-routing server did not start: ${stderr.trim()}`);
}

async function request(pathname, { method = "GET", cookie, body } = {}) {
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

try {
  await waitUntilReady();
  const login = await fetch(`${BASE}/api/auth/admin-login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: "wt000", password: "00000000" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie, "admin login must issue a session cookie");

  const groupsResponse = await request("/api/admin/groups", { method: "GET", cookie });
  assert.equal(groupsResponse.status, 200);
  const existingGroupId = groupsResponse.body?.items?.[0]?.id;
  assert.ok(existingGroupId, "strict routing fixture must have a group");

  const cases = [
    ["GET", "/api/admin/definitely-unknown", undefined, 404, "not_found"],
    ["POST", "/api/admin/definitely-unknown", {}, 404, "not_found"],
    ["POST", `/api/admin/groups/${encodeURIComponent(existingGroupId)}/definitely-unknown-action`, {}, 404, "unknown_action"],
    ["POST", "/api/admin/groups/grp_missing/definitely-unknown-action", {}, 404, "not_found"],
    ["DELETE", "/api/admin/groups", undefined, 405, "method_not_allowed"],
    ["POST", `/api/admin/groups/${encodeURIComponent(existingGroupId)}`, {}, 405, "method_not_allowed"],
    ["GET", "/api/definitely-unknown", undefined, 404, "not_found"],
    ["POST", "/api/payment/webhook", {}, 404, "not_found"],
    ["POST", "/api/subscription/subscribe", { plan_id: "dummy", pay_type: "unsupported" }, 400, "invalid_payment_type"],
    ["POST", "/api/subscription/activate", { order_id: "dummy" }, 400, "order_required"],
    ["POST", "/api/admin/plans", { name: "" }, 400, "invalid_plan_name"],
    ["POST", "/api/admin/plans/subscriptions/grant", {}, 400, "plan_required"],
    ["POST", "/api/admin/users/user-id/balance/adjust", { amount: 100 }, 404, "user_not_found"],
    ["PUT", "/api/admin/settings/auth_enabled_methods", { value: "[]" }, 400, "invalid_auth_methods"],
  ];

  for (const [method, pathname, body, expectedStatus, expectedError] of cases) {
    const response = await request(pathname, { method, cookie, body });
    assert.equal(response.status, expectedStatus, `${method} ${pathname}`);
    assert.equal(response.body?.error, expectedError, `${method} ${pathname}`);
    assert.notEqual(response.body?.ok, true, `${method} ${pathname} must not report success`);
  }

  const billing = await request("/api/me/billing", { cookie });
  assert.equal(billing.status, 200);
  assert.deepEqual(billing.body.wallet, { pool: null, quota: null, consumption_order: "pool_first" });
  assert.ok(Array.isArray(billing.body.activeSubscriptions));
  const paymentSetting = await request("/api/admin/settings/epay_pid", { method: "PUT", cookie, body: { value: "local-test-merchant" } });
  assert.equal(paymentSetting.status, 200);
  assert.equal(paymentSetting.body.value, "local-test-merchant");

  console.log(`strict routing: PASS (${cases.length} negative-route checks)`);
} finally {
  child.kill("SIGTERM");
  if (child.exitCode === null) await once(child, "exit");
  await unlink(DATA_FILE).catch(() => {});
  if (stderr) process.stderr.write(stderr);
}
