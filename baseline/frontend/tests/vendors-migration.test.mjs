import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseAst} from 'rolldown/parseAst';
import {transform} from 'rolldown/utils';
import {createVendorsApi} from '../../../src/api/vendors.ts';
import {createPolicyTemplatesApi} from '../../../src/api/policy-templates.ts';
import {createDisguiseTemplatesApi} from '../../../src/api/disguise-templates.ts';
import {createOutboundProxiesApi} from '../../../src/api/outbound-proxies.ts';
import {createGroupsApi} from '../../../src/api/groups.ts';
import {isVendorAdministrator as Eu,isVendorAgent} from '../../../src/permissions/console-access.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/vendors-page-before-typescript.json',import.meta.url),'utf8'));
async function compile(file){const path=new URL('../../../src/pages/vendors/'+file,import.meta.url);const result=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.deepEqual(result.errors,[]);let code=result.code;for(const n of parseAst(code).body.toReversed()){if(n.type==='ImportDeclaration')code=code.slice(0,n.start)+code.slice(n.end);else if(n.type==='ExportNamedDeclaration'&&n.declaration)code=code.slice(0,n.start)+code.slice(n.declaration.start);}return code;}
const modernCode=await compile('vendors.tsx'),supportCode=await compile('vendor-support.tsx');
const stateNames=[];function scan(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.type==='CallExpression'&&n.init.callee.object?.name==='p'&&n.init.callee.property?.name==='useState')stateNames.push(n.id.elements[0].name);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}scan(parseAst(fixture[0].before));
const aliases={F:'ConsoleButton',bt:'ConsoleCheckbox',nt:'ConsoleSelect',he:'ConsoleBadge',ge:'ConsoleInput',te:'FieldLabel',Ga:'ConsoleToolbar',ir:'ConsoleModal'};
const components=Object.fromEntries([...Object.values(aliases),'ck','dx','_f','yB','bB','_B','pbe'].map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children,props.footer)]));
const plain=value=>typeof value==='function'?'<callback>':Array.isArray(value)?Array.from(value,plain):React.isValidElement(value)?{type:typeof value.type==='string'||typeof value.type==='symbol'?value.type:'<component>',key:value.key,props:plain(value.props)}:value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)])):value;
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
const text=node=>Array.isArray(node)?node.map(text).join(''):React.isValidElement(node)?text(node.props.children):typeof node==='string'||typeof node==='number'?String(node):'';
const trees=(a,b)=>{assert.deepEqual(plain(b),plain(a));assert.equal(renderToStaticMarkup(b),renderToStaticMarkup(a));};
const usage={today:{opus:1,fable:2},five_hour:{opus:3,fable:4},seven_day:{opus:5,fable:6},thirty_day:{opus:7,fable:8}};
const vendor={id:'v1',username:'Vendor',email:'v@example.test',status:'active',vendor_role:'standard',parent_vendor_id:'v2',parent_vendor_name:'Parent',agent_id:'a1',agent_name:'Agent',account_count:2,proxy_count:1,created_at:'2026-10-01T00:00:00Z',usage:{today_cost:'1.25',cost_7d:9,cost_30d:20},model_usage:usage,group_ids:['g1'],policy_template_ids:['p1'],cc_template_ids:['c1'],proxy_ids:['ip1'],creation_counts:{self_created:2,children_created:0,total_created:2,unknown_current:1,parent_unknown:1}};
const owners=[vendor,{...vendor,id:'v2',username:'Parent',vendor_role:'admin'},{...vendor,id:'a1',username:'Agent',vendor_role:'agent',agent_member_count:2}];
const depsNames='Nk,qw,gbe,v4,Yo,hbe,Op,fbe,mbe,OI,yK,wK,Ek,gf,sj,vbe,ij,BV,ox,kk,mK,bK,jK,vA,_4,my,vendorOwnershipLine,Gw,xbe,BB,DI'.split(',');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],refs=[];let cursor=0,refCursor=0;
 const hooks={...React,useState(initial){const index=cursor++;if(!(index in state))state[index]=stateNames[index] in patch?patch[stateNames[index]]:typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',stateNames[index],plain(state[index])]);}];},useRef(value){return refs[refCursor++]??(refs[refCursor-1]={current:value});},useEffect(fn){effects.push(fn);},useMemo:fn=>fn(),useCallback:fn=>fn};
 const request=async(path,options)=>{trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path.startsWith('/admin/vendors'))return options?.method?{...vendor,changed:1,children_followed:2}:{items:owners,creation_summary:vendor.creation_counts,account_policy_manage:{can_delegate:true,ceiling:'edit'},model_usage_generated_at:'2026-10-30T00:00:00Z'};if(path.includes('outbound-proxies'))return{proxies:[{id:'ip1',name:'Proxy',display_url:'proxy.example.test'}],total:1};if(path.includes('groups'))return[{id:'g1',name:'Group',vendor_assignable:true}];return{items:[]};};
 const transport={requestJson:request,requestText:async(path,options)=>{trace.push(['text',path,options]);return 'csv-data';}};
 const base={p:hooks,n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,_Fragment:React.Fragment,Fragment:React.Fragment,Error,Date,JSON,Set,Map,URLSearchParams,Blob,URL:{createObjectURL(){trace.push(['objectUrl']);return 'blob:test'},revokeObjectURL(url){trace.push(['revoke',url])}},document:{createElement(){return{href:'',download:'',click(){trace.push(['download',this.download]);},remove(){trace.push(['remove']);}}}},window:{localStorage:{getItem:()=>behavior.stored??null,setItem:(...args)=>trace.push(['storage',...args])},setTimeout(fn,delay){trace.push(['timer',delay]);return 1},clearTimeout(id){trace.push(['clearTimer',id])}},...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),ai:()=>value=>trace.push(['navigate',value]),Ud:()=>[new URLSearchParams(behavior.query??''),(value,options)=>trace.push(['query',value,options])],Or:selector=>selector({user:behavior.user??{id:'u1',role:'admin'}}),Eu,isVendorAgent,my:role=>role==='agent'?'总代理':role==='admin'?'供应商管理员':'普通供应商',nj:{hidden:'隐藏',view:'可见',edit:'编辑'},vendorsResources:createVendorsApi(transport),policyTemplatesResources:createPolicyTemplatesApi(transport),disguiseTemplatesResources:createDisguiseTemplatesApi(transport),outboundProxiesResources:createOutboundProxiesApi(transport),groupResources:createGroupsApi(transport),c4:transport.requestText};
 base.document.body={appendChild:()=>trace.push(['append'])};
 const context=vm.createContext(base);
 if(modern)vm.runInContext(supportCode+'\nObject.assign(globalThis,createVendorSupport({my,nj}));',context);else vm.runInContext(fixture.slice(1).map(x=>x.before).join('\n'),context);
 vm.runInContext('this.deps={'+depsNames.join(',')+'};',context);
 // Shared UI is checked separately below; use the same stable component identities here.
 Object.assign(context,components);context.deps.Components=components;
 vm.runInContext(modern?modernCode+'\nthis.Page=createVendorsPage(deps);':fixture[0].before.replace('[Hr, ht] = p.useState(!0)','[Hr, ht] = p.useState(!1)').replaceAll('ht(!0)','ht(!1)').replaceAll('总代理可以查看并管理名下全部供应商。','总代理可以管理名下全部供应商，但不能查看他们的账号数据。').replace('可选；上级可以查看该供应商的账号与用量，并管理其登录信息和状态','可选；上级可以管理其登录信息和状态，但不能查看该供应商的账号与用量。').replace('勾选后可查看全平台可用账号、总池 RPM 和总池并发；不勾选只看自己的。供应商管理员即使不勾选也能看子账号的可用账号。','勾选后可查看全平台无归属的可用账号、总池 RPM 和总池并发；不勾选时只看自己名下的账号，看不到下级或其他供应商的账号。')+'\nthis.Page=_be;',context);
 return {context,trace,state,render(){cursor=0;refCursor=0;effects.length=0;return context.Page();},value(name){return state[stateNames.indexOf(name)];},async effects(){for(const fn of effects.splice(0))fn();await settle();}};
}
const button=(tree,label)=>nodes(tree,components.ConsoleButton).find(n=>text(n)===label);
async function compare(patch,behavior,action){const outputs=[];for(const modern of [false,true]){const h=harness(modern,structuredClone(patch),behavior);await action(h);await settle();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);trees(outputs[0].tree,outputs[1].tree);}
test('vendors preserve six-role, permissions, loading/errors, ownership and all dialog trees',()=>{
 for(const user of [{role:'admin'},{role:'vendor',vendor_role:'agent'},{role:'vendor',vendor_role:'admin'},{role:'vendor',vendor_role:'standard'},{role:'user'},{role:'reseller'}])for(const V of [null,'create','edit','password']){const patch={m:owners,k:false,Rt:false,V,X:vendor,jt:{can_delegate:true,ceiling:'view'}};trees(harness(false,patch,{user}).render(),harness(true,patch,{user}).render());}
 for(const patch of [{k:true},{M:'load failed',S:'usage failed'},{Zt:vendor,kr:[{id:'ip1',name:'Proxy'}],Xt:51,Ar:['ip1']},{m:owners,H:['v1'],We:true},{V:'edit',X:owners[2],o:'agent',Cn:'disabled',applyToMembers:true}])trees(harness(false,patch).render(),harness(true,patch).render());
});
test('vendors load base/usage/options independently and retain failure/loading state',async()=>{for(const behavior of [{},{request:async()=>{throw Error('offline')}}])await compare({},behavior,async h=>{h.render();await h.effects();});});
test('vendors create/edit/reset preserve role-scoped resources and policy delegation payloads',async()=>{
 for(const user of [{role:'admin'},{role:'vendor',vendor_role:'agent'},{role:'vendor',vendor_role:'admin'}])for(const V of ['create','edit','password'])await compare({V,X:vendor,Rt:false,q:' new ',ke:' e@example.test ',kt:'new-password',o:'admin',assignAgentId:'a1',Xn:['p1'],on:['c1'],cr:['g1'],zt:'view',Ne:true,jt:{can_delegate:true,ceiling:'edit'}},{user},async h=>{const form=nodes(h.render(),'form').find(n=>n.props.id==='vendor-form')??nodes(h.render(),'form')[0];assert.ok(form);await form.props.onSubmit({preventDefault(){}});});
});
test('vendors refuse mutation before options load and preserve server mutation errors',async()=>{for(const patch of [{Rt:true},{Be:'options failed'},{Rt:false}])await compare({V:'create',...patch},{request:async()=>{throw Error('save failed')}},async h=>{const form=nodes(h.render(),'form')[0];await form.props.onSubmit({preventDefault(){}});});});
test('vendor proxy grant preserves selected IDs, one-time assignment and blocked/error states',async()=>{
 for(const patch of [{Tr:false},{Tr:true},{Ur:'load failed'}])await compare({Zt:vendor,Ar:['ip1','ip2'],Jt:true,...patch},{},async h=>{await button(h.render(),'保存代理分配').props.onClick();});
});
test('vendor filters, columns, pagination and policy rules match frozen helpers',()=>{
 for(const name of ['Nk','Ek','wK','ij','OI','DI','BV','yK','fbe','mbe']){const args={Nk:['?q=hello&role=agent&page=-1&page_size=999&selected=a,b'],Ek:[{q:' a ',role:'standard',page:2,pageSize:50,selected:['a','b']}],wK:[owners,99,50],ij:[{version:1,columns:['email','unknown']}],OI:[{actor:'agent',choice:'view',delegate:true,vendorRole:'admin',manage:{can_delegate:true}}],DI:[{actor:'agent',hasParent:false,ceiling:'view',current:'edit'}],BV:[[usage,usage]],yK:[owners,'Agent','all'],fbe:[['a'],['a','b'],true],mbe:[['a'],['a','b']]}[name];const values=[false,true].map(modern=>{const h=harness(modern);return plain(h.context.deps[name](...args));});assert.deepEqual(values[1],values[0],name);}
 assert.equal(harness(true).context.deps.BV([usage,undefined]),null);
});
