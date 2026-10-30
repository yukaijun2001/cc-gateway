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

const fixture=JSON.parse(readFileSync(new URL('./fixtures/account-dialogs-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/accounts/dialogs.tsx',import.meta.url);
const compiled=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
assert.equal(compiled.errors.length,0);
let modernSource=compiled.code;
for(const node of parseAst(modernSource).body.toReversed()) {
  if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);
  else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start);
}
function ConsoleModal({open,title,children,footer}) {return open?React.createElement('section',{'data-modal':true},React.createElement('h2',null,title),children,React.createElement('footer',null,footer)):null}
function ConsoleButton({children,disabled}) {return React.createElement('button',{disabled},children)}
function ConsoleCheckbox({checked,disabled,label}) {return React.createElement('label',null,React.createElement('input',{type:'checkbox',checked,disabled,readOnly:true}),label)}
function ConsoleToggle(props) {return ConsoleCheckbox(props)}
function ConsoleBadge({children,tone}) {return React.createElement('span',{'data-tone':tone},children)}
function PolicyEditor() {return React.createElement('div',{'data-editor':'policy'})}
function RequestOptionsEditor() {return React.createElement('div',{'data-editor':'options'})}
function plain(value) {
 if(typeof value==='function')return '<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:value.type===React.Fragment?'Fragment':value.type.name,key:value.key,props:plain(value.props)};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));
 return value;
}
function nodes(node,type) {
 if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));
 if(!React.isValidElement(node))return [];
 return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];
}
function equalTrees(before,after) {assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before))}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,initial=[],behavior={}) {
 const state=[...initial],trace=[],refs=[];let cursor=0,refCursor=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',index,plain(state[index])])}]};
 const dependencies={isErrorAccount(account){return account.status==='error'},normalizeInferenceBackend(value){return value==='docker'?'docker':'native'},validateSystemRewriteRules(value){trace.push(['validate',value]);return behavior.validation??null},PolicyEditor,RequestOptionsEditor};
 const context=vm.createContext({n:jsxRuntime,p:{useState,useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial}),useId:()=>':account-dialog-id:'},Error,Set,Array,Math,ConsoleModal,ir:ConsoleModal,ConsoleButton,F:ConsoleButton,ConsoleCheckbox,bt:ConsoleCheckbox,ConsoleToggle,bi:ConsoleToggle,ConsoleBadge,he:ConsoleBadge,...dependencies,iV:dependencies.isErrorAccount,Gi:dependencies.normalizeInferenceBackend,Ed:dependencies.validateSystemRewriteRules,hx:PolicyEditor,Pf:RequestOptionsEditor});
 const init=modern?'\nconst migrated=createAccountDialogs({isErrorAccount,normalizeInferenceBackend,validateSystemRewriteRules,PolicyEditor,RequestOptionsEditor});':'';
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n'))+init+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?'migrated.'+x.exportName:x.name}`).join(',')}};`,context);
 return {state,trace,refs,methods:context.methods,render(name,props){cursor=0;refCursor=0;return context.methods[name](props)},props(extra={}){return{onClose:()=>trace.push(['close']),onConfirm:async value=>{trace.push(['confirm',plain(value)]);return behavior.confirm?.(value)},...extra}}};
}
const accounts=[{id:'account-1',name:'Normal <account>',status:'active',auth_kind:'oauth',inference_backend:'native'},{id:'account-2',name:'Error account',status:'error',auth_kind:'api_key',inference_backend:'docker'}];
const run={status:'running',success_count:1,failed_count:2,skipped_count:3,total_count:8,running_count:2,target_backend:'docker',force_refresh:true,items:[{account_id:'id-1',account_name:'Named <account>',status:'success'},{account_id:'id-2',status:'failed',error:'upstream <error>'},{account_id:'id-3',status:'refresh_failed'},{account_id:'id-4',status:'skipped_disabled'},{account_id:'id-5',status:'running'}]};
const policy={max_rpm:60,max_tpm:8000000,max_concurrent:5,max_sessions:10};
const options={clean:{systemRewriteRules:'rule'},validate:{enabled:true}};
function policyProps(h,extra={}) {return {open:true,selectedRows:accounts,authKind:'oauth',backend:'native',provider:'anthropic',policy,options,busy:false,onPolicyChange:value=>h.trace.push(['policy',plain(value)]),onOptionsChange:value=>h.trace.push(['options',plain(value)]),onClose:()=>h.trace.push(['close']),onSave:()=>h.trace.push(['save']),groups:[{id:'group-1',name:'First <group>'},{id:'group-2',name:'Second'}],groupOverride:true,groupIds:['group-1'],groupSelectionRequired:true,groupError:'',vendorLimited:false,onGroupOverrideChange:value=>h.trace.push(['group-override',value]),onToggleGroup:id=>h.trace.push(['group',id]),...extra}}

test('account dialogs preserve all six frozen declarations and rendered states',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const mode of ['single','bulk'])for(const busy of [false,true])for(const disabledCount of [0,2])for(const state of [[false,false],[true,false],[false,true],[true,true]]) {
  const h0=harness(false,state),h1=harness(true,state),props={open:true,mode,busy,accountCount:3,disabledCount,accountName:'Test <account>'};
  equalTrees(h0.render('DZ',h0.props(props)),h1.render('DZ',h1.props(props)));
 }
 for(const mode of ['single','bulk'])for(const busy of [false,true])for(const rows of [[],accounts,Array.from({length:24},(_,index)=>({...accounts[0],id:`id-${index}`}))])for(const state of [[false,false,false,null],[true,true,false,null],[false,false,true,'archive <error>']]) {
  const h0=harness(false,state),h1=harness(true,state),props={accounts:rows,mode,busy};
  equalTrees(h0.render('JF',h0.props(props)),h1.render('JF',h1.props(props)));
 }
 for(const name of ['mee','Oee'])for(const value of [null,run,{...run,status:'queued',target_backend:'native'},{...run,status:'completed'},{...run,status:'failed',total_count:0,force_refresh:false,items:[]}]) {
  const h0=harness(false),h1=harness(true);equalTrees(h0.render(name,h0.props({run:value})),h1.render(name,h1.props({run:value})));
 }
 for(const vendorLimited of [false,true])for(const groupOverride of [false,true])for(const groupSelectionRequired of [false,true])for(const busy of [false,true])for(const rows of [accounts,[]])for(const validation of [null,'invalid rule']) {
  const h0=harness(false,[],{validation}),h1=harness(true,[],{validation}),extra={vendorLimited,groupOverride,groupSelectionRequired,busy,selectedRows:rows,groupError:groupSelectionRequired?'Choose a group':''};
  equalTrees(h0.render('Aee',policyProps(h0,extra)),h1.render('Aee',policyProps(h1,extra)));assert.deepEqual(h1.trace,h0.trace);
 }
});

test('refresh confirmation preserves mount gate, force/disabled selections and busy close handling',async()=>{
 for(const mode of ['single','bulk'])for(const busy of [false,true]) {
  const outputs=[];
  for(const modern of [false,true]) {
   const h=harness(modern),props=h.props({open:true,mode,busy,disabledCount:2});
   assert.equal(h.render('WF',{...props,open:false}),null);
   const wrapper=h.render('WF',props);assert.equal(wrapper.type,h.methods.DZ);assert.deepEqual(plain(wrapper.props),plain(props));
   let tree=h.render('DZ',props);tree.props.onClose();nodes(tree,ConsoleToggle)[0].props.onChange({target:{checked:true}});
   if(mode==='bulk')nodes(tree,ConsoleCheckbox)[0].props.onChange({target:{checked:true}});
   tree=h.render('DZ',props);await nodes(tree,ConsoleButton)[1].props.onClick();nodes(tree,ConsoleButton)[0].props.onClick();
   outputs.push({state:plain(h.state),trace:plain(h.trace),tree});
  }
  assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});

test('archive confirmation preserves second confirmation, return action and release-IP payload',async()=>{
 for(const mode of ['single','bulk'])for(const rows of [accounts,[accounts[1]],[]])for(const release of [false,true]) {
  const outputs=[];
  for(const modern of [false,true]) {
   const h=harness(modern),props=h.props({accounts:rows,mode,busy:false});
   let tree=h.render('JF',props);nodes(tree,'input')[release?1:0].props.onChange();tree=h.render('JF',props);
   nodes(tree,ConsoleButton).at(-1).props.onClick();await tick();tree=h.render('JF',props);
   if(h.state[1]) {nodes(tree,ConsoleButton)[1].props.onClick();tree=h.render('JF',props);nodes(tree,ConsoleButton).at(-1).props.onClick();tree=h.render('JF',props);nodes(tree,ConsoleButton).at(-1).props.onClick();await tick();tree=h.render('JF',props)}
   outputs.push({trace:plain(h.trace),state:plain(h.state),tree});
  }
  assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});

test('archive confirmation preserves pending duplicate protection, errors and cancel lock',async()=>{
 for(const outcome of [undefined,new Error('archive unavailable'),'opaque failure'])for(const busy of [false,true]) {
  const outputs=[];
  for(const modern of [false,true]) {
   let resolve;
   const pending=new Promise(yes=>resolve=yes);
   const h=harness(modern,[true,false,false,null],{confirm:async()=>{await pending;if(outcome!==undefined)throw outcome}}),props=h.props({accounts:[accounts[1]],mode:'bulk',busy});
   let tree=h.render('JF',props);nodes(tree,ConsoleButton).at(-1).props.onClick();nodes(tree,ConsoleButton).at(-1).props.onClick();tree.props.onClose();tree=h.render('JF',props);tree.props.onClose();
   resolve();await tick();tree=h.render('JF',props);tree.props.onClose();
   outputs.push({trace:plain(h.trace),state:plain(h.state),tree});
  }
  assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree);
 }
});

test('policy override preserves editor props, group callbacks, error validation and vendor restrictions',()=>{
 for(const vendorLimited of [false,true])for(const groups of [[],[{id:'group-1',name:'First'}]]) {
  const outputs=[];
  for(const modern of [false,true]) {
   const h=harness(modern),tree=h.render('Aee',policyProps(h,{vendorLimited,groups}));
   const policyEditor=nodes(tree,PolicyEditor)[0];policyEditor.props.onChange({...policy,max_rpm:22});
   if(!vendorLimited) {nodes(tree,RequestOptionsEditor)[0].props.onChange({...options,clean:{systemRewriteRules:'changed'}});const checkboxes=nodes(tree,ConsoleCheckbox);checkboxes[0].props.onChange({target:{checked:false}});for(const checkbox of checkboxes.slice(1))checkbox.props.onChange()}
   tree.props.onClose();for(const button of nodes(tree,ConsoleButton))button.props.onClick();outputs.push(plain(h.trace));
  }
  assert.deepEqual(outputs[1],outputs[0]);
 }
});

test('batch progress dialogs preserve independent status tones, percentages and close callbacks',()=>{
 for(const name of ['mee','Oee'])for(const status of ['queued','running','completed','failed']) {
  const outputs=[];
  for(const modern of [false,true]) {const h=harness(modern),tree=h.render(name,h.props({run:{...run,status}}));tree.props.onClose();nodes(tree,ConsoleButton)[0].props.onClick();outputs.push({trace:plain(h.trace),tones:nodes(tree,ConsoleBadge).map(x=>x.props.tone),width:nodes(tree,'div').find(x=>x.props.style?.width)?.props.style.width})}
  assert.deepEqual(outputs[1],outputs[0]);assert.equal(outputs[1].width,'75%');
 }
});
