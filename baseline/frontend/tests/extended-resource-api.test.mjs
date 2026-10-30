import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { extendedResourceCatalog } from '../migration/extended-resource-catalog.mjs';
import { extendedResourceEdits, extendedResourceImports } from '../migration/extended-resource-seams.mjs';
import { dynamicResourceSeams } from '../migration/dynamic-resource-seams.mjs';
import { assemblePreservedConsole as assembleConsole } from '../migration/preserved-console.mjs';
const assemblePreservedConsole = options => assembleConsole({ ...options, migratePages: false, migrateLocaleSettings: false, migrateGuardsOverlays: false, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });
const fixture = JSON.parse(readFileSync(new URL('./fixtures/extended-resource-before-typescript.json',import.meta.url),'utf8'));
const factories = {};
// Exercise real runtime implementations, not a second copy of the catalog.
for (const resource of new Set(extendedResourceCatalog.map(c=>c.resource))) {
  const file = resource.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
  const module = await import(`../../../src/api/${file}.ts`);
  factories[resource]=module[`create${resource[0].toUpperCase()+resource.slice(1)}Api`];
}
function recorder(result){const calls=[];return { calls, requestJson(path,options){calls.push({path,options});return result;},requestText(){throw Error('unexpected text');}};}
function normalize(call){return {path:call.path, options:call.options&&Object.fromEntries(Object.entries(call.options).map(([key,value])=>[key,key==='signal'?value:JSON.parse(JSON.stringify(value))]))};}
function normalizedExpression(call){let text=call.before;for(const[input,index]of call.inputs.map((x,i)=>[x,i]).toReversed())text=text.slice(0,input.start)+`values[${index}]`+text.slice(input.end);return text;}
function valuesFor(call,edge){const catalog=extendedResourceCatalog.find(c=>c.resource===call.resource&&c.operation===call.operation);const result=catalog.params.map((_,i)=>edge?['','a/%中文?&','0'][i%3]:`identifier-${i}`);if(catalog.body!=='none')result.push(catalog.body==='json'?{plain:'文本',empty:'',zero:0,no:false,nil:null,missing:undefined,nested:[{value:1}]}:'{ "raw": [0, false, null], "extension": "stay" }');if(catalog.signal)result.push(new AbortController().signal);return result;}

test('all 235 fixed resource calls now use TypeScript with no changes to page bytes outside request expressions',()=>{
  const before=assemblePreservedConsole({migrateExtendedResources:false});
  const edits=extendedResourceEdits(before);
  assert.equal(edits.length,235);
  assert.deepEqual(edits.map(({start,end,...c})=>c),fixture.calls.map(({part,...c})=>c));
  let expected=before;for(const e of edits.toReversed())expected=expected.slice(0,e.start)+e.after+expected.slice(e.end);
  assert.equal(assemblePreservedConsole({migrateDynamicResources:false}).replace(extendedResourceImports,''),expected);
  assert.deepEqual(extendedResourceEdits(expected),[]);
});

test('dynamic endpoint constructors have frozen boundaries; all transformed requests leave no direct Q calls',()=>{
  const dynamicFixture=JSON.parse(readFileSync(new URL('./fixtures/dynamic-resource-before-typescript.json',import.meta.url),'utf8'));
  assert.equal(dynamicResourceSeams.length,21);
  assert.deepEqual(dynamicResourceSeams,dynamicFixture.edits);
  let expected=assemblePreservedConsole({migrateExtendedResources:false,migrateDynamicResources:false});
  for(const {before,after} of dynamicFixture.edits){
    assert.ok(expected.includes(before),`dynamic boundary present: ${before}`);
    expected=expected.replace(before,after);
  }
  const extendedFixture=JSON.parse(readFileSync(new URL('./fixtures/extended-resource-before-typescript.json',import.meta.url),'utf8'));
  for(const {before,after} of extendedFixture.calls)expected=expected.replaceAll(before,after);
  assert.equal(assemblePreservedConsole().replace(extendedResourceImports,''),expected,'dynamic endpoints only alter their frozen call and URL-construction boundaries');
  assert.equal(extendedResourceEdits(assemblePreservedConsole()).length,0);
  assert.equal(assemblePreservedConsole().match(/\bQ\(/g)?.length??0,0);
});

test('all extracted endpoint methods preserve URL/body/options/AbortSignal, promise identity and rejection',async()=>{
  for(const call of fixture.calls) for(const edge of [false,true]) {
    const marker={method:call.operation},result=Promise.resolve(marker),old=recorder(result),modern=recorder(result),values=valuesFor(call,edge);
    const a=vm.runInNewContext(normalizedExpression(call),{Q:old.requestJson,values});
    const resource=factories[call.resource](modern),b=resource[call.operation](...values);
    assert.strictEqual(a,result,call.before);assert.strictEqual(b,result,call.after);
    assert.deepEqual(modern.calls.map(normalize),old.calls.map(normalize),call.before);
    assert.strictEqual(await b,marker);
  }
  for(const c of extendedResourceCatalog){const error=Error('upstream refused'),result=Promise.reject(error),t=recorder(result),call=fixture.calls.find(x=>x.resource===c.resource&&x.operation===c.operation);const pending=factories[c.resource](t)[c.operation](...valuesFor(call,false));assert.strictEqual(pending,result);await assert.rejects(pending,e=>e===error);}
});

test('extended extraction refuses unsupported fixed endpoints, changed options and non-JSON body serializers',()=>{
  for(const source of ['Q("/admin/settings",{headers:{custom:"value"}})','Q("/admin/vendors",{method:dynamic})','Q("/admin/oauth-accounts/new-action")','Q("/admin/settings/smtp",{method:"PUT",body:encode(payload)})','Q("/admin/vendors",{body:"extra"})'])assert.throws(()=>extendedResourceEdits(source),/Extended resource API boundary changed/);
});

test('the 12 path-computed/conditional resource calls preserve their resolved HTTP requests', async()=>{
  const check=async(before,after,oldContext,newContext)=>{
    const marker={dynamic:true},result=Promise.resolve(marker),old=recorder(result),modern=recorder(result);
    const a=vm.runInNewContext(before,{Q:old.requestJson,URLSearchParams,encodeURIComponent,...oldContext});
    const b=vm.runInNewContext(after,{...Object.fromEntries(Object.entries(factories).map(([resource,factory])=>[resource+'Resources',factory(modern)])),URLSearchParams,encodeURIComponent,...newContext});
    assert.strictEqual(a,result,before);assert.strictEqual(b,result,after);assert.deepEqual(modern.calls.map(normalize),old.calls.map(normalize),before);await b;
  };
  await check('Q(sr)','outboundProxiesResources.listValue(sr)',{sr:'/admin/outbound-proxies?available=1&search=A%2FB'},{sr:'available=1&search=A%2FB'});
  await check('Q(nn)','outboundProxiesResources.listValue(nn)',{nn:'/admin/outbound-proxies?available_for_binding=1&inference_backend=native'},{nn:'available_for_binding=1&inference_backend=native'});
  await check('Q(Nr)','oauthAccountsResources.list(Nr)',{Nr:'/admin/oauth-accounts?page=4&page_size=100&owner=acct'},{Nr:'page=4&page_size=100&owner=acct'});
  const run='/admin/outbound-proxies/test-runs';
  await check('Q(`${Hp}/${e}?states=failed,slow,disabled&limit=500`)','outboundProxiesResources.failedRunItems(e)',{Hp:run,e:'run/% 42'},{e:'run/% 42'});
  await check('Q(`${Hp}/latest`)','outboundProxiesResources.latestRun()', {Hp:run},{});
  await check('Q(`${Hp}/${x}?limit=1`)','outboundProxiesResources.run(x)',{Hp:run,x:'run?one'},{x:'run?one'});
  await check('Q(y, {method:"POST", body:JSON.stringify(b)})','outboundProxiesResources.startRun("selected", b)',{y:run,b:{mode:'connectivity',concurrency:0,mark_slow_unhealthy:false}},{b:{mode:'connectivity',concurrency:0,mark_slow_unhealthy:false}});
  await check('Q("/admin/outbound-proxies/test-all-disable-failed", {method:"POST", body:JSON.stringify({})})','outboundProxiesResources.startRun("disable-failed", {})',{},{});
  await check('Q(`${Hp}/${r.id}/cancel`, {method:"POST", body:"{}"})','outboundProxiesResources.cancelRun(r.id)',{Hp:run,r:{id:'run/active'}},{r:{id:'run/active'}});
  for(const si of [true,false]){
    const body={entries:[{email:'x@example.invalid'}],expiresAt:'',outboundProxyMode:'direct',groupIds:[],policy:{},options:undefined,...si?{overwriteExisting:true,replaceOutboundProxy:false}:{}};
    await check('Q(sr ? "/admin/oauth-accounts/import-si-token/batch" : "/admin/oauth-accounts/import-access-token/batch", {method:"POST", body:JSON.stringify((sr ? TZ : MZ)(body))})',
      'oauthAccountsResources.importTokens(sr ? "si" : "access", (sr ? TZ : MZ)(body))',
      {sr:si,TZ:value=>value,MZ:value=>value,body},{sr:si,TZ:value=>value,MZ:value=>value,body});
  }
  for(const id of [null,'policy/% id']){
    const payload={name:'Policy',description:null,group_ids:[],policy:{},account_options:{}};
    await check('Q(m.id ? `/admin/account-policy-templates/${m.id}` : "/admin/account-policy-templates", {method:m.id ? "PATCH" : "POST", body:JSON.stringify(payload)})',
      'policyTemplatesResources.save(m.id ? `${m.id}` : null, m.id ? "PATCH" : "POST", payload)',
      {m:{id},payload},{m:{id},payload});
  }
  for(const id of [null,'task/% id']){
    const payload={name:'Task',settings:{}};
    await check('Q(se, {method:Ct.id ? "PATCH" : "POST", body:JSON.stringify(payload)})',
      'onboardingResources.saveTask(se, Ct.id ? "PATCH" : "POST", payload)',
      {se:id?`/admin/sk-onboarding/tasks/${id}`:'/admin/sk-onboarding/tasks',Ct:{id},payload},
      {se:id,payload,Ct:{id}});
  }
  const range={from:'2026-01-02T03:04:05.000Z',to:'2026-02-03T04:05:06.000Z'},signal=new AbortController().signal;
  await check('Q(`/admin/account-lifecycle?${new URLSearchParams({from:u.from,to:u.to}).toString()}`, {signal})',
    'monitoringResources.lifecycle(u, signal)',{u:range,signal},{u:range,signal});
});
