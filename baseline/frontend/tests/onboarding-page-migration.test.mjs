import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseAst} from 'rolldown/parseAst';
import {transform} from 'rolldown/utils';
import {createOnboardingApi} from '../../../src/api/onboarding.ts';
import {createDisguiseTemplatesApi} from '../../../src/api/disguise-templates.ts';
import {createOutboundProxiesApi} from '../../../src/api/outbound-proxies.ts';
import {createGroupsApi} from '../../../src/api/groups.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/onboarding-page-before-typescript.json',import.meta.url),'utf8'));
const path=new URL('../../../src/pages/onboarding/onboarding.tsx',import.meta.url);
const transformed=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(transformed.errors.length,0);
let modernCode=transformed.code;
for(const node of parseAst(modernCode).body.toReversed()){
 if(node.type==='ImportDeclaration')modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.declaration.start);
}
const stateNames=[];
function scan(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.type==='CallExpression'&&n.init.callee.object?.name==='p'&&n.init.callee.property?.name==='useState')stateNames.push(n.id.elements[0].name);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}
scan(parseAst(fixture[0].before));
const aliases={F:'ConsoleButton',bt:'ConsoleCheckbox',nt:'ConsoleSelect',he:'ConsoleBadge',_r:'SegmentedControl',ir:'ConsoleModal',Hx:'Link'};
const names=['Xee','Pl','ite','pd','a_','lte','i_','ste','kT','tp','Zee','ate','f6','jT','tte','wT','ST','Bte','Ck','Ql','Vo','_te','bd','jte','l_'];
const components=Object.fromEntries([...Object.values(aliases),...names].map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children,props.footer)]));
const plain=value=>typeof value==='function'?'<callback>':value instanceof Set||Object.prototype.toString.call(value)==='[object Set]'?[...value].map(plain):Array.isArray(value)?Array.from(value,plain):React.isValidElement(value)?{type:typeof value.type==='string'||typeof value.type==='symbol'?value.type:'<component>',key:value.key,props:plain(value.props)}:value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)])):value;
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
const text=node=>Array.isArray(node)?node.map(text).join(''):React.isValidElement(node)?text(node.props.children):typeof node==='string'||typeof node==='number'?String(node):'';
function trees(a,b){assert.deepEqual(plain(b),plain(a));assert.equal(renderToStaticMarkup(b),renderToStaticMarkup(a));}
const item={id:'q1',session_key_hint:'sk-test-1',status:'failed',attempt_count:2,task_name:'Rule',bound_proxy_display:'proxy.example.test',last_error:'failed',config:{proxy_mode:'auto',group_ids:['g1']},created_at:'2026-10-30T00:00:00Z',updated_at:'2026-10-30T00:00:00Z'};
const rule={id:'r1',name:'Rule',enabled:true,condition_mode:'all',check_interval_seconds:60,min_available_accounts:10,min_rpm:null,request_concurrency:null,batch_size:1,proxy_mode:'direct',test_proxies_before_run:false,group_ids:['g1'],account_policy:{max_rpm:60},account_options:{}};
const run={id:'run1',task_name:'Rule',status:'failed',requested_count:2,progress_done:2,progress_total:2,succeeded_count:1,failed_count:1,started_at:'2026-10-30T00:00:00Z',finished_at:null,last_error:'test'};
const event={id:'event1',session_key_hint:'sk-test-1',task_name:'Rule',outcome:'failed',message:'test',created_at:'2026-10-30T00:00:00Z',metadata:{}};
const helperNames=fixture.filter(x=>!['Ste','_te','Bte','z0','p6','x6','l_','Ql','Vo','jte'].includes(x.name));
const depsNames='OT,mT,pT,s6,XZ,yte,np,G0,At,Up,eee,wte,DT,ET,MT,K0,PT,df,Zj,sp,ip,ap,Uv,Ml,AT,TT,QZ,ZZ,Cte'.split(',');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],timers=[],intervals=[],cleanups=[];let cursor=0;
 const hooks={...React,useState(initial){const index=cursor++;if(!(index in state))state[index]=stateNames[index] in patch?patch[stateNames[index]]:typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',stateNames[index],plain(state[index])]);}];},useEffect(fn){effects.push(fn);},useMemo:fn=>fn(),useCallback:fn=>fn};
 const request=async(path,options)=>{trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path.includes('/queue?'))return{items:[item],page:1,total:1,total_pages:1,status_counts:{failed:1}};if(path.endsWith('/tasks'))return{items:[rule],automatic_worker_enabled:true};if(path.includes('/runs?'))return{items:[run]};if(path.includes('/queue-events?'))return{items:[event]};if(path.includes('outbound-proxies'))return{proxies:[]};if(path.endsWith('/queue'))return{inserted:1,duplicate:0,invalid:0};if(path.endsWith('/prebind'))return{item:{...item,status:'pending'}};if(path.endsWith('/retry'))return{queued:1,retried:1,proxy_failed:0};if(path.endsWith('/queue/delete'))return{deleted:1,not_deleted:0};return{items:[],ok:true};};
 const transport={requestJson:request,requestText:async()=>''};
 const environment={window:{setTimeout(fn,delay){timers.push(fn);trace.push(['timer',delay]);return timers.length;},clearTimeout(id){trace.push(['clearTimeout',id]);},setInterval(fn,delay){intervals.push(fn);trace.push(['interval',delay]);return intervals.length;},clearInterval(id){trace.push(['clearInterval',id]);}},Error,Date,Number,Set,Map,Array,Promise,JSON,encodeURIComponent};
 const context=vm.createContext({...environment,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),Fragment:React.Fragment,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,_Fragment:React.Fragment,p:hooks,n:jsxRuntime,La:{clean:{systemRewriteRules:''}},zd:value=>value??{clean:{systemRewriteRules:''}},df:status=>'status:'+status,Zj:status=>'tone:'+status,At:{async confirm(message,options){trace.push(['confirm',plain(message),options]);return behavior.confirm!==false;}},onboardingResources:createOnboardingApi(transport),groupResources:createGroupsApi(transport),disguiseTemplatesResources:createDisguiseTemplatesApi(transport),outboundProxiesResources:createOutboundProxiesApi(transport)});
 vm.runInContext(helperNames.map(x=>x.before).join('\n')+'\nthis.deps={'+depsNames.join(',')+'};',context);
 context.deps.Components=components;
 vm.runInContext(modern?modernCode+'\nthis.Page=createOnboardingPage(deps);':fixture[0].before+'\nthis.Page=Ste;',context);
 return {state,trace,render(){cursor=0;effects.length=0;return context.Page();},value(name){return state[stateNames.indexOf(name)];},async effects(){for(const fn of effects.splice(0)){const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup);}await settle();},cleanup(){for(const fn of cleanups.splice(0))fn();},async tick(){for(const fn of timers.splice(0))await fn();await settle();},async poll(){for(const fn of intervals)await fn();await settle();}};
}
function button(tree,label){return nodes(tree,components.ConsoleButton).find(n=>text(n)===label);}
async function compare(patch,behavior,action){const results=[];for(const modern of [false,true]){const h=harness(modern,structuredClone(patch),behavior);await action(h);await settle();results.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(results[1].trace,results[0].trace);assert.deepEqual(results[1].state,results[0].state);trees(results[0].tree,results[1].tree);}
test('onboarding queue/rules/logs preserve frozen trees for loading, failures and dialogs',()=>{
 assert.equal(createHash('sha256').update(fixture[0].before).digest('hex'),fixture[0].sha256);
 for(const e of ['queue','rules','logs'])for(const V of [true,false])for(const enabled of [true,false]){const patch={e,V,$:enabled,m:[item,{...item,id:'q2',status:'running'}],O:[rule],S:[run],M:[event]};trees(harness(false,patch).render(),harness(true,patch).render());}
 for(const patch of [{Me:true,We:'one\ntwo\none',Te:'r1',O:[rule]},{Z:item},{q:['q1','q2'],ke:true},{$e:true},{H:'failure',ue:'success',r:'failed',i:'proxy_failed',m:[item],ct:new Set(['q1'])}])trees(harness(false,patch).render(),harness(true,patch).render());
});
test('onboarding read/poll/debounce effects preserve URLs, cancellation and partial read failures',async()=>{
 for(const behavior of [{},{request:async()=>{throw Error('offline')}}])await compare({o:' search ',g:2},behavior,async h=>{h.render();await h.effects();await h.tick();await h.poll();h.cleanup();});
});
test('onboarding import preserves deduplication, rule association and queue transition',async()=>{
 for(const failure of [false,true])await compare({Me:true,We:'one\ntwo\none',Te:'r1',O:[rule]},failure?{request:async()=>{throw Error('enqueue failed')}}:{},async h=>{const b=nodes(h.render(),components.ConsoleButton).find(n=>text(n).includes('入队')&&n.props.variant==='primary');assert.ok(b);await b.props.onClick();});
});
test('onboarding queue prebind, selection, config save and single deletion preserve events',async()=>{
 for(const label of ['预绑定 IP','删除'])for(const confirm of [true,false])await compare({V:false,m:[{...item,status:'proxy_failed'}],Z:item},{confirm},async h=>{const a=nodes(h.render(),components.Vo).find(n=>n.props.label===label);assert.ok(a);await a.props.onClick();});
 await compare({V:false,m:[item],Z:item},{},async h=>{await button(h.render(),'保存配置').props.onClick();});
 await compare({V:false,m:[item]},{},async h=>{nodes(h.render(),components.ConsoleCheckbox).find(n=>n.props['aria-label']==='选择当前筛选中的全部非运行项').props.onChange({target:{checked:true}});});
});
test('onboarding retries and bulk delete preserve confirmation and rebind payload',async()=>{
 for(const ke of [false,true])await compare({q:['q1'],ke},{},async h=>{await button(h.render(),'确认重试').props.onClick();});
 for(const confirm of [true,false])await compare({m:[item],ct:new Set(['q1'])},{confirm},async h=>{await button(h.render(),'删除所选 · 1').props.onClick();});
});
test('onboarding task save/delete/cancel preserve exact request and confirmation paths',async()=>{
 await compare({e:'rules',V:false,O:[rule]},{},async h=>{nodes(h.render(),'button').find(n=>text(n).includes('Rule')).props.onClick();await button(h.render(),'保存更改').props.onClick();});
 for(const confirm of [true,false])await compare({$e:true,O:[rule]},{confirm},async h=>{const editor=nodes(h.render(),components._te)[0];editor.props.onChange({...editor.props.draft,id:'r1',name:'Edited'});nodes(h.render(),components._te)[0].props.onDeleteTask();});
});
