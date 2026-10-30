import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseAst } from 'rolldown/parseAst';
import { assemblePreservedConsole as assembleConsole } from '../migration/preserved-console.mjs';
const assemblePreservedConsole = options => assembleConsole({ ...options, migratePages: false, migrateLocaleSettings: false, migrateGuardsOverlays: false, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });
import { resourceImports, resourceApiEdits } from '../migration/resource-api-seams.mjs';
import { createClientsApi } from '../../../src/api/clients.ts';
import { createGroupsApi } from '../../../src/api/groups.ts';
import { createUsersApi } from '../../../src/api/users.ts';
import { createLicenseApi } from '../../../src/api/license.ts';
import { createSystemApi } from '../../../src/api/system.ts';
import { createDockerConsoleApi } from '../../../src/api/docker-console.ts';
import { createConsoleApiClient } from '../../../src/api/client.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/resource-api-before-typescript.json', import.meta.url), 'utf8'));
const plain = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
function transport(result = Promise.resolve({ ok: true })) {
  const calls = [];
  return { calls, result, requestJson(path, options) { calls.push({ kind: 'json', path, options: plain(options) }); return result; },
    requestText(path, options) { calls.push({ kind: 'text', path, options: plain(options) }); return result; } };
}
function resources(t) {
  return { clientResources: createClientsApi(t), groupResources: createGroupsApi(t), userResources: createUsersApi(t),
    licenseResources: createLicenseApi(t), systemResources: createSystemApi(t), dockerConsoleResources: createDockerConsoleApi(t) };
}
function variables(id, enabled) {
  return { e: { id, toString: () => id }, K: { name: '更新', quota_usd: 0, group_id: null },
    le: { id, toString: () => id }, S: { id }, Ue: enabled, z: { id }, k: id, m: { id },
    H: '{ "name" : "already serialized", "cost_multiplier": 0.5, "extension": null }', M: { id }, W: { id }, X: enabled,
    O: { payload: { plan_id: 'p', balance: 0, expires_at: '2027-01-01T00:00:00Z' } },
    I: { plan_id: 'p', balance: 0 }, Y: new Set(['billing', 'accounts']), y: new URLSearchParams({ q: 'space /+中文', role: 'vendor', limit: '200' }),
    _: { user_id: id, note: '' }, E: -0.125, publicKey: 'test-public-key', endpoint: 'https://issuer.invalid/',
    draft: { issuer: ' issuer ', audience: ' gateway ', api_key: '', clear_api_key: true }, timeout: 1500, skew: 0 };
}
function oldDocker(t) {
  const context = vm.createContext({ Q: t.requestJson, c4: t.requestText, URLSearchParams });
  vm.runInContext(fixture.wrappers.docker + fixture.wrappers.blob + '\nthis.methods = {qV,KV,WV,JV,VV,_0,YV,QV};', context);
  return context.methods;
}

test('all 43 active resource calls migrate; every byte outside recorded request/wrapper seams is preserved', () => {
  let before = assemblePreservedConsole({ migrateResources: false });
  for (const old of Object.values(fixture.wrappers)) {
    assert.ok(before.includes(old), 'frozen wrapper must still match original active implementation');
    before = before.replace(old, '');
  }
  assert.equal(fixture.calls.length, 43);
  assert.deepEqual(resourceApiEdits(before).map(({ before, after }) => ({ before, after })), fixture.calls.map(({ before, after }) => ({ before, after })));
  for (const call of fixture.calls) before = before.replace(call.before, call.after);
  const after = assemblePreservedConsole({ migrateExtendedResources: false });
  assert.equal(after.replace(resourceImports, ''), before, 'nothing outside the frozen boundaries may change');
  assert.deepEqual(resourceApiEdits(after), [], 'migrated resource paths no longer execute inline Q');
  assert.doesNotThrow(() => parseAst(after));
  for (const old of ['function QV(', 'const Du = e =>', 'function l9()', 'function h9(']) assert.ok(!after.includes(old));
});

test('the migration refuses unrecognized options or changed request contracts instead of dropping them', () => {
  for (const source of [
    'Q("/clients", { headers: { extra: "value" } })',
    'Q("/clients", { body: "unexpected body" })',
    'Q("/clients", { method: dynamicMethod })',
    'Q("/clients", { method: "POST", method: "DELETE" })',
    'Q(`/clients/${id}/${on ? "enable" : "archive"}`, { method: "POST" })',
    'Q("/admin/groups/new-unmigrated-endpoint")',
  ]) assert.throws(() => resourceApiEdits(source), /Resource API boundary changed/);
  assert.deepEqual(resourceApiEdits('Q("/admin/oauth-accounts")'), []);
});

test('every frozen page expression preserves URL, method, exact serialized body, result and rejection identity', async () => {
  for (const id of ['id-normal', 'a/b %?中文', '']) for (const enabled of [true, false]) {
    for (const call of fixture.calls) {
      const result = Promise.resolve({ unique_result: call.after });
      const old = transport(result), modern = transport(result), data = variables(id, enabled);
      const a = vm.runInNewContext(call.before, { ...data, Q: old.requestJson });
      const b = vm.runInNewContext(call.after, { ...data, ...resources(modern) });
      assert.strictEqual(a, result, call.before); assert.strictEqual(b, result, call.after);
      assert.deepEqual(modern.calls, old.calls, `${call.part}: ${call.before}`);
      await b;
    }
  }
  for (const call of fixture.calls) {
    const error = new Error('resource rejected'), rejected = Promise.reject(error);
    const t = transport(rejected);
    const result = vm.runInNewContext(call.after, { ...variables('id', false), ...resources(t) });
    assert.strictEqual(result, rejected);
    await assert.rejects(result, e => e === error);
  }
});

test('license/system and Docker resource methods replace former functions without changing requests', async () => {
  const result = Promise.resolve({ sample: true }), old = transport(result), modern = transport(result);
  const r = resources(modern);
  const context = vm.createContext({ Q: old.requestJson });
  vm.runInContext(fixture.wrappers.license + '\nthis.methods={l9,o9,c9,u9,d9,h9};', context);
  const pairs = [
    [context.methods.l9, r.licenseResources.status, []], [context.methods.o9, r.licenseResources.refresh, []],
    [context.methods.c9, r.licenseResources.offline, [{ signed_license: 'offline-test' }]],
    [context.methods.u9, r.licenseResources.online, [{ authorization_code: 'authorization-test', license_server_url: 'https://issuer.invalid' }]],
    [context.methods.d9, r.systemResources.workers, []], [context.methods.h9, r.systemResources.setWorkers, [0]],
  ];
  const docker = oldDocker(old);
  const args = ['id/%', 'session ?/中文', 'wire', 'item/%'];
  for (const [a,b,parameters] of [['qV','sessions',args.slice(0,1)], ['KV','restartSession',args.slice(0,2)],
    ['WV','removeSession',args.slice(0,2)], ['JV','restartContainer',args.slice(0,1)], ['VV','ticket',args.slice(0,1)],
    ['_0','logs',[...args.slice(0,3), { zero: 0, bool: false, empty: '', nil: null, missing: undefined, text: 'a +%中文' }]],
    ['_0','logs',args.slice(0,3)], ['YV','log',args]]) pairs.push([docker[a],r.dockerConsoleResources[b],parameters]);
  for (const [a,b,args] of pairs) { assert.strictEqual(a(...args), result); assert.strictEqual(b(...args),result); assert.deepEqual(modern.calls,old.calls); }
  await result;
});

test('Docker blob promise cache retains original 200-entry LRU, recency and rejection retry semantics', async () => {
  const build = () => {
    const calls = [], failures = new Set();
    const t = { requestJson() { throw new Error('unexpected JSON'); }, requestText(path, options) {
      calls.push({ path, options: plain(options) });
      return failures.has(path) ? Promise.reject(new Error('blob failed')) : Promise.resolve(path);
    } };
    return { t, calls, failures };
  };
  const a = build(), b = build(), old = oldDocker(a.t).QV, modern = createDockerConsoleApi(b.t).blob;
  const firstA = old('id', 's/?', '0'), firstB = modern('id', 's/?', '0');
  assert.strictEqual(old('id', 's/?', '0'),firstA); assert.strictEqual(modern('id', 's/?', '0'),firstB);
  for(let i=1;i<200;i++){ await old('id','s/?',String(i)); await modern('id','s/?',String(i)); }
  old('id','s/?','0'); modern('id','s/?','0'); // make zero newest, so one is evicted
  await old('id','s/?','200'); await modern('id','s/?','200');
  assert.strictEqual(old('id','s/?','0'),firstA); assert.strictEqual(modern('id','s/?','0'),firstB);
  const count = a.calls.length;
  await old('id','s/?','1'); await modern('id','s/?','1');
  assert.equal(a.calls.length,count+1); assert.deepEqual(b.calls,a.calls);
  const path = '/admin/docker-console/id/logs/blobs/retry?session=s%2F%3F';
  a.failures.add(path); b.failures.add(path);
  await assert.rejects(old('id','s/?','retry'),/blob failed/); await assert.rejects(modern('id','s/?','retry'),/blob failed/);
  a.failures.clear(); b.failures.clear();
  assert.equal(await old('id','s/?','retry'), await modern('id','s/?','retry'));
  assert.deepEqual(b.calls,a.calls);
});

test('resource calls use the same token refresh, /api prefix, credentials and upstream error transport', async () => {
  const calls = [];
  const replies = [new Response('{"error":"expired"}',{status:401}),new Response('{"access_token":"renewed"}'),new Response('{"items":[]}'),new Response('{"error":"denied","message":"Not permitted"}',{status:403})];
  const client = createConsoleApiClient({ fetch:async(url,options)=>{calls.push({url,options});return replies.shift();}, storage:()=>null,
    decodeBase64:atob,now:()=>0,schedule:()=>0,cancel(){},redirectToLogin(){throw new Error('unexpected redirect');} });
  client.setToken('initial');
  assert.deepEqual(await createGroupsApi(client).list(),{items:[]});
  assert.deepEqual(calls.map(c=>c.url),['/api/admin/groups','/api/auth/refresh','/api/admin/groups']);
  assert.equal(calls[2].options.headers.Authorization,'Bearer renewed');
  assert.equal(calls[2].options.credentials,'include');
  await assert.rejects(createClientsApi(client).remove('id'),e=>e.status===403&&e.code==='denied'&&e.message==='Not permitted');
  client.dispose();
});
