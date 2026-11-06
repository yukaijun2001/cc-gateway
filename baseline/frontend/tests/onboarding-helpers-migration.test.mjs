import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createOnboardingHelpers} from '../../../src/pages/onboarding/onboarding-runtime-helpers.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/onboarding-page-before-typescript.json',import.meta.url),'utf8'));
const componentNames=new Set(['Ste','_te','Bte','z0','p6','x6','l_','Ql','Vo','jte']);
const helpers=fixture.filter(x=>!componentNames.has(x.name)&&x.name!=='NT');
function plain(value){if(Array.isArray(value))return Array.from(value,plain);if(Object.prototype.toString.call(value)==='[object Set]')return [...value];if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));return value;}
function harness(modern){const trace=[],La={clean:{systemRewriteRules:'default'},flag:true};const normalized={normalized:true};const deps={La,zd:value=>{trace.push(value);return normalized;},df:status=>'status:'+status};const current=createOnboardingHelpers(deps);if(modern)return{h:current,trace,La,normalized};const names=Object.keys(current);const ctx=vm.createContext({...deps,Date});vm.runInContext(helpers.map(x=>x.before).join('\n').replaceAll('max_sessions: 10,','max_sessions: 100,')+`;this.methods={${names.join(',')}};`,ctx);return{h:ctx.methods,trace,La,normalized};}
function outcomes(fn,args){try{return{value:plain(fn(...args))};}catch(error){return{error:error.name,message:error.message};}}
function both(a,b,name,...args){const left=outcomes(a.h[name],args),right=outcomes(b.h[name],args);assert.deepEqual(right,left,`${name}(${JSON.stringify(args)})`);return right.value;}
const rule={id:'task-a',name:'规则',enabled:true,condition_mode:'all',check_interval_seconds:60,available_accounts_operator:'lt',min_available_accounts:10,rpm_operator:'gt',min_rpm:30,request_concurrency_operator:'gt',request_concurrency:20,batch_size:2,proxy_mode:'auto',manual_proxy_id:'proxy-a',test_proxies_before_run:true,cc_template_id:'template-a',group_ids:['g-a'],account_policy:{account_type:'max',max_rpm:60},account_options:{clean:{systemRewriteRules:'rule'}}};
const proxy={id:'a',name:'甲代理',host:'host-a',display_url:'socks5://host-a:1080',username:'user',bound_accounts:[{name:'account'}],bound_account_count:1,bound_account_limit:5,weight:10,created_at:'2026-01-01'};

test('45 helper declaration fixtures stay frozen; defaults use original identity/options and single runtime implementation',()=>{
 assert.equal(helpers.length,45);for(const entry of helpers)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 const a=harness(false),b=harness(true);for(const name of ['tN','g6','np','ET','DT','eN','Xk'])assert.deepEqual(plain(b.h[name]),plain(a.h[name]));
 for(const run of [a,b]){assert.equal(run.h.fte().account_options,run.La);assert.equal(run.h.pT().account_options,run.La);assert.equal(run.h.fte().account_policy,run.h.eN);assert.equal(run.h.pT().account_policy,run.h.Xk);assert.notEqual(run.h.eN,run.h.Xk);}
 for(const name of ['fte','pT'])both(a,b,name);
 const types=readFileSync(new URL('../../../src/pages/onboarding/onboarding-types.ts',import.meta.url),'utf8');assert.ok(!/export\s+(?:function|const)/.test(types));
});

test('session-key parsing, de-duplication and line edits preserve source line numbers and all line endings',()=>{
 const a=harness(false),b=harness(true);
 for(const input of ['', ' a\r\n\nb\na\n','a\rb\r\na','\n\n','  abc  \nABC\nabc','one\ntwo\n']){
  for(const name of ['Qk','s6','XZ'])both(a,b,name,input);
  for(const index of [-1,0,1,2,99]){both(a,b,'QZ',input,index,' x\r\ny\nz ');both(a,b,'ZZ',input,index);}
 }
 assert.deepEqual(b.h.s6(' a\r\n\nb\na\n'),[{sourceIndex:0,lineNumber:1,value:'a',duplicate:false},{sourceIndex:2,lineNumber:3,value:'b',duplicate:false},{sourceIndex:3,lineNumber:4,value:'a',duplicate:true}]);
 assert.equal(b.h.QZ('a\nb',1,' x\ny '),'a\nxy');assert.equal(b.h.ZZ('a\nb',0),'b');
});

test('rule validity and exact serialized payload retain integer bounds, rounding/clamps and manual proxy requirement',()=>{
 const a=harness(false),b=harness(true),base=b.h.fte();
 const cases=[{},...['',' ','x'.repeat(80),'x'.repeat(81)].map(name=>({name})),...['0','9','10','86400','86401','1.5','+10','10x','', ' 60 '].map(check_interval_seconds=>({check_interval_seconds})),...['0','1','500','501','1.5','','x'].map(batch_size=>({batch_size})),...['','0','-1','1.5','Infinity','9007199254740991','9007199254740992'].flatMap(value=>['min_available_accounts','min_rpm','request_concurrency'].map(key=>({[key]:value}))),{min_available_accounts:'',min_rpm:'',request_concurrency:''},{proxy_mode:'manual',manual_proxy_id:''},{proxy_mode:'manual',manual_proxy_id:'p'},{proxy_mode:'direct',manual_proxy_id:'p'},{cc_template_id:'',name:'  name '},{min_rpm:'1.5',request_concurrency:'2.6',batch_size:'999',check_interval_seconds:'1'}];
 for(const patch of cases){const draft={...base,...patch};for(const name of ['Cte','mte','wte'])both(a,b,name,draft);}
 for(const value of ['', ' ','0','-1','1.4','1.5','1e3','x','Infinity','9007199254740992'])both(a,b,'I0',value);
 for(const value of ['0','10',' 10 ','+10','1e3','NaN','9007199254740992'])both(a,b,'rp',value,0,1000);
 assert.equal(b.h.mte({...base,min_available_accounts:''}),'至少启用一个触发条件');assert.equal(b.h.wte({...base,name:' '}).name,'Claude SK 自动上号');
});

test('draft conversion/config normalization preserve missing versus null, falsey values and delegated account options',()=>{
 const a=harness(false),b=harness(true);
 for(const patch of [{},{min_available_accounts:null,min_rpm:null,request_concurrency:null},{min_available_accounts:undefined,min_rpm:undefined,request_concurrency:undefined},{condition_mode:undefined,check_interval_seconds:null,group_ids:null,account_policy:null,account_options:null},{account_policy:[],account_options:[]},{account_policy:{},manual_proxy_id:'',cc_template_id:''}])for(const name of ['pte','eee']){
  both(a,b,name,{...rule,...patch});const actual=b.h[name]({...rule,...patch});assert.equal(actual.account_options,b.normalized);
 }
 for(const value of [null,{}, {config:null},{config:[]},{config:{proxy_mode:'weird',group_ids:[1,'2',null],account_policy:{max_rpm:8}}},{config:{proxy_mode:'auto',manual_proxy_id:1,assigned_proxy_id:'p',test_proxies_before_run:1,cc_template_id:'',account_policy:[],account_options:{x:1}}},{config:{proxy_mode:'manual',group_ids:[],test_proxies_before_run:true}}])both(a,b,'mT',value);
 for(const value of [null,undefined,[],{},1,'',()=>{}])for(const name of ['dte','Qj'])both(a,b,name,value);
 for(const value of [undefined,'auto','manual','direct','invalid',null])both(a,b,'YZ',value);
 for(const value of [undefined,null,{clean:{x:1}},[]])for(const name of ['hte','n6']){assert.equal(a.h[name](value),a.normalized);assert.equal(b.h[name](value),b.normalized);}
 assert.equal(b.h.pte({...rule,min_available_accounts:undefined}).min_available_accounts,'undefined');
});

test('queue/run/status labels, failure filters, count aggregation and hint rows preserve original fallback distinctions',()=>{
 const a=harness(false),b=harness(true);
 for(const filter of ['all','failed','pending','paused','unknown']){both(a,b,'G0',{pending:2,failed:3,proxy_failed:1,paused:10},filter);for(const failedFilter of ['all','proxy_failed','unknown'])both(a,b,'yte',filter,failedFilter);}
 for(const status of ['created','running','succeeded','cancelled','failed','unknown',''])for(const name of ['AT','TT'])both(a,b,name,status);
 for(const value of ['lt','gt','unknown',''])both(a,b,'q0',value);
 for(const mode of ['direct','manual','auto','unknown',null])both(a,b,'v6',mode);
 for(const config of [null,{}, {proxy_mode:'direct'},{proxy_mode:'auto',group_ids:['a','b'],cc_template_id:'tpl'}])for(const status of ['pending','proxy_failed','running'])for(const display of [null,'','proxy-a']){const item={id:'q',status,config,bound_proxy_display:display,attempt_count:0,task_name:'',created_at:'2026-10-30T00:00:00Z',updated_at:null,last_error:'error'};for(const name of ['K0','Up','PT','MT'])both(a,b,name,item);}
 assert.equal(b.h.Up({config:{},bound_proxy_display:'',status:'proxy_failed'}),'绑定失败');
 for(const at of [undefined,null,'','2026-10-30T00:00:00Z','invalid'])both(a,b,'Ml',at);
});

test('rule summaries, account defaults and binding event details retain exact text and simulation semantics',()=>{
 const a=harness(false),b=harness(true);
 for(const patch of [{},{min_available_accounts:null,min_rpm:null,request_concurrency:null},{min_available_accounts:undefined,min_rpm:undefined,request_concurrency:undefined},{condition_mode:'any',group_ids:[],account_policy:{}},{proxy_mode:'direct',cc_template_id:null}])for(const name of ['sp','ip','ap'])both(a,b,name,{...rule,...patch});
 for(const enabled of [false,true])for(const worker of [false,true])both(a,b,'Uv',{enabled},worker);
 for(const outcome of ['failed','success','info','unknown'])for(const simulated of [true,false,1,'true',null])for(const message of ['',null,'details']){const event={metadata:{simulated},outcome,message,task_name:'',proxy_display:'',event_type:'prebind',created_at:null,queue_id:null};for(const name of ['bte','aS','LT'])both(a,b,name,event);}
 for(const value of [undefined,null,NaN,Infinity,'2.5','bad',0,-1])both(a,b,'xte',{max_rpm:value},'max_rpm',60);
});

test('proxy selection preserves optional exclusion flag, capacity filters, search and stable count/weight/time ordering',()=>{
 const a=harness(false),b=harness(true);
 const rows=[proxy,{...proxy,id:'b',name:'乙代理',bound_account_count:1,weight:20,created_at:'2026-02-01'},{...proxy,id:'c',name:'丙代理',bound_account_count:1,weight:20,created_at:'2026-01-01'},{...proxy,id:'d',bound_account_count:5,bound_account_limit:5},{...proxy,id:'e',bound_account_count:100,bound_account_limit:0}];
 for(const query of ['', ' 甲 ', 'HOST-A', 'ACCOUNT', 'missing'])for(const selected of [null,'c','b','missing'])for(const exclude of [false,true]){
  const snapshot=JSON.stringify(rows);const left=a.h.vte(rows,query,selected,exclude),right=b.h.vte(rows,query,selected,exclude);assert.equal(right,left);assert.equal(JSON.stringify(rows),snapshot);assert.deepEqual(plain(right),plain(left));
 }
 assert.equal(b.h.vte(rows,'','c',false).id,'c');assert.equal(b.h.vte(rows,'','c',true).id,'b');assert.equal(b.h.vte([], '',null,false),null);
 for(const value of [proxy,{...proxy,username:null},{...proxy,bound_accounts:[]},{...proxy,bound_account_count:0,bound_account_limit:0}])for(const name of ['gte','iS'])both(a,b,name,value);
});
