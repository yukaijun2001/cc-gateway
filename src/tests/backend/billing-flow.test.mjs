import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend, createBackendRouter } from "../../backend/index.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "claude-billing-flow-"));
try {
  const dataFile = path.join(dir, "state.json");
  const env = { NODE_ENV: "test", OFFLINE_ADMIN_IDENTIFIER: "scope-admin", OFFLINE_ADMIN_PASSWORD: "scope-admin-password", OFFLINE_ADMIN_ROLE: "admin" };
  const service = await createBackend({ dataFile, env });
  const admin = (await service.login({ identifier: env.OFFLINE_ADMIN_IDENTIFIER, password: env.OFFLINE_ADMIN_PASSWORD, kind: "admin" })).user;
  const regular = (await service.register({ email: "scope-user@example.test", username: "scope-user", password: "scope-user-password" })).user;
  const second = (await service.register({ email: "scope-other@example.test", username: "scope-other", password: "scope-other-password" })).user;
  const vendor = await service.createVendor(admin, { username: "scope-vendor", email: "scope-vendor@example.test", password: "scope-vendor-password" });
  const observer = { id: "scope-observer", role: "user", permissions: ["account_pool_view"] };
  const route = createBackendRouter(service);

  const freePlan = await service.createPlan(admin, { name: "Scope free quota", type: "quota", price: 0, currency: "CNY", quota_amount: 5, duration_days: null, max_concurrent: 1, enabled: true });
  const paidPlan = await service.createPlan(admin, { name: "Scope paid quota", type: "quota", price: 9, currency: "CNY", quota_amount: 5, duration_days: null, max_concurrent: 1, enabled: true });
  const removablePlan = await service.createPlan(admin, { name: "Scope removable", type: "quota", price: 0, currency: "CNY", quota_amount: 1, duration_days: null, max_concurrent: 1, enabled: true });

  const plans = await route({ method: "GET", pathname: "/api/admin/plans", user: admin });
  assert.equal(plans.status, 200);
  assert.ok(plans.body.some((plan) => plan.id === freePlan.id));
  const publicPlans = await route({ method: "GET", pathname: "/api/plans", user: admin });
  const publicPlan = publicPlans.body.find((plan) => plan.id === freePlan.id);
  assert.equal(typeof publicPlan.price, "string");
  assert.equal(typeof publicPlan.quota_amount, "string");
  assert.equal(publicPlan.features, null);
  for (const field of ["enabled", "sort_order", "created_at", "updated_at"]) assert.equal(Object.hasOwn(publicPlan, field), false);
  assert.equal((await route({ method: "POST", pathname: "/api/admin/plans", user: regular, body: { name: "forbidden" } })).status, 403);
  assert.equal((await route({ method: "DELETE", pathname: `/api/admin/plans/${removablePlan.id}`, user: admin })).status, 200);

  const beforePaidSubscribe = (await service.store.collection("orders")).length;
  const paid = await route({ method: "POST", pathname: "/api/subscription/subscribe", user: regular, body: { plan_id: paidPlan.id, pay_type: "alipay" } });
  assert.equal(paid.status, 503);
  assert.equal(paid.body.error, "payment_not_configured");
  assert.equal((await service.store.collection("orders")).length, beforePaidSubscribe, "unconfigured payment must not persist an order");

  const free = await route({ method: "POST", pathname: "/api/subscription/subscribe", user: regular, body: { plan_id: freePlan.id, pay_type: "alipay" } });
  assert.equal(free.status, 201);
  assert.equal(free.body.free, true);
  assert.ok(free.body.order.out_trade_no);
  assert.ok(free.body.subscription?.id);
  const activated = await route({ method: "POST", pathname: "/api/subscription/activate", user: regular, body: { out_trade_no: free.body.order.out_trade_no } });
  assert.equal(activated.status, 200);
  assert.equal(activated.body.ok, true);
  const activatedAgain = await route({ method: "POST", pathname: "/api/subscription/activate", user: regular, body: { out_trade_no: free.body.order.out_trade_no } });
  assert.equal(activatedAgain.status, 200);
  assert.equal((await service.store.collection("subscriptions")).filter((item) => item.user_id === regular.id && item.plan_id === freePlan.id && item.status === "active").length, 1);

  const ownSubscriptions = await route({ method: "GET", pathname: "/api/subscription", user: regular });
  assert.ok(Array.isArray(ownSubscriptions.body));
  assert.ok(ownSubscriptions.body.some((item) => item.user_id === regular.id));
  const otherSubscriptions = await route({ method: "GET", pathname: "/api/subscription", user: second });
  assert.deepEqual(otherSubscriptions.body, []);
  const adminSubscriptions = await route({ method: "GET", pathname: "/api/admin/plans/subscriptions", user: admin });
  assert.ok(Array.isArray(adminSubscriptions.body));
  assert.ok(adminSubscriptions.body.some((item) => item.user_id === regular.id));
  const userSubscriptions = await route({ method: "GET", pathname: `/api/admin/users/${regular.id}/subscriptions`, user: admin });
  assert.ok(Array.isArray(userSubscriptions.body.subscriptions));
  assert.equal(userSubscriptions.body.total, userSubscriptions.body.subscriptions.length);
  assert.equal((await route({ method: "DELETE", pathname: `/api/admin/plans/${freePlan.id}`, user: admin })).status, 409);

  assert.equal((await route({ method: "GET", pathname: "/api/admin/oauth-accounts", user: observer })).status, 200);
  assert.equal((await route({ method: "GET", pathname: "/api/admin/groups", user: observer })).status, 200);
  assert.equal((await route({ method: "POST", pathname: "/api/admin/oauth-accounts", user: observer, body: {} })).status, 403);
  assert.equal((await route({ method: "GET", pathname: "/api/admin/oauth-accounts", user: vendor })).status, 200);

  const persisted = JSON.parse(await readFile(dataFile, "utf8"));
  assert.equal(persisted.orders.filter((item) => item.out_trade_no === free.body.order.out_trade_no).length, 1);
  assert.ok(persisted.subscriptions.some((item) => item.user_id === regular.id && item.plan_id === freePlan.id));
  console.log("billing flow: PASS (billing routes enabled; free and paid-order transitions, admin ACL and viewer ACL verified)");
} finally {
  await rm(dir, { recursive: true, force: true });
}
