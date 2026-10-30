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
import {createPersonalApi} from '../../../src/api/personal.ts';
import {createSubscriptionsApi} from '../../../src/api/subscriptions.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/plans-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/plans.tsx',import.meta.url);
const transformed=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(transformed.errors.length,0);
let modernSource=transformed.code;
for(const node of parseAst(modernSource).body.toReversed()){
 if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start);
}
const WalletSummary=props=>React.createElement('div',{'data-wallet':'summary'},props.wallet.pool?.plan_name,props.wallet.quota?.balance);
function plain(value){
 if(typeof value==='function')return '<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:'<component>',key:value.key,props:plain(value.props)};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));
 return value;
}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type)];}
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[];let cursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return [state[index],v=>{state[index]=typeof v==='function'?v(state[index]):v;trace.push(['state',index,plain(state[index])]);}];};
 const transport={async requestJson(path,options){trace.push(['request',path,options]);return behavior.request?behavior.request(path,options):path==='/me/dashboard?window=7d'?{wallet:{pool:null,quota:null,consumption_order:'pool_first'}}:[];},async requestText(){throw Error('unexpected');}};
 const navigate=path=>trace.push(['navigate',path]);
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn)},useNavigate:()=>navigate,ai:()=>navigate,Ak:WalletSummary,WalletSummary,subscriptionsResources:createSubscriptionsApi(transport),personalResources:createPersonalApi(transport),document:{getElementById(id){trace.push(['element',id]);return behavior.noElement?null:{scrollIntoView(options){trace.push(['scroll',options]);}};}}});
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?x.exportName:x.name}`).join(',')}};`,context);
 return {state,trace,methods:context.methods,render(name='JW',props){cursor=0;effects.length=0;return context.methods[name](props);},async effect(){effects[0]();await new Promise(resolve=>setImmediate(resolve));}};
}
function equalTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before));}
const quota={id:'q',name:'Quota',type:'quota',price:'12.50',quota_amount:'20.500',description:'desc <&>',recommended:true};
const pool={id:'p',name:'Pool',type:'pool',price:'99.9',subtype:'monthly',features:['A','B'],duration_days:30,max_concurrent:2,limit_5h_usd:'5',limit_1d_usd:10,limit_7d_usd:'bad',limit_30d_usd:0,recommended:true};
const empty={pool:null,quota:null,consumption_order:'pool_first'};
test('plans freezes catalog, wallet links, recommendation and card DOM without CSS or wording changes',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const state of [[],[[],[],empty,false],[[quota,pool],[],empty,false],[[quota,pool],[],{...empty,quota:{balance:1}},false]])equalTrees(harness(false,state).render(),harness(true,state).render());
 for(const plan of [quota,{...quota,quota_amount:'',description:null},pool,{...pool,subtype:'custom',features:[],duration_days:0,max_concurrent:1},{...pool,limit_5h_usd:null,limit_1d_usd:0}])for(const recommended of [false,true])for(const name of ['KW','WW'])equalTrees(harness(false).render(name,{plan,recommended,onBuy(){}}),harness(true).render(name,{plan,recommended,onBuy(){}}));
});
test('plans parallel reads preserve independent fallback, current subscription normalization and loading-finally',async()=>{
 for(const values of [ [[quota,pool],[],{wallet:empty}], [[quota],{plan_name:'Quota',plan_type:'quota',status:'active'},{wallet:empty}], [null,null,null], [{items:[pool]},false,{}], [new Error('plans'),new Error('sub'),new Error('dashboard')] ]){
  const outputs=[];for(const modern of [false,true]){
   const h=harness(modern,[],{request(path){const index=['/plans','/subscription','/me/dashboard?window=7d'].indexOf(path),value=values[index];if(value instanceof Error)throw value;return value;}});
   h.render();await h.effect();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()});assert.equal(h.state[3],false);
  }
  assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});
test('plan actions retain checkout matching and smooth scroll fallback without inventing an unmatched plan',()=>{
 for(const subscriptions of [[],[{plan_name:'Pool',plan_type:'pool',status:'active'},{plan_name:'Quota',plan_type:'quota',status:'active'}],[{plan_name:'Missing',plan_type:'quota',status:'active'}],[{plan_name:'Pool',plan_type:'pool',status:'expired'}]])for(const noElement of [false,true]){
  const outputs=[];for(const modern of [false,true]){
   const h=harness(modern,[[quota,pool],subscriptions,empty,false],{noElement});const tree=h.render();const wallet=nodes(tree,WalletSummary)[0];wallet.props.onRecharge();wallet.props.onSubscribe();
   nodes(tree,h.methods.KW)[0].props.onBuy();nodes(tree,h.methods.WW)[0].props.onBuy();outputs.push(plain(h.trace));
  }assert.deepEqual(outputs[1],outputs[0]);
 }
});
test('pending orders preserve truncation, amount display and exact resume URL',async()=>{
 const orders=Array.from({length:5},(_,i)=>({plan_name:'Plan '+i,amount:1.5+i,plan_id:'p&'+i,out_trade_no:'order='+i}));
 for(const value of [{pending:[]},{pending:orders},{pending:null},null,new Error('unavailable')]){
  const outputs=[];for(const modern of [false,true]){
   const h=harness(modern,[],{request(){if(value instanceof Error)throw value;return value;}});h.render('qW');await h.effect();const tree=h.render('qW');const button=nodes(tree,'button')[0];button?.props.onClick();outputs.push({tree,trace:plain(h.trace),state:plain(h.state)});
  }equalTrees(outputs[0].tree,outputs[1].tree);assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);
 }
});
test('plans delayed fetch retains loading state until every independent request settles',async()=>{
 for(const modern of [false,true]){
  const resolvers=[];const h=harness(modern,[],{request:()=>new Promise(resolve=>resolvers.push(resolve))});h.render();const run=h.effect();assert.equal(h.state[3],true);resolvers[0]([quota]);resolvers[1]([]);await new Promise(resolve=>setImmediate(resolve));assert.equal(h.state[3],true);resolvers[2]({wallet:empty});await run;await new Promise(resolve=>setImmediate(resolve));assert.equal(h.state[3],false);
 }
});
test('plan numeric and badge helpers preserve non-finite/prefix/unknown input behavior',()=>{
 const before=harness(false),after=harness(true);
 for(const value of [null,undefined,'',0,1.5,-2,'1.2usd','bad',NaN,Infinity,[],{}])assert.equal(after.methods.GW(value),before.methods.GW(value));
 for(const tone of ['ok','mute','warn','err','accent','unknown'])equalTrees(before.render('KB',{tone,children:'test'}),after.render('KB',{tone,children:'test'}));
});
