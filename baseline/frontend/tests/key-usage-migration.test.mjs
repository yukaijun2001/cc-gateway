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
import {messages} from '../../../src/locale/messages.ts';
import {createPublicKeyUsageApi} from '../../../src/api/public-key-usage.ts';
import {assemblePreservedConsole} from '../migration/preserved-console.mjs';
import {keyUsageCatalog} from '../migration/key-usage-catalog.mjs';
import {keyUsageEdits,replaceKeyUsage,keyUsageFactory} from '../migration/key-usage-seams.mjs';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/key-usage-before-typescript.json',import.meta.url),'utf8'));
const usageFixture=JSON.parse(readFileSync(new URL('./fixtures/usage-before-typescript.json',import.meta.url),'utf8')).filter(x=>x.name!=='IK');
const modernSources=[];
for(const module of ['usage/usage-helpers.ts','key-usage/key-usage-helpers.ts','key-usage/key-usage.tsx']){
 const file=new URL('../../../src/pages/'+module,import.meta.url),output=await transform(file.pathname,readFileSync(file,'utf8'),{lang:module.endsWith('tsx')?'tsx':'ts',jsx:{runtime:'automatic',development:false}});assert.equal(output.errors.length,0);
 let source=output.code;for(const node of parseAst(source).body.toReversed()){if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);else if(node.type==='ExportNamedDeclaration'){if(node.declaration)source=source.slice(0,node.start)+source.slice(node.declaration.start);else source=source.slice(0,node.start)+source.slice(node.end);}}modernSources.push(source);
}
const instant='2026-10-30T03:20:15.000Z';
class FrozenDate extends Date {constructor(...args){super(...args.length?args:[instant]);}static now(){return Date.parse(instant);}}
const helperNames=fixture.filter(x=>x.name!=='XK').flatMap(x=>x.name==='zK'?['zK','GK','Zh']:[x.name]);
const componentNames=['ConsoleButton','SegmentedControl','ConsoleToolbar','FieldLabel','ConsoleSelect','ConsoleInput','ConsoleBadge','StackedUsageChart','PieChart'];
const components=Object.fromEntries(componentNames.map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children)]));
const aliases={F:'ConsoleButton',_r:'SegmentedControl',Ga:'ConsoleToolbar',te:'FieldLabel',nt:'ConsoleSelect',ge:'ConsoleInput',he:'ConsoleBadge',xf:'StackedUsageChart',f4:'PieChart'};
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(value instanceof Date)return value.toISOString();if(Object.prototype.toString.call(value)==='[object Set]')return [...value].map(plain);if(React.isValidElement(value))return {type:value.type===React.Fragment?'Fragment':typeof value.type==='string'?value.type:componentNames.find(name=>components[name]===value.type),key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));return value;}
function nodes(tree,type){if(Array.isArray(tree))return tree.flatMap(x=>nodes(x,type));if(!React.isValidElement(tree))return [];return [...(tree.type===type?[tree]:[]),...nodes(tree.props.children,type)];}
function text(tree){if(Array.isArray(tree))return tree.map(text).join('');if(React.isValidElement(tree))return text(tree.props.children);return tree==null||typeof tree==='boolean'?'':String(tree);}
function button(tree,label){const result=nodes(tree,components.ConsoleButton).find(x=>text(x)===label);assert.ok(result,label);return result;}
function translate(locale){return(key,...values)=>{let out=messages[locale][key]??key;values.forEach((value,index)=>out=out.replace(`{${index}}`,String(value)));return out;};}
function compare(a,b){assert.deepEqual(plain(b.state),plain(a.state),'hook state');assert.deepEqual(plain(b.trace),plain(a.trace),'effect sequence');const before=a.render(),after=b.render();assert.deepEqual(plain(after),plain(before),'element tree/props');assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before),'rendered HTML');}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const summary={client:{name:'token-A',status:'active',created_at:'2026-10-29T00:00:00Z'},windows:{'5h':{requests:1,tokens:100,cost:.001,remaining_usd:99.999},'7d':{requests:2,tokens:200,cost:.002,remaining_usd:99.998},total:{requests:3,tokens:300,cost:.003}}};
const bucket={t:'2026-10-30T00:00:00Z',model:'claude-sonnet-4-6',count:2,tokens:1100,input_tokens:100,output_tokens:100,cache_read:800,cache_write:100,cost:'0.00123'};
const row={id:'row-a',trace_id:'trace-a',created_at:'2026-10-30T00:01:02Z',request_model:'claude-sonnet-4-6',billed_model:'claude-sonnet-4-6-20251001',response_status:200,input_tokens:'1234',output_tokens:'567',cache_read:'1000',cache_write:'250',cache_write_1h:'100',total_tokens:'3051',input_mtok:'3',output_mtok:'15',cache_read_mtok:'.3',cache_write_mtok:'3.75',billing_multiplier:'.5',cost:'.00683475',first_token_ms:12,latency_ms:1234,streaming:true,retry_count:2,consumed_subscription_id:'sub-a',consumed_plan_type:'quota',consumed_plan_name:'余额',consumed_balance_after:'9.99316525',current_balance:'9.8'};
const cursor={createdAt:row.created_at,id:row.id};
function initial(changes={}){return Object.assign(['sk-input',false,false,'',summary,'sk-active',0,'24h','tokens','','2026-10-30T00:00:00','2026-10-30T12:00:00','2026-10-30T00:00:00','2026-10-30T12:00:00',true,[bucket],false,[row],cursor,false,new Set(),false],changes);}
function setup(modern,input=[],behavior={}){
 const state=[...input],refs=[],trace=[],effects=[],callbacks=[],timers=new Map(),blobs=[];let index=0,refIndex=0,timerId=0;
 const t=translate(behavior.locale??'zh');
 const useState=value=>{const ix=index++;if(!(ix in state))state[ix]=typeof value==='function'?value():value;return[state[ix],next=>{state[ix]=typeof next==='function'?next(state[ix]):next;trace.push(['state',ix,plain(state[ix])]);}];};
 const fetch=async(path,options)=>{trace.push(['request',path,options]);const output=behavior.request?await behavior.request(path,options):{status:200,body:path.endsWith('/timeline')?{buckets:[bucket]}:path.endsWith('/logs')?{items:[row],cursor}:summary};return{status:output.status??200,json:async()=>{if(output.jsonError)throw Error('bad JSON');return output.body;}};};
 const context=vm.createContext({p:{Fragment:React.Fragment,useState,useRef(value){const ix=refIndex++;if(!(ix in refs))refs[ix]={current:value};return refs[ix];},useMemo:fn=>fn(),useCallback:(fn,deps)=>{callbacks.push({fn,deps});return fn;},useEffect:(fn,deps)=>effects.push({fn,deps})},n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,Fragment:React.Fragment,Date:FrozenDate,Error,Map,Set,Blob,fetch,publicKeyUsageResources:createPublicKeyUsageApi(fetch),...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),yk:()=>t,dependencies:{Components:{f4:components.PieChart}},setInterval(fn,ms){const id=++timerId;timers.set(id,fn);trace.push(['interval',id,ms]);return id;},clearInterval(id){timers.delete(id);trace.push(['clearInterval',id]);},URL:{createObjectURL(blob){blobs.push(blob);trace.push(['blob',blob.type]);return 'blob:key-usage';},revokeObjectURL(url){trace.push(['revoke',url]);}},document:{createElement(tag){trace.push(['element',tag]);return{click(){trace.push(['download',this.href,this.download]);}};}}});
 vm.runInContext((modern?modernSources.join('\n'):projectPalette(usageFixture.map(x=>x.before).join('\n'))+'\n'+projectPalette(fixture.map(x=>x.before).join('\n')))+`;this.helpers={${helperNames.join(',')}};this.page=${modern?'createKeyUsagePage(dependencies).KeyUsagePage':'XK'};`,context);
 return{state,refs,trace,effects,callbacks,timers,blobs,t,helpers:context.helpers,render(){index=0;refIndex=0;effects.length=0;callbacks.length=0;return context.page();},tick(){for(const fn of [...timers.values()])fn();},async submit(){const tree=this.render();await nodes(tree,'form')[0].props.onSubmit({preventDefault(){trace.push(['preventDefault']);}});},async runEffects(){const cleanups=effects.map(e=>e.fn()).filter(x=>typeof x==='function');await flush();return()=>cleanups.forEach(fn=>fn());}};
}

test('key usage seam freezes 22 active declarations and refuses changed or missing boundaries',()=>{
 assert.equal(fixture.length,22);assert.deepEqual(keyUsageCatalog,fixture.map(({name,sha256})=>({name,sha256})));for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 const source=assemblePreservedConsole({migrateKeyUsagePage:false});assert.equal(keyUsageEdits(source).length,22);const assembled=replaceKeyUsage(source);assert.ok(assembled.includes(keyUsageFactory));const oldNames=parseAst(assembled).body.filter(n=>n.type==='FunctionDeclaration').map(n=>n.id.name);for(const entry of fixture)assert.ok(!oldNames.includes(entry.name));
 assert.throws(()=>keyUsageEdits(source.replace('function XK()', 'function renamedXK()')),/XK \(0 declarations\)/);assert.throws(()=>keyUsageEdits(source.replace('function XK() {','function XK() { ')),/XK \(source differs\)/);
 const modern=readFileSync(new URL('../../../src/pages/key-usage/key-usage.tsx',import.meta.url),'utf8');assert.doesNotMatch(modern,/\bfetch\(/);assert.doesNotMatch(modern,/@ts-(?:ignore|nocheck)|\bany\b/);
});

test('public resource client preserves anonymous POST paths, JSON payloads, raw statuses and failures',async()=>{
 const calls=[],responses=[];const api=createPublicKeyUsageApi(async(path,options)=>{calls.push([path,options]);const response={status:429,json:async()=>({retry_after:11})};responses.push(response);return response;});
 const bodies=[{token:'sk-body'},{token:'sk-body',granularity:'hour',created_at:'2026-10-30',model:'model-a'},{token:'sk-body',limit:50,since:'a',until:'z',cursor_at:'y',cursor_id:'c'}];
 for(const [index,key]of ['lookup','timeline','logs'].entries())assert.strictEqual(await api[key](bodies[index]),responses[index]);
 assert.deepEqual(calls.map(x=>x[0]),['/api/public/key-usage','/api/public/key-usage/timeline','/api/public/key-usage/logs']);for(const[index,[,options]]of calls.entries())assert.deepEqual(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(bodies[index])});
 const error=Error('offline'),broken=createPublicKeyUsageApi(async()=>{throw error;});await assert.rejects(broken.lookup({token:'key'}),x=>x===error);
});

test('key usage date/range/cursor filters and retry-after parsing match the frozen helpers',()=>{
 const a=setup(false).helpers,b=setup(true).helpers,range={since:new FrozenDate('2026-10-29T00:00:00Z'),until:new FrozenDate(),granularity:'hour'};
 for(const start of ['','2026-10-30T00:00','2026-10-30T02:00','bad'])for(const end of ['','2026-10-30T01:00','2026-10-29T23:00','bad'])for(const model of ['','a&b'])for(const current of [null,cursor]){const query={token:'sk-A',range,model,timeSearch:start,timeSearchEnd:end,cursor:current};for(const name of ['HK','UK'])assert.deepEqual(plain(b[name](query)),plain(a[name](query)));assert.deepEqual(plain(b.k4(range,start,end)),plain(a.k4(range,start,end)));}
 assert.equal(b.HK({token:'sk-A',range,model:'',timeSearch:'2026-10-30T02:00',timeSearchEnd:'2026-10-30T01:00'}).until,'2026-10-29T18:00:01.000Z');
 for(const value of [null,undefined,{},1,'60',[],{retry_after:0},{retry_after:1.9},{retry_after:-1},{retry_after:Infinity},{retry_after:'60'},{retry_after:null}])assert.equal(b.$K(value),a.$K(value));
});

test('key usage exact billing/cache calculations, explicit/inferred multipliers and formatters are unchanged',()=>{
 const a=setup(false).helpers,b=setup(true).helpers;
 for(const write1h of [-1,0,100,250,999,'bad'])for(const multiplier of [undefined,0,-1,.5,'2',Infinity,NaN])for(const rate of [undefined,0,6,'7.5','bad']){const input={...row,cache_write_1h:write1h,billing_multiplier:multiplier,cache_write_1h_mtok:rate};assert.deepEqual(plain(b.WK(input)),plain(a.WK(input)));}
 for(const value of [null,undefined,'',1,-1,0,1000000,.000001,.001,NaN,Infinity,'0.5','x',true,{},[]])for(const name of ['S4','bA','FK','Wr'])assert.equal(b[name](value),a[name](value));
 for(const value of [-1,0,1,.000001,.001,999,1000,1e6,Infinity,NaN])for(const name of ['sl','jA','N4'])assert.equal(b[name](value),a[name](value));
 for(const at of ['bad','2026-10-30T03:20:15Z']){assert.equal(b.KK(at),a.KK(at));for(const unit of ['hour','day'])assert.equal(b.qK(at,unit),a.qK(at,unit));}
 for(const value of [{},{first_token_ms:0},{first_token_ms:1500},{streaming:false}])assert.equal(b.JK(value,translate('en')),a.JK(value,translate('en')));
 for(const status of [0,199,200,299,300,400,499,500,599])for(const source of ['gw','upstream'])for(const reason of ['', 'blocked'])assert.deepEqual(plain(b.VK({response_status:status,block_source:source,block_reason:reason})),plain(a.VK({response_status:status,block_source:source,block_reason:reason})));
});

test('key usage lookup/dashboard loading/error/empty/detail trees and HTML match in both locales',()=>{
 const scenarios=[[],['sk',true,false,'error'],initial(),initial({15:[],17:[],18:null}),initial({16:true,19:true,21:true}),initial({3:'error',20:new Set(['row-a'])}),initial({17:[{...row,input_mtok:null,streaming:false,first_token_ms:null,consumed_subscription_id:null,error_message:'<failure>',response_status:503}],20:new Set(['row-a'])}),initial({6:15})];
 for(const locale of ['zh','en'])for(const state of scenarios)compare(setup(false,state,{locale}),setup(true,state,{locale}));
});

test('key usage form trims input, toggles visibility and preserves successful exact-200 lookup lifecycle',async()=>{
 const runs=[];for(const modern of [false,true]){const h=setup(modern);let tree=h.render();nodes(tree,'input')[0].props.onChange({target:{value:' sk-example '}});assert.equal(h.state[0],'sk-example');nodes(tree,'button')[0].props.onClick();assert.equal(h.state[1],true);await h.submit();assert.equal(h.state[5],'sk-example');assert.deepEqual(plain(h.state[4]),summary);assert.equal(h.state[2],false);assert.equal(h.trace.find(x=>x[0]==='request')[2].body,JSON.stringify({token:'sk-example'}));runs.push(h);}compare(...runs);
 for(const block of [{2:true},{6:5}])for(const modern of [false,true]){const h=setup(modern,Object.assign(['sk',false,false,'',null],block));await h.submit();assert.equal(h.trace.filter(x=>x[0]==='request').length,0);}
});

test('key usage 404/429/unexpected status/network/JSON errors and countdown cleanup remain identical',async()=>{
 for(const output of [{status:404},{status:429,body:{retry_after:2.9}},{status:429,jsonError:true},{status:201,body:summary},{status:503},{status:200,jsonError:true},new Error('offline')]){const runs=[];for(const modern of [false,true]){const h=setup(modern,['sk'],{request(){if(output instanceof Error)throw output;return output;}});h.render();const cleanup=h.effects[0].fn();await h.submit();assert.equal(h.state[2],false);assert.equal(h.state[4],null);if(output.status===429&&output.body){assert.equal(h.state[6],2);h.tick();assert.equal(h.state[6],1);h.tick();assert.equal(h.state[6],0);assert.equal(h.timers.size,0);}cleanup();runs.push(h);}compare(...runs);}
 const runs=[];for(const modern of [false,true]){const h=setup(modern,['sk'],{request(){return{status:429,body:{retry_after:10}};}});h.render();const cleanup=h.effects[0].fn();await h.submit();assert.equal(h.timers.size,1);cleanup();assert.equal(h.timers.size,0);runs.push(h);}compare(...runs);
});

test('key usage timeline/log effects retain exact payloads, bucket defaults, pagination and failure state',async()=>{
 for(const output of [{status:200,body:{}},{status:200,body:{buckets:[bucket],items:[row],cursor}},{status:404},{status:429,body:{retry_after:3}},{status:200,jsonError:true},new Error('offline')]){const runs=[];for(const modern of [false,true]){const h=setup(modern,initial(),{request(){if(output instanceof Error)throw output;return output;}});h.render();h.effects[1].fn();await h.callbacks[0].fn();h.render();await h.callbacks[1].fn(null);h.render();h.refs[1].current=0;await h.callbacks[1].fn(cursor);assert.equal(h.state[16],false);assert.equal(h.state[19],false);const requests=h.trace.filter(x=>x[0]==='request');assert.equal(JSON.parse(requests[0][2].body).token,'sk-active');assert.equal(JSON.parse(requests[1][2].body).limit,50);if(requests[2])assert.equal(JSON.parse(requests[2][2].body).cursor_id,'row-a');runs.push(h);}compare(...runs);}
 for(const changed of [{5:''},{6:5}]){const runs=[];for(const modern of [false,true]){const h=setup(modern,initial(changed));h.render();await h.runEffects();assert.equal(h.trace.filter(x=>x[0]==='request').length,0);runs.push(h);}compare(...runs);}
});

test('key usage refresh preserves summary then timeline/log flow and 429 suppresses follow-on requests',async()=>{
 for(const status of [200,429,500]){const runs=[];for(const modern of [false,true]){const h=setup(modern,initial({20:new Set(['row-a'])}),{request(path){return path==='/api/public/key-usage'?{status,body:status===429?{retry_after:8}:summary}:{status:200,body:path.endsWith('/timeline')?{buckets:[bucket]}:{items:[row],cursor}};}});h.render();h.effects[1].fn();await h.callbacks[2].fn();assert.equal(h.state[21],false);assert.equal(h.state[20].size,0);assert.equal(h.trace.filter(x=>x[0]==='request').length,status===429?1:3);runs.push(h);}compare(...runs);}
 for(const state of [initial({5:''}),initial({21:true}),initial({6:2})])for(const modern of [false,true]){const h=setup(modern,state);h.render();h.effects[1].fn();await h.callbacks[2].fn();assert.equal(h.trace.filter(x=>x[0]==='request').length,0);}
});

test('key usage chart aggregation, selected-model decomposition, filters, expansion and reset retain state',()=>{
 const buckets=[bucket,{...bucket,t:'2026-10-29T23:00:00Z',model:'z-model',tokens:5,count:1,cost:2},{...bucket,tokens:200,count:3,cost:'bad'},{...bucket,model:'a-model',tokens:10,count:4,cost:null}];
 for(const metric of ['tokens','count'])for(const model of ['','claude-sonnet-4-6']){const a=setup(false,initial({8:metric,9:model,15:buckets})),b=setup(true,initial({8:metric,9:model,15:buckets}));compare(a,b);const tree=b.render(),chart=nodes(tree,components.StackedUsageChart)[0],pie=nodes(tree,components.PieChart)[0];assert.deepEqual(Array.from(chart.props.xLabels),['2026-10-29T23:00:00Z','2026-10-30T00:00:00Z']);assert.equal(pie.props.slices.reduce((n,x)=>n+x.value,0),metric==='tokens'?1315:10);if(model&&metric==='tokens')assert.deepEqual(Array.from(chart.props.series,x=>x.label),['Input','Output','缓存读','缓存写']);}
 const runs=[];for(const modern of [false,true]){const h=setup(modern,initial());let tree=h.render();nodes(tree,components.SegmentedControl)[0].props.onChange('7d');nodes(tree,components.SegmentedControl)[1].props.onChange('count');nodes(tree,components.ConsoleSelect)[0].props.onChange({target:{value:'model-a'}});tree=h.render();const fields=nodes(tree,components.ConsoleInput);fields[0].props.onChange({target:{value:' 2026-10-30T01:00 '}});fields[1].props.onChange({target:{value:' 2026-10-30T02:00 '}});tree=h.render();nodes(tree,components.ConsoleInput)[0].props.onKeyDown({key:'Enter'});assert.equal(h.state[12],'2026-10-30T01:00');assert.equal(h.state[13],'2026-10-30T02:00');tree=h.render();nodes(tree,'tr').find(x=>x.props.onClick).props.onClick();assert.equal(h.state[20].has('row-a'),true);button(h.render(),h.t('keyUsage.reset')).props.onClick();button(h.render(),h.t('keyUsage.backToLookup')).props.onClick();assert.equal(h.state[4],null);assert.equal(h.state[5],'');assert.equal(h.state[0],'');assert.equal(h.state[17].length,0);runs.push(h);}compare(...runs);
});

test('key usage CSV preserves exact fields, formatting, download filename and URL cleanup',async()=>{
 const runs=[];for(const modern of [false,true]){const h=setup(modern,initial({17:[row,{...row,request_model:'model,"quoted"',first_token_ms:null,latency_ms:null,block_reason:'blocked',cost:null}]}));button(h.render(),h.t('keyUsage.exportCsv')).props.onClick();assert.equal(h.blobs.length,1);runs.push(h);}compare(...runs);const before=await runs[0].blobs[0].text(),after=await runs[1].blobs[0].text();assert.equal(after,before);assert.ok(after.includes('1234,567,250,1000,3051,0.006835,12,1234'));assert.deepEqual(runs[1].trace.filter(x=>x[0]==='download'||x[0]==='revoke'),[['download','blob:key-usage',`key-usage-logs-${FrozenDate.now()}.csv`],['revoke','blob:key-usage']]);
});
