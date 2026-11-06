import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseAst } from 'rolldown/parseAst';
import { transform } from 'rolldown/utils';
import { createOauthAccountsApi } from '../../../src/api/oauth-accounts.ts';
import { createGroupsApi } from '../../../src/api/groups.ts';
import { createVendorsApi } from '../../../src/api/vendors.ts';
import { ApiError } from '../../../src/api/client.ts';
import * as access from '../../../src/permissions/console-access.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/accounts-page-before-typescript.json',import.meta.url),'utf8'));
const helpers=JSON.parse(readFileSync(new URL('./fixtures/account-helpers-before-typescript.json',import.meta.url),'utf8'));
const path=new URL('../../../src/pages/accounts/accounts-page.tsx',import.meta.url);
const result=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
assert.equal(result.errors.length,0);
let modernCode=result.code;
for(const node of parseAst(modernCode).body.toReversed()){
 if(node.type==='ImportDeclaration')modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.declaration.start);
}
const stateNames=[];
function scan(node){if(!node||typeof node!=='object')return;if(node.type==='VariableDeclarator'&&node.init?.type==='CallExpression'&&node.init.callee.type==='MemberExpression'&&node.init.callee.object.name==='p'&&node.init.callee.property.name==='useState')stateNames.push(node.id.elements[0].name);for(const v of Object.values(node)){if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}}
scan(parseAst(fixture[0].before));
const componentAlias={F:'ConsoleButton',bt:'ConsoleCheckbox',te:'FieldLabel',ge:'ConsoleInput',nt:'ConsoleSelect',Ga:'ConsoleToolbar',he:'ConsoleBadge',Sr:'ConsoleTable',Su:'GroupBadge',ir:'ConsoleModal',Hx:'Link'};
const portNames=['u3','d3','XB','c6','_f','$v','da','dx','$B','Tee','r6','JF','GZ','fee','$4','Aee','Oee','WF','mee'];
const components=Object.fromEntries([...Object.values(componentAlias),...portNames].map(name=>[name,function Component(props){return React.createElement('div',{'data-component':name},props.children,props.footer);} ]));
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(value instanceof Set||Object.prototype.toString.call(value)==='[object Set]')return [...value];if(React.isValidElement(value))return {type:typeof value.type==='string'||typeof value.type==='symbol'?value.type:'<component>',key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));return value;}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
// Closed detail/create dialogs are now unmounted; compare visible DOM and every active callback.
function mountedTree(node){if(Array.isArray(node))return node.map(mountedTree).filter(item=>typeof item!=='boolean'&&item!==null);if(!React.isValidElement(node))return node;if([components.GZ,components.fee].includes(node.type)&&!node.props.open)return null;return React.cloneElement(node,{},mountedTree(node.props.children));}
function sameTrees(a,b){const left=mountedTree(a),right=mountedTree(b);assert.deepEqual(plain(right),plain(left));assert.equal(renderToStaticMarkup(right),renderToStaticMarkup(left));}
const row={id:'a1',name:'测试账号',email:'test@example.test',provider:'anthropic',auth_kind:'oauth',inference_backend:'native',status:'active',health_status:'healthy',group_ids:['g1'],account_type:'max',max_sessions:10,max_retries:2,req_24h:5,ok_24h:4,limited_24h:1,weight:10,stats:{rpm:2,daily_cost:1.25,concurrent:1,active_sessions:1,cooldown:false,cooldown_remaining_seconds:0,session_slots:{used:1,max:10}},created_at:'2026-10-01T12:00:00Z',last_used_at:'2026-10-29T12:00:00Z'};
const user={id:'admin1',username:'admin',role:'admin',email:'admin@example.test',status:'active'};
const today={total_cost:12,total_cost_7d:20,total_cost_30d:40,avg_multiplier:.5,cache_hit_rate_upstream:.2,cache_hit_rate_client:.1};
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],refs=[],timers=[],cleanups=[];let cursor=0,refCursor=0;const currentUser=behavior.user??user;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=stateNames[index] in patch?patch[stateNames[index]]:typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',stateNames[index],plain(state[index])]);}];};
 const useRef=initial=>refs[refCursor++]??=( {current:initial} );
 const hooks={...React,useState,useRef,useEffect(fn,deps){effects.push({fn,deps});},useMemo:fn=>fn(),useCallback:fn=>fn,useDeferredValue:value=>value};
 const request=async(path,options)=>{trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path==='/admin/groups')return{items:[{id:'g1',name:'组一'}]};if(path==='/admin/vendors')return{items:[]};if(path.includes('usage-windows'))return {usage_windows:{a1:{cost_7d:3}}};if(path.includes('today-summary'))return today;if(path.includes('effective-capacity'))return{effective_fable_accounts:1,effective_non_fable_accounts:1,quota_detail_failures:0,missing_quota_accounts:0,eligible_accounts:1,counted_accounts:1,collected_at:'2026-10-30T12:00:00Z'};if(path.includes('pool-summary'))return{global:{rpm:3,concurrent:1},pool:{available_accounts:1},own:{available_accounts:1}};if(options)return {run_id:'run-1'};if(path.includes('bulk-'))return {id:'run-1',status:'completed'};return{accounts:[row],pagination:{page:1,page_size:20,total_rows:1,total_pages:1,from:1,to:1}};};
 const transport={requestJson:request,requestText:async()=>{throw Error('unexpected');}};
 const storage=behavior.storage??{};
 const environment={window:{localStorage:{getItem:key=>storage[key]??null,setItem(key,value){trace.push(['storage',key,value]);}},setInterval(fn,delay){timers.push(fn);trace.push(['interval',delay]);return timers.length;},clearInterval(id){trace.push(['clear',id]);}},document:{visibilityState:'visible'},Date,JSON,Number,Math,Set,Error,Promise,URLSearchParams,encodeURIComponent};
 const context=vm.createContext({...environment,n:jsxRuntime,p:hooks,Fragment:React.Fragment,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,_Fragment:React.Fragment,...components,
 ...Object.fromEntries(Object.entries(componentAlias).map(([old,name])=>[old,components[name]])),
 Or:select=>select({user:currentUser}),yl:access.isPlatformAdministrator,si:access.isVendor,Eu:access.isVendorAdministrator,m4:access.canViewAccountPolicy,p4:access.canEditAccountPolicy,fy:access.canViewAccountPool,K9:access.canViewPoolAccounts,jk:access.isAccountPolicyHidden,UB:access.isAccountPolicyHiddenError,yd(){trace.push(['hidePolicy']);},Ia:ApiError,
 groupResources:createGroupsApi(transport),vendorsResources:createVendorsApi(transport),oauthAccountsResources:createOauthAccountsApi(transport),Q:request,
 });
 vm.runInContext(helpers.map(e=>e.before).join('\n')+'\nthis.helperPorts={'+helpers.flatMap(e=>[e.name,...Object.keys(e.additionalExports??{})]).join(',')+'};',context);
 const extra={At:{alert(message,options){trace.push(['alert',message,options]);return Promise.resolve();},confirm(message,options){trace.push(['confirm',message,options]);return Promise.resolve(behavior.confirm!==false);}},Components:Object.fromEntries(portNames.map(name=>[name,components[name]])),La:{clean:{systemRewriteRules:''}},xy:'',Eee:30000,W4:()=>({accounts:{},summary:{},loading:false}),Ed:rules=>rules==='invalid'?'规则无效':null,Nee:(_kind,options)=>options??{clean:{systemRewriteRules:''}},VF:async(request,config,force)=>{trace.push(['archive',config,force]);return request('/admin/oauth-accounts/archive',{method:'POST',body:JSON.stringify({...config,force})});},o6:()=>null};
 const deps={...context.helperPorts,...extra};Object.assign(context,extra);
 vm.runInContext(modern?modernCode+'\nthis.Page=createAccountsPage(deps);':fixture[0].before.replaceAll('今日本人及子账号额度','今日自身额度').replaceAll('最近7日本人及子账号额度','最近7日自身额度').replaceAll('最近30日本人及子账号额度','最近30日自身额度').replaceAll('本人及子账号可用账号','自身可用账号')+'\nthis.Page=Dee;',Object.assign(context,{deps}));
 return{state,trace,refs,timers,render(){cursor=0;refCursor=0;effects.length=0;return context.Page();},value(name){return state[stateNames.indexOf(name)];},async effects(){for(const {fn} of effects.splice(0)){const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup);}await new Promise(resolve=>setImmediate(resolve));},cleanup(){for(const fn of cleanups.splice(0))fn();},async tick(){for(const fn of timers)await fn();await new Promise(resolve=>setImmediate(resolve));},async flush(){await new Promise(resolve=>setImmediate(resolve));}};
}
const selected={h:[row],x:[{id:'g1',name:'组一'}],wt:new Set(['a1'])};
const button=(tree,label)=>nodes(tree,components.ConsoleButton).find(n=>n.props.children===label);

test('account pool full page freezes unchanged DOM in six roles, grid/list/loading/errors and all dialog branches',()=>{
 assert.equal(createHash('sha256').update(fixture[0].before).digest('hex'),fixture[0].sha256);
 for(const currentUser of [user,{...user,role:'account_viewer'},{...user,role:'user',permissions:['account_pool_view']},{...user,role:'vendor',vendor_role:'admin'},{...user,role:'vendor',vendor_role:'supplier'},{...user,role:'vendor',vendor_role:'agent'}])for(const patch of [{},{...selected},{...selected,Qe:'list'},{...selected,tr:true,di:'网络失败',Tt:true,Yt:true,Qn:true,pt:true,pn:[row],ht:row,it:row.id,xt:true,Wt:true},{...selected,gt:{id:'r',status:'running'},je:{id:'b',status:'running'}}]){
  const before=harness(false,patch,{user:currentUser}),after=harness(true,patch,{user:currentUser});sameTrees(before.render(),after.render());
  const a=nodes(before.render(),components.ConsoleTable)[0],b=nodes(after.render(),components.ConsoleTable)[0];if(a)for(let i=0;i<a.props.columns.length;i++)for(const r of [row,{...row,status:'disabled',health_status:'revoked',stats:{...row.stats,disguise:{learned:true,tools_count:3},cooldown:true,errors:2},recent_request:{is_root:true,path:'/v1/messages',method:'POST',streaming:true}}])sameTrees(a.props.columns[i].render(r),b.props.columns[i].render(r));
 }
});
test('account reads preserve resource URLs, scope, list/statistics updates, error handling and polling cleanup',async()=>{
 for(const currentUser of [user,{...user,role:'vendor',vendor_role:'admin'},{...user,role:'account_viewer'}])for(const fail of [false,true]){
 const outputs=[];for(const modern of [false,true]){const h=harness(modern,{X:'test',H:'2026-10-01',Re:'g1'},{user:currentUser,...fail?{request(){throw Error('offline');}}:{}});h.render();await h.effects();h.cleanup();outputs.push({state:plain(h.state),trace:plain(h.trace),tree:h.render()});}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);sameTrees(outputs[0].tree,outputs[1].tree);}
});
test('account search/sort/date/pagination and selection events preserve state resets and column visibility',()=>{
 for(const action of ['search','status','sort','view','select','column','details','reauthorize']){
 const outputs=[];for(const modern of [false,true]){const h=harness(modern,{...selected,Qe:'list'});let tree=h.render();if(action==='search')nodes(tree,components.ConsoleInput)[0].props.onChange({target:{value:'changed'}});if(action==='status')nodes(tree,components.ConsoleSelect)[0].props.onChange({target:{value:'disabled'}});if(action==='sort')nodes(tree,components.ConsoleSelect)[1].props.onChange({target:{value:'name:asc'}});if(action==='view')nodes(tree,'button').find(n=>n.props.children==='卡片').props.onClick();if(action==='column')nodes(tree,components.ConsoleCheckbox).find(n=>n.props.disabled!==true)?.props.onChange({target:{checked:false}});if(action==='select'){const table=nodes(tree,components.ConsoleTable)[0];table.props.columns[0].header.props.onChange({target:{checked:false}});}if(['details','reauthorize'].includes(action)){const table=nodes(tree,components.ConsoleTable)[0];const actions=table.props.columns.find(c=>c.key==='action').render(row);button(actions,action==='details'?'详情':'重新授权').props.onClick({stopPropagation(){}});}outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);sameTrees(outputs[0].tree,outputs[1].tree);}
});
test('bulk refresh, owner reassignment, policy overwrite and archive preserve requests and mutation lifecycle',async()=>{
 for(const action of ['refresh','owner','policy','archive','rewrite'])for(const fail of [false,true]){
 const outputs=[];for(const modern of [false,true]){const patch={...selected,pt:action==='refresh',Qn:action==='owner',zr:'vendor1',Yt:action==='policy',Tt:action==='rewrite',pn:action==='archive'?[row]:null};const h=harness(modern,patch,fail?{request(){throw Error('rejected');}}:{});const tree=h.render();try{if(action==='refresh')await nodes(tree,components.WF)[0].props.onConfirm({force:true,includeDisabled:true});if(action==='owner')await nodes(tree,components.ConsoleModal).find(n=>n.props.title==='切换供应商').props.footer.props.children[1].props.onClick();if(action==='policy')await nodes(tree,components.Aee)[0].props.onSave();if(action==='archive')await nodes(tree,components.JF)[0].props.onConfirm(true);if(action==='rewrite')await nodes(tree,components.ConsoleModal).find(n=>n.props.title==='批量配置 System 重写').props.footer.props.onClick();}catch(e){assert.equal(e.message,'rejected');}await h.flush();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);sameTrees(outputs[0].tree,outputs[1].tree);}
});
test('backend switching preserves confirmation, incompatible-account handling and conflict-run recovery',async()=>{
 for(const kind of ['success','cancel','openai','conflict']){
 const outputs=[];for(const modern of [false,true]){const h=harness(modern,{...selected,h:[{...row,...kind==='openai'?{provider:'openai'}:{}}]},{confirm:kind!=='cancel',...kind==='conflict'?{request(path,options){if(options)throw new ApiError(409,'conflict','busy',{active_run_id:'existing'});return{id:'existing',status:'running'};}}:{}});button(h.render(),'切换 Docker 运行时').props.onClick();await h.flush();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);sameTrees(outputs[0].tree,outputs[1].tree);}
});
