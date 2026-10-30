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
import {createGroupsApi} from '../../../src/api/groups.ts';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/groups-page-before-typescript.json',import.meta.url),'utf8'));
const modernSources=[];
for(const module of ['/src/components/group-badge.tsx','/src/pages/groups.tsx']){
 const path=new URL('../../..'+module,import.meta.url);const result=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(result.errors.length,0);
 let code=result.code;
 for(const node of parseAst(code).body.toReversed()) {
  if(node.type==='ImportDeclaration')code=code.slice(0,node.start)+code.slice(node.end);
  else if(node.type==='ExportNamedDeclaration'&&node.declaration)code=code.slice(0,node.start)+code.slice(node.declaration.start);
 }
 modernSources.push(code);
}
const componentNames=['ConsoleButton','ConsoleToggle','ConsoleBadge','ConsoleTable','FieldLabel','ConsoleInput','ConsoleModal'];
const components=Object.fromEntries(componentNames.map(name=>[name, props=>React.createElement('div',{'data-component':name},props.children,props.footer)]));
const componentAlias={F:'ConsoleButton',bt:'ConsoleToggle',he:'ConsoleBadge',Sr:'ConsoleTable',te:'FieldLabel',ge:'ConsoleInput',ir:'ConsoleModal'};
function plain(value){
 if(typeof value==='function')return '<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(value instanceof Set||Object.prototype.toString.call(value)==='[object Set]')return [...value];
 if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:'<component>',key:value.key,props:plain(value.props)};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));
 return value;
}
function nodes(node,type){
 if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));
 if(!React.isValidElement(node))return [];
 return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];
}
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],timers=[],cleanups=[];let cursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=typeof initial==='function'?initial():initial;return [state[index],v=>{state[index]=typeof v==='function'?v(state[index]):v;trace.push(['state',index,plain(state[index])]);}];};
 const useEffect=(fn)=>effects.push(fn);
 const groupResources=createGroupsApi({async requestJson(path,options){trace.push(['request',path,options]);return behavior.request?behavior.request(path,options):{items:[]};},async requestText(){throw Error('unexpected');}});
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect,useCallback:fn=>fn},Error,Set,Number,groupResources,...components,...Object.fromEntries(Object.entries(componentAlias).map(([a,b])=>[a,components[b]])),
  setTimeout(fn,delay){trace.push(['timer',delay]);timers.push(fn);return timers.length;},clearTimeout(id){trace.push(['clear',id]);},
 });
 const aliases=fixture.map(x=>`${x.name}:${modern?x.exportName:x.name}`).join(',');
 vm.runInContext((modern?modernSources.join('\n'):fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${aliases}};`,context);
 return {state,trace,timers,methods:context.methods,render(name='Rte',props){cursor=0;effects.length=0;return context.methods[name](props);},async effects(){for(const effect of effects.splice(0)){const c=effect();if(typeof c==='function')cleanups.push(c);}await new Promise(resolve=>setImmediate(resolve));},cleanup(){for(const c of cleanups.splice(0))c();},flush(){for(const fn of timers.splice(0))fn();}};
}
function equalTrees(old,next){assert.deepEqual(plain(next),plain(old));assert.equal(renderToStaticMarkup(next),renderToStaticMarkup(old));}
const row={id:'group-1',name:'分组 A',description:'说明 <&>',cost_multiplier:'0.500',color:'teal',vendor_assignable:true,is_default:false,account_count:2,client_count:3};
function initial({rows=[row],loading=false,toast=null,pending=new Set(),open=false,edit=null,name='',description='',multiplier='1.000',color='',error='',saving=false,deleting=null,removing=false}={}){return [rows,loading,toast,pending,open,edit,name,description,multiplier,color,error,saving,deleting,removing];}
function button(tree,label){return nodes(tree,components.ConsoleButton).find(x=>x.props.children===label);}
function table(tree){return nodes(tree,components.ConsoleTable)[0];}

test('group migration retains frozen active source boundaries and all form markup/states',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const values of [[],initial(),initial({rows:[]}),initial({open:true}),initial({open:true,edit:row,name:row.name,description:row.description,multiplier:'0.500',color:'teal'}),initial({deleting:row,removing:true}),initial({toast:{message:'error <&>',tone:'err'},error:'失败',saving:true})]){
  const old=harness(false,values),next=harness(true,values);equalTrees(old.render(),next.render());
  const a=table(old.render()),b=table(next.render());if(a)for(let i=0;i<a.props.columns.length;i++)for(const r of [row,{...row,is_default:true},{...row,color:null,description:'',cost_multiplier:null}])equalTrees(a.props.columns[i].render(r),b.props.columns[i].render(r));
 }
});
test('group loading preserves response fallback, error toast and loading finalization',async()=>{
 for(const value of [{items:[row]},{items:[]},{items:null},{items:'invalid'},null,new Error('network'),{errorThrown:true}]){
  const outputs=[];
  for(const modern of [false,true]){const h=harness(modern,[],{request(){if(value instanceof Error||value?.errorThrown)throw value;return value;}});h.render();await h.effects();outputs.push({state:plain(h.state),trace:plain(h.trace),tree:h.render()});}
  assert.deepEqual(outputs[1].state,outputs[0].state);assert.deepEqual(outputs[1].trace,outputs[0].trace);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});
test('group create/edit keeps validation, exact serialization and success/failure ordering',async()=>{
 const cases=[{name:' '},{name:'x',multiplier:'0.099'},{name:'x',multiplier:'10.001'},{name:'x',multiplier:'NaN'},{name:' new ',multiplier:'',description:' desc ',color:''},{name:'edited',edit:row,multiplier:'0.5',color:'teal'},{name:'failed',failure:new Error('conflict')},{name:'failed',failure:'raw error'}];
 for(const scenario of cases){const outputs=[];for(const modern of [false,true]){
  const h=harness(modern,initial({open:true,...scenario}),{request(path,options){if(options?.method&&scenario.failure)throw scenario.failure;return options?{}:{items:[row]};}});
  await button(h.render(),'保存').props.onClick();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});
 }assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);}
});
test('group edit and new actions reset the same fields; pending save exposes identical disabled controls',async()=>{
 for(const modern of [false,true]){
  let resolve;const request=new Promise(r=>{resolve=r;});
  const h=harness(modern,initial({error:'old',color:'rose',name:'prior'}),{request:(_p,o)=>o?request:{items:[row]}});
  const edit=table(h.render()).props.columns.at(-1).render(row);button(edit,'编辑').props.onClick();
  assert.equal(h.state[5],row);assert.equal(h.state[8],'0.500');assert.equal(h.state[10],'');
  button(h.render(),'新建组').props.onClick();assert.equal(h.state[5],null);assert.equal(h.state[6],'');assert.equal(h.state[8],'1.000');
  nodes(h.render(),components.ConsoleInput)[0].props.onChange({target:{value:'new'}});
  const pending=button(h.render(),'保存').props.onClick();assert.equal(h.state[11],true);assert.equal(button(h.render(),'保存中…').props.disabled,true);
  resolve({});await pending;assert.equal(h.state[11],false);assert.equal(h.state[4],false);
 }
});
test('group delete and supplier assignment keep request payloads, immutable rows, busy sets and failure cleanup',async()=>{
 for(const fail of [null,new Error('denied'),'unknown'])for(const action of ['delete','toggle']){
  const outputs=[];
  for(const modern of [false,true]){
   const h=harness(modern,initial({deleting:action==='delete'?row:null}),{request(path,options){if(options&&fail)throw fail;return options?{}:{items:[]};}});
   if(action==='delete')await button(h.render(),'删除').props.onClick();
   else {const toggle=table(h.render()).props.columns.find(c=>c.key==='vendor_assignable').render(row);toggle.props.onChange();await new Promise(resolve=>setImmediate(resolve));}
   outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});
  }
  assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});
test('group color hashing, prototype-sensitive lookup, multiplier text, badge and timed toast remain equivalent',async()=>{
 const old=harness(false),next=harness(true);
 for(const value of [null,undefined,'',0,-1,.5,'0.500','nope',NaN,Infinity,{},[],true])assert.equal(next.methods.W0(value),old.methods.W0(value));
 for(const name of ['','a','中文组','😀','x'.repeat(10000)])assert.deepEqual(plain(next.methods.j9(name)),plain(old.methods.j9(name)));
 for(const color of ['slate','teal','unknown','toString','__proto__',null,undefined,1]){assert.equal(next.methods.w9(color),old.methods.w9(color));for(const name of ['',null,'分组'])assert.deepEqual(plain(next.methods.S9({color,name})),plain(old.methods.S9({color,name})));}
 for(const props of [{},{id:'abcdefghi'},{id:'g',name:'<A&>',color:'teal'},{id:null,name:'x'}])equalTrees(old.render('Su',props),next.render('Su',props));
 for(const toast of [null,{message:'saved',tone:'ok'},{message:'failed',tone:'err'}]){
  const traces=[];for(const modern of [false,true]){const h=harness(modern);const element=h.render('Lte',{toast,onClose:()=>h.trace.push(['close'])});await h.effects();h.flush();h.cleanup();traces.push({tree:element,trace:plain(h.trace)});}
  equalTrees(traces[0].tree,traces[1].tree);assert.deepEqual(traces[1].trace,traces[0].trace);
 }
});
