import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {transform} from 'rolldown/utils';
import {parseAst} from 'rolldown/parseAst';
import {createOauthAccountsApi} from '../../../src/api/oauth-accounts.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/onboarding-page-before-typescript.json',import.meta.url),'utf8'));
const aliases={_te:'OnboardingTaskEditor',Bte:'OnboardingQueueConfig',z0:'OnboardingSection',p6:'OnboardingGroups',x6:'OnboardingPolicy',l_:'OnboardingHint',Ql:'OnboardingStatistic',Vo:'OnboardingAction',jte:'OnboardingBindingLogs'};
const names=Object.keys(aliases);
const file=new URL('../../../src/pages/onboarding/onboarding-components.tsx',import.meta.url);
const out=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(out.errors.length,0);
let source=out.code;
for(const node of parseAst(source).body.toReversed()){if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);else if(node.type==='ExportNamedDeclaration')source=source.slice(0,node.start)+source.slice(node.declaration.start);}
const shared={F:'ConsoleButton',bt:'ConsoleCheckbox',bi:'ConsoleToggle',te:'FieldLabel',nt:'ConsoleSelect',ge:'ConsoleInput',he:'ConsoleBadge',_r:'SegmentedControl'};
const hostNames=[...Object.values(shared),'Ck','Pf','Yk','m6','sS','i_','pd','ete','Pl'];
const hosts=Object.fromEntries(hostNames.map(name=>[name,props=>React.createElement('span',{'data-component':name},props.children)]));
function typeName(type){return typeof type==='string'?type:type===React.Fragment?'Fragment':hostNames.find(n=>hosts[n]===type)??Object.entries(aliases).find(([old,next])=>type?.name===old||type?.name===next)?.[0]??type?.name;}
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return{type:typeName(value.type),key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));return value;}
function htmlTree(node){if(Array.isArray(node))return node.map(htmlTree);if(!React.isValidElement(node))return node;if(typeof node.type==='function')return React.createElement('span',{'data-component':typeName(node.type),key:node.key},htmlTree(node.props.children));return React.createElement(node.type,{...node.props,key:node.key},...node.props.children===undefined?[]:[htmlTree(node.props.children)]);}
function equal(a,b){assert.deepEqual(plain(b),plain(a),'full tree/props');assert.equal(renderToStaticMarkup(htmlTree(b)),renderToStaticMarkup(htmlTree(a)),'unchanged DOM HTML');}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return[];return[...(typeName(node.type)===type?[node]:[]),...nodes(node.props.children,type)];}
function text(node){if(Array.isArray(node))return node.map(text).join('');if(React.isValidElement(node))return text(node.props.children);return node==null||typeof node==='boolean'?'':String(node);}
function button(node,label){const result=[...nodes(node,'ConsoleButton'),...nodes(node,'button')].find(x=>text(x)===label);assert.ok(result,label);return result;}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const policy={account_type:'max',weight:10,max_rpm:60,max_tpm:8000000,max_concurrent:5,max_sessions:10,session_ttl_seconds:3600,cooldown_seconds:60,max_retries:2};
const draft={id:'rule-a',name:'自动上号',enabled:true,condition_mode:'all',check_interval_seconds:'60',available_accounts_operator:'lt',min_available_accounts:'10',rpm_operator:'gt',min_rpm:'30',request_concurrency_operator:'gt',request_concurrency:'20',batch_size:'2',proxy_mode:'direct',manual_proxy_id:'',test_proxies_before_run:false,cc_template_id:'',group_ids:['g-a'],account_policy:policy,account_options:{clean:{systemRewriteRules:''}}};
const rule={...draft,min_available_accounts:10,min_rpm:30,request_concurrency:20,batch_size:2,check_interval_seconds:60};
const proxy={id:'proxy-a',name:'代理甲',scheme:'socks5',host:'proxy.local.test',port:1080,display_url:'socks5://proxy.local.test:1080',status:'active',health_status:'healthy',last_health_latency_ms:50,selectable:true,bound_account_count:1,bound_account_limit:5,weight:10,created_at:'2026-10-30',bound_accounts:[{name:'账号甲',status:'active'}]};
const proxyB={...proxy,id:'proxy-b',name:'代理乙',bound_account_count:0};
const preview={proxy_pool_size:2,candidates:[proxy,proxyB],assignments:[{index:0,proxy}]};
const templates=[{id:'template-a',name:'模板甲',source:'manual',is_default:true}];
const groups=[{id:'g-a',name:'甲组'},{id:'g-b',name:'乙组'}];
const event={id:'event-a',session_key_hint:'sk-hint',created_at:'2026-10-30T00:00:00Z',task_name:'任务甲',outcome:'success',proxy_display:'proxy.local.test',message:'完成 <&>',event_type:'prebind',queue_id:'queue-a',metadata:{simulated:false}};
function setup(modern,initial=[],behavior={}){
 const state=[...initial],refs=[],trace=[],effects=[],layouts=[],frames=[],proxyHooks=[];let stateIndex=0,refIndex=0,idIndex=0;
 const useState=initial=>{const i=stateIndex++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],next=>{state[i]=typeof next==='function'?next(state[i]):next;trace.push(['state',i,plain(state[i])]);}];};
 const useRef=initial=>{const i=refIndex++;return refs[i]??= {current:initial};};
 const context=vm.createContext({p:{useState,useRef,useId:()=>`hint-${idIndex++}`,useMemo:fn=>fn(),useCallback:fn=>fn,useEffect:(fn,deps)=>effects.push({fn,deps}),useLayoutEffect:(fn,deps)=>layouts.push({fn,deps})},n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,Fragment:React.Fragment,uy:{createPortal:(node,target)=>{assert.equal(target,'document-body');return node;}},Error,Number,Date,window:{innerWidth:behavior.width??1000,innerHeight:behavior.height??800,addEventListener:(...args)=>trace.push(['addEvent',...args.map(plain)]),removeEventListener:(...args)=>trace.push(['removeEvent',...args.map(plain)]),requestAnimationFrame(fn){frames.push(fn);trace.push(['requestFrame']);return frames.length;},cancelAnimationFrame:id=>trace.push(['cancelFrame',id])},document:{body:'document-body'},...hosts,...Object.fromEntries(Object.entries(shared).map(([old,next])=>[old,hosts[next]])),oauthAccountsResources:createOauthAccountsApi({async requestJson(path,options){trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);return preview;},async requestText(){throw Error('unexpected');}}),La:{clean:{systemRewriteRules:""}},zd:value=>value??{clean:{}},gy:value=>value.name+(value.is_default?' [默认]':''),Vk:config=>{proxyHooks.push(config);return {run:behavior.run??null,active:behavior.active??false,starting:behavior.starting??false,stopping:behavior.stopping??false,start:async value=>{trace.push(['start',value]);if(behavior.startError)throw behavior.startError;return{};},stop:async()=>{trace.push(['stop']);if(behavior.stopError)throw behavior.stopError;return{};}};},Jk:run=>'完成 '+run.id,df:status=>status});
 const helpers=fixture.filter(x=>x.name!=='Ste'&&!names.includes(x.name));
 vm.runInContext(helpers.map(x=>x.before).join('\n')+`;this.deps={Components:{${['Ck','Pf','Yk','m6','sS','i_','pd','ete','Pl'].join(',')}},Vk,Jk,mte,pte,fte,vte,iS,gy,xte,eN,LT,aS,Ml};`,context);
 vm.runInContext(modern?source+';this.methods=createOnboardingComponents(this.deps);':fixture.filter(x=>names.includes(x.name)).map(x=>x.before).join('\n')+`;this.methods={${names.join(',')}};`,context);
 return{state,refs,trace,effects,layouts,frames,proxyHooks,methods:context.methods,render(name,props){stateIndex=0;refIndex=0;idIndex=0;effects.length=0;layouts.length=0;proxyHooks.length=0;return context.methods[name](props);}};
}
const callback=(h,name)=>(...args)=>h.trace.push([name,...args.map(plain)]);
function props(h,changes={}){return{draft,tasks:[rule,{...rule,id:'rule-b',name:'规则乙'}],templates,groups,proxies:[proxy,proxyB],workerEnabled:true,onChange:callback(h,'change'),onPolicyChange:callback(h,'policy'),onGroupToggle:callback(h,'group'),onDeleteTask:callback(h,'delete'),busy:false,...changes};}
function config(h,changes={}){return{value:{proxy_mode:'direct',manual_proxy_id:null,assigned_proxy_id:null,test_proxies_before_run:false,cc_template_id:null,group_ids:['g-a'],account_policy:policy,account_options:{}},templates,groups,proxies:[proxy,proxyB],onChange:callback(h,'change'),onPolicyChange:callback(h,'policy'),onGroupToggle:callback(h,'group'),...changes};}
function compare(a,b,name,pa,pb){assert.deepEqual(plain(b.trace),plain(a.trace));assert.deepEqual(plain(b.state),plain(a.state));equal(a.render(name,pa),b.render(name,pb));}

test('onboarding nine component boundaries remain frozen and TypeScript source has explicit ports',()=>{
 assert.equal(names.length,9);for(const name of names){const entry=fixture.find(x=>x.name===name);assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);}
 const types=readFileSync(new URL('../../../src/pages/onboarding/onboarding-component-types.ts',import.meta.url),'utf8');assert.ok(!/\bany\b/.test(types));assert.ok(!/@ts-(?:ignore|nocheck)/.test(readFileSync(file,'utf8')));
});

test('rule editor preserves all modes/conditions/validation/expansion/worker disabled HTML and props',()=>{
 for(const expanded of [false,true])for(const requestOptions of [false,true])for(const mode of ['direct','manual','auto'])for(const changes of [{},{enabled:false,min_rpm:'',request_concurrency:''},{name:'',min_available_accounts:'',min_rpm:'',request_concurrency:''},{condition_mode:'any',id:null,group_ids:[]}]){
  const a=setup(false,[expanded,requestOptions]),b=setup(true,[expanded,requestOptions]);const change={draft:{...draft,proxy_mode:mode,...changes},workerEnabled:false,busy:true};equal(a.render('_te',props(a,change)),b.render('_te',props(b,change)));
 }
});

test('rule editor input/select/toggle/default callbacks, deletion and scroll animation cleanup stay identical',()=>{
 const a=setup(false,[true,true]),b=setup(true,[true,true]);for(const h of [a,b]){
  const p=props(h),tree=h.render('_te',p);
  for(const node of nodes(tree,'ConsoleInput'))if(node.props.onChange)node.props.onChange({target:{value:'12'}});
  for(const node of nodes(tree,'ConsoleSelect'))if(node.props.onChange){node.props.onChange({target:{value:'rule-b'}});node.props.onChange({target:{value:''}});}
  for(const node of nodes(tree,'ConsoleToggle')){node.props.onChange({target:{checked:false}});node.props.onChange({target:{checked:true}});}
  for(const node of nodes(tree,'SegmentedControl'))node.props.onChange('any');
  button(tree,'删除规则').props.onClick();
  for(const node of nodes(tree,'button'))if(node.props['aria-expanded']!==undefined)node.props.onClick();
  h.refs[0].current={scrollIntoView:options=>h.trace.push(['scrollIntoView',options])};const cleanup=h.effects[0].fn();h.frames.forEach(fn=>fn());cleanup();
 }compare(a,b,'_te',props(a),props(b));
});

test('queue configuration preserves direct/manual/auto preview, busy/progress/empty and errors HTML',()=>{
 for(const mode of ['direct','manual','auto'])for(const data of [null,preview,{proxy_pool_size:0,candidates:[],assignments:[]}])for(const busy of [false,true]){
  const a=setup(false,[data,busy,'','notice'],{run:{id:'run-a'},active:true}),b=setup(true,[data,busy,'','notice'],{run:{id:'run-a'},active:true});
  const pa=config(a),pb=config(b);pa.value.proxy_mode=pb.value.proxy_mode=mode;equal(a.render('Bte',pa),b.render('Bte',pb));
 }
});

test('automatic preview uses exact endpoint/body and retains success/empty/error selection and cleanup',async()=>{
 for(const response of [preview,{proxy_pool_size:0,candidates:[],assignments:[]},new Error('offline'),'raw'])for(const assigned of [null,'proxy-b','missing']){
  const runs=[];for(const modern of [false,true]){const h=setup(modern,[],{request(){if(response instanceof Error||typeof response==='string')throw response;return response;}}),p=config(h);p.value.proxy_mode='auto';p.value.assigned_proxy_id=assigned;h.render('Bte',p);h.effects[0].fn();await flush();assert.equal(h.state[1],false);assert.deepEqual(h.trace.find(x=>x[0]==='request'),['request','/admin/oauth-accounts/import-by-session-key/proxy-preview',{method:'POST',body:'{"session_key_count":1}'}]);runs.push([h,p]);}
  compare(runs[0][0],runs[1][0],'Bte',runs[0][1],runs[1][1]);
 }
});

test('queue controls retain manual binding, template reset, options, proxy switching/exclusion and searching',()=>{
 for(const query of ['', '代理乙', 'not found']){const a=setup(false,[preview,false,query,null]),b=setup(true,[preview,false,query,null]);for(const h of [a,b]){
  const p=config(h);p.value.proxy_mode='auto';p.value.assigned_proxy_id='proxy-a';let tree=h.render('Bte',p);
  for(const node of nodes(tree,'ConsoleSelect'))node.props.onChange({target:{value:'manual'}});
  nodes(tree,'ConsoleCheckbox')[0].props.onChange({target:{checked:true}});nodes(tree,'ConsoleInput')[0].props.onChange({target:{value:'代理乙'}});
  button(tree,'重试最少绑定').props.onClick();button(tree,'换一个').props.onClick();nodes(tree,'Pf')[0].props.onChange({clean:{keep:true}});
  p.value.proxy_mode='manual';tree=h.render('Bte',p);nodes(tree,'ConsoleSelect')[1].props.onChange({target:{value:'proxy-b'}});
 }compare(a,b,'Bte',config(a),config(b));}
});

test('proxy test start/stop/finished callbacks retain payloads, refresh and exact error notices',async()=>{
 for(const error of [null,new Error('denied'),'raw']){const a=setup(false,[preview,false,'',null],{startError:error}),b=setup(true,[preview,false,'',null],{startError:error});for(const h of [a,b]){const p=config(h);p.value.proxy_mode='auto';button(h.render('Bte',p),'测试全部 IP').props.onClick();await flush();h.proxyHooks[0].onFinished({id:'run-a'});await flush();}compare(a,b,'Bte',config(a),config(b));
  const c=setup(false,[preview,false,'',null],{run:{id:'run-a'},active:true,stopError:error}),d=setup(true,[preview,false,'',null],{run:{id:'run-a'},active:true,stopError:error});for(const h of [c,d]){const p=config(h);p.value.proxy_mode='auto';nodes(h.render('Bte',p),'Yk')[0].props.onStop();await flush();}compare(c,d,'Bte',config(c),config(d));
 }
});

test('section/groups/policy/statistic/actions retain markup, numeric fallback, callback payloads and disabled state',()=>{
 const a=setup(false),b=setup(true);
 for(const [name,p]of [['z0',{number:'01',title:'标题',caption:'说明',children:'<&>'}],['p6',{groups:[],selected:[],onToggle(){}}],['Ql',{label:'数值',value:12345,tone:'err'}],['Ql',{label:'数值',value:0,tone:'warn'}],['Vo',{label:'删除',children:'×',disabled:true,danger:true,onClick(){}}]])equal(a.render(name,p),b.render(name,p));
 for(const h of [a,b]){for(const node of nodes(h.render('p6',{groups,selected:['g-a'],onToggle:callback(h,'group')}),'ConsoleCheckbox'))node.props.onChange({target:{checked:true}});for(const node of nodes(h.render('x6',{policy:{...policy,max_rpm:NaN,weight:-1},onChange:callback(h,'policy')}),'ConsoleInput')){node.props.onChange({target:{value:'-4'}});node.props.onChange({target:{value:'bad'}});}}
 assert.deepEqual(plain(b.trace),plain(a.trace));equal(a.render('x6',{policy,onChange(){}}),b.render('x6',{policy,onChange(){}}));
});

test('session hint hover/focus and portal placement retain viewport clamping, above flip and listener cleanup',()=>{
 for(const box of [{left:20,top:20,bottom:40},{left:990,top:750,bottom:780}])for(const width of [200,1000]){
  const a=setup(false,[],{width}),b=setup(true,[],{width}),p={hint:'sk-hint',rows:[{label:'状态',value:'成功',tone:'success'},{label:'错误',value:null,tone:'error'}]};
  equal(a.render('l_',p),b.render('l_',p));for(const h of [a,b]){
   nodes(h.render('l_',p),'button')[0].props.onMouseEnter();h.refs[0].current={getBoundingClientRect:()=>box};h.refs[1].current={offsetHeight:240};let tree=h.render('l_',p);const cleanup=h.layouts[0].fn();tree=h.render('l_',p);const tip=nodes(tree,'div').find(n=>n.props.role==='tooltip');assert.ok(tip);assert.ok(tip.props.style.left>=12);cleanup();const button=nodes(tree,'button')[0];button.props.onMouseLeave();button.props.onFocus();button.props.onBlur();
  }compare(a,b,'l_',p,p);
 }
});

test('binding logs retain desktop/mobile empty/loading and real/simulated success/failure details',()=>{
 for(const loading of [false,true])for(const items of [[],[event],[{...event,outcome:'failed',message:'failed',task_name:null,proxy_display:null}],[{...event,metadata:{simulated:true}}]]){const a=setup(false),b=setup(true);equal(a.render('jte',{items,loading}),b.render('jte',{items,loading}));}
});
