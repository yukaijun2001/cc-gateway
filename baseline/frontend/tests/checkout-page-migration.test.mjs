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
import {createSubscriptionsApi} from '../../../src/api/subscriptions.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/checkout-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/checkout.tsx',import.meta.url),compiled=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(compiled.errors.length,0);let modernSource=compiled.code;
for(const node of parseAst(modernSource).body.toReversed()){if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start)}
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:'<component>',key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));return value}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type)]}
function equalTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before))}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],refs=[],intervals=new Map(),timeouts=new Map();let cursor=0,refCursor=0,timerId=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return [state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',index,plain(state[index])])}]};
 const navigate=path=>trace.push(['navigate',path]);const params=new URLSearchParams(behavior.query??'out_trade_no=order%2F1&trade_status=TRADE_SUCCESS');
 const alert=async message=>{trace.push(['alert',message])};
 const transport={async requestJson(path,options){trace.push(['request',path,plain(options)]);return behavior.request?.(path,options)},async requestText(){throw Error('unexpected text')}};
 const location={set href(value){trace.push(['redirect',value])}};
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn),useMemo:fn=>fn(),useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial})},Error,Date,Number,Math,useParams:()=>({planId:behavior.planId===null?undefined:behavior.planId??'plan-1'}),hk:()=>({planId:behavior.planId===null?undefined:behavior.planId??'plan-1'}),useSearchParams:()=>[params],Ud:()=>[params],useNavigate:()=>navigate,ai:()=>navigate,At:{alert},alert,subscriptionsResources:createSubscriptionsApi(transport),window:{location},setInterval(fn,ms){const id=++timerId;intervals.set(id,fn);trace.push(['setInterval',id,ms]);return id},setTimeout(fn,ms){const id=++timerId;timeouts.set(id,fn);trace.push(['setTimeout',id,ms]);return id},clearInterval(id){intervals.delete(id);trace.push(['clearInterval',id])},clearTimeout(id){timeouts.delete(id);trace.push(['clearTimeout',id])}});
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n'))+(modern?'\nconst CheckoutPage=createCheckoutPage({alert});':'')+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?x.exportName:x.name}`).join(',')}};`,context);
 return {state,trace,effects,refs,intervals,timeouts,methods:context.methods,render(name='ZW',props){cursor=0;refCursor=0;effects.length=0;return context.methods[name](props)},effect(index=0){return effects[index]()},async timeout(){const [id,fn]=timeouts.entries().next().value;timeouts.delete(id);await fn();await tick()},interval(){for(const fn of intervals.values())fn()}};
}
const preview={kind:'new_quota',rate:7.1,charge_cny:71,add_usd:10,plan:{name:'Preview name',type:'quota',currency:'CNY',price:71},summary:'same <summary>',details:[{label:'before',value:'<unsafe>'},{label:'after',value:3}],new_expires_at:'2026-12-01T12:00:00Z'};
const plan={id:'plan-1',name:'Catalog name',type:'quota',currency:'USD',price:'12.50',description:'same description'};
const order={plan_name:'Local subscription',plan_type:'quota',subtype:'monthly',amount:'12.50',currency:'CNY',out_trade_no:'order/1',payment_status:'paid',balance:'23.4',expires_at:'2026-12-01T00:00:00Z',paid_at:'2026-11-01T12:30:00Z',plan_id:'plan/1'};

test('checkout and result frozen DOM, all states and helper formatting remain unchanged',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const state of [[],[null,null,false,null,null],[null,null,false,'error',null],...[...['new_pool','renew_pool','upgrade_pool','downgrade_pool','new_quota','merge_quota']].flatMap(kind=>[null,plan].map(p=>[{...preview,kind,bonus_days:2,refund_usd:3,refund_cny:4},p,false,null,null])),[{...preview,rate:0,details:[]},null,false,null,'alipay']])equalTrees(harness(false,state).render(),harness(true,state).render());
 for(const state of ['loading','pending','not_found','success','failed'])for(const halted of [true,false])for(const value of [null,order,{...order,plan_type:'pool',currency:'USD',balance:null}])equalTrees(harness(false,[state,value,null,2,1,halted]).render('oJ'),harness(true,[state,value,null,2,1,halted]).render('oJ'));
 for(const name of ['ro','XW','QW','h0','tJ','rJ','nJ'])for(const value of [null,undefined,'',0,12.25,-3,'12.5','bad','2026-11-01',NaN,Infinity]){let a,b;try{a=harness(false).methods[name](value,'USD')}catch(e){a=e.message}try{b=harness(true).methods[name](value,'USD')}catch(e){b=e.message}assert.equal(b,a)}
 for(const name of ['sJ','iJ','aJ','lJ'])equalTrees(harness(false).render(name),harness(true).render(name));
 for(const kind of ['alipay','wxpay','other'])for(const loading of [false,true])equalTrees(harness(false).render('OA',{kind,loading,disabled:loading,onClick(){}}),harness(true).render('OA',{kind,loading,disabled:loading,onClick(){}}));
 for(const planType of [null,'quota','pool','other'])for(const subtype of [null,'monthly','daily','per_use','unknown'])equalTrees(harness(false).render('f0',{planType,subtype}),harness(true).render('f0',{planType,subtype}));
});

test('checkout preview/catalog parallel loading preserves missing plan, errors and cancellation',async()=>{
 for(const scenario of [{},{planId:null},{error:new Error('load broken')},{error:'opaque error'},{cancel:true}]){
  const outputs=[];for(const modern of [false,true]){const h=harness(modern,[],{...scenario,request:path=>{if(scenario.error)throw scenario.error;return path==='/plans'?[plan]:preview}});h.render();const cleanup=h.effect();if(scenario.cancel)cleanup();await tick();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render()})}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});

test('checkout submission preserves resume payload, redirect, duplicate guard and alert failure',async()=>{
 for(const response of [{pay_url:'https://payment.invalid/local-only'},null,{},new Error('declined'),'opaque error'])for(const resume of [false,true]){
  const outputs=[];for(const modern of [false,true]){const h=harness(modern,[preview,plan,false,null,null],{query:resume?'resume=a%2Fb%20%2B':'',request:()=>{if(response instanceof Error||typeof response==='string')throw response;return response}});let tree=h.render();await nodes(tree,h.methods.OA)[0].props.onClick();tree=h.render();if(response?.pay_url)await nodes(tree,h.methods.OA)[1].props.onClick();outputs.push({trace:plain(h.trace),state:plain(h.state)})}assert.deepEqual(outputs[1],outputs[0]);
 }
});

test('result activation preserves query pass-through, status branching, unmount and once guard',async()=>{
 for(const response of [null,{}, {order}, {ok:false,order}, {ok:true,order},{ok:true,order:{...order,payment_status:'pending'}},{ok:true,order:{...order,payment_status:'failed'}},new Error('offline'),'opaque error'])for(const cancel of [false,true]){
  const outputs=[];for(const modern of [false,true]){const h=harness(modern,[],{query:'out_trade_no=order%2F1&trade_status=WAIT_BUYER_PAY&extra=x%26y&extra=last',request:()=>{if(response instanceof Error||typeof response==='string')throw response;return response}});h.render('oJ');const cleanup=h.effect();if(cancel)cleanup();await tick();h.render('oJ');h.effect();await tick();outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render('oJ')})}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
 for(const modern of [false,true]){const h=harness(modern,[],{query:''});h.render('oJ');h.effect();await tick();assert.equal(h.state[0],'not_found');assert.equal(h.trace.some(x=>x[0]==='request'),false)}
});

test('result polling preserves interval countdown, retries, terminal statuses and cleanup',async()=>{
 for(const attempts of [0,2])for(const response of [null,{...order,payment_status:'pending'},order,{...order,payment_status:'failed'},new Error('offline')]){
  const outputs=[];for(const modern of [false,true]){const h=harness(modern,['pending',order,null,attempts,4,false],{request:()=>{if(response instanceof Error)throw response;return response}});h.render('oJ');const cleanup=h.effect(1);for(let i=0;i<6;i++)h.interval();await h.timeout();cleanup();outputs.push({trace:plain(h.trace),state:plain(h.state),timers:[h.intervals.size,h.timeouts.size]})}assert.deepEqual(outputs[1],outputs[0]);
 }
 for(const state of [['loading',order,null,0,4,false],['pending',order,null,0,4,true]])for(const modern of [false,true]){const h=harness(modern,state);h.render('oJ');assert.equal(h.effect(1),undefined);assert.equal(h.timeouts.size,0)}
});

test('result manual refresh and navigation preserve encoded retry URL and failure messages',async()=>{
 for(const response of [order,{...order,payment_status:'pending'},{...order,payment_status:'failed'},new Error('refresh failed'),'opaque error']){
  const outputs=[];for(const modern of [false,true]){const h=harness(modern,['pending',order,null,3,0,true],{request:()=>{if(response instanceof Error||typeof response==='string')throw response;return response}});const tree=h.render('oJ');await nodes(tree,'button')[0].props.onClick();outputs.push({trace:plain(h.trace),state:plain(h.state)})}assert.deepEqual(outputs[1],outputs[0]);
 }
 for(const state of [['failed',order,null,0,4,false],['failed',null,null,0,4,false],['success',order,null,0,4,false],['not_found',null,null,0,4,false]]){const outputs=[];for(const modern of [false,true]){const h=harness(modern,state,{query:'out_trade_no=a%2Fb%26c&trade_status=TRADE_CLOSED'});for(const button of nodes(h.render('oJ'),'button'))await button.props.onClick();outputs.push(plain(h.trace))}assert.deepEqual(outputs[1],outputs[0])}
});
