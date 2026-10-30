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
const fixture=JSON.parse(readFileSync(new URL('./fixtures/request-logs-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/request-logs.tsx',import.meta.url);
const result=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(result.errors.length,0);
let modernSource=result.code;
for(const node of parseAst(modernSource).body.toReversed()){
 if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start);
}
const names=['ConsoleToolbar','FieldLabel','ConsoleSelect','ConsoleBadge','ConsoleButton','ConsoleToggle'];
const components=Object.fromEntries(names.map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children)]));
const aliases={Ga:'ConsoleToolbar',te:'FieldLabel',nt:'ConsoleSelect',he:'ConsoleBadge',F:'ConsoleButton',bt:'ConsoleToggle'};
function plain(value){
 if(typeof value==='function')return '<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:'<component>',key:value.key,props:plain(value.props)};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));
 return value;
}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(n=>nodes(n,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type)];}
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[];let cursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return [state[index],v=>{state[index]=typeof v==='function'?v(state[index]):v;trace.push(['state',index,plain(state[index])]);}];};
 const transport={async requestJson(path,options){trace.push(['request',path,options]);return behavior.request?behavior.request(path,options):path==='/clients'?[]:{items:[],cursor:null};},async requestText(){throw Error('unexpected');}};
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn),Fragment:React.Fragment},Error,URLSearchParams,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),clientResources:createClientsApi(transport),personalResources:createPersonalApi(transport)});
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?x.exportName:x.name}`).join(',')},Sh:${modern?'firstContentLatencyText':'Sh'}};`,context);
 return {state,trace,methods:context.methods,render(name='xW',props){cursor=0;effects.length=0;return context.methods[name](props);},async effect(index){effects[index]();await new Promise(resolve=>setImmediate(resolve));}};
}
function equalTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before));}
const row={trace_id:'trace-one',created_at:'2026-10-30T02:00:00.000Z',client_name:'client <&>',request_model:'claude-sonnet-4-5',response_status:200,latency_ms:2300,first_token_ms:50,total_tokens:'620',input_tokens:100,output_tokens:20,cache_write:200,cache_read:300,streaming:true,method:'POST',path:'/v1/messages'};
const cursor={id:'cursor-1',createdAt:'2026-10-30T02:00:00.000Z'};
function initial({rows=[row],next=cursor,loading=false,client='',blocked=false,clients=[{id:'client-1',name:'One'}],expanded={}}={}){return [rows,next,loading,client,blocked,clients,expanded];}
test('request log migration freezes eleven declarations and preserves empty/loading/filter/expanded markup',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const state of [[],initial(),initial({rows:[],next:null}),initial({loading:true,client:'client-1',blocked:true}),initial({expanded:{'trace-one':true}})])equalTrees(harness(false,state).render(),harness(true,state).render());
});
test('log details retain tokens/cache, response precedence, stream diagnostics and exception DOM',()=>{
 const cases=[row,{...row,response_status:null,total_tokens:0},{...row,block_reason:'rate limit',block_source:'gw',error_message:'bad <&>'},{...row,stream_terminal_state:'client_cancelled'},{...row,stream_terminal_state:'failed',stream_error_code:'adapter',stream_saw_message_stop:false,stream_client_disconnected:true,stream_diagnostics:{last_upstream_event:'error',last_client_event:'message_start',bytes_from_upstream:'1234',bytes_to_client:10,first_chunk_ms:0,last_chunk_ms:100,first_content:{phase:'awaiting_event',event_counts:{ping:3,bad:'x'},header_ms:0,remaining_budget_ms:200}}},{...row,stream_terminal_state:'incomplete',stream_saw_message_stop:null}];
 for(const value of cases){equalTrees(harness(false).render('pW',{log:value}),harness(true).render('pW',{log:value}));equalTrees(harness(false).methods.O4(value),harness(true).methods.O4(value));}
});
test('log client discovery retains array/items fallback and failure behavior',async()=>{
 for(const response of [[],[{id:'1',name:'test'}],{items:[{id:'1',name:'test'}]},{items:null},{items:'invalid'},null,new Error('unavailable')]){
  const results=[];for(const modern of [false,true]){const h=harness(modern,[],{request(){if(response instanceof Error)throw response;return response;}});h.render();await h.effect(0);results.push({state:plain(h.state),trace:plain(h.trace)});}assert.deepEqual(results[1],results[0]);
 }
});
test('log initial reload and cursor pagination preserve query ordering, appending and finally cleanup',async()=>{
 for(const options of [{},{client:'key & 1',blocked:true}])for(const fail of [null,new Error('network')]){
  const results=[];for(const modern of [false,true]){
   const h=harness(modern,initial(options),{request(path){if(fail)throw fail;return {items:[{...row,trace_id:'trace-two'}],cursor:null};}});
   const click=nodes(h.render(),components.ConsoleButton)[0].props.onClick;
   if(fail)await assert.rejects(click(),/network/);else await click();
   assert.equal(h.state[2],false);results.push({state:plain(h.state),trace:plain(h.trace),tree:h.render()});
  }
  assert.deepEqual(results[1].state,results[0].state);assert.deepEqual(results[1].trace,results[0].trace);equalTrees(results[0].tree,results[1].tree);
 }
 for(const modern of [false,true]){
  const h=harness(modern,initial({client:'key & 1',blocked:true,expanded:{'trace-one':true}}),{request:()=>({items:[{...row,trace_id:'fresh'}],cursor:null})});
  h.render();await h.effect(1);assert.equal(h.state[0][0].trace_id,'fresh');assert.deepEqual(plain(h.state[6]),{});assert.equal(h.trace[1][1],'/me/logs?limit=50&client_id=key+%26+1&blocked=true');
 }
});
test('log filter events and row expansion preserve state changes and delayed-load disabling',async()=>{
 const results=[];for(const modern of [false,true]){
  let resolve;const pending=new Promise(r=>{resolve=r;});const h=harness(modern,initial(),{request:()=>pending});
  let tree=h.render();nodes(tree,components.ConsoleSelect)[0].props.onChange({target:{value:'client-2'}});nodes(tree,components.ConsoleToggle)[0].props.onChange({target:{checked:true}});
  nodes(h.render(),'tr').find(n=>n.props.onClick).props.onClick();assert.equal(h.state[6]['trace-one'],true);
  nodes(h.render(),'tr').find(n=>n.props.onClick).props.onClick();assert.equal(h.state[6]['trace-one'],false);
  const promise=nodes(h.render(),components.ConsoleButton)[0].props.onClick();const button=nodes(h.render(),components.ConsoleButton)[0];assert.equal(button.props.disabled,true);assert.equal(button.props.children,'加载中…');
  resolve({items:[],cursor:null});await promise;results.push({trace:plain(h.trace),state:plain(h.state)});
 }assert.deepEqual(results[1],results[0]);
});
test('stream first-content helpers preserve unknown inputs, phases and status precedence',()=>{
 const before=harness(false),after=harness(true);
 for(const value of [undefined,null,0,1.5,-1,NaN,Infinity,'3']){assert.equal(after.methods.tf(value),before.methods.tf(value));assert.equal(after.methods.Sh(value),before.methods.Sh(value));}
 for(const value of [undefined,null,false,[],{},'text',{phase:'unknown'},{phase:'awaiting_headers',event_counts:{ping:1,bad:'2'},upstream_status:200,header_ms:12},{phase:'gate_released',first_event_ms:0,event_counts:[]}])equalTrees(before.render('D4',{value}),after.render('D4',{value}));
 for(const source of [null,'','gw','upstream',true,1])assert.equal(after.methods.mW(source),before.methods.mW(source));
 for(const terminal of [null,'failed','upstream_error','adapter_error','client_cancelled','incomplete','completed'])for(const error of [null,'err'])equalTrees(before.methods.O4({...row,stream_terminal_state:terminal,stream_error_code:error,block_reason:'blocked'}),after.methods.O4({...row,stream_terminal_state:terminal,stream_error_code:error,block_reason:'blocked'}));
});
