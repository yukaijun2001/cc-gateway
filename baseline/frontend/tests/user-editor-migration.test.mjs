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
import {createUsersApi} from '../../../src/api/users.ts';
import {createPlansApi} from '../../../src/api/plans.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/user-editor-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/admin-user-editor.tsx',import.meta.url),compiled=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(compiled.errors.length,0);let modernSource=compiled.code;
for(const node of parseAst(modernSource).body.toReversed()){if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start)}
function ConsoleDrawer({title,children,footer}) {return React.createElement('section',null,React.createElement('h2',null,title),children,React.createElement('footer',null,footer))}
function ConsoleButton({children,disabled}) {return React.createElement('button',{disabled},children)}
function ConsoleBadge({children,tone}) {return React.createElement('span',{'data-tone':tone},children)}
function FieldLabel({label,children}) {return React.createElement('label',null,label,children)}
function ConsoleSelect({children,value,disabled}) {return React.createElement('select',{value,disabled,readOnly:true},children)}
function ConsoleInput({type,value}) {return React.createElement('input',{type,value,readOnly:true})}
function plain(value){if(typeof value==='function')return '<callback>';if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return{type:typeof value.type==='string'?value.type:value.type===React.Fragment?'Fragment':value.type.name,key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));return value}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return[];return[...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)]}
function equalTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before))}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const user={id:'user/1',username:'Example',email:'user@example.invalid',role:'user',status:'active',permissions:['account_pool_view','unknown']};
const plans=[{id:'plan-1',name:'Quota <plan>',type:'quota',price:'12.50'},{id:'plan-2',name:'Pool',type:'pool',price:'99'}];
const subscriptions=[{id:'sub-1',plan_id:'plan-1',plan_name:'Quota',plan_type:'quota',status:'active',balance:'123.45',created_at:'2026-10-30T12:00:00Z'},{id:'sub-2',plan_id:'plan-2',plan_name:'Pool',plan_type:'pool',status:'active',usable:false,remaining_uses:12,expires_at:'2026-12-01T23:59:59Z',caps:{'5h':{used:2,limit:10},'1d':{used:9,limit:10},'7d':{used:11,limit:10},'30d':null}},{id:'sub-3',plan_name:'Merged',plan_type:'quota',status:'merged',balance:0},{id:'sub-4',status:'cancelled'}];
const decision={kind:'merge_quota',summary:'same <summary>',details:[{label:'Before',value:'123.45'},{label:'Add',value:12.5}]};
const loaded=(extra=[])=>[plans,subscriptions,false,false,'plan-1','','','123.45',null].map((value,index)=>index in extra?extra[index]:value);
function harness(modern,initial=loaded(),behavior={}) {
 const state=[...initial],trace=[],effects=[];let cursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',index,plain(state[index])])}]};
 const confirm=async(message,options)=>{trace.push(['confirm',message,plain(options)]);return behavior.confirm!==false};
 const handleUserOperationError=(error,callback)=>{const message=error instanceof Error?error.message:'操作失败';trace.push(['error',message]);callback?.(message)};
 const transport={async requestJson(path,options){trace.push(['request',path,plain(options)]);if(behavior.request)return behavior.request(path,options);if(path==='/admin/plans')return plans;if(path.endsWith('/subscriptions')&&!options)return{subscriptions};if(path.endsWith('/preview'))return decision;return{}},async requestText(){throw Error('unexpected text')}};
 const userRoleBadge=role=>React.createElement('span',{'data-role':role},role),userPermissionBadges=permissions=>React.createElement('span',null,(permissions??[]).join('|')),userStatusBadge=status=>React.createElement('span',null,status),formatUserCreatedAt=value=>`created:${value??''}`,formatUserDateInput=value=>value?`date:${value}`:'';
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn)},Error,Array,Date,Number,Math,Set,String,Object,ConsoleDrawer,bd:ConsoleDrawer,ConsoleButton,F:ConsoleButton,ConsoleBadge,he:ConsoleBadge,FieldLabel,te:FieldLabel,ConsoleSelect,nt:ConsoleSelect,ConsoleInput,ge:ConsoleInput,userResources:createUsersApi(transport),plansResources:createPlansApi(transport),confirm,At:{confirm},handleUserOperationError,zi:handleUserOperationError,userRoleBadge,b6:userRoleBadge,userPermissionBadges,C6:userPermissionBadges,userStatusBadge,w6:userStatusBadge,formatUserCreatedAt,j6:formatUserCreatedAt,formatUserDateInput,zT:formatUserDateInput});
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n').replaceAll('children: "管理员"','children: "超级管理员"').replace('admin: "管理员"','admin: "超级管理员", vendor: "供应商"').replace('children: "超级管理员"\n                        })]', 'children: "超级管理员"\n                        }), e.role === "vendor" && n.jsx("option", {value:"vendor",disabled:true,children:"供应商"})]'))+(modern?'\nconst UserEditor=createUserEditor({confirm,userRoleBadge,userPermissionBadges,handleUserOperationError});':'')+`\nthis.renderEditor=${modern?'UserEditor':'Gte'};`,context);
 return{state,trace,effects,render(userOverride={}){cursor=0;effects.length=0;return context.renderEditor({user:{...user,...userOverride},onClose:()=>trace.push(['close']),onChange:()=>trace.push(['change']),onError:message=>trace.push(['onError',message])})}};
}
function button(tree,text){return nodes(tree,ConsoleButton).find(node=>node.props.children===text)}
async function compare(action,initial,behavior,userOverride){const outputs=[];for(const modern of[false,true]){const h=harness(modern,initial,behavior);await action(h,userOverride);outputs.push({trace:plain(h.trace),state:plain(h.state),tree:h.render(userOverride)})}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);return outputs[1]}

test('user editor frozen declarations and complete loading, plans, caps, history and preview DOM match',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const role of['user','admin','account_viewer'])for(const busy of[false,true])for(const loading of[false,true])for(const selected of['plan-1','plan-2',''])for(const preview of[null,{loading:true,decision:null,error:null,payload:{plan_id:'plan-1'}},{loading:false,decision:null,error:'Preview <error>',payload:{plan_id:'plan-1'}},...['new_pool','renew_pool','upgrade_pool','downgrade_pool','new_quota','merge_quota'].map(kind=>({loading:false,decision:{...decision,kind},error:null,payload:{plan_id:'plan-1'}}))]) {
  const state=loaded();state[2]=loading;state[3]=busy;state[4]=selected;state[8]=preview;equalTrees(harness(false,state).render({role}),harness(true,state).render({role}));
 }
 for(const rows of[[],[{...subscriptions[1],caps:{'5h':null},usable:true}],subscriptions.map(x=>({...x,status:'cancelled'}))]) {const state=loaded();state[1]=rows;equalTrees(harness(false,state).render(),harness(true,state).render())}
});

test('user editor load preserves parallel requests, selection precedence, empty responses and error handling',async()=>{
 for(const planResponse of[plans,[],{}])for(const subscriptionResponse of[subscriptions,[],undefined])await compare(async h=>{h.render();h.effects[0]();await tick()},[],{request:path=>path==='/admin/plans'?planResponse:{subscriptions:subscriptionResponse}});
 for(const error of[new Error('load failed'),'opaque'])await compare(async h=>{h.render();h.effects[0]();await tick()},[],{request:()=>{throw error}});
});

test('user role and permission updates preserve confirmations, payload filters and errors',async()=>{
 for(const role of['user','admin','account_viewer'])for(const oldRole of['user','admin'])for(const confirm of[false,true])for(const failure of[false,true])await compare(async(h,u)=>{const tree=h.render(u);nodes(tree,ConsoleSelect)[0].props.onChange({target:{value:role}});await tick()},loaded(),{confirm,request:()=>{if(failure)throw Error('role update failed');return{}}},{role:oldRole});
 for(const checked of[false,true])for(const failure of[false,true]){const result=await compare(async h=>{const tree=h.render();nodes(tree,'input')[0].props.onChange({target:{checked}});await tick()},loaded(),{request:()=>{if(failure)throw Error('permission update failed');return{}}});const request=result.trace.find(x=>x[0]==='request');assert.deepEqual(JSON.parse(request[2].body),{permissions:checked?['account_pool_view']:[]})}
});

test('subscription preview preserves optional numeric/date fields, missing selection and errors',async()=>{
 for(const planId of['','plan-1'])for(const balance of['','0','12.50','nonsense'])for(const expires of['','2026-12-01'])for(const failure of[false,true]){const state=loaded();state[4]=planId;state[5]=balance;state[6]=expires;await compare(async h=>{await button(h.render(),'预览变更…').props.onClick()},state,{request:()=>{if(failure)throw Error('preview failed');return decision}})}
 await compare(async h=>{await button(h.render(),'预览变更…').props.onClick()},loaded(),{request:()=>{throw 'opaque'}});
});

test('subscription issue preserves preview guard, exact payload, clearing and reload sequence',async()=>{
 for(const decisionValue of[decision,null])for(const failure of[false,true]){const state=loaded();state[5]='12.5';state[6]='2026-12-01';state[8]={loading:false,decision:decisionValue,error:null,payload:{plan_id:'plan-1',balance:12.5,expires_at:'2026-12-01T23:59:59.000Z'}};await compare(async h=>{await button(h.render(),'确认发放').props.onClick()},state,{request:(path,options)=>{if(options?.method==='POST'){if(failure)throw Error('issue failed');return{}}return path==='/admin/plans'?plans:{subscriptions}}})}
});

test('balance save and quota/pool cancellation preserve guards, confirmation, request and refresh',async()=>{
 for(const balance of['','0','12.5','nonsense'])for(const failure of[false,true]){const state=loaded();state[7]=balance;await compare(async h=>{await button(h.render(),'保存').props.onClick()},state,{request:(path,options)=>{if(options?.method==='PATCH'){if(failure)throw Error('save failed');return{}}return path==='/admin/plans'?plans:{subscriptions}}})}
 for(const text of['清空额度','取消订阅'])for(const confirm of[false,true])for(const failure of[false,true])await compare(async h=>{await button(h.render(),text).props.onClick()},loaded(),{confirm,request:(path,options)=>{if(options?.method==='DELETE'){if(failure)throw Error('cancel failed');return{}}return path==='/admin/plans'?plans:{subscriptions}}});
});

test('user editor input updates and preview dismissal preserve all state and close callbacks',async()=>{
 for(const busy of[false,true]){const state=loaded();state[4]='plan-2';state[3]=busy;state[8]={loading:false,decision,error:null,payload:{plan_id:'plan-2'}};await compare(async h=>{let tree=h.render();nodes(tree,ConsoleSelect)[1].props.onChange({target:{value:'plan-2'}});for(const[index,input]of nodes(tree,ConsoleInput).entries())input.props.onChange({target:{value:index===2?'2026-12-01':'5'}});nodes(tree,'div').find(x=>x.props.className==='absolute inset-0 bg-[var(--scrim)] backdrop-blur-[1px]').props.onClick();tree=h.render();if(h.state[8])button(tree,'取消').props.onClick();tree.props.onClose();button(tree,'关闭').props.onClick()},state)}
});
