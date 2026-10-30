import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackendRouter as legacyRouter } from './fixtures/legacy-resource-router.mjs';
import { createBackendRouter } from '../dist/routes/resource-router.js';
import { BackendError } from '../dist/services/backend-error.js';

function serviceFixture(mode = 'success') {
  const calls = [];
  const service = new Proxy({}, { get(_target, method) {
    return async (...args) => {
      calls.push([method, structuredClone(args)]);
      if (mode === 'domain-error') throw new BackendError(409, 'existing_conflict', 'Original conflict', { field: 'name' });
      if (mode === 'license-error') throw Object.assign(new Error('Capacity exceeded'), { status: 402, code: 'license_limit_exceeded' });
      if (mode === 'unexpected-error') throw new Error('Private details must not escape');
      if (method === 'usage') return { buckets: [{ spend_usd: '0.50', request_count: '2' }, { spend_usd: 0.25, request_count: 1 }] };
      if (method === 'listSubscriptions') return mode === 'subscription-array' ? ['existing-array'] : { subscriptions: ['existing-object'] };
      if (method === 'listOAuthAccounts') return { accounts: [{ id: 'item', name: 'existing-account' }] };
      if (method === 'importOAuthToken') return { account: { id: 'item', name: 'existing-account' }, overwritten: mode === 'overwrite', metadata: 42 };
      return { method, value: 'unchanged' };
    };
  } });
  return { service, calls };
}
const actors = [null, { id: 'admin', role: 'admin' },
  { id: 'agent', role: 'vendor', vendor_role: 'agent' }, { id: 'vendor-admin', role: 'vendor', vendor_role: 'admin' },
  { id: 'vendor', role: 'vendor', vendor_role: 'standard' }, { id: 'viewer', role: 'account_viewer' },
  { id: 'user', role: 'user' }, { id: 'permitted-user', role: 'user', permissions: ['account_pool_view'] }];
const paths = [
  '/auth/methods', '/public/console-identifier', '/auth/send-code', '/auth/verify-code', '/auth/login', '/auth/admin-login',
  '/auth/register-password', '/auth/complete-register', '/auth/refresh', '/auth/logout', '/auth/me', '/plans',
  '/clients', '/clients/item', '/clients/item/enable', '/clients/item/disable', '/clients/item/suspend', '/clients/item/activate', '/clients/item/rotate',
  '/groups', '/me/logs', '/me/usage', '/me/dashboard', '/me/billing',
  '/subscription', '/subscription/pending', '/subscription/preview', '/subscription/subscribe', '/subscription/activate', '/subscription/order/item',
  '/admin/groups', '/admin/groups/item', '/admin/plans', '/admin/plans/item', '/admin/plans/subscriptions',
  '/admin/plans/subscriptions/item', '/admin/plans/subscriptions/grant', '/admin/users', '/admin/users/item',
  '/admin/users/item/ban', '/admin/users/item/unban', '/admin/users/item/role', '/admin/users/item/subscriptions',
  '/admin/users/item/subscriptions/preview', '/admin/users/item/balance/adjust', '/admin/vendors', '/admin/vendors/item', '/admin/vendors/item/password',
  '/admin/vendor-usage', '/admin/oauth-accounts', '/admin/oauth-accounts/item', '/admin/oauth-accounts/import-token', '/admin/oauth-accounts/import-rt',
  '/admin/oauth-accounts/today-summary', '/admin/oauth-accounts/effective-capacity', '/admin/oauth-accounts/usage-windows/all', '/admin/oauth-accounts/item/policy',
  '/admin/oauth-accounts/item/refresh', '/admin/outbound-proxies', '/admin/outbound-proxies/item', '/admin/outbound-proxies/item/test',
  '/admin/outbound-proxies/delete-batch', '/admin/audit', '/healthz', '/unknown', '/clients/item/unknown',
];
const methods = ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'PUT'];
const body = { email: 'test@example.invalid', code: '123456', identifier: 'tester', password: 'test-only-password',
  user_id: 'item', plan_id: 'plan', role: 'user', ids: ['item'] };
const searchParams = 'include_deleted=true&include_usage=1&page=2&limit=3&sortBy=name&search=abc&since=start&until=end&ignored=no';
async function compare(request, mode) {
  const old = serviceFixture(mode), current = serviceFixture(mode);
  const before = await legacyRouter(old.service)(request);
  const after = await createBackendRouter(current.service)(request);
  assert.deepEqual(after, before, JSON.stringify({ method: request.method, pathname: request.pathname, user: request.user, mode }));
  assert.deepEqual(current.calls, old.calls, 'Service call names, arguments and ordering must remain identical');
}

test('resource migration preserves complete method/role/path matrix and service call order', async () => {
  for (const user of actors) for (const pathname of paths) for (const method of methods) {
    await compare({ method, pathname: '/api' + pathname, user, body, searchParams, token: 'existing-session' }, 'success');
  }
});

test('resource migration preserves domain/license errors, response variants and path decoding', async () => {
  const user = actors[1];
  for (const mode of ['domain-error', 'license-error', 'unexpected-error', 'subscription-array', 'overwrite']) {
    for (const pathname of paths) for (const method of methods) await compare({ method, pathname, user, body }, mode);
  }
  for (const pathname of ['/clients/a%20b', '/clients//item/', '/clients/%2F', '/api/api/clients']) {
    for (const method of methods) await compare({ method, pathname, user, body }, 'success');
  }
  for (const factory of [legacyRouter, createBackendRouter]) {
    await assert.rejects(factory(serviceFixture().service)({ pathname: '/clients/%broken', user }), URIError);
    assert.throws(() => factory(null), /requires a BackendService/);
  }
});
