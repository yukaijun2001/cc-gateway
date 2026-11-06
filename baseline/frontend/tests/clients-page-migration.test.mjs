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
const fixture=JSON.parse(readFileSync(new URL('./fixtures/clients-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/clients/clients.tsx',import.meta.url);
const transformed=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(transformed.errors.length,0);
let source=transformed.code;
for(const node of parseAst(source).body.toReversed()){
 if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)source=source.slice(0,node.start)+source.slice(node.declaration.start);
}
const names=['ConsoleButton','ConsoleBadge','SegmentedControl','ConsoleTable','ConsoleModal','FieldLabel','ConsoleInput'];
const components=Object.fromEntries(names.map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children,props.footer)]));
const aliases={F:'ConsoleButton',he:'ConsoleBadge',_r:'SegmentedControl',Sr:'ConsoleTable',ir:'ConsoleModal',te:'FieldLabel',ge:'ConsoleInput'};
function plain(value){
 if(typeof value==='function')return '<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(React.isValidElement(value))return {type:typeof value.type==='string'?value.type:'<component>',key:value.key,props:plain({...value.props,...(Array.isArray(value.props.children)?{children:value.props.children.filter(child=>typeof child!=='boolean')}:{})})};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));
 return value;
}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return [];return [...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)];}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],callbacks=[],timers=[],refs=[],paging=[1,0],pagingRefs=[];let cursor=0,refCursor=0,activePage=false;
 const useState=initial=>{if(modern&&activePage&&cursor<2){const index=cursor++;return[paging[index],v=>paging[index]=typeof v==='function'?v(paging[index]):v];}const index=cursor++-(modern&&activePage?2:0);if(!(index in state))state[index]=typeof initial==='function'?initial():initial;return [state[index],v=>{state[index]=typeof v==='function'?v(state[index]):v;trace.push(['state',index,plain(state[index])]);}];};
 const transport={async requestJson(path,options){if(path.startsWith('/clients?page_mode=1')){trace.push(['request','/clients',undefined]);const value=behavior.request?await behavior.request('/clients',undefined):[];return {items:Array.isArray(value)?value:value.items??[],total:Array.isArray(value)?value.length:value.total??0,page:paging[0],limit:100};}trace.push(['request',path,options]);return behavior.request?behavior.request(path,options):path==='/groups'?{items:[]}:options?{token:'sk-local-fixture'}:[];},async requestText(){throw Error('unexpected');}};
 const useAuth=selector=>selector({user:behavior.user??{role:'admin'}});
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn),useCallback:fn=>{callbacks.push(fn);return fn;},useMemo:fn=>fn(),useRef(value){if(modern&&activePage&&refCursor===0){refCursor++;return pagingRefs[0]??={current:value};}return refs[refCursor++-(modern&&activePage?1:0)]??={current:value};}},Error,Set,Number,AbortController,useAuth,Or:useAuth,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),clientResources:createClientsApi(transport),personalResources:createPersonalApi(transport),
  setTimeout(fn,delay){trace.push(['timer',delay]);timers.push(fn);return timers.length;},clearTimeout(id){trace.push(['clear',id]);},navigator:{clipboard:{writeText:async value=>{trace.push(['copy',value]);if(behavior.copyFailure)throw Error('copy denied');}}},
 });
 vm.runInContext((modern?source:fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?x.exportName:x.name}`).join(',')}};`,context);
 return {state,trace,refs,effects,callbacks,timers,methods:context.methods,render(name='EW',props){activePage=name==='EW';cursor=0;refCursor=0;effects.length=0;callbacks.length=0;return context.methods[name](props);},async effect(index=0){const cleanup=effects[index]();if(modern&&activePage&&index===0)effects[1]?.();await settle();return cleanup;}};
}
function equalTrees(before,after){assert.deepEqual(plain(after),plain(before));assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before));}
function button(tree,text){const b=nodes(tree,components.ConsoleButton).find(n=>n.props.children===text);assert.ok(b,text);return b;}
function modal(tree,title){return nodes(tree,components.ConsoleModal).find(n=>n.props.title===title);}
const row={id:'client-1',name:'Client <&>',status:'active',token_preview:'sk-...abc',created_at:'2026-10-30T02:00:00.000Z',owner_username:'user',owner_email:'user@unit.test',group_name:'group',group_id:'group-1',quota_usd:'10',used_usd:'5',quota_5h_usd:1,quota_7d_usd:5,ip_allowlist_mode:'monitor',allowed_ips:['1.2.3.4']};
const groups=[{id:'group-1',name:'group',cost_multiplier:'0.5'}];
test('legacy token without a saved preview is explained instead of displayed as a dash',()=>{
 const h=harness(true);
 const markup=renderToStaticMarkup(h.render('CW',{preview:null}));
 assert.match(markup,/未保存预览/);
 assert.match(markup,/完整令牌只在创建或轮换时显示一次/);
});
test('client table renders the assigned group supplied by the API',()=>{
 const h=harness(true,pageState());
 const table=nodes(h.render(),components.ConsoleTable)[0];
 const group=table.props.columns.find(column=>column.key==='group');
 assert.match(renderToStaticMarkup(group.render(row)),/>group</);
});
function pageState({loading=false,tab='mine',name='',create=false,deleting=null,rotate=null,reveal=null,edit=null}={}){return [[row],[{...row,status:'pending'}],loading,tab,null,create,name,'',false,reveal,deleting,false,rotate,false,null,edit,groups];}
function editState({name=row.name,group=row.group_id,quota='10',mode='override',five='1',week='5',ipmode='monitor',ips='1.2.3.4',saving=false,error=''}={}){return [name,group,quota,mode,five,week,ipmode,ips,saving,error];}
async function compare(operation,initial=[],behavior={}){
 const results=[];for(const modern of [false,true]){const h=harness(modern,initial,behavior);const output=await operation(h);results.push({state:plain(h.state),trace:plain(h.trace),output});}
 assert.deepEqual(results[1].state,results[0].state);assert.deepEqual(results[1].trace.filter(row=>!(row[0]==='state'&&row[1]===2&&row[2]===true)),results[0].trace.filter(row=>!(row[0]==='state'&&row[1]===2&&row[2]===true)));return results;
}
test('token management freezes eighteen declarations and preserves six-role list/modal markup',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const user of [{role:'admin'},{role:'vendor',vendor_role:'admin'},{role:'vendor',vendor_role:'standard'},{role:'vendor',vendor_role:'agent'},{role:'account_viewer'},{role:'user'}])for(const state of [[],pageState(),pageState({tab:'pending'}),pageState({create:true,name:'new'}),pageState({deleting:row,rotate:row})]){
  const a=harness(false,state,{user}),b=harness(true,state,{user});equalTrees(a.render(),b.render());const at=nodes(a.render(),components.ConsoleTable)[0],bt=nodes(b.render(),components.ConsoleTable)[0];if(at)for(let i=0;i<at.props.columns.length;i++)equalTrees(at.props.columns[i].render(row),bt.props.columns[i].render(row));
 }
});
test('client initial reads preserve role-based approval fetch, exact shapes and independent error fallback',async()=>{
 for(const user of [{role:'admin'},{role:'user'}])for(const fail of [false,true])await compare(async h=>{h.render();await h.effect();assert.equal(h.state[2],false);assert.equal(h.refs[0].current,false);},[],{user,request(path){if(fail)throw Error('unavailable');return path==='/groups'?{items:groups}:[row];}});
});
test('token creation, rotation, removal and approval keep one-time reveal and state/API order',async()=>{
 for(const action of ['create','rotate','delete','approve','reject'])for(const failure of [null,new Error('denied'),'network']){
  await compare(async h=>{
   const tree=h.render();let callback;
   if(action==='create')callback=button(modal(tree,'新建令牌'),'创建').props.onClick;
   if(action==='rotate')callback=button(modal(tree,'轮换令牌'),'确认轮换').props.onClick;
   if(action==='delete')callback=button(modal(tree,'删除客户端'),'删除').props.onClick;
   if(action==='approve'||action==='reject'){const t=nodes(tree,components.ConsoleTable)[0];const controls=t.props.columns.at(-1).render(row);callback=button(controls,action==='approve'?'通过':'拒绝').props.onClick;}
   await callback();
  },pageState({name:'  new client  ',create:true,deleting:row,rotate:row,tab:['approve','reject'].includes(action)?'pending':'mine'}),{request(path,options){if(options&&failure)throw failure;return options?{token:'sk-ephemeral-test'}:path==='/groups'?{items:groups}:[row];}});
 }
 for(const modern of [false,true]){const h=harness(modern,pageState({create:true,name:' '}));await button(modal(h.render(),'新建令牌'),'创建').props.onClick();assert.equal(h.state[7],'请填写客户端名称');assert.equal(h.trace.some(x=>x[0]==='request'),false);}
});
test('client status actions preserve active/disabled guards, pending busy state and list refresh',async()=>{
 for(const status of ['active','disabled','pending','suspended'])for(const fail of [null,new Error('denied')])await compare(async h=>{
  const tree=h.render();const table=nodes(tree,components.ConsoleTable)[0];const actions=table.props.columns.at(-1).render({...row,status});await actions.props.onToggleStatus({...row,status});
 },pageState(),{request(path,options){if(fail&&options)throw fail;return options?{}:[row];}});
 for(const status of ['active','disabled','pending','suspended'])for(const busy of [false,true])equalTrees(harness(false).render('kW',{client:{...row,status},statusBusy:busy,onEdit(){},onToggleStatus(){},onRotate(){},onDelete(){}}),harness(true).render('kW',{client:{...row,status},statusBusy:busy,onEdit(){},onToggleStatus(){},onRotate(){},onDelete(){}}));
});
test('client editor preserves overwrite/increment/decrement math, no-op closes, IP normalization and failure validation',async()=>{
 const scenarios=[{}, {quota:''},{quota:'2',mode:'increase'},{quota:'100',mode:'decrease'},{quota:'-1'}, {quota:'bad'}, {five:'-1'}, {week:'bad'}, {ipmode:'enforce',ips:''},{name:' new ',group:'auto',quota:'3',five:'',week:'10',ipmode:'enforce',ips:'1.2.3.4, 1.2.3.4；::1/128'}];
 for(const scenario of scenarios)for(const failure of [null,new Error('denied')])await compare(async h=>{
  const props={client:row,groups,onClose:()=>h.trace.push(['close']),onSaved:value=>h.trace.push(['saved',value])};const tree=h.render('NW',props);await button(tree,'保存').props.onClick();
 },editState(scenario),{request(path,options){if(failure)throw failure;return {};}});
 for(const values of [editState(),editState({quota:'4',mode:'increase'}),editState({quota:'-1',error:'bad'}),editState({saving:true})])equalTrees(harness(false,values).render('NW',{client:row,groups,onClose(){},onSaved(){}}),harness(true,values).render('NW',{client:row,groups,onClose(){},onSaved(){}}));
 for(const modern of [false,true]){const h=harness(modern);h.render('NW',{client:{...row,quota_usd:null},groups,onClose(){},onSaved(){}});await h.effect();assert.equal(h.state[2],'');assert.equal(h.state[3],'override');}
});
test('IP editor preserves fetch cancellation, per-client state, CIDR matching and add-one/add-all callbacks',async()=>{
 const rows=[{ip:'1.2.3.4',last_seen_at:'2026-10-30T02:00:00Z',request_count:12,blocked_count:0,would_block_count:2,in_allowlist:false},{ip:'::1',request_count:3,blocked_count:1,would_block_count:0,in_allowlist:false}];
 for(const modern of [false,true]){
  let resolve;const h=harness(modern,[],{request:()=>new Promise(r=>{resolve=r;})});const props={clientId:'client-1',mode:'enforce',text:'1.2.3.4/32',onModeChange(){},onTextChange:v=>h.trace.push(['text',v])};h.render('_W',props);const cleanup=h.effects[0]();cleanup();resolve({ips:rows});await settle();assert.equal(h.state[0],null);
 }
 for(const value of [{clientId:row.id,rows,error:''},{clientId:row.id,rows:[],error:'failed'},null]){
  const results=[];for(const modern of [false,true]){const h=harness(modern,[value]);const props={clientId:row.id,mode:'enforce',text:'1.2.3.4/32',onModeChange(){},onTextChange:v=>h.trace.push(['text',v])};const tree=h.render('_W',props);for(const b of nodes(tree,'button'))b.props.onClick?.();results.push({tree,trace:plain(h.trace)});}
  equalTrees(results[0].tree,results[1].tree);assert.deepEqual(results[1].trace,results[0].trace);
 }
});
test('token clipboard prefers native API then cleans fallback textarea on success/failure',async()=>{
 for(const native of ['ok','reject','missing'])for(const fallback of [true,false]){
  const results=[];for(const modern of [false,true]){
   const trace=[];const textarea={value:'',style:{},setAttribute(...v){trace.push(['attr',...v]);},focus(){trace.push(['focus']);},select(){trace.push(['select']);},setSelectionRange(...v){trace.push(['range',...v]);}};
   const env={navigator:{clipboard:native==='missing'?undefined:{async writeText(value){trace.push(['native',value]);if(native==='reject')throw Error('denied');}}},document:{body:{appendChild(x){assert.equal(x,textarea);trace.push(['append']);},removeChild(x){assert.equal(x,textarea);trace.push(['remove']);}},createElement(tag){trace.push(['create',tag]);return textarea;},execCommand(cmd){trace.push(['exec',cmd]);return fallback;}}};
   let error;try{await harness(modern).methods.Tf('sk-fixture',env);}catch(cause){error=cause.message;}results.push({trace,textarea:plain(textarea),error});
  }assert.deepEqual(results[1],results[0]);
 }
 await compare(async h=>{h.render('SW',{state:{title:'created',description:'save',token:'sk-fixture'},onClose(){}});await h.effect();await nodes(h.render('SW',{state:{title:'created',description:'save',token:'sk-fixture'},onClose(){}}),'button')[0].props.onClick();assert.equal(h.state[0],true);h.timers[0]();assert.equal(h.state[0],false);});
});
test('client quota, formatting and allowlist helpers preserve all display thresholds and whitespace rules',()=>{
 const old=harness(false),next=harness(true);
 for(const quota of [null,'',0,1,10,'bad'])for(const used of [0,8,12,-1])equalTrees(old.render('yW',{quota,used,quota5h:'0',quota7d:10}),next.render('yW',{quota,used,quota5h:'0',quota7d:10}));
 for(const text of ['','1.2.3.4 1.2.3.4\n::1/128','a,b，c;d；e\n a'])assert.deepEqual(plain(next.methods.A4(text)),plain(old.methods.A4(text)));
 for(const value of [null,'',0,'1.23456',NaN,'bad'])assert.equal(next.methods.ud(value),old.methods.ud(value));
 for(const status of ['active','disabled','pending','suspended','other',undefined])equalTrees(old.methods.bW(status),next.methods.bW(status));
});
