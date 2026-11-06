import { projectPalette } from '../quality/visual-expectations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {transform} from 'rolldown/utils';
import {parseAst} from 'rolldown/parseAst';
import {createClientsApi} from '../../../src/api/clients.ts';
import {createPersonalApi} from '../../../src/api/personal.ts';
import {createVendorsApi} from '../../../src/api/vendors.ts';
import {accountVendorOption} from '../../../src/pages/accounts/account-helpers.ts';
import {isVendor,isVendorAdministrator,canManageVendors} from '../../../src/permissions/console-access.ts';
import {assemblePreservedConsole} from '../migration/preserved-console.mjs';
import {usageCatalog} from '../migration/usage-catalog.mjs';
import {usageEdits,replaceUsagePage,usageFactory} from '../migration/usage-seams.mjs';
import {authenticationImports} from '../migration/authentication-seams.mjs';
import {proxyPagesFactory} from '../migration/proxies-seams.mjs';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/usage-before-typescript.json',import.meta.url),'utf8'));
const modernSources=[];
for(const module of ['usage-helpers.ts','usage.tsx']){
  const file=new URL('../../../src/pages/usage/'+module,import.meta.url);
  const out=await transform(file.pathname,readFileSync(file,'utf8'),{lang:module.endsWith('tsx')?'tsx':'ts',jsx:{runtime:'automatic',development:false}});
  assert.equal(out.errors.length,0);
  let source=out.code;
  for(const node of parseAst(source).body.toReversed()){
    if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);
    else if(node.type==='ExportNamedDeclaration'&&node.declaration)source=source.slice(0,node.start)+source.slice(node.declaration.start);
  }
  modernSources.push(source);
}
const instant='2026-10-30T03:20:15.000Z';
class FrozenDate extends Date {constructor(...args){super(...args.length?args:[instant]);}static now(){return Date.parse(instant);}}
const helperNames=fixture.filter(x=>x.name!=='IK').flatMap(x=>x.name==='SK'?['SK','kK','Qh']:[x.name]);
const componentNames=['ConsoleButton','SegmentedControl','ConsoleToolbar','FieldLabel','ConsoleSelect','ConsoleInput','StackedUsageChart','SupplierSelector','PieChart'];
const components=Object.fromEntries(componentNames.map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children)]));
const aliases={F:'ConsoleButton',_r:'SegmentedControl',Ga:'ConsoleToolbar',te:'FieldLabel',nt:'ConsoleSelect',ge:'ConsoleInput',xf:'StackedUsageChart',$B:'SupplierSelector',f4:'PieChart'};
function plain(value){
  if(typeof value==='function')return '<callback>';
  if(Array.isArray(value))return Array.from(value,plain);
  if(value instanceof Date)return value.toISOString();
  if(Object.prototype.toString.call(value)==='[object Set]')return [...value].map(plain);
  if(Object.prototype.toString.call(value)==='[object RegExp]')return String(value);
  if(React.isValidElement(value))return {type:value.type===React.Fragment?'Fragment':typeof value.type==='string'?value.type:componentNames.find(name=>components[name]===value.type),key:value.key,props:plain(value.props)};
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));
  return value;
}
function nodes(tree,type){
  if(Array.isArray(tree))return tree.flatMap(x=>nodes(x,type));
  if(!React.isValidElement(tree))return [];
  return [...(tree.type===type?[tree]:[]),...nodes(tree.props.children,type)];
}
function text(tree){if(Array.isArray(tree))return tree.map(text).join('');if(React.isValidElement(tree))return text(tree.props.children);return tree==null||typeof tree==='boolean'?'':String(tree);}
function button(tree,label){const result=nodes(tree,components.ConsoleButton).find(x=>text(x)===label);assert.ok(result,label);return result;}
function compare(a,b){assert.deepEqual(plain(b.state),plain(a.state),'hook state');assert.deepEqual(plain(b.trace),plain(a.trace),'side effect order');const before=a.render(),after=b.render();assert.deepEqual(plain(after),plain(before),'complete element tree/props');assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before),'rendered HTML');}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const vendor={id:'supplier-a',username:'供应商甲',email:'supplier@example.test',vendor_role:'standard',status:'disabled',parent_vendor_name:'上级甲'};
const clients=[{id:'client-a',name:'A'},{id:'deleted',name:'旧客户端',deleted_at:'2026-10-29'}];
const bucket={t:'2026-10-30T00:00:00Z',model:'claude-sonnet-4-6',client_id:'client-a',client_name:'A',count:2,tokens:1100,input_tokens:100,output_tokens:100,cache_read:800,cache_write:100,cost:'0.00123'};
const log={id:'row-a',trace_id:'trace-a',created_at:'2026-10-30T00:01:02Z',client_name:'客户,"甲"\n行',client_ip:'192.0.2.4',request_model:'claude-sonnet-4-6',billed_model:'claude-sonnet-4-6-20251001',response_status:200,input_tokens:'1234',output_tokens:'567',cache_read:'1000',cache_write:'250',cache_write_1h:'100',total_tokens:'3051',input_mtok:'3',output_mtok:'15',cache_read_mtok:'0.3',cache_write_mtok:'3.75',billing_multiplier:'0.5',cost:'0.00683475',first_token_ms:12,latency_ms:1234,streaming:true,retry_count:2,account_route_summary:'account-a → account-b',account_switch_count:1,outbound_session_id:'session-a',session_slot:{slot_index:2,action:'reuse',hit:true},consumed_subscription_id:'subscription-a',consumed_plan_type:'quota',consumed_plan_name:'余额套餐',consumed_balance_after:'9.99316525',current_balance:'9.8'};
const roles=[{role:'admin',id:'administrator'},{role:'vendor',vendor_role:'admin',id:'vendor-admin'},{role:'vendor',vendor_role:'agent',id:'vendor-agent'},{role:'vendor',vendor_role:'standard',id:'vendor-standard'},{role:'user',id:'user'},{role:'account_viewer',id:'viewer'}];
function initial(changes={}){return Object.assign(['24h','tokens','','','',[vendor],'2026-10-30T00:00:00','2026-10-30T12:00:00','2026-10-30T00:00:00','2026-10-30T12:00:00',true,[bucket],clients.map(({id,name})=>({id,name})),false,'','',[log],null,false,new Set()],changes);}
function setup(modern,stateInput=[],behavior={}){
  const state=[...stateInput],trace=[],effects=[],callbacks=[],blobs=[];let cursor=0;
  const user=behavior.user??roles[0];
  const useState=value=>{const index=cursor++;if(!(index in state))state[index]=typeof value==='function'?value():value;return[state[index],next=>{state[index]=typeof next==='function'?next(state[index]):next;trace.push(['state',index,plain(state[index])]);}];};
  const transport={async requestJson(path,options){trace.push(['request',path,options]);if(behavior.request)return behavior.request(path,options);if(path.startsWith('/clients'))return {items:clients};if(path.startsWith('/admin/vendors'))return {items:[vendor]};if(path.startsWith('/me/usage'))return {buckets:[bucket]};if(path.startsWith('/me/logs'))return {items:[log],cursor:{createdAt:log.created_at,id:log.id}};throw Error('unexpected endpoint '+path);},async requestText(){throw Error('unexpected text request');}};
  const deps={Components:{$B:components.SupplierSelector,f4:components.PieChart}};
  const context=vm.createContext({p:{Fragment:React.Fragment,useState,useMemo:fn=>fn(),useCallback:(fn,deps)=>{callbacks.push({fn,deps});return fn;},useEffect:(fn,deps)=>effects.push({fn,deps})},n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,Fragment:React.Fragment,Error,Date:FrozenDate,URLSearchParams,Blob,Set,Map,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),Or:fn=>fn({user}),si:isVendor,Eu:isVendorAdministrator,wk:canManageVendors,py:accountVendorOption,clientResources:createClientsApi(transport),personalResources:createPersonalApi(transport),vendorsResources:createVendorsApi(transport),dependencies:deps,URL:{createObjectURL(blob){blobs.push(blob);trace.push(['blob',blob.type]);return 'blob:usage';},revokeObjectURL(url){trace.push(['revoke',url]);}},document:{createElement(tag){trace.push(['element',tag]);return {click(){trace.push(['download',this.href,this.download]);}};}}});
  vm.runInContext((modern?modernSources.join('\n'):projectPalette(fixture.map(x=>x.before).join('\n')).replace('emptyLabel: i ? "我和直属子账号" : "全部供应商"','emptyLabel: "仅我的账号"'))+`;this.methods={${helperNames.join(',')}};this.page=${modern?'createUsagePage(dependencies).UsagePage':'IK'};`,context);
  return {state,trace,effects,callbacks,blobs,methods:context.methods,render(){cursor=0;effects.length=0;callbacks.length=0;return context.page();},async runEffects(){const cleanups=effects.map(x=>x.fn()).filter(x=>typeof x==='function');await flush();return()=>cleanups.forEach(fn=>fn());}};
}

test('usage seam freezes 27 active declarations and retains proxy/authentication/create-account stages',()=>{
  assert.equal(fixture.length,27);assert.deepEqual(usageCatalog,fixture.map(({name,sha256})=>({name,sha256})));
  for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
  const source=assemblePreservedConsole({migrateUsagePage:false});
  assert.deepEqual(usageEdits(source).map(({name,before})=>({name,before})).sort((a,b)=>a.name.localeCompare(b.name)),fixture.map(({name,before})=>({name,before})).sort((a,b)=>a.name.localeCompare(b.name)));
  const assembled=replaceUsagePage(source);
  assert.ok(assembled.includes(usageFactory));assert.ok(assembled.includes(authenticationImports));assert.ok(assembled.includes(proxyPagesFactory));
  const names=parseAst(assembled).body.filter(x=>x.type==='FunctionDeclaration').map(x=>x.id.name);
  for(const entry of fixture)assert.ok(!names.includes(entry.name),entry.name+' old declaration removed');
  const old=projectPalette(fixture.map(x=>x.before).join('\n')).replace('emptyLabel: i ? "我和直属子账号" : "全部供应商"','emptyLabel: "仅我的账号"');
  assert.throws(()=>usageEdits(old.replace('function IK()', 'function RenamedIK()')),/IK \(0 declarations\)/);
  assert.throws(()=>usageEdits(old.replace('const e = Or', 'const e =  Or')),/IK \(source differs\)/);
});

test('usage UTC+8 date windows, calendar validation and inclusive query endpoints remain equivalent',()=>{
  const a=setup(false).methods,b=setup(true).methods;
  for(const name of ['SK','kK','Qh','cf','NK'])assert.deepEqual(plain(b[name]),plain(a[name]));
  for(const at of ['2026-10-30T03:20:15Z','2026-12-31T16:00:00Z','2024-02-29T15:59:59Z']){
    const date=new FrozenDate(at);
    for(const name of ['Jp','zB'])assert.deepEqual(plain(b[name](date)),plain(a[name](date)));
    for(const window of ['all','24h','7d','30d'])for(const name of ['Dk','y4'])assert.deepEqual(plain(b[name](window,date)),plain(a[name](window,date)));
  }
  for(const value of ['','2026-10-30T03:20','2026/10/30 03:20:15',' 2026-10-30 03:20:15 ','2024-02-29T23:59:59','2026-02-29T00:00','2026-13-01T00:00','2026-01-32T00:00','2026-10-30T24:00','2026-10-30T00:60','2026-10-30T00:00:60','2026/10-30 00:00','n/a'])assert.equal(b.vf(value),a.vf(value),value);
  assert.equal(b.vf('2026-10-30T00:00'),'2026-10-29T16:00:00.000Z');assert.equal(b.vf('2026-02-29T00:00'),'');
  const range=b.Dk('24h');
  for(const [start,end] of [['',''],['2026-10-30T01:00',''],['','2026-10-30T02:00'],['2026-10-30T01:00','2026-10-30T02:00'],['2026-10-30T02:00','2026-10-30T01:00'],['bad','worse']]){
    for(const filters of [['','',''],['client&1','model + x','owner/2']]){
      assert.equal(b.EK(range,filters[0],filters[1],start,end,filters[2]),a.EK(range,filters[0],filters[1],start,end,filters[2]));
      for(const cursor of [null,{createdAt:'2026-10-30T01:00:00Z',id:'cursor&1'}]){const query={range,clientId:filters[0],model:filters[1],ownerUserId:filters[2],timeSearch:start,timeSearchEnd:end,cursor};assert.equal(b.DK(query),a.DK(query));}
    }
  }
  assert.equal(new URLSearchParams(b.EK(range,'','','2026-10-30T02:00','2026-10-30T01:00')).get('until'),'2026-10-29T18:00:01.000Z');
});

test('usage billing retains exact unrounded cache rates, explicit/inferred multipliers and invalid-number fallback',()=>{
  const a=setup(false).methods,b=setup(true).methods;
  for(const oneHour of [-1,0,10,250,251,'100','bad',Infinity,null])for(const rate of [undefined,0,6,'7.5','bad'])for(const multiplier of [undefined,0,-1,0.5,'0.5','2',NaN,Infinity]){
    const row={...log,cache_write_1h:oneHour,cache_write_1h_mtok:rate,billing_multiplier:multiplier};
    assert.deepEqual(plain(b.TK(row)),plain(a.TK(row)));
  }
  for(const row of [{},{input_tokens:1,input_mtok:null},{input_tokens:1,input_mtok:0,cost:1},{input_tokens:999999,input_mtok:0.000123456789,billing_multiplier:.5,cost:.000061728333}])assert.deepEqual(plain(b.TK(row)),plain(a.TK(row)));
  const priced=b.TK(log);assert.equal(priced.multiplier,.5);assert.equal(priced.cacheWriteUsd,150/1e6*3.75+100/1e6*6);assert.equal(priced.baseUsd,1234/1e6*3+567/1e6*15+1000/1e6*.3+priced.cacheWriteUsd);
  for(const value of [null,undefined,'',0,-1,.000001,.0001,.01,1,1000,'0.5','x',NaN,Infinity,true,{},[]])assert.equal(b.Kr(value),a.Kr(value));
});

test('usage display/status/CSV formatters preserve all edge cases',()=>{
  const a=setup(false).methods,b=setup(true).methods;
  for(const value of [0,1,-1,999,1000,12345,1e6,-1e7,Infinity,NaN])for(const name of ['yA','nl','w4'])assert.equal(b[name](value),a[name](value));
  for(const value of [null,undefined,'',0,'plain','a,b','a"b','a\nb','a\rb'])assert.equal(b.LK(value),a.LK(value));
  for(const value of [null,{}, {foo:1},{slot_index:0,hit:false,reuse_count:0},{action:'new',sticky_key_hash:'hash',max_sessions:2}])assert.equal(b.MK(value),a.MK(value));
  for(const value of [{},{streaming:false},{streaming:true},{first_token_ms:0},{first_token_ms:1234}])assert.equal(b.PK(value),a.PK(value));
  for(const status of [0,199,200,299,300,399,400,499,500,599,null])for(const block_source of ['gw','upstream'])for(const block_reason of ['', 'blocked']){const row={response_status:status,block_source,block_reason};assert.deepEqual(plain(b.RK(row)),plain(a.RK(row)));}
  for(const at of ['invalid','2026-10-30T03:20:15Z']){assert.equal(b.AK(at),a.AK(at));for(const kind of ['hour','day'])assert.equal(b.OK(at,kind),a.OK(at,kind));}
});

test('usage six-role loading/error/empty/populated/expanded trees and HTML remain identical',()=>{
  const scenarios=[[],initial(),initial({11:[],16:[]}),initial({13:true,18:true}),initial({14:'用量失败',15:'明细失败',11:[],16:[]}),initial({19:new Set(['row-a'])}),initial({16:[{...log,input_mtok:null,streaming:false,first_token_ms:null,consumed_subscription_id:null,error_message:'upstream <error>',block_reason:'busy',block_source:'gw'}],19:new Set(['row-a'])})];
  for(const user of roles)for(const state of scenarios){const a=setup(false,state,{user}),b=setup(true,state,{user});compare(a,b);const tree=b.render(),selectors=nodes(tree,components.SupplierSelector);assert.equal(selectors.length,canManageVendors(user)?1:0);if(user.vendor_role==='admin')assert.equal(selectors[0].props.options[0].value,user.id);if(state[19]?.size){assert.equal(text(tree).includes('账号路由'),user.role==='admin');assert.equal(text(tree).includes('消费来源'),!isVendor(user));}}
});

test('usage model/time aggregation, selected-model token decomposition and totals are unchanged',()=>{
  const buckets=[bucket,{...bucket,t:'2026-10-29T23:00:00Z',model:'z-model',tokens:5,count:1,cost:2},{...bucket,tokens:200,count:3,cost:'bad'},{...bucket,model:'a-model',tokens:10,count:4,cost:null}];
  for(const metric of ['tokens','count'])for(const model of ['','claude-sonnet-4-6']){
    const state=initial({1:metric,3:model,11:buckets}),a=setup(false,state),b=setup(true,state);compare(a,b);
    const chart=nodes(b.render(),components.StackedUsageChart)[0],pie=nodes(b.render(),components.PieChart)[0];
    assert.deepEqual(Array.from(chart.props.xLabels),['2026-10-29T23:00:00Z','2026-10-30T00:00:00Z']);
    assert.equal(pie.props.slices.reduce((n,x)=>n+x.value,0),metric==='tokens'?1315:10);
    if(model&&metric==='tokens')assert.deepEqual(Array.from(chart.props.series,x=>x.label),['Input','Output','缓存读','缓存写']);
    else assert.deepEqual(Array.from(chart.props.series,x=>x.label),['a-model','claude-sonnet-4-6','z-model']);
    assert.ok(text(b.render()).includes('$2.001'));
  }
});

test('usage resource effects retain client response shapes/deleted labels, role-scoped vendors and bucket-client merge',async()=>{
  for(const user of roles)for(const response of [clients,{items:clients},null,{items:null},new Error('offline')]){
    const runs=[];
    for(const modern of [false,true]){
      const h=setup(modern,initial(),{user,request(path){if(path.startsWith('/clients')){if(response instanceof Error)throw response;return response;}return {items:[vendor]};}});h.render();h.effects[0].fn();h.effects[1].fn();await flush();runs.push(h);
      assert.equal(h.trace.filter(x=>x[0]==='request'&&x[1]==='/admin/vendors').length,canManageVendors(user)?1:0);
      if(response===clients||response?.items===clients)assert.equal(h.state[12][1].name,'旧客户端 (已删除)');else assert.deepEqual(plain(h.state[12]),[]);
      h.state[11]=[bucket,{...bucket,client_id:'new',client_name:'new client'}];h.render();h.effects[2].fn();
      if(isVendor(user))assert.equal(h.state[12].find(x=>x.id==='new').name,'new client');
    }
    compare(...runs);
  }
});

test('usage request effect preserves exact query, success/failure, stale-request guard and busy release',async()=>{
  for(const response of [{buckets:[bucket]},{},new Error('network'),'raw failure'])for(const stale of [false,true]){
    const runs=[];
    for(const modern of [false,true]){
      let resolve,reject;const pending=new Promise((yes,no)=>{resolve=yes;reject=no;});
      const h=setup(modern,initial({2:'client&1',3:'model + x',4:'owner/1'}),{request:()=>pending});h.render();const cleanup=h.effects[3].fn();assert.equal(h.state[13],true);assert.equal(h.state[14],'');if(stale)cleanup();
      if(response instanceof Error||typeof response==='string')reject(response);else resolve(response);await flush();
      const request=h.trace.find(x=>x[0]==='request');assert.ok(request[1].startsWith('/me/usage?granularity=hour&'));const query=new URLSearchParams(request[1].split('?')[1]);assert.equal(query.get('client_id'),'client&1');assert.equal(query.get('model'),'model + x');assert.equal(query.get('owner_user_id'),'owner/1');
      assert.equal(h.state[13],stale);if(stale){assert.deepEqual(plain(h.state[11]),[bucket]);assert.equal(h.state[14],'');}else if(response instanceof Error||typeof response==='string'){assert.deepEqual(plain(h.state[11]),[]);assert.equal(h.state[14],response instanceof Error?response.message:'用量查询失败');}
      runs.push(h);
    }
    compare(...runs);
  }
});

test('usage log initial load/pagination/error preserves exact cursor and existing-row rules',async()=>{
  for(const cursor of [null,{createdAt:log.created_at,id:'cursor&1'}])for(const response of [{items:[{...log,id:'row-b'}],cursor:{createdAt:'later',id:'next'}},{},new Error('offline'),'raw']){
    const runs=[];
    for(const modern of [false,true]){
      const h=setup(modern,initial({17:cursor}),{request(){if(response instanceof Error||typeof response==='string')throw response;return response;}});h.render();const promise=h.callbacks[0].fn(cursor);assert.equal(h.state[18],true);await promise;assert.equal(h.state[18],false);
      const query=new URLSearchParams(h.trace.find(x=>x[0]==='request')[1].split('?')[1]);assert.equal(query.get('limit'),'50');assert.equal(query.get('cursor_id'),cursor?.id??null);assert.equal(query.get('cursor_at'),cursor?.createdAt??null);
      if(response instanceof Error||typeof response==='string'){assert.equal(h.state[16].length,cursor?1:0);assert.equal(h.state[17],null);assert.equal(h.state[15],response instanceof Error?'offline':'明细查询失败');}else assert.equal(h.state[16].length,(cursor?1:0)+(response.items?.length??0));
      runs.push(h);
    }
    compare(...runs);
  }
  for(const modern of [false,true]){const h=setup(modern,initial({19:new Set(['row-a'])}));h.render();h.effects[4].fn();await flush();assert.equal(h.state[19].size,0);assert.ok(h.trace.some(x=>x[0]==='request'&&x[1].startsWith('/me/logs?')));}
});

test('usage filters, windows, search, reset, expansion and load-more retain callbacks and state ordering',async()=>{
  const a=setup(false,initial({17:{createdAt:log.created_at,id:'next'}})),b=setup(true,initial({17:{createdAt:log.created_at,id:'next'}}));
  for(const h of [a,b]){
    let tree=h.render();nodes(tree,components.SupplierSelector)[0].props.onChange('owner-a');nodes(tree,components.ConsoleSelect)[0].props.onChange({target:{value:'client-a'}});nodes(tree,components.ConsoleSelect)[1].props.onChange({target:{value:'claude-sonnet-4-6'}});nodes(tree,components.SegmentedControl)[1].props.onChange('count');
    for(const window of ['7d','all','30d','24h']){nodes(h.render(),components.SegmentedControl)[0].props.onChange(window);assert.equal(h.state[0],window);assert.equal(h.state[10],true);if(window==='all'){assert.equal(h.state[6],'');assert.equal(h.state[7],'');}}
    tree=h.render();nodes(tree,components.ConsoleInput)[0].props.onChange({target:{value:' 2026-10-29T01:02:03 '}});nodes(tree,components.ConsoleInput)[1].props.onChange({target:{value:' 2026-10-30T04:05:06 '}});button(h.render(),'搜索').props.onClick();assert.equal(h.state[8],'2026-10-29T01:02:03');assert.equal(h.state[9],'2026-10-30T04:05:06');
    nodes(h.render(),components.ConsoleInput)[0].props.onKeyDown({key:'Enter'});button(h.render(),'重置').props.onClick();assert.equal(h.state[6],'2026-10-30T00:00:00');assert.equal(h.state[7],'2026-10-30T12:00:00');
    nodes(h.render(),'tr').find(x=>x.props.onClick).props.onClick();assert.ok(h.state[19].has('row-a'));nodes(h.render(),'tr').find(x=>x.props.onClick).props.onClick();assert.equal(h.state[19].size,0);
    button(h.render(),'加载更多').props.onClick();await flush();
  }
  compare(a,b);
});

test('usage CSV exports loaded rows only with exact quotes/cost precision and admin-only routing fields',async()=>{
  for(const user of roles){const outputs=[];for(const modern of [false,true]){
    const h=setup(modern,initial(),{user});button(h.render(),'导出 CSV').props.onClick();assert.equal(h.blobs.length,1);const csv=await h.blobs[0].text();
    assert.ok(csv.includes('"客户,""甲""\n行"'));assert.ok(csv.includes(',0.006835,'));assert.equal(csv.split('\n')[0].includes('account_route'),user.role==='admin');assert.deepEqual(h.trace.at(-1),['revoke','blob:usage']);assert.deepEqual(h.trace.find(x=>x[0]==='download'),['download','blob:usage',`usage-logs-${FrozenDate.now()}.csv`]);assert.equal(h.trace.some(x=>x[0]==='request'),false);outputs.push(csv);
  }assert.equal(outputs[1],outputs[0]);}
});
