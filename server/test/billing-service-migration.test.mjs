import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as migrated from '../dist/services/billing-service.js';
import { COLLECTIONS } from '../dist/domain/schema.js';
const frozen = JSON.parse(await readFile(new URL('./fixtures/billing-service-before-typescript.json', import.meta.url), 'utf8'));
const originalLocation = new URL('../compat/backend/billing-service.mjs', import.meta.url);
const original = await import(`data:text/javascript;base64,${Buffer.from(frozen.replace(/from (["'])(\.\.?\/[^"']+)\1/g,
  (_text, _quote, specifier) => `from ${JSON.stringify(new URL(specifier, originalLocation).href)}`)).toString('base64')}`);
const now = Date.parse('2026-10-29T12:00:00.000Z'), day = 86400_000;
const actors = [
  { id: 'root', role: 'admin' }, { id: 'agent', role: 'vendor', vendor_role: 'agent' },
  { id: 'manager', role: 'vendor', vendor_role: 'admin' }, { id: 'vendor', role: 'vendor', vendor_role: 'standard' },
  { id: 'viewer', role: 'account_viewer' }, { id: 'user', role: 'user' },
];
const admin = actors[0], user = actors[5];
const paymentEnv = { EPAY_URL: 'https://payments.example.test/submit.php', EPAY_PID: 'test-merchant', EPAY_KEY: 'migration-signing-key', PUBLIC_BASE_URL: 'https://console.example.test' };
function repository(extra = {}, beforeTransact = null) {
  const state = { schema_version: 1, updated_at: '2026-10-29', ...Object.fromEntries(COLLECTIONS.map(name => [name, []])),
    users: actors.map(row => ({ ...row, username: row.id, email: `${row.id}@example.test`, status: 'active' })),
    plans: [
      { id: 'quota', name: 'Quota', type: 'quota', price: 10, currency: 'CNY', quota_amount: 20, enabled: true, sort_order: 0, recommended: true },
      { id: 'pool', name: 'Pool', type: 'pool', subtype: 'monthly', price: 50, currency: 'CNY', duration_days: 30, enabled: true, limit_5h_usd: 10, limit_1d_usd: 20, limit_7d_usd: 50, limit_30d_usd: 100 },
      { id: 'pool-high', name: 'Pool high', type: 'pool', subtype: 'daily', price: 100, currency: 'CNY', duration_days: 7, enabled: true },
      { id: 'pool-low', name: 'Pool low', type: 'pool', subtype: 'per_use', price: 10, currency: 'USD', duration_days: null, enabled: true },
      { id: 'free', name: 'Free', type: 'quota', price: 0, currency: 'CNY', quota_amount: 2, enabled: true },
      { id: 'disabled', name: 'Disabled', type: 'quota', price: 5, enabled: false },
      { id: 'deleted', name: 'Deleted', type: 'quota', enabled: true, deleted_at: '2020-01-01' },
    ],
    settings: [{ key: 'cny_to_usd_rate', value: '0.2' }], ...structuredClone(extra) };
  return { state,
    async read() { return structuredClone(this.state); }, async collection(name) { return structuredClone(this.state[name] || []); },
    async find(name, predicate = () => true) { return structuredClone(this.state[name].filter(predicate)); },
    async transact(fn) { if (beforeTransact) beforeTransact(this.state); const copy = structuredClone(this.state); const result = await fn(copy); this.state = copy; return structuredClone(result); },
  };
}
function stable(value, mapping = new Map()) {
  if (typeof value === 'string') {
    value = value.replace(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/g, uuid => {
      if (!mapping.has(uuid)) mapping.set(uuid, `<uuid-${mapping.size}>`);
      return mapping.get(uuid);
    });
    return value.replace(/([?&]sign=)[0-9a-f]{32}/g, '$1<signature>');
  }
  if (Array.isArray(value)) return value.map(item => stable(item, mapping));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stable(item, mapping)]));
  return value;
}
async function outcome(fn) {
  try { return { value: await fn() }; }
  catch (error) { return { error: { name: error.name, status: error.status, code: error.code, message: error.message, details: error.details } }; }
}
async function compare(operation, { extra = {}, env = {}, beforeTransact = null, fail } = {}) {
  const results = [];
  for (const implementation of [original, migrated]) {
    const store = repository(extra, beforeTransact), service = new implementation.BillingService(store, { env, clock: () => now, ...(fail ? { fail } : {}) });
    const result = await outcome(() => operation(service, store, implementation));
    results.push(stable({ result, state: store.state }));
  }
  assert.deepEqual(results[1], results[0]);
  return results[1].result;
}
function quotaSubscription(extra = {}) { return { id: 'sub-quota', user_id: 'user', plan_id: 'quota', plan_type: 'quota', status: 'active', balance: 7.75, created_at: '2026-10-27', ...extra }; }
function poolSubscription(extra = {}) { return { id: 'sub-pool', user_id: 'user', plan_id: 'pool', plan_type: 'pool', status: 'active', expires_at: '2026-11-10T00:00:00.000Z', amount: 50, created_at: '2026-10-28', ...extra }; }
function pendingOrder(extra = {}) { return { id: 'order', out_trade_no: 'trade', user_id: 'user', plan_id: 'quota', plan_name: 'Quota', plan_type: 'quota', plan_price: 10, plan_currency: 'CNY', amount: 10, currency: 'CNY', pay_type: 'alipay', status: 'pending', payment_status: 'pending', preview_kind: 'new_quota', add_usd: 20, new_expires_at: null, created_at: '2026-10-28', ...extra }; }
function signedCallback(implementation, extra = {}) {
  const parameters = { pid: paymentEnv.EPAY_PID, out_trade_no: 'trade', trade_no: 'upstream-trade', type: 'alipay', money: '10.00', trade_status: 'TRADE_SUCCESS', ...extra };
  return { ...parameters, sign: implementation.signEpayParameters(parameters, paymentEnv.EPAY_KEY), sign_type: 'MD5' };
}

test('billing migration retains public catalog, six-role authorization and resource ownership', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const actor of [null, {}, ...actors]) for (const operation of [
    s => s.listPlans(actor), s => s.listPlans(actor, { catalog: true }), s => s.createPlan(actor, { name: 'New quota', quota_amount: 3 }),
    s => s.updatePlan(actor, 'quota', { price: 15 }), s => s.deletePlan(actor, 'quota'), s => s.listSubscriptions(actor),
    s => s.listSubscriptions(actor, { user_id: 'user', status: 'active' }), s => s.previewSubscription(actor, { plan_id: 'quota' }),
    s => s.subscribe(actor, { plan_id: 'free', pay_type: 'alipay' }), s => s.activateOrder(actor, { out_trade_no: 'trade' }),
    s => s.getOrder(actor, 'trade'), s => s.listPendingOrders(actor), s => s.billing(actor),
    s => s.previewGrantSubscription(actor, 'user', { plan_id: 'quota' }), s => s.grantSubscription(actor, 'user', { plan_id: 'quota' }),
    s => s.updateSubscription(actor, 'sub-quota', { balance: 9 }), s => s.revokeSubscription(actor, 'sub-quota'),
    s => s.adjustQuotaBalance(actor, 'user', { amount: '1.25', note: 'Adjustment' }),
  ]) await compare(operation, { extra: { subscriptions: [quotaSubscription()], orders: [pendingOrder()] } });
});

test('billing migration preserves decimal grammar, precision, limits, features and validation order', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const values = [undefined, null, '', false, {}, [], 0, -1, 0.001, 1.005, '1.00', '01', '+1', '1e2', '0.000001', '0.0000001', ' 2.50 ', Infinity, 1e12, 1e12 + 1];
  for (const field of ['price', 'quota_amount', 'duration_days', 'max_concurrent', 'sort_order', 'limit_5h_usd']) for (const value of values) {
    const input = { name: 'Test', type: field === 'duration_days' || field === 'limit_5h_usd' ? 'pool' : 'quota', [field]: value };
    await compare(s => s.createPlan(admin, input));
    await compare(s => s.updatePlan(admin, 'quota', input));
  }
  for (const input of [{}, { name: ' ' }, { name: 'x'.repeat(129) }, { name: 'X', type: 'other' }, { name: 'X', type: 'POOL', subtype: 'other' }, { name: 'X', currency: 'EUR' }, ...[null, '', ' a,b,a ', ['a', 1, null, 'a'], {}, ['x'.repeat(129)], Array(101).fill('x')].map(features => ({ name: 'X', features }))]) await compare(s => s.createPlan(admin, input));
  for (const amount of values) await compare(s => s.adjustQuotaBalance(admin, 'user', { amount }), { extra: { subscriptions: [quotaSubscription()] } });
  const result = await compare(s => s.adjustQuotaBalance(admin, 'user', { amount: '-7.75' }), { extra: { subscriptions: [quotaSubscription()] } });
  assert.equal(result.value.balance, 0);
  await compare(s => s.adjustQuotaBalance(admin, 'user', { amount: '-7.750001' }), { extra: { subscriptions: [quotaSubscription()] } });
  await compare(s => s.createPlan(null, { name: '' }), { fail: (status, code, message, details) => { throw Object.assign(new Error(message), { name: 'InjectedFailure', status, code, details }); } });
});

test('billing migration preserves historical subscription transitions, recommendation and in-use checks', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const subscriptions of [[], [quotaSubscription()], [poolSubscription()], [quotaSubscription(), poolSubscription()], [quotaSubscription({ status: 'cancelled' }), quotaSubscription({ id: 'deleted-sub', deleted_at: 'then' })], [poolSubscription({ expires_at: '2020-01-01' })], [poolSubscription({ expires_at: 'invalid', plan_id: 'missing' })]]) {
    for (const plan_id of ['quota', 'pool', 'pool-high', 'pool-low', 'free', 'disabled', 'deleted', 'missing', '']) {
      const extra = { subscriptions };
      await compare(s => s.previewSubscription(user, { plan_id }), { extra });
      await compare(s => s.previewGrantSubscription(admin, 'user', { plan_id }), { extra });
      await compare(s => s.grantSubscription(admin, 'user', { plan_id }), { extra });
    }
  }
  for (const expires_at of [null, '', 'invalid', 42, '2026-02-30', '2028-02-29', '2026-10-29T11:59:59Z', '2027-01-01', '2027-01-01T01:02:03.123456789+08:00']) {
    await compare(s => s.grantSubscription(admin, 'user', { plan_id: 'pool', expires_at }));
    await compare(s => s.updateSubscription(admin, 'sub-pool', { expires_at }), { extra: { subscriptions: [poolSubscription()] } });
  }
  for (const balance of [null, '', false, '1.000000', '1.0000001', 0, -1]) await compare(s => s.grantSubscription(admin, 'user', { plan_id: 'quota', balance }));
  for (const status of ['active', 'cancelled', 'merged', null, {}]) await compare(s => s.updateSubscription(admin, 'sub-quota', { status }), { extra: { subscriptions: [quotaSubscription({ status: 'cancelled' }), quotaSubscription({ id: 'other-quota' }), poolSubscription()] } });
  await compare(async s => { const created = await s.createPlan(admin, { name: 'Recommended', recommended: true }); const updated = await s.updatePlan(admin, 'quota', { recommended: true }); return { created, updated }; });
  await compare(s => s.updatePlan(admin, 'quota', { type: 'pool' }), { extra: { subscriptions: [quotaSubscription()] } });
  await compare(s => s.deletePlan(admin, 'quota'), { extra: { subscriptions: [quotaSubscription()] } });
  await compare(s => s.deletePlan(admin, 'quota'), { extra: { subscriptions: [quotaSubscription({ status: 'cancelled' })] } });
  await compare(s => s.grantSubscription(admin, 'missing-user', { plan_id: 'quota' }));
});

test('billing migration preserves exchange-rate interpretation, configuration fallback and 30-day wallet aggregation', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const rate of ['', '0', '-1', '0.00000001', '0.2', '0.14285714', '7.123456789', '{}']) await compare(s => s.previewSubscription(user, { plan_id: 'pool-low' }), { env: { CNY_TO_USD_RATE: rate } });
  for (const env of [{}, paymentEnv, { EPAY_URL: '', EPAY_API_URL: 'https://ignored.example.test' }, { PAYMENT_GATEWAY_URL: 'https://pay.example.test', APP_BASE_URL: 'https://app.example.test', EPAY_PID: 'p', EPAY_KEY: 'k' }]) await compare(s => s.paymentConfiguration(), { env, extra: { settings: [{ key: 'epay_url', value: 'https://configured.example.test' }, { key: 'epay_pid', value: 'stored-p' }, { key: 'epay_key', value: 'stored-key' }, { key: 'public_base_url', value: 'https://stored.example.test' }] } });
  const usage = [-40, -29, -7, -1, 0, 1].map((offset, i) => ({ id: `usage-${i}`, user_id: 'user', created_at: new Date(now + offset * day).toISOString(), spend_usd: String((i + 1) * 0.123456) }));
  usage.push({ user_id: 'user', created_at: 'invalid', spend_usd: '2' }, { user_id: 'other', created_at: new Date(now).toISOString(), spend_usd: 999 });
  const orders = [-40, -29, -1, 0, 1].map((offset, i) => pendingOrder({ id: `order-${i}`, out_trade_no: `trade-${i}`, payment_status: 'paid', paid_at: new Date(now + offset * day).toISOString(), amount: String(i + 0.33) }));
  orders.push(pendingOrder({ id: 'pending' }), pendingOrder({ id: 'other', user_id: 'other', payment_status: 'paid', amount: 999 }));
  for (const expires_at of [null, '', 'invalid', '2020-01-01', '2030-01-01']) {
    await compare(s => s.billing(user), { extra: { usage, orders, subscriptions: [quotaSubscription(), poolSubscription({ expires_at }), quotaSubscription({ id: 'cancelled', status: 'cancelled', balance: 999 })] } });
  }
});

test('billing migration retains checkout URLs, free settlement, snapshot prices and pending-order behavior', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  for (const pay_type of ['alipay', 'wxpay', '', 'ALIPAY', 'other', null]) for (const plan_id of ['quota', 'free', 'pool', 'disabled', 'missing']) {
    await compare(async (s, _store, implementation) => {
      const result = await s.subscribe(user, { plan_id, pay_type });
      if (result.pay_url) {
        const url = new URL(result.pay_url), params = Object.fromEntries(url.searchParams);
        assert.equal(params.sign, implementation.signEpayParameters(params, paymentEnv.EPAY_KEY));
        assert.equal(params.out_trade_no, result.order.out_trade_no);
        assert.equal(params.money, Number(result.order.amount).toFixed(2));
      }
      return result;
    }, { env: paymentEnv });
  }
  for (const endpoint of ['', 'invalid', 'ftp://payments.example.test']) await compare(s => s.subscribe(user, { plan_id: 'quota', pay_type: 'alipay' }), { env: { ...paymentEnv, EPAY_URL: endpoint } });
  for (const base of ['invalid', 'file:///tmp/payment']) await compare(s => s.subscribe(user, { plan_id: 'quota', pay_type: 'alipay' }), { env: { ...paymentEnv, PUBLIC_BASE_URL: base } });
  for (const order of [pendingOrder(), pendingOrder({ user_id: 'other' }), pendingOrder({ payment_status: 'paid' }), pendingOrder({ plan_id: 'pool' })]) await compare(s => s.subscribe(user, { plan_id: 'quota', pay_type: 'alipay', out_trade_no: 'trade' }), { env: paymentEnv, extra: { orders: [order] } });
  // Retain original behavior even for an inconsistent legacy pending free order.
  await compare(s => s.subscribe(user, { plan_id: 'free', pay_type: 'alipay', out_trade_no: 'trade' }), { env: paymentEnv, extra: { orders: [pendingOrder({ plan_id: 'free', amount: 0 })] } });
  for (const plan_id of ['quota', 'free']) await compare(s => s.subscribe(user, { plan_id, pay_type: 'alipay' }), {
    env: paymentEnv, beforeTransact: state => { state.plans.find(plan => plan.id === plan_id).price += 1; },
  });
  await compare(async s => { const a = await s.subscribe(user, { plan_id: 'free', pay_type: 'alipay' }); const b = await s.subscribe(user, { plan_id: 'free', pay_type: 'alipay' }); return { a, b, billing: await s.billing(user) }; });
});

test('billing migration retains signed callback validation, replay idempotence and transaction rechecks', async t => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const config = { env: paymentEnv, extra: { orders: [pendingOrder()] } };
  for (const override of [{}, { trade_status: 'TRADE_FINISHED' }, { trade_status: 'WAIT_BUYER_PAY' }, { trade_status: null }, { pid: 'wrong' }, { type: 'wxpay' }, { money: '9.99' }, { money: '10.001' }, { money: 'bad' }]) await compare((s, _store, implementation) => s.activateOrder(user, signedCallback(implementation, override)), config);
  for (const malformed of [{ sign: 'invalid' }, { sign_type: 'SHA256' }, { sign: '0'.repeat(32) }]) await compare((s, _store, implementation) => s.activateOrder(user, { ...signedCallback(implementation), ...malformed }), config);
  for (const actor of [admin, user, actors[1]]) await compare(async (s, store, implementation) => {
    const callback = signedCallback(implementation);
    const first = await s.activateOrder(actor, callback), snapshot = structuredClone(store.state);
    const second = await s.activateOrder(actor, callback);
    assert.deepEqual(store.state, snapshot);
    return { first, second, billing: await s.billing(actor) };
  }, config);
  await compare((s, _store, implementation) => s.activateOrder(user, signedCallback(implementation)), { ...config, extra: { orders: [pendingOrder()], subscriptions: [quotaSubscription()] } });
  await compare(s => s.activateOrder(user, { out_trade_no: 'trade' }), { extra: { orders: [pendingOrder({ amount: 0, add_usd: 2 })] } });
  await compare((s, _store, implementation) => s.activateOrder(user, signedCallback(implementation)), { ...config, beforeTransact: state => { state.orders[0].payment_status = 'cancelled'; } });
  await compare((s, _store, implementation) => s.activateOrder(user, signedCallback(implementation)), { ...config, beforeTransact: state => { state.orders = []; } });
  for (const parameters of [null, {}, { z: '', b: null, a: 1, zero: 0, bool: false, sign: 'ignored', sign_type: 'MD5' }, { a: 'a&b=2', unicode: '中文', nested: { x: 1 }, list: ['a', 'b'] }]) for (const key of [undefined, null, '', 'secret', 42]) {
    assert.equal(migrated.signEpayParameters(parameters, key), original.signEpayParameters(parameters, key));
  }
});
