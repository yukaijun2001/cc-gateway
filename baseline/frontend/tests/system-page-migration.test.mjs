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
import {createLicenseApi} from '../../../src/api/license.ts';
import {createSystemApi} from '../../../src/api/system.ts';
import {createSettingsApi} from '../../../src/api/settings.ts';
import {createMonitoringApi} from '../../../src/api/monitoring.ts';
import {ApiError} from '../../../src/api/client.ts';
const read=path=>readFileSync(new URL(`../../../${path}`,import.meta.url),'utf8');
const fixture=JSON.parse(read('baseline/frontend/tests/fixtures/system-page-before-typescript.json'));
const result=await transform('system-page.tsx',read('src/pages/system/system-page.tsx'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
assert.equal(result.errors.length,0);
let modernCode=result.code;
for(const node of parseAst(modernCode).body.toReversed()){
 if(node.type==='ImportDeclaration')modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernCode=modernCode.slice(0,node.start)+modernCode.slice(node.declaration.start);
}
const stateNames=[];
function scan(node){if(!node||typeof node!=='object')return;if(node.type==='VariableDeclarator'&&node.init?.type==='CallExpression'&&node.init.callee.type==='MemberExpression'&&node.init.callee.object.name==='p'&&node.init.callee.property.name==='useState')stateNames.push(node.id.elements[0].name);for(const v of Object.values(node)){if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}}
scan(parseAst(fixture[0].before));
const aliases={F:'ConsoleButton',bt:'ConsoleCheckbox',te:'FieldLabel',ge:'ConsoleInput',nt:'ConsoleSelect',he:'ConsoleBadge',qn:'MetricGrid'};
const portNames=['kne','vp','Bne','_ne','yne','wne','jne','$h'];
const components=Object.fromEntries([...Object.values(aliases),...portNames].map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children,props.value,props.sub)]));
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return {type:typeof value.type==='string'||typeof value.type==='symbol'?value.type:'<component>',key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));return value;}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
function sameTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before));}
const config={public_key:'',issuer:'gateway',audience:'console',server_url:'https://license.example.test',timeout_ms:8000,clock_skew_sec:60,source:'database',api_key:'',clear_api_key:false,api_key_configured:false,credentials_readable:true,verifier_configured:false,locked:false,warnings:[]};
const draft={...Object.fromEntries(['public_key','issuer','audience','server_url'].map(k=>[k,config[k]])),api_key:'',clear_api_key:false,timeout_ms:'8000',clock_skew_sec:'60'};
const status={ok:true,status:'active',mode:'online',enforcement:'enforced',instanceId:'instance-1',signature:'signed',counts:{users:4,accounts:2},limits:{users:10,accounts:20},lease:{status:'active',issued_at:'2026-01-01T00:00:00Z',expires_at:'2027-01-01T00:00:00Z'},gatewayReload:{ok:true,detail:{license:{modelPricing:{revision:'r1',status:'ok',lastSyncedAt:'2026-10-30T00:00:00Z'}}}}};
const runtime={deployment:'docker',version:'1.0',commit:'123456789abc',deployedAt:'2026-10-30T00:00:00Z',startedAt:'2026-10-30T00:00:00Z',nodeVersion:'22',uptimeSec:3600};
const componentReport={generated_at:'2026-10-30T00:00:00Z',components:[{key:'tls_profiles',label:'TLS',status:'ok',version:'1',detail:'ready',metrics:{profile_count:2,bound_template_count:3,default_profile:'default'}},{key:'redis',label:'Redis',status:'error',error:'offline',detail:'unreachable'}]};
const gateway={status:'ok',oauth:'ready',pool:'ready',default_profile:'local',clients:['native','docker'],detail:'ready',upstream:'https://upstream.example.test'};
const loaded={e:runtime,r:false,o:gateway,d:{configuredWorkers:4,workers:4,role:'primary',workerIndex:0},m:false,_:componentReport,y:false,O:status,S:false,licenseConfig:config,licenseConfigDraft:draft,licenseConfigLoading:false};
const constantCode=read('baseline/frontend/source/parts/371-kne.js').slice(read('baseline/frontend/source/parts/371-kne.js').indexOf('const SP ='));
const helpersCode=read('baseline/frontend/source/parts/372-Ane.js')+read('baseline/frontend/source/parts/373-vx.js');
const abSource=read('baseline/frontend/source/parts/363-vne.js');const abNode=parseAst(abSource).body.find(n=>n.type==='FunctionDeclaration'&&n.id?.name==='AB');
const dependencyNames=read('baseline/frontend/migration/system-page-seams.mjs').match(/\}, (AB[\s\S]*?) \}\);/)[1];
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],timers=[];let cursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=stateNames[index] in patch?structuredClone(patch[stateNames[index]]):typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',stateNames[index],plain(state[index])]);}];};
 const hooks={...React,useState,useEffect(fn){effects.push(fn);},useMemo:fn=>fn(),useCallback:fn=>fn};
 const request=async(path,options)=>{trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path==='/admin/license/config')return config;if(path.startsWith('/admin/license/'))return status;if(path==='/admin/system/info')return runtime;if(path==='/admin/system/components')return componentReport;if(path==='/admin/system/gateway/workers')return {workers:options?JSON.parse(options.body).workers:4,configuredWorkers:4,role:'primary',workerIndex:0};if(path==='/admin/system/gateway')return gateway;if(path==='/admin/system/reload')return {ok:true,mode:'docker',elapsed_ms:2,pool_transition:'unchanged'};if(path==='/admin/settings')return [{key:'cny_to_usd_rate',value:'0.14'},{key:'prebill_usd',value:'0.025'},{key:'auth_enabled_methods',value:'["magic_code"]'}];if(path.startsWith('/admin/settings/'))return {key:path.split('/').at(-1),value:JSON.parse(options.body).value,updated_at:'2026-10-30T00:00:00Z'};throw Error(`unexpected request ${path}`);};
 const transport={requestJson:request,requestText:async()=>{throw Error('unexpected text');}};
 class FixedDate extends Date {constructor(...args){super(...(args.length?args:['2026-10-30T00:00:00Z']));}static now(){return Date.parse('2026-10-30T00:00:00Z');}}
 const context=vm.createContext({window:{location:{origin:'https://console.example.test'}},Date:FixedDate,JSON,Number,Math,Set,Error,Promise,URL,URLSearchParams,setTimeout(fn,ms){timers.push(fn);return timers.length;},clearTimeout(){},n:jsxRuntime,p:hooks,Fragment:React.Fragment,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,_Fragment:React.Fragment,...components,...Object.fromEntries(Object.entries(aliases).map(([old,name])=>[old,components[name]])),licenseResources:createLicenseApi(transport),systemResources:createSystemApi(transport),settingsResources:createSettingsApi(transport),monitoringResources:createMonitoringApi(transport),Ia:ApiError,Tf:async value=>{trace.push(['copy',value]);},Components:Object.fromEntries(portNames.map(n=>[n,components[n]]))});
 vm.runInContext(constantCode+helpersCode+abSource.slice(abNode.start,abNode.end)+`\nthis.deps={ Components, ${dependencyNames}};`,context);
 if(modern)vm.runInContext(modernCode+'\nthis.Page=createSystemPage(deps);',context);
 else vm.runInContext('const {status:l9,refresh:o9,offline:c9,online:u9}=licenseResources; const {workers:d9,setWorkers:h9}=systemResources;\n'+fixture.map(x=>x.before).join('\n')+'\nthis.Page=Kne;',context);
 return{state,trace,timers,render(){cursor=0;effects.length=0;return context.Page();},value(name){return state[stateNames.indexOf(name)];},async effects(){for(const fn of effects.splice(0))fn();await new Promise(r=>setImmediate(r));},async flush(){await new Promise(r=>setImmediate(r));}};
}
function buttons(tree){return nodes(tree,components.ConsoleButton);}
function text(node){if(Array.isArray(node))return node.map(text).join('');if(React.isValidElement(node))return text(node.props.children);return node==null?'':String(node);}
function button(tree,label){return buttons(tree).find(node=>text(node.props.children)===label);}
function outcome(h){return{trace:plain(h.trace),state:plain(h.state),tree:h.render()};}
function compare(a,b){assert.deepEqual(b.trace,a.trace);assert.deepEqual(b.state,a.state);sameTrees(a.tree,b.tree);}

test('system page frozen source hash and all DOM branches remain identical',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const patch of [{},loaded,{...loaded,licenseConfig:{...config,locked:true},licenseWarning:'renewal failed'}, {...loaded,O:{...status,ok:false,status:'expired',enforcement:'blocked'},M:'denied',g:'offline',k:'failed',licenseConfigError:'invalid config',We:{at:'2026-10-30T00:00:00Z',report:{ok:false,error:'failed'}}},{...loaded,O:{...status,overage:{users:true},lease:null},Te:{message:'saved',tone:'ok'},R:true}, {...loaded,O:null,S:false,licenseConfig:null,licenseConfigLoading:false}])sameTrees(harness(false,patch).render(),harness(true,patch).render());
});
test('system reads preserve endpoints, settings normalization and failed read states',async()=>{
 for(const behavior of [{},{request:async()=>{throw Error('offline');}}]){const results=[];for(const modern of [false,true]){const h=harness(modern,{},behavior);h.render();await h.effects();results.push(outcome(h));}compare(...results);}
});
test('reload and worker controls preserve requests, refresh order, failure toasts and completion flags',async()=>{
 for(const label of ['重载配置','刷新状态','4'])for(const fail of [false,true]){const results=[];for(const modern of [false,true]){const h=harness(modern,loaded,fail?{request:async()=>{throw Error('offline');}}:{});const tree=h.render(),target=button(tree,label);assert.ok(target, `missing button ${label}`);await target.props.onClick();await h.flush();results.push(outcome(h));}if(results.length)compare(...results);}
});
test('license validation, online/offline activation, renewed state and clipboard stay equivalent',async()=>{
 for(const label of ['续期在线授权','更新在线授权','更新离线授权','复制实例 ID','复制签名','复制机器码','复制授权信息'])for(const fail of [false,true]){const results=[];for(const modern of [false,true]){const h=harness(modern,{...loaded,V:'authorization-code',P:'aaa.bbb.ccc',licenseServerUrl:'https://license.example.test'},fail?{request:async()=>{throw Error('offline');}}:{});const tree=h.render(),target=button(tree,label);assert.ok(target, `missing button ${label}`);await target.props.onClick();await h.flush();results.push(outcome(h));}if(results.length)compare(...results);}
});
test('every scalar settings save preserves mutation payloads and failure state',async()=>{
 const changed={...loaded,Z:'0.14',Ue:'1',dt:'0.02',ct:'0.025',kt:'80',Cn:'100',Ne:'full',jt:'basic',mr:'30',Xn:'0',Zt:false,Ar:true,kr:'5',Xt:'10',Rt:'2',Be:'1',pr:'2',Tr:'1',Et:'fail_fast',ne:'switch_account',Je:'30',sr:'120',lr:'90',Ps:'900',wn:'2',Pr:'1',xn:'fill_false',ps:'passthrough',Ot:true,Ht:false,ea:true,gs:false,Vs:'model',Dn:'other',Li:['magic_code','password_login'],Fn:['magic_code']};
 const baseline=harness(false,changed).render();const indexes=buttons(baseline).flatMap((node,index)=>text(node.props.children)==='保存'?[index]:[]);assert.ok(indexes.length>=9);
 for(const index of indexes)for(const fail of [false,true]){const results=[];for(const modern of [false,true]){const h=harness(modern,changed,fail?{request:async()=>{throw Error('save rejected');}}:{});await buttons(h.render())[index].props.onClick();await h.flush();results.push(outcome(h));}compare(...results);}
});
test('invalid settings and malformed license input prevent mutation without changing validation behavior',async()=>{
 const invalid={...loaded,Z:'0',dt:'-1',kt:'101',mr:'-1',kr:'0',Rt:'99',Li:[],P:'bad-signature',V:'',licenseServerUrl:'file:///bad'};
 const indexes=buttons(harness(false,invalid).render()).flatMap((node,index)=>text(node.props.children)==='保存'?[index]:[]);
 for(const index of indexes){const results=[];for(const modern of [false,true]){const h=harness(modern,invalid);await buttons(h.render())[index].props.onClick();await h.flush();results.push(outcome(h));}compare(...results);}
});
test('license configuration submit validates endpoint and verifies authoritative readback',async()=>{
 for(const changes of [{issuer:'changed'},{server_url:'file:///bad'},{timeout_ms:'0'},{public_key:'PRIVATE KEY'}])for(const fail of [false,true]){const results=[];for(const modern of [false,true]){const h=harness(modern,{...loaded,licenseConfigDraft:{...draft,...changes}},fail?{request:async()=>{throw Error('readback failed');}}:{});await button(h.render(),'保存授权验证配置').props.onClick();await h.flush();results.push(outcome(h));}compare(...results);}
});
test('input/checkbox changes and authentication toggle retain exact local state',()=>{
 const events=[['input',0,'0.2'],['select',0,'always'],['checkbox',0,false]];
 for(const [kind,index,value] of events){const results=[];for(const modern of [false,true]){const h=harness(modern,loaded),tree=h.render();const type=kind==='input'?components.ConsoleInput:kind==='select'?components.ConsoleSelect:components.ConsoleCheckbox;nodes(tree,type)[index].props.onChange({target:{value,checked:value}});results.push(outcome(h));}compare(...results);}
});
