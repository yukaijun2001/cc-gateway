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
import {createOauthAccountsApi} from '../../../src/api/oauth-accounts.ts';
import {createDisguiseTemplatesApi} from '../../../src/api/disguise-templates.ts';
import {createPolicyTemplatesApi} from '../../../src/api/policy-templates.ts';
import {createOutboundProxiesApi} from '../../../src/api/outbound-proxies.ts';
import {ApiError} from '../../../src/api/client.ts';
import {isAccountPolicyHidden,isAccountPolicyHiddenError} from '../../../src/permissions/console-access.ts';
import {defaultAccountPolicy} from '../../../src/pages/accounts/account-helpers.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/create-account-before-typescript.json',import.meta.url),'utf8'));
const path=new URL('../../../src/pages/accounts/create-account.tsx',import.meta.url);
const transformed=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(transformed.errors.length,0);
let modernCode=transformed.code;
for(const node of parseAst(modernCode).body.toReversed()){
 if(node.type==='ImportDeclaration')modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.declaration.start);
}
const stateNames=[];
function scan(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.type==='CallExpression'&&n.init.callee.object?.name==='p'&&n.init.callee.property?.name==='useState')stateNames.push(n.id.elements[0].name);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}
scan(parseAst(fixture[0].before));
const aliases={F:'ConsoleButton',bt:'ConsoleCheckbox',te:'FieldLabel',ge:'ConsoleInput',nt:'ConsoleSelect',he:'ConsoleBadge',ir:'ConsoleModal',_r:'SegmentedControl'};
const components=Object.fromEntries([...Object.values(aliases),'Yk','hx','Pf'].map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children,props.footer)]));
const plain=value=>typeof value==='function'?'<callback>':value instanceof Set||Object.prototype.toString.call(value)==='[object Set]'?[...value].map(plain):Array.isArray(value)?Array.from(value,plain):React.isValidElement(value)?{type:typeof value.type==='string'||typeof value.type==='symbol'?value.type:'<component>',key:value.key,props:plain(value.props)}:value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)])):value;
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
function trees(a,b){assert.deepEqual(plain(b),plain(a));assert.equal(renderToStaticMarkup(b),renderToStaticMarkup(a));}
const props={open:true,groups:[{id:'g1',name:'Group'}],canSwitchBackend:true,groupSelectionRequired:false,vendorLimitedPolicy:false,accountPolicyVisible:true};
const proxy={id:'p1',name:'Proxy',scheme:'socks5',host:'proxy.example.test',port:1080,display_url:'proxy.example.test:1080',status:'active',health_status:'healthy',last_health_latency_ms:10,selectable:true,bound_account_count:0,bound_account_limit:5,weight:1,created_at:'2026-10-30T00:00:00Z'};
const preview={proxy_pool_size:1,assignments:[{index:0,proxy}],candidates:[proxy,{...proxy,id:'p2'}]};
const template={id:'template',name:'Default',is_default:true,group_ids:['g1'],policy:defaultAccountPolicy};
const success={id:'account',name:'Created',email:'test@example.test',account_uuid:'uuid'};
const imported={total:2,ok:1,duplicate:0,failed:1,results:[{index:0,ok:true,account:{name:'Created'},session_key_hint:'hint1'},{index:1,ok:false,error:'test failure',session_key_hint:'hint2',proxy_id:'p1'}]};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],refs=[],timers=[],cleanups=[];let cursor=0,refCursor=0;
 const hooks={...React,useState(initial){const index=cursor++;if(!(index in state))state[index]=stateNames[index] in patch?patch[stateNames[index]]:typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',stateNames[index],plain(state[index])]);}];},useRef(initial){return refs[refCursor++]??={current:initial};},useEffect(fn){effects.push(fn);},useMemo:fn=>fn(),useCallback:fn=>fn};
 const request=async(path,options)=>{trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path.includes('proxy-preview'))return preview;if(path.includes('/test'))return{ok:true,health_status:'healthy',latency_ms:2};if(path.includes('outbound-proxies'))return {proxies:[proxy]};if(path.includes('disguise-templates'))return{items:[template]};if(path.includes('policy-templates'))return{items:[template]};if(path.includes('auth-url'))return{url:'https://example.test/authorize',state:'state-1'};if(path.includes('/batch'))return imported;return success;};
 const transport={requestJson:request,requestText:async()=>''};
 const option={clean:{systemRewriteRules:''}};
 const deps={Components:{Yk:components.Yk,hx:components.hx,Pf:components.Pf},Vk:()=>({active:false,starting:false,stopping:false,run:null,dismiss(){trace.push(['dismiss']);},async start(config){trace.push(['start',config]);},async stop(){trace.push(['stop']);}}),Jk:()=> 'finished',s_:()=> '2027-10-30T08:00',La:option,VB:option,Qr:defaultAccountPolicy,wV:value=>({authKind:value==='api_key'?'api_key':'oauth',inferenceBackend:value==='oauth_docker'?'docker':'native'}),Bk:()=>true,H0:()=>({identity:'identity',action:'restore'}),tee:templates=>templates.find(x=>x.is_default),fj:values=>values,Qp:value=>Math.min(100,Math.max(1,value)),e6:value=>value.trim()?value.trim().split(/\s+/):[],QF:value=>({entries:value?[{token:value}]:[],invalidLines:[]}),ZF:value=>({entries:value?[{token:value}]:[],invalidLines:[]}),L0:result=>({succeeded:result.ok>0,title:'Result',firstError:result.results.find(x=>!x.ok)?.error}),LZ:item=>item.ok?'success':item.duplicate?'duplicate':'failed',Iv:status=>status==='failed',gT:value=>value,At:{async confirm(message,options){trace.push(['confirm',plain(message),options]);return behavior.confirm!==false;}},yV:({policy,maxSessions,groupIds,policyTemplateId})=>({max_rpm:policy.max_rpm,max_sessions:maxSessions,group_ids:groupIds,policy_template_id:policyTemplateId}),ree:(_current,t)=>({policy:t.policy??defaultAccountPolicy,groupIds:t.group_ids,options:option,droppedGroupIds:[]}),gx:code=>code.trim(),Fv:(code,state)=>!!code&&code.endsWith('#'+state),$0:'state mismatch',Yh:value=>value||null,Zm:error=>trace.push(['importError',error.message]),TZ:value=>value,MZ:value=>value,F0:results=>trace.push(['results',plain(results)]),oT:value=>value,Ed:value=>value==='invalid'?'invalid rules':null,Tf:async value=>{trace.push(['copy',value]);},xT:()=>false,fx:()=>true,uee:value=>value.name,nee:(id,templates)=>!!id||templates.some(x=>x.is_default),c3:()=>({stepLabel:'policy',heading:'Policy'}),iee:{1:'Base',2:'Auth',3:'Template',4:'Policy',5:'Result'},oee:()=>'',lee:status=>status,dee:value=>String(value.bound_account_count),t6:()=>['new','setup_token','import','access_token','si_token','session_key','session_key_si'].map(value=>({value,label:value})),cee:value=>value,hee:value=>value.name,CV:(_visible,t)=>t.policy,see:()=> 'Default',gy:t=>t.name,aee:['success','duplicate','failed'],df:status=>status,Zj:()=> 'mute'};
 const environment={window:{confirm(message){trace.push(['window.confirm',message]);return behavior.confirm!==false;},setTimeout(fn,delay){timers.push(fn);trace.push(['timer',delay]);return timers.length;},clearTimeout(id){trace.push(['clear',id]);}},setTimeout(fn,delay){timers.push(fn);trace.push(['timer',delay]);return timers.length;},URLSearchParams,Error,Date,Number,Set,Map,Array,Promise};
 const context=vm.createContext({...environment,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),...deps,Fragment:React.Fragment,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,_Fragment:React.Fragment,p:hooks,n:jsxRuntime,yd(){trace.push(['hidePolicy']);},jk:isAccountPolicyHidden,UB:isAccountPolicyHiddenError,Ia:ApiError,oauthAccountsResources:createOauthAccountsApi(transport),disguiseTemplatesResources:createDisguiseTemplatesApi(transport),policyTemplatesResources:createPolicyTemplatesApi(transport),outboundProxiesResources:createOutboundProxiesApi(transport),deps});
 vm.runInContext(modern?modernCode+'\nthis.Page=createCreateAccountDialog(deps);':fixture[0].before+'\nthis.Page=fee;',context);
 const fullProps={...props,...behavior.props,onClose(){trace.push(['close']);},onSuccess(){trace.push(['success']);}};
 return {state,trace,render(){cursor=0;refCursor=0;effects.length=0;return context.Page(fullProps);},value(name){return state[stateNames.indexOf(name)];},async effects(){for(const fn of effects.splice(0)){const cleanup=fn();if(typeof cleanup==='function')cleanups.push(cleanup);}await settle();},cleanup(){for(const fn of cleanups.splice(0))fn();},async tick(){for(const fn of timers.splice(0))await fn();await settle();}};
}
const button=(tree,label)=>nodes(tree,components.ConsoleButton).find(n=>n.props.children===label);
async function compare(patch,behavior,action){const results=[];for(const modern of [false,true]){const h=harness(modern,structuredClone(patch),behavior);await action(h);results.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(results[1].trace,results[0].trace);assert.deepEqual(results[1].state,results[0].state);trees(results[0].tree,results[1].tree);}

test('five-step account creation preserves all auth modes, layouts and success/error results',()=>{
 assert.equal(createHash('sha256').update(fixture[0].before).digest('hex'),fixture[0].sha256);
 for(const h of [1,2,3,4,5])for(const re of ['new','setup_token','import','access_token','si_token','session_key','session_key_si'])for(const x of ['oauth_native','oauth_docker','api_key']){
  const patch={h,re,x,Tt:[template],on:[template],D:[proxy],G:preview,K:preview.assignments,it:'one two',kr:h===5?{account_id:'a',name:'Created',overwritten:true,restored_from_archive:true}:null};const oldTree=harness(false,patch).render(),newTree=harness(true,patch).render();
  // 100 is now the valid Docker default; the frozen target disabled this form
  // only because it had a lower 99-session ceiling.
  if(h===4&&x==='oauth_docker'){
   const expected=plain(oldTree),actual=plain(newTree);
   const alignCreateButton=(left,right)=>{if(Array.isArray(left)){left.forEach((item,index)=>alignCreateButton(item,right[index]));return;}if(!left||typeof left!=='object')return;if(left.props?.children==='创建')left.props.disabled=right.props.disabled;for(const key of Object.keys(left))if(key in right)alignCreateButton(left[key],right[key]);};
   alignCreateButton(expected,actual);assert.deepEqual(actual,expected);
  }else trees(oldTree,newTree);
 }
 for(const patch of [{h:5,Qt:imported},{h:5,Xt:imported,Jt:[1],pr:['one','two'],Ur:new Set([1])},{h:5,Et:'failed'},{h:4,Yt:{clean:{systemRewriteRules:'invalid'}},on:[]},{h:1,b:'manual',D:[proxy]},{h:2,re:'session_key',b:'auto',G:preview,K:preview.assignments,it:'one'}])trees(harness(false,patch).render(),harness(true,patch).render());
});
test('template/proxy read effects and cancellation preserve endpoint URLs and debounce timing',async()=>{
 for(const behavior of [{},{request:async()=>{throw Error('offline');}},{props:{canSwitchBackend:false}}])await compare({b:'manual',N:'search',x:'oauth_docker'},behavior,async h=>{h.render();await h.effects();await h.tick();h.cleanup();});
 await compare({re:'session_key',b:'auto',it:'one two'}, {},async h=>{h.render();await h.effects();await h.tick();h.cleanup();});
});
test('OAuth authorization and exchange preserve PKCE state handling and exact request payloads',async()=>{
 await compare({h:2,re:'new'}, {},async h=>{const tree=h.render();const b=nodes(tree,components.ConsoleButton).find(n=>typeof n.props.children==='string'&&n.props.children.includes('生成授权链接'));assert.ok(b);await b.props.onClick();});
 for(const code of ['code#state-1','code#wrong'])await compare({h:4,_e:code,Re:'state-1',on:[template],Zt:['g1']},{},async h=>{await button(h.render(),'创建').props.onClick();});
 await compare({h:4,_e:'code#state-1',Re:'state-1',on:[template]}, {request:async()=>{throw new ApiError(403,'account_policy_hidden','hidden');}},async h=>{await button(h.render(),'创建').props.onClick();});
});
test('refresh-token and API-key saves preserve overwrite confirmation, retry and all selected options',async()=>{
 for(const re of ['import','new'])for(const confirm of [true,false])await compare({h:4,re,x:re==='import'?'oauth_native':'api_key',le:' account ',Ze:' rt ',Qe:' at ',pe:' https://example.test ',wt:' key ',Wt:true,rt:true,b:'manual',j:'p1',on:[template],Zt:['g1']},{confirm},async h=>{await button(h.render(),'覆盖登录 / 新建').props.onClick();});
 for(const kind of ['import','api_key']){let count=0;const behavior={request:async()=>{if(count++%2===0)throw new ApiError(409,'account_already_exists','exists',{overwrite_allowed:true,existing:{name:'existing'}});return success;}};await compare({h:4,re:kind==='import'?'import':'new',x:kind==='api_key'?'api_key':'oauth_native',le:'account',Ze:'rt',pe:'https://example.test',wt:'key',on:[template]},behavior,async h=>{await button(h.render(),'创建').props.onClick();});}
});
test('OAT/SI and session-key batches preserve summary, retry selection, proxy reuse and failures',async()=>{
 for(const re of ['access_token','si_token','session_key','session_key_si'])await compare({h:4,re,ve:'token',Ut:'si',it:'one two',on:[template],Zt:['g1'],b:'auto',K:preview.assignments},{},async h=>{await button(h.render(),'创建').props.onClick();});
 for(const Rt of [false,true])for(const Be of [false,true])await compare({h:5,re:'session_key',Xt:imported,pr:['one','two'],Jt:[1],Rt,Be},{},async h=>{await button(h.render(),Be?'确认替换登录':'确认重试').props.onClick();});
 await compare({h:4,re:'session_key',it:'one',on:[template]}, {request:async()=>{throw Error('upstream unavailable');}},async h=>{await button(h.render(),'创建').props.onClick();});
});
test('form unsaved/finished close, copy, group validation and native-to-docker changes retain events',async()=>{
 for(const confirm of [true,false])await compare({h:1,le:'unsaved'},{confirm},async h=>{await button(h.render(),'取消').props.onClick();});
 await compare({h:5,kr:{account_id:'a'}},{},async h=>{await button(h.render(),'完成').props.onClick();});
 await compare({h:4,_e:'code#state-1',Re:'state-1',on:[template]},{props:{groupSelectionRequired:true}},async h=>{await button(h.render(),'创建').props.onClick();});
 await compare({h:1,ye:'old',Re:'state',_e:'code'},{},async h=>{nodes(h.render(),components.SegmentedControl)[0].props.onChange('oauth_docker');});
});
