import test from 'node:test';
import assert from 'node:assert/strict';
import { createLegacyHttpHandlers } from './fixtures/legacy-http-handlers.mjs';
import { createAuthHttpHandler } from '../dist/routes/auth-http.js';
import { createClientHttpHandler } from '../dist/routes/client-http.js';
import { createConsoleApiHandler } from '../dist/routes/console-api.js';
import { createManagementHttpHandler } from '../dist/routes/management-http.js';
import { BackendError } from '../dist/services/backend-error.js';

function harness({ user = { id: 'admin', role: 'admin' }, failure, licensing = false, allowed = true, intercepted, monitoring = false } = {}) {
  const events = [];
  const record = (name, result) => (...args) => { events.push([name, ...args.filter(value => value !== req && value !== res).map(value => value instanceof URL ? value.pathname : value)]); return result; };
  const res = { writeHead: record('writeHead'), end: record('end') };
  const req = { method: 'GET', headers: {} };
  const backend = new Proxy({}, { get: (_target, method) => async (...args) => {
    events.push([method, ...args]);
    if (failure) throw failure;
    return ['login','verifyCode','register'].includes(method) ? { access_token: 'signed-token', user } : method === 'refreshSession' ? 'refreshed' : { value: method };
  } });
  const data = { email: 'test@example.invalid', identifier: 'test', password: '{{SECRET_3lnzkwkd}}', code: '123456' };
  const json = (_res, status, value, headers) => events.push(['json', status, value, headers]);
  const error = (_res, status, code, message, headers) => events.push(['error', status, code, message, headers]);
  const backendError = (_res, cause) => { if(cause instanceof BackendError)return error(_res,cause.status,cause.code,cause.message); throw cause; };
  const rest = { backend, store: {}, cache: {}, json, error, readJson: record('readJson', Promise.resolve(data)), backendError,
    setSession: (_res, value) => events.push(['setSession', value]), clearSession: () => events.push(['clearSession']), token: () => 'old-token',
    current: record('current', Promise.resolve(user)), requireUser: record('requireUser', Promise.resolve(user)), publicAuthUser: value => value,
    loginKey: (_req, kind, identifier) => { events.push(['loginKey',kind,identifier]);return 'login-key'; }, loginLimit: record('loginLimit', null),
    recordLoginFailure: record('recordLoginFailure', 3), clearLoginFailures: record('clearLoginFailures'),
    licenseEnforcementEnabled: () => licensing, checkLicenseAccess: async () => { events.push(['license']);return { allowed, reason: 'license_test' }; },
    readAuthMethods: async () => ['magic_code'], configuredAuthMethods: ['magic_code'], CAPTURED: { 'public/console-identifier': { value: '' } },
    handlePublicKeyUsageApi: async () => { events.push(['publicKeyUsage']);return 'key-usage'; },
    requestOrigin: () => null, corsAllowed: () => true, allowedCorsHeaders: () => 'content-type',
    publicClient: value => value, withTimestamps: value => value, text() {},
  };
  const stages = ['billing','special','newBuild','extended','monitoring','consoleUsage','system','resources'];
  const handlers = Object.fromEntries(stages.map(name => [name, async () => { events.push([name]);return name === 'monitoring' ? monitoring : intercepted === name ? `${name}-handled` : false; }]));
  const legacy = createLegacyHttpHandlers({ ...rest, handleBillingApi: handlers.billing, special: handlers.special,
    handleNewBuildApi: handlers.newBuild, handleExtendedAdminApi: handlers.extended, handleMonitoringApi: handlers.monitoring,
    handleConsoleUsageApi: handlers.consoleUsage, systemApi: handlers.system, resourceApi: handlers.resources });
  const auth = { ...rest, consoleIdentifier: rest.CAPTURED['public/console-identifier'], publicKeyUsage: rest.handlePublicKeyUsageApi };
  const deps = { ...rest, auth, clients: rest, management: rest, ...handlers };
  return { req, res, events, legacy, current: { authApi: createAuthHttpHandler(auth), clientApi: createClientHttpHandler(rest), api: createConsoleApiHandler(deps) } };
}
async function compare(kind, pathname, method, options = {}) {
  const before = harness(options), after = harness(options), url = new URL('http://localhost/api' + pathname);
  before.req.method = method;after.req.method = method;
  const invoke = (h, f) => kind==='authApi' ? f(h.req,h.res,pathname,url) : kind==='clientApi' ? f(h.req,h.res,{id:'admin',role:'admin'},url) : f(h.req,h.res,url);
  const resultBefore=await invoke(before,before.legacy[kind]),resultAfter=await invoke(after,after.current[kind]);
  assert.deepEqual(resultAfter,resultBefore,pathname+' '+method);
  assert.deepEqual(after.events,before.events,pathname+' '+method+' stage order and values');
}

test('HTTP auth and client adapters preserve cookies, limiter, calls and response shapes',async()=>{
 const paths=['/auth/methods','/public/console-identifier','/public/key-usage','/auth/send-code','/auth/verify-code','/auth/login','/auth/admin-login','/auth/refresh','/auth/logout','/auth/features','/auth/me','/auth/register-password','/auth/complete-register','/unknown'];
 for(const pathname of paths)for(const method of ['GET','POST','PATCH','HEAD'])await compare('authApi',pathname,method);
 for(const pathname of ['/clients','/clients/item','/clients/item/enable','/clients/item/disable','/clients/item/rotate','/clients/item/unknown','/other'])for(const method of ['GET','HEAD','POST','PATCH','DELETE'])await compare('clientApi',pathname,method);
 await compare('authApi','/auth/admin-login','POST',{failure:new BackendError(401,'invalid_credentials','Invalid credentials')});
 await compare('authApi','/auth/register-password','POST',{licensing:true,allowed:false});
});

test('console dispatch preserves authorization, license gates and ordered handler short circuit',async()=>{
 const actors=[null,{id:'admin',role:'admin'},{id:'user',role:'user'},{id:'viewer',role:'account_viewer'},{id:'vendor',role:'vendor',vendor_role:'standard'},{id:'agent',role:'vendor',vendor_role:'agent'}];
 for(const user of actors)for(const pathname of ['/plans','/admin/groups','/admin/oauth-accounts','/admin/users','/admin/settings','/admin/license/status','/clients','/unknown'])for(const method of ['GET','POST','OPTIONS'])await compare('api',pathname,method,{user});
 for(const intercepted of ['billing','special','newBuild','extended','consoleUsage','system','resources'])await compare('api','/admin/groups','GET',{intercepted});
 await compare('api','/admin/groups','GET',{monitoring:true});
 await compare('api','/admin/groups','POST',{licensing:true,allowed:false});
 await compare('api','/admin/license/status','GET',{licensing:true,allowed:false});
});

function managementHarness(body = {}) {
  const output = [], calls = [];
  const rows = {
    users: [{ id: 'owner', username: 'owner-name', email: 'owner@example.invalid' }],
    clients: [
      { id: 'item', owner_user_id: 'owner', status: 'pending' },
      { id: 'encoded/id', status: 'pending' },
      { id: 'deleted', status: 'pending', deleted_at: 'date' },
      { id: 'active', status: 'active' },
    ],
    groups: [{ id: 'group' }],
  };
  const store = {
    collection: async name => { calls.push(['collection', name]); return structuredClone(rows[name]); },
    find: async (name, predicate) => { calls.push(['find', name]); return structuredClone(rows[name].filter(predicate)); },
    get: async (name, id) => { calls.push(['get', name, id]); return structuredClone(rows[name].find(row => row.id === id) ?? null); },
    update: async (name, id, update) => {
      calls.push(['update', name, id]);
      const index = rows[name].findIndex(row => row.id === id);
      return rows[name][index] = update(rows[name][index]);
    },
  };
  const deps = {
    store,
    backend: Object.fromEntries(['setUserStatus', 'setUserRole'].map(method => [method, async (...args) => { calls.push([method, ...args]); return { method, args }; }])),
    json: (_response, status, value) => { output.push(['json', status, structuredClone(value)]); },
    error: (_response, ...args) => { output.push(['error', ...args]); },
    readJson: async () => { calls.push(['readJson']); return structuredClone(body); },
    publicClient: row => structuredClone(row),
    withTimestamps: (row, options) => {
      calls.push(['withTimestamps', options]);
      // The original generates the timestamp at invocation. Validate it before
      // normalizing the clock-only field for deterministic differential checks.
      if (row.reviewed_at) {
        assert.equal(new Date(row.reviewed_at).toISOString(), row.reviewed_at);
        return { ...row, reviewed_at: 'clock-normalized' };
      }
      return row;
    },
  };
  return { deps, rows, calls, output };
}

test('management handlers preserve role gates, approvals, group assignment and user actions', async () => {
  const actors = [
    { id: 'a', role: 'admin' }, { id: 'u', role: 'user' }, { id: 'v', role: 'account_viewer' },
    ...['admin', 'agent', 'standard'].map(vendor_role => ({ id: 'supplier', role: 'vendor', vendor_role })),
  ];
  const paths = [
    '/admin/clients/pending', '/admin/clients/item/approve', '/admin/clients/item/reject',
    '/admin/clients/encoded%2Fid/approve', '/admin/clients/missing/approve',
    '/admin/groups/clients/item', '/admin/groups/clients/missing',
    '/admin/users/item/ban', '/admin/users/item/unban', '/admin/users/item/role', '/unknown',
  ];
  const cases = [];
  for (const actor of actors) for (const path of paths) for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    cases.push({ actor, path, method, body: { groupId: 'group', role: 'account_viewer' } });
  }
  for (const body of [{}, { group_id: 'group' }, { groupId: 'auto' }, { groupId: null }, { groupId: 'missing' }, { groupId: '', group_id: 'group' }]) {
    cases.push({ actor: actors[0], path: '/admin/groups/clients/item', method: 'POST', body });
  }
  for (const { actor, path, method, body } of cases) {
    const before = managementHarness(body), after = managementHarness(body), url = new URL('http://localhost/api' + path);
    const expected = await createLegacyHttpHandlers(before.deps).adminManagementApi({ method }, {}, actor, url);
    const actual = await createManagementHttpHandler(after.deps)({ method }, {}, actor, url);
    const description = [actor.role, actor.vendor_role, method, path, JSON.stringify(body)].join(' ');
    assert.deepEqual(actual, expected, description);
    // The pending-client DTO now joins its assigned group name. All other
    // output and call ordering remains compared against the frozen handler.
    if (actor.role === 'admin' && path === '/admin/clients/pending' && method === 'GET') {
      before.output[0][2] = before.output[0][2].map(row => ({ ...row, group_name: null }));
      before.calls.splice(1, 0, ['collection', 'groups']);
    }
    assert.deepEqual(after.output, before.output, description + ' output');
    assert.deepEqual(after.calls, before.calls, description + ' call order');
    assert.deepEqual(after.rows, before.rows, description + ' stored values');
  }
});

test('pending-client HTTP displays assigned group names without revealing credential hashes', async () => {
  const h = managementHarness();
  h.rows.clients[0].group_id = 'group';
  h.rows.clients[0].token_hash = 'private';
  h.rows.groups[0].name = '分组 A';
  h.deps.publicClient = ({ token_hash, ...safe }) => safe;
  await createManagementHttpHandler(h.deps)({ method: 'GET' }, {}, { id: 'a', role: 'admin' }, new URL('http://localhost/api/admin/clients/pending'));
  const client = h.output[0][2][0];
  assert.equal(client.group_name, '分组 A');
  assert.equal('token_hash' in client, false);
});
