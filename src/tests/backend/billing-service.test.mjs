#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBackend } from "../../backend/index.mjs";
import { signEpayParameters } from "../../backend/billing-service.mjs";

const root = await mkdtemp(path.join(tmpdir(), "claude-billing-test-"));
let now = Date.parse("2026-10-23T12:00:00.000Z");
const commonEnv = {
  NODE_ENV: "test",
  OFFLINE_ADMIN_IDENTIFIER: "admin@example.test",
  OFFLINE_ADMIN_PASSWORD: "admin-test-password",
  OFFLINE_ADMIN_ROLE: "admin",
};
const backend = await createBackend({
  dataFile: path.join(root, "billing.json"),
  env: commonEnv,
  clock: () => now,
});
const admin = (await backend.login({ identifier: " ADMIN@EXAMPLE.TEST ", password: commonEnv.OFFLINE_ADMIN_PASSWORD, kind: "admin" })).user;
const registered = await backend.register({ email: "buyer@example.test", username: "buyer", password: "buyer-test-password" });
const buyer = registered.user;
// Dates copied from the captured target response; keep this test independent
// of audit artifacts so the project can be moved or distributed on its own.
const targetDays = [
  "2026-09-24", "2026-09-25", "2026-09-26", "2026-09-27", "2026-09-28", "2026-09-29", "2026-09-30",
  "2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04", "2026-10-05", "2026-10-06", "2026-10-07",
  "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11", "2026-10-12", "2026-10-13", "2026-10-14",
  "2026-10-15", "2026-10-16", "2026-10-17", "2026-10-18", "2026-10-19", "2026-10-20", "2026-10-21",
  "2026-10-22", "2026-10-23",
];

assert.deepEqual(await backend.billing(buyer), {
  activeSubscription: null,
  activeSubscriptions: [],
  wallet: { pool: null, quota: null, consumption_order: "pool_first" },
  dailyUsage: targetDays.map((day) => ({ day, spend_usd: 0, topup_cny: 0 })),
  subscriptionHistory: [],
  balance: { current_balance: 0, total_topup: 0, total_spend: 0, currency: "CNY" },
  payments: [],
});

const freeQuota = await backend.createPlan(admin, { name: "Free quota", type: "quota", price: 0, quota_amount: 10 });
const paidQuota = await backend.createPlan(admin, { name: "Paid quota", type: "quota", price: 12.5, quota_amount: 25 });
const freePool = await backend.createPlan(admin, { name: "Free pool", type: "pool", subtype: "monthly", price: 0, duration_days: 30 });
assert.equal((await backend.listPlans(null)).some((item) => item.id === freeQuota.id), true);
await backend.updatePlan(admin, freeQuota.id, { enabled: false });
assert.equal((await backend.listPlans(null)).some((item) => item.id === freeQuota.id), false);
await backend.updatePlan(admin, freeQuota.id, { enabled: true });
assert.equal(await backend.createPlan(buyer, { name: "Nope" }).catch((error) => error.code), "forbidden");
assert.equal(await backend.createPlan(admin, { name: "Bad price", price: "NaN" }).catch((error) => error.code), "invalid_plan_price");
assert.equal(await backend.createPlan(admin, { name: "Bad precision", price: "1.001" }).catch((error) => error.code), "invalid_plan_price");

const quotaPreview = await backend.previewSubscription(buyer, { plan_id: freeQuota.id });
assert.equal(quotaPreview.kind, "new_quota");
assert.equal(quotaPreview.add_usd, 10);
assert.deepEqual(quotaPreview.plan, {
  id: freeQuota.id, name: "Free quota", type: "quota", subtype: null,
  price: 0, currency: "CNY", quota_amount: 10, duration_days: null,
});
assert.equal(quotaPreview.summary, "开通新额度：Free quota");
assert.deepEqual(quotaPreview.details, [{ label: "充值金额", value: "¥0.00" }, { label: "入账额度", value: "$10.00" }]);
const firstFree = await backend.subscribe(buyer, { plan_id: freeQuota.id, pay_type: "alipay" });
assert.equal(firstFree.free, true);
assert.equal(firstFree.order.payment_status, "paid");
assert.equal(firstFree.subscription.balance, 10);
assert.deepEqual((await backend.activateOrder(buyer, { out_trade_no: firstFree.order.out_trade_no })).order, firstFree.order);
const secondFree = await backend.subscribe(buyer, { plan_id: freeQuota.id, pay_type: "alipay" });
assert.equal(secondFree.subscription.id, firstFree.subscription.id);
assert.equal(secondFree.subscription.balance, 20);
assert.equal((await backend.listSubscriptions(buyer)).subscriptions.filter((item) => item.status === "active").length, 1);
assert.equal((await backend.listSubscriptions(buyer)).subscriptions.some((item) => item.status === "merged"), true);

const poolPurchase = await backend.subscribe(buyer, { plan_id: freePool.id, pay_type: "alipay" });
assert.equal(poolPurchase.subscription.plan_type, "pool");
assert.equal((await backend.billing(buyer)).activeSubscriptions.length, 2);
const previewUser = (await backend.register({ email: "preview@example.test", username: "preview", password: "buyer-test-password" })).user;
const grantPreview = await backend.previewGrantSubscription(admin, previewUser.id, { plan_id: paidQuota.id, balance: 1_000_000_000 });
assert.deepEqual(grantPreview.plan, {
  id: paidQuota.id, name: "Paid quota", type: "quota", subtype: null,
  price: 12.5, currency: "CNY", quota_amount: 25, duration_days: null,
});
assert.equal(grantPreview.summary, "开通新额度：Paid quota");
assert.deepEqual(grantPreview.details, [
  { label: "充值金额", value: "¥0.00" },
  { label: "入账额度", value: "$1000000000.00" },
]);
assert.equal(await backend.grantSubscription(buyer, buyer.id, { plan_id: paidQuota.id }).catch((error) => error.code), "forbidden");
assert.equal((await backend.grantSubscription(admin, previewUser.id, { plan_id: paidQuota.id, balance: 1_000_000_000 })).balance, 1_000_000_000);

const usedPlan = await backend.createPlan(admin, { name: "Referenced", type: "pool", price: 0, duration_days: 30 });
const referenceUser = (await backend.register({ email: "reference@example.test", username: "reference", password: "buyer-test-password" })).user;
await backend.grantSubscription(admin, referenceUser.id, { plan_id: usedPlan.id });
assert.equal(await backend.deletePlan(admin, usedPlan.id).catch((error) => error.code), "plan_in_use");
assert.equal(await backend.previewGrantSubscription(admin, buyer.id, { plan_id: freeQuota.id, expires_at: "2026-02-31T00:00:00Z" }).catch((error) => error.code), "invalid_expiry");

const noPaymentBackend = await createBackend({ dataFile: path.join(root, "no-payment.json"), env: commonEnv, clock: () => now });
const noPaymentAdmin = (await noPaymentBackend.login({ identifier: "admin@example.test", password: commonEnv.OFFLINE_ADMIN_PASSWORD, kind: "admin" })).user;
const noPaymentUser = (await noPaymentBackend.register({ email: "np@example.test", username: "np", password: "buyer-test-password" })).user;
const noPaymentPlan = await noPaymentBackend.createPlan(noPaymentAdmin, { name: "Requires payment", type: "quota", price: 1, quota_amount: 3 });
assert.equal(await noPaymentBackend.subscribe(noPaymentUser, { plan_id: noPaymentPlan.id, pay_type: "alipay" }).catch((error) => error.code), "payment_not_configured");
assert.equal((await noPaymentBackend.store.collection("orders")).length, 0);

const paymentEnv = {
  ...commonEnv,
  EPAY_URL: "https://pay.example.test/submit",
  EPAY_PID: "merchant-1",
  EPAY_KEY: "test-signing-key",
  PUBLIC_BASE_URL: "https://console.example.test",
};
const paymentBackend = await createBackend({ dataFile: path.join(root, "payment.json"), env: paymentEnv, clock: () => now });
const paymentAdmin = (await paymentBackend.login({ identifier: "admin@example.test", password: commonEnv.OFFLINE_ADMIN_PASSWORD, kind: "admin" })).user;
const paymentUser = (await paymentBackend.register({ email: "pay@example.test", username: "pay", password: "buyer-test-password" })).user;
const paymentPlan = await paymentBackend.createPlan(paymentAdmin, { name: "Online quota", type: "quota", price: 7.25, quota_amount: 5 });
const pending = await paymentBackend.subscribe(paymentUser, { plan_id: paymentPlan.id, pay_type: "wxpay" });
assert.equal(pending.order.payment_status, "pending");
assert.equal(new URL(pending.pay_url).searchParams.get("sign_type"), "MD5");
assert.equal(pending.pay_url.includes(paymentEnv.EPAY_KEY), false);
assert.equal(await paymentBackend.getOrder((await paymentBackend.login({ identifier: "admin@example.test", password: commonEnv.OFFLINE_ADMIN_PASSWORD, kind: "admin" })).user, pending.order.out_trade_no).then((order) => order.user_id), paymentUser.id);
const callback = {
  pid: paymentEnv.EPAY_PID,
  type: "wxpay",
  out_trade_no: pending.order.out_trade_no,
  trade_no: "gateway-trade-1",
  trade_status: "TRADE_SUCCESS",
  money: "7.25",
};
callback.sign = signEpayParameters(callback, paymentEnv.EPAY_KEY);
callback.sign_type = "MD5";
assert.equal(await paymentBackend.activateOrder(paymentUser, { ...callback, money: "0.01" }).catch((error) => error.code), "invalid_payment_amount");
assert.equal(await paymentBackend.activateOrder(paymentUser, { ...callback, pid: "wrong" }).catch((error) => error.code), "invalid_payment_callback");
assert.equal(await paymentBackend.activateOrder(paymentUser, { ...callback, sign: "0".repeat(32) }).catch((error) => error.code), "invalid_payment_signature");
assert.equal((await paymentBackend.listSubscriptions(paymentUser)).subscriptions.length, 0);
const [settledA, settledB] = await Promise.all([
  paymentBackend.activateOrder(paymentUser, callback),
  paymentBackend.activateOrder(paymentUser, callback),
]);
assert.equal(settledA.order.payment_status, "paid");
assert.equal(settledB.order.payment_status, "paid");
assert.equal((await paymentBackend.listSubscriptions(paymentUser)).subscriptions.filter((item) => item.status === "active").length, 1);
assert.equal((await paymentBackend.billing(paymentUser)).payments.length, 1);
assert.equal((await paymentBackend.billing(paymentUser)).balance.total_topup, 7.25);

// The price, settlement and merging transitions above are a local contract
// implementation. Only the captured frontend DTO and observed routes are
// direct target evidence; private target billing behavior remains unverified.
now += 1_000;
console.log("billing service: PASS (DTOs, validation, permissions, free flow, signed callback, idempotency)");
