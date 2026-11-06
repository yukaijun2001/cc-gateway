import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import * as modern from '../../../src/pages/accounts/account-helpers.ts';
import {isPlatformAdministrator,isVendor} from '../../../src/permissions/console-access.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/account-helpers-before-typescript.json',import.meta.url),'utf8'));
const exports=Object.fromEntries(fixture.flatMap(x=>[[x.exportName,x.name],...Object.entries(x.additionalExports??{}).map(([old,current])=>[current,old])]));
const now=Date.parse('2026-10-30T08:00:00Z');
class FixedDate extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const context=vm.createContext({Date:FixedDate,yl:isPlatformAdministrator,si:isVendor});
vm.runInContext(fixture.map(x=>x.before).join('\n')+'\nthis.helpers={'+Object.entries(exports).map(([current,old])=>JSON.stringify(current)+':'+old).join(',')+'};',context);
const legacy=context.helpers;
const plain=value=>value instanceof Set||Object.prototype.toString.call(value)==='[object Set]'?[...value].map(plain):Array.isArray(value)?Array.from(value,plain):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)])):value;
function same(name,...args){const actual=modern[name](...structuredClone(args)),expected=legacy[name](...structuredClone(args));if(name==='normalizeAccountPolicy'&&!Object.hasOwn(args[0]??{},'max_sessions'))expected.max_sessions=100;assert.deepEqual(plain(actual),plain(expected),name+' '+JSON.stringify(args));return actual;}
const row=(id,overrides={})=>({id,name:'Account '+id,status:'active',auth_kind:'oauth',inference_backend:'native',stats:{},...overrides});
test('all original account helper declarations retain their pinned source hash and exports',()=>{
 for(const item of fixture)assert.equal(createHash('sha256').update(item.before).digest('hex'),item.sha256,item.name);
 for(const name of Object.keys(exports)){assert.ok(name in modern,name);if(typeof legacy[name]!=='function'){const actual=plain(modern[name]),expected=plain(legacy[name]);if(name==='defaultAccountPolicy')expected.max_sessions=100;assert.deepEqual(actual,expected,name);}}
});
test('six-role account capabilities, reauthorization and restricted policy payload preserve permissions',()=>{
 const users=[{role:'platform_admin'},{role:'admin'},{role:'vendor',vendor_role:'admin'},{role:'vendor',vendor_role:'standard'},{role:'vendor',vendor_role:'agent'},{role:'user'},null];
 for(const user of users){same('accountCapabilities',user);for(const auth_kind of ['oauth','api_key','other'])for(const can_manage of [undefined,false,true])same('canReauthorizeAccount',user,row('a',{auth_kind,can_manage}));for(const ids of [[],['g1']])same('accountGroupError',user,ids);}
 const policy={...modern.defaultAccountPolicy,max_rpm:15,max_sessions:3,unknown_field:'preserved'};
 for(const vendorLimited of [true,false])for(const override of [true,false])same('accountPolicyPatch',policy,{clean:{enabled:true}},override,['g1','g2'],{vendorLimited});
 for(const input of [{},{account_type:'bad',weight:'2.5',max_sessions:'0',max_rpm:NaN,max_tpm:'',max_retries:Infinity},{account_type:'team',weight:-1,max_rpm:0}])same('normalizeAccountPolicy',input);
 for(const values of [[],[row('1')],[row('1'),row('2',{auth_kind:'api_key',inference_backend:'docker',owner_user_id:'o'})]])for(const name of ['mixedAccountAuth','mixedAccountBackends','commonAccountOwner'])same(name,values);
});
test('account ordering is stable with null recovery dates and every original sort direction',()=>{
 const rows=[row('a',{name:'B',req_24h:0,stats:{daily_cost:1}}),row('b',{name:'a',req_24h:10,ok_24h:8,stats:{rpm:20,daily_cost:1,session_slots:{used:2},claude_utilization:{five_hour:{resets_at:'2026-10-31T08:00:00Z'}}}}),row('c',{name:'a',req_24h:10,ok_24h:8,stats:{rpm:20,daily_cost:1},created_at:'invalid'}),row('d',{name:'C',stats:{daily_cost:0,active_sessions:9},created_at:'2026-10-29T08:00:00Z',last_used_at:'2026-10-30T07:00:00Z'})];
 for(const option of modern.accountSortOptions){same('accountSortFromValue',option.value);same('accountSortValue',option.sort);same('sortAccounts',rows,option.sort);for(const r of rows)same('accountSortKey',r,option.sort.key);}
 same('accountSortFromValue','invalid');same('sortAccounts',rows,null);assert.deepEqual(modern.sortAccounts(rows,{key:'rpm',direction:'desc'}).map(x=>x.id),['b','c','a','d']);
 for(const size of [0,20,50,100,101,NaN])for(const page of [-5,0,1,9,Infinity,NaN]){same('paginateAccounts',rows,page,size);same('paginateAccounts',[],page,size);}
});
test('recovery filtering, cooldown maxima and scoped Fable quota parsing match the old behavior',()=>{
 const utilization={limits:[{kind:'weekly_scoped',percent:150,resets_at:'2026-10-30T09:00:00Z',is_active:true,scope:{model:{display_name:' Fable '}}}],extra_usage:{is_enabled:true}};
 for(const value of [null,{},utilization,{...utilization,limits:[{...utilization.limits[0],percent:'invalid'}]},{limits:[{kind:'weekly_scoped',percent:-5,scope:{model:{display_name:'other'}}}]}])same('accountFableUsage',value);
 const rows=[row('a'),row('b',{stats:{cooldown:true,cooldown_remaining_seconds:900,cooldown_until:'2026-10-30T08:05:00Z',fable5_available:false},recovery_state:'cooldown',next_recovery_at:'2026-10-30T08:20:00Z'}),row('c',{health_status:'token_error',stats:{fable5_cooldown:true,fable5_cooldown_remaining_seconds:300,claude_utilization:utilization}}),row('d',{status:'disabled',health_status:'revoked',stats:{cooldown:true}}),row('e',{stats:{fable5_available:true}})];
 for(const r of rows){same('accountRecoveryAt',r,now);same('accountFableRecoveryAt',r,now);}
 for(const statusFilter of ['all','active','disabled','available','fable_available','cooldown','token_error','revoked','identity_verification_required'])for(const recoveryWindow of ['all','15m','1h'])for(const fableRecoveryWindow of ['all','1h'])same('filterAccounts',rows,{query:'',statusFilter,recoveryWindow,fableRecoveryWindow},now);
 same('filterAccounts',rows,{query:' ACCOUNT B ',statusFilter:'all'},now);
 for(const values of [[],[null,NaN,Infinity],[null,1,3,-1]])same('latestAccountRecovery',values);
});
test('view and column persistence retain legacy and v2 formats including malformed data',()=>{
 const oldWindow=globalThis.window;try{
 for(const value of [undefined,'','not-json','[]',JSON.stringify(['rpm','unknown','rpm']),JSON.stringify({version:2,columns:['status','rpm','status']}),JSON.stringify({version:3,columns:[]})]){
  const window={localStorage:{getItem:key=>key===modern.accountColumnsStorageKey?value:'list'}};globalThis.window=window;context.window=window;
  same('storedAccountColumns');same('storedAccountView');
 }
 delete globalThis.window;delete context.window;same('storedAccountColumns');same('storedAccountView');
 }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;}
 for(const value of [null,[],['rpm','unknown',3],{version:2,columns:[]},{}]){same('readAccountColumns',value);same('normalizeAccountColumns',value);}
 for(const pending of [true,false])for(const lastStartedAt of [0,now-799,now-800])same('shouldRefreshAccounts',{pending,lastStartedAt,now});
});
test('all formatting, owner options and numeric boundaries match without changing billing values',()=>{
 for(const value of [undefined,null,0,-1,0.005,0.5,10,Infinity,NaN,'5'])for(const name of ['accountMoney','accountCompactMoney','accountMultiplier','accountFiniteNumber'])same(name,value);
 for(const value of [undefined,0,1,59,60,61,3599,3600,3660,-10])same('accountDuration',value);
 for(const value of [null,'','bad','2026-10-30T07:59:00Z'])for(const name of ['accountTimestamp','accountDateMs','accountDateOrZero'])same(name,value);
 const originalNow=Date.now;Date.now=()=>now;try{for(const value of [null,'','bad','2026-10-30T07:59:00Z','2026-10-29T07:00:00Z'])same('accountLastUsed',value);}finally{Date.now=originalNow;}
 for(const value of [null,undefined,'native','docker','anything']){same('accountBackend',value);same('accountBackendLabel',value);same('accountTypeLabel',value);same('accountHealthLabel',value);same('accountHealthTone',value);same('accountStatusLabel',value);same('accountStatusTone',value);same('accountTruncatedText',value);}
 for(const value of [null,{plan:'unknown'},{plan:'pro'},{plan:'team',seat_tier:'premium'},{plan:'enterprise',seat_tier:'standard'}])same('accountPlanLabel',value);
 const owners=[{id:'1',username:'Vendor',status:'active',vendor_role:'admin',email:'a@example.test',parent_vendor_name:'Parent'},{id:'2',username:'Disabled',status:'disabled',vendor_role:'agent'},{id:'3',username:'Plain'}];
 for(const owner of owners)same('accountVendorOption',owner);for(const platform of [true,false])same('accountOwnerOptions',owners,platform);for(const selected of [modern.unselectedAccountOwner,'1'])same('accountTargetVendors',owners,selected);
 for(const used of [0,8,10,11])for(const limit of [0,10])for(const hidden of [true,false])same('accountLimitBadge',used,limit,hidden);
});
