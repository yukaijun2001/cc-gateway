import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { createDatabasePool } from '../server/dist/db/pool.js';
import { defaultUser, defaultGroup, defaultClient } from '../server/compat/backend/schema.mjs';

const database = process.env.TEST_DATABASE_URL;

test('PostgreSQL preserves existing HTTP delete rules and retained reference IDs', { skip: !database }, async t => {
  const schema = `deletes_${randomUUID().replaceAll('-', '')}`;
  const control = createDatabasePool(database);
  await control.query(`CREATE SCHEMA "${schema}"`);
  const url = new URL(database);
  url.searchParams.set('options', `-c search_path=${schema},public`);
  Object.assign(process.env, {
    NODE_ENV: 'test', DATABASE_URL: url.toString(), STORAGE_BACKEND: 'postgres',
    JWT_SECRET: randomUUID() + randomUUID(), OAUTH_TOKEN_ENCRYPTION_KEY: randomUUID(),
    ENABLE_DEVELOPMENT_ACCOUNTS: 'false', LICENSE_ENFORCEMENT_ENABLED: 'false',
    CLAUDE_USAGE_REFRESH_ENABLED: 'false', ONBOARDING_WORKER_ENABLED: 'false',
    ALERT_EVALUATION_ENABLED: 'false', HTTP_ACCESS_LOG: 'false',
  });
  delete process.env.REDIS_URL;
  delete process.env.OFFLINE_ADMIN_IDENTIFIER;
  let gateway, listener;
  t.after(async () => {
    if (listener) await new Promise(resolve => listener.close(resolve));
    if (gateway) await gateway.close();
    await control.query(`DROP SCHEMA "${schema}" CASCADE`);
    await control.end();
  });
  const { createApp } = await import('../server/dist/app.js');
  const { hashPassword } = await import('../server/compat/backend/service.mjs');
  gateway = await createApp();
  listener = http.createServer(gateway.app);
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const store = gateway.runtime.store;
  const admin = defaultUser({ username: 'deletion-admin', role: 'admin', password_hash: await hashPassword('deletion-regression-secret'), login_kinds: ['admin'] });
  await store.insert('users', admin);
  let token;
  async function call(path, method = 'GET', body, expectedStatus = null) {
    const response = await fetch(`http://127.0.0.1:${listener.address().port}/api${path}`, {
      method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    if (expectedStatus) assert.equal(response.status, expectedStatus, `${method} ${path}: ${JSON.stringify(data)}`);
    else assert.ok(response.status < 400, `${method} ${path}: ${response.status} ${JSON.stringify(data)}`);
    return data;
  }
  token = (await call('/auth/admin-login', 'POST', { identifier: admin.username, password: 'deletion-regression-secret' })).access_token;

  const owner = defaultUser({ username: 'retained-owner' });
  const group = defaultGroup({ name: 'deletable-group', is_default: false });
  const plan = { id: randomUUID(), name: 'old-plan', status: 'active' };
  const policy = { id: randomUUID(), name: 'policy', group_ids: [group.id] };
  const tls = { id: randomUUID(), name: 'profile' };
  const disguise = { id: randomUUID(), name: 'disguise', tls_profile_id: tls.id };
  const proxy = { id: randomUUID(), name: 'proxy', vendor_ids: [owner.id] };
  const client = defaultClient({ owner_user_id: owner.id });
  const account = {
    id: randomUUID(), provider: 'anthropic', status: 'disabled', owner_user_id: owner.id,
    group_id: group.id, group_ids: [group.id], policy_template_id: policy.id,
    cc_template_id: disguise.id, disguise_template_id: disguise.id, tls_profile_id: tls.id,
    outbound_proxy_id: proxy.id,
  };
  const subscription = { id: randomUUID(), user_id: owner.id, plan_id: plan.id, status: 'expired' };
  const order = { id: randomUUID(), user_id: owner.id, plan_id: plan.id, status: 'paid', amount: 9 };
  const session = { id: randomUUID(), user_id: owner.id, token_hash: 'retained-session', status: 'expired' };
  await store.transact(state => {
    state.users.push(owner); state.groups.push(group); state.plans.push(plan);
    state.policyTemplates.push(policy); state.tlsProfiles.push(tls); state.disguiseTemplates.push(disguise);
    state.outboundProxies.push(proxy); state.clients.push(client); state.oauthAccounts.push(account);
    state.subscriptions.push(subscription); state.orders.push(order); state.sessions.push(session);
  });

  await call(`/admin/groups/${group.id}`, 'DELETE');
  assert.equal(await store.get('groups', group.id), null);
  assert.equal((await store.get('oauthAccounts', account.id)).group_id, group.id);
  assert.deepEqual((await store.get('oauthAccounts', account.id)).group_ids, [group.id]);
  assert.deepEqual((await store.get('policyTemplates', policy.id)).group_ids, [group.id]);

  await call(`/admin/plans/${plan.id}`, 'DELETE');
  assert.equal(await store.get('plans', plan.id), null);
  assert.equal((await store.get('subscriptions', subscription.id)).plan_id, plan.id);
  assert.equal((await store.get('orders', order.id)).plan_id, plan.id);

  await call(`/admin/users/${owner.id}`, 'DELETE');
  assert.equal(await store.get('users', owner.id), null);
  assert.equal((await store.get('clients', client.id)).owner_user_id, owner.id);
  assert.equal((await store.get('oauthAccounts', account.id)).owner_user_id, owner.id);
  assert.equal((await store.get('subscriptions', subscription.id)).user_id, owner.id);
  assert.equal((await store.get('orders', order.id)).user_id, owner.id);
  assert.equal((await store.get('sessions', session.id)).user_id, owner.id);
  assert.deepEqual((await store.get('outboundProxies', proxy.id)).vendor_ids, [owner.id]);

  await call(`/admin/tls-profiles/${tls.id}`, 'DELETE', undefined, 409);
  assert.equal((await store.get('disguiseTemplates', disguise.id)).tls_profile_id, tls.id);
  assert.equal((await call(`/admin/cc-disguise-templates/${disguise.id}`, 'DELETE')).unbound_accounts, 1);
  await call(`/admin/tls-profiles/${tls.id}`, 'DELETE');
  await call(`/admin/account-policy-templates/${policy.id}`, 'DELETE');
  await call(`/admin/outbound-proxies/${proxy.id}`, 'DELETE', undefined, 409);
  const proxyDeletion = await call('/admin/outbound-proxies/delete-batch', 'POST', { ids: [proxy.id], account_action: 'archive' });
  assert.equal(proxyDeletion.archived_accounts, 1);
  assert.equal((await store.get('outboundProxies', proxy.id)).status, 'deleted');
  const persisted = await store.get('oauthAccounts', account.id);
  for (const field of ['owner_user_id', 'group_id', 'policy_template_id', 'tls_profile_id', 'outbound_proxy_id']) {
    assert.equal(persisted[field], account[field], `${field} must not be rewritten by SQL deletion`);
  }
  assert.equal(persisted.cc_template_id, null, 'existing template-delete action still explicitly unbinds accounts');
  assert.equal(persisted.disguise_template_id, null);
});
