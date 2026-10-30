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
import {createDockerConsoleApi} from '../../../src/api/docker-console.ts';
import {PreservedFit as FitAddon} from '../../../src/terminal/fit.ts';
import {assemblePreservedConsole} from '../migration/preserved-console.mjs';
import {dockerConsoleCatalog} from '../migration/docker-console-catalog.mjs';
import {dockerConsoleEdits,replaceDockerConsole,dockerConsoleFactory} from '../migration/docker-console-seams.mjs';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/docker-console-before-typescript.json',import.meta.url),'utf8'));
const path=new URL('../../../src/pages/accounts/docker-console-panels.tsx',import.meta.url);
const out=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
assert.equal(out.errors.length,0);
let source=out.code;
for(const node of parseAst(source).body.toReversed()){
 if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);
 else if(node.type==='ExportNamedDeclaration'&&node.declaration)source=source.slice(0,node.start)+source.slice(node.declaration.start);
}
const names={NZ:'DockerConsole',kZ:'SessionCard',CZ:'TerminalPanel',cY:'ConsoleLogsPanel',aY:'LogRowSummary',oY:'LogField',sY:'useConsoleLogs',lY:'useLogField',KF:'shortSessionId',h3:'formatLogText',Km:'getLogModule',rY:'isLogBlob',Mp:'logRecordId',f3:'logLevelTone',b0:'logStatusTone',iY:'logTimeLabel'};
const normalizeName=name=>names[name]??name;
function plain(value){
 if(typeof value==='function')return'<callback>';
 if(Array.isArray(value))return Array.from(value,plain);
 if(value instanceof Uint8Array)return{bytes:[...value]};
 if(React.isValidElement(value))return{type:typeof value.type==='string'?value.type:value.type===React.Fragment?'Fragment':normalizeName(value.type.name),key:value.key,props:plain(value.props)};
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));
 return value;
}
function nodes(tree,type){if(Array.isArray(tree))return tree.flatMap(x=>nodes(x,type));if(!React.isValidElement(tree))return[];return[...(tree.type===type?[tree]:[]),...nodes(tree.props.children,type)];}
function text(tree){if(Array.isArray(tree))return tree.map(text).join('');if(React.isValidElement(tree))return text(tree.props.children);return tree==null||typeof tree==='boolean'?'':String(tree);}
function button(tree,label,type='button'){const result=nodes(tree,type).find(x=>text(x)===label);assert.ok(result,label);return result;}
function staticTree(tree){
 if(Array.isArray(tree))return tree.map(staticTree);
 if(!React.isValidElement(tree))return tree;
 if(typeof tree.type==='function')return React.createElement('section',{'data-component':normalizeName(tree.type.name),key:tree.key},staticTree(tree.props.children));
 const {children,...props}=tree.props;
 for(const key of Object.keys(props))if(key==='ref'||key.startsWith('on'))delete props[key];
 if(('value'in props||'checked'in props)&&['input','textarea','select'].includes(tree.type))props.readOnly=true;
 return React.createElement(tree.type,{...props,key:tree.key},staticTree(children));
}
function equalTrees(a,b){assert.deepEqual(plain(b),plain(a),'same React tree and props');assert.equal(renderToStaticMarkup(staticTree(b)),renderToStaticMarkup(staticTree(a)),'same markup');}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const rows=[{id:'row-new',time:'2026-10-30T12:00:00Z',status:'ok',resStatus:200,model:'test-model',mode:'direct',inTokens:12,outTokens:7,method:'POST',url:'https://local.test/messages',level:'info',scope:'local',msg:'fixture <msg>',path:'/v1/messages',durationMs:18,preview:'fixture line',len:18},{_wid:'row-old',time:'invalid',status:'pending',resStatus:403,level:'warn',truncated:true}];
const sessions=[{index:1,gatewaySessionId:'session-1234567890-a',state:'ready',generation:2,alive:true,pid:42,serverPort:3100,workdir:'/local',ready:true,bootstrapUsage:{model:'fixture-model',inputTokens:12,outputTokens:2,cacheReadInputTokens:11,cacheCreationInputTokens:3,sdkAttempts:2}},{index:2,gatewaySessionId:'session-1234567890-b',state:'failed',generation:1,alive:false,ready:false,lastError:{code:'local_error',message:'not running'}},{index:3,gatewaySessionId:'session-1234567890-c',state:'ready',generation:3,ready:true}];
function logState(patch={}){const state=['srv',rows,null,null,{},false,false,false,false,null,false];for(const[key,value]of Object.entries(patch))state[key]=value;return state;}
function consoleState(patch={}){const state=['sessions',sessions,sessions[0].gatewaySessionId,false,null];for(const[key,value]of Object.entries(patch))state[key]=value;return state;}
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],refs=[],intervals=new Map(),timeouts=new Map(),frames=new Map(),terminals=[],sockets=[],observers=[];
 let cursor=0,refCursor=0,nextId=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',index,plain(state[index])]);}];};
 const timer=(map,kind)=>(fn,ms)=>{const id=++nextId;map.set(id,fn);trace.push([kind,id,ms]);return id;};
 const clear=(map,kind)=>id=>{map.delete(id);trace.push([kind,id]);};
 const transport={async requestJson(path,options){trace.push(['request',path,plain(options)]);if(behavior.request)return behavior.request(path,options);if(path.endsWith('/sessions'))return{sessions};if(path.endsWith('/ws-ticket'))return{ticket:'local-ticket &/#'};if(path.includes('/logs/')&&path.includes('row-'))return{...rows[0],resBody:{$ref:'blob-1',len:12}};if(path.includes('/logs/'))return rows;return{ok:true};},async requestText(path,options){trace.push(['text',path,plain(options)]);if(behavior.blob)return behavior.blob(path,options);return'{"ok":true}';}};
 const dockerConsoleResources=createDockerConsoleApi(transport);
 const copyText=async value=>{trace.push(['copy',value]);if(behavior.copyError)throw Error('copy failed');};
 const window={location:{protocol:behavior.protocol??'https:',host:'console.local.test:18080'},confirm:message=>{trace.push(['confirm',message]);return behavior.confirm!==false;},setTimeout:timer(timeouts,'timeout'),clearTimeout:clear(timeouts,'clearTimeout')};
 class Terminal{
  constructor(options){this.options=options;this.rows=24;this.cols=80;this.handlers={};terminals.push(this);trace.push(['terminal',plain(options)]);}
  loadAddon(addon){this.addon=addon;trace.push(['loadAddon']);}
  open(element){trace.push(['openTerminal',element.tag]);}
  focus(){trace.push(['focus']);}
  write(data){trace.push(['write',plain(data)]);}
  onData(fn){this.handlers.data=fn;return{dispose:()=>trace.push(['disposeData'])};}
  onResize(fn){this.handlers.resize=fn;return{dispose:()=>trace.push(['disposeResize'])};}
  dispose(){trace.push(['disposeTerminal']);}
 }
 class Fit{fit(){trace.push(['fit']);}}
 class Socket{
  static OPEN=1;
  constructor(url){this.url=url;this.readyState=1;sockets.push(this);trace.push(['socket',url]);}
  send(data){trace.push(['send',plain(data)]);}
  close(){trace.push(['closeSocket']);}
 }
 class Observer{constructor(callback){this.callback=callback;observers.push(this);}observe(node){trace.push(['observe',node.tag]);}disconnect(){trace.push(['disconnect']);}}
 const ctx=vm.createContext({p:{useState,useEffect:fn=>effects.push(fn),useCallback:fn=>fn,useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial})},n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,Fragment:React.Fragment,ConsoleBadge:Badge,he:Badge,ConsoleButton:Button,F:Button,dockerConsoleResources,qV:dockerConsoleResources.sessions,KV:dockerConsoleResources.restartSession,WV:dockerConsoleResources.removeSession,VV:dockerConsoleResources.ticket,_0:dockerConsoleResources.logs,YV:dockerConsoleResources.log,QV:dockerConsoleResources.blob,Tf:copyText,copyText,yZ:Terminal,hY:Fit,WebSocket:Socket,ResizeObserver:Observer,ArrayBuffer,Uint8Array,TextEncoder,Error,Date,URLSearchParams,window,navigator:{clipboard:{writeText:value=>{trace.push(['clipboard',value]);return Promise.resolve();}}},setInterval:timer(intervals,'interval'),clearInterval:clear(intervals,'clearInterval'),requestAnimationFrame:timer(frames,'frame'),cancelAnimationFrame:clear(frames,'cancelFrame')});
 const exports=Object.entries(names).map(([oldName,newName])=>`${oldName}:${modern?(['NZ','kZ','CZ','cY','aY','oY','sY','lY'].includes(oldName)?'migrated.'+newName:newName):oldName}`).join(',');
 vm.runInContext((modern?source+'\nconst migrated=createDockerConsolePanels({copyText});':fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${exports}};`,ctx);
 return{state,trace,effects,refs,intervals,timeouts,frames,terminals,sockets,observers,methods:ctx.methods,render(name='NZ',props={accountId:'account-a',session:'session-a'}){cursor=0;refCursor=0;effects.length=0;return ctx.methods[name](props);},renderHook(name='sY',args=['account-a','session-a']){cursor=0;refCursor=0;effects.length=0;return ctx.methods[name](...args);},async runEffect(index=0){const cleanup=effects[index]();await tick();return cleanup;}};
}
function Badge({children,tone}){return React.createElement('span',{'data-tone':tone},children);}
function Button({children,disabled}){return React.createElement('button',{disabled},children);}
async function compare(action,initial=[],behavior={},name='NZ',props={accountId:'account-a',session:'session-a'}){
 const results=[];
 for(const modern of[false,true]){const h=harness(modern,initial,behavior);await action(h);results.push({trace:plain(h.trace),state:plain(h.state),tree:h.render(name,props)});}
 assert.deepEqual(results[1].trace,results[0].trace,'same network/state/effect trace');assert.deepEqual(results[1].state,results[0].state,'same final state');equalTrees(results[0].tree,results[1].tree);return results[1];
}

test('all 21 frozen declarations, pure formatting helpers and every log row mode preserve source behavior',()=>{
 assert.equal(fixture.length,21);for(const f of fixture)assert.equal(createHash('sha256').update(f.before).digest('hex'),f.sha256);
 const a=harness(false),b=harness(true);
 for(const value of['id','session-123456789012345',null,undefined,'','invalid','2026-10-30T12:00:00Z',200,302,400,500,'ok','pending','error','warn','info']){
  for(const name of['f3','b0'])assert.deepEqual(b.methods[name](value),a.methods[name](value));
  if(typeof value==='string')for(const name of['KF','iY','Km'])assert.deepEqual(plain(b.methods[name](value)),plain(a.methods[name](value)));
 }
 for(const name of[undefined,'reqBody','resBody','resBodyB64'])for(const value of['{"b":2,"a":[1]}','not json','null'])assert.equal(b.methods.h3(value,name),a.methods.h3(value,name));
 for(const value of[null,undefined,{},{$ref:'blob'},{$ref:1},{id:'r'}, {_wid:'w'},{id:undefined,_wid:'w'}]){assert.equal(b.methods.rY(value),a.methods.rY(value));if(value&&('id'in value||'_wid'in value))assert.equal(b.methods.Mp(value),a.methods.Mp(value));}
 for(const mode of['qm','wire','srv','http','cc'])for(const row of rows)equalTrees(a.render('aY',{mode,row}),b.render('aY',{mode,row}));
});

test('production assembly removes exactly the frozen Docker declarations and initializes NZ before its consumers',()=>{
 assert.deepEqual(dockerConsoleCatalog,fixture.map(({name,sha256})=>({name,sha256})));
 const before=assemblePreservedConsole({migrateDockerConsole:false});
 const edits=dockerConsoleEdits(before);
 assert.deepEqual(edits.map(({name,before})=>({name,before})),fixture.map(({name,before})=>({name,before})));
 const after=replaceDockerConsole(before);
 assert.ok(after.includes(dockerConsoleFactory));
 assert.ok(after.indexOf(dockerConsoleFactory)<after.indexOf('createAccountDetailPanels({ Components: { id, NZ }'));
 assert.ok(after.includes("from '/src/pages/system/system-page.tsx'"));
 assert.ok(after.includes("from '/src/pages/usage/usage.tsx'"));
 assert.ok(after.includes("from '/src/pages/proxies/proxies.tsx'"));
 assert.doesNotThrow(()=>parseAst(after));
 for(const entry of fixture)assert.ok(!after.includes(entry.before),entry.name+' removed');
 assert.throws(()=>dockerConsoleEdits(before.replace('function NZ(', 'function RenamedNZ(')),/NZ \(0 declarations\)/);
 assert.throws(()=>dockerConsoleEdits(before.replace('function NZ({', 'function NZ( {')),/NZ \(source differs\)/);
});

test('log panel preserves all five mode controls, filters, loading/empty/errors and selected detail DOM',()=>{
 for(const mode of['qm','wire','srv','http','cc'])for(const patch of[{},{1:[],6:true},{1:[],10:true},{2:'row-new',3:{...rows[0],resBody:{$ref:'blob-1',len:12}},9:'load <failed>'},{7:true,8:true,10:true}]){
  const a=harness(false,logState({...patch,0:mode,4:{q:'local',level:'warn',status:'error',mode:'direct'}})),b=harness(true,logState({...patch,0:mode,4:{q:'local',level:'warn',status:'error',mode:'direct'}}));equalTrees(a.render('cY'),b.render('cY'));
 }
});

test('log load, selected detail, filters and request failures retain exact resource endpoints and state',async()=>{
 for(const behavior of[{}, {request:()=>{throw Error('load failed');}},{request:()=>{throw 'opaque error';}}]){
  const runs=[];
  for(const modern of[false,true]){
   const h=harness(modern,logState({4:{level:'warn',q:'needle',empty:''}}),behavior);let hook=h.renderHook('sY');await hook.load();h.renderHook('sY');await h.runEffect(0);hook=h.renderHook('sY');hook.select('row-new');await tick();runs.push(h);
  }
  assert.deepEqual(plain(runs[1].trace),plain(runs[0].trace));assert.deepEqual(plain(runs[1].state),plain(runs[0].state));
 }
});

test('log refresh/pagination retain before/since cursor, 1000 row cap, exhaustion and pending-detail refresh',async()=>{
 for(const modern of[false,true]){
  const initial=Array.from({length:1000},(_,i)=>({id:`r${1000-i}`,time:'2026-10-30',status:i?'ok':'pending'}));
  const calls=[];const h=harness(modern,logState({1:initial,2:'r1000'}),{request:(path)=>{calls.push(path);if(path.includes('before='))return[{id:'r0',time:'2026-10-30',status:'ok'}];if(path.includes('since='))return[{id:'r1001',time:'2026-10-30',status:'ok'}];return{...initial[0],status:'ok'};}});
  let hook=h.renderHook();await hook.loadMore();assert.equal(h.state[1].length,1000);assert.equal(h.state[1][0].id,'r999');assert.equal(h.state[1].at(-1).id,'r0');assert.ok(calls[0].endsWith('before=r1'));
  h.state[1]=initial;hook=h.renderHook();await hook.refresh();await tick();assert.equal(h.state[1].length,1000);assert.equal(h.state[1][0].id,'r1001');assert.equal(h.state[3].status,'ok');assert.ok(calls.some(path=>path.endsWith('since=r1000')));assert.ok(calls.some(path=>path.includes('/logs/srvlogs/r1000?')));
  const empty=harness(modern,logState(),{request:()=>[]});await empty.renderHook().loadMore();assert.equal(empty.state[10],true);
  const notSelected=harness(modern,logState(),{request:()=>[]});await notSelected.renderHook().refresh();assert.equal(notSelected.state[2],null);assert.equal(notSelected.trace.filter(x=>x[0]==='request').length,1);
  const completed=harness(modern,logState({2:'row-new'}),{request:()=>[]});await completed.renderHook().refresh();assert.equal(completed.trace.filter(x=>x[0]==='request').length,1);
  const noSession=harness(modern,logState());const noSessionHook=noSession.renderHook('sY',['account-a','']);await noSessionHook.load();await noSessionHook.loadMore();await noSessionHook.refresh();noSessionHook.select('r');assert.equal(noSession.trace.some(x=>x[0]==='request'),false);
 }
});

test('log auto refresh uses 3 seconds, cleans up, and changing modes resets filtering and selection',async()=>{
 for(const modern of[false,true]){
  const h=harness(modern,logState({2:'row-new',3:rows[0],4:{level:'warn'},5:true}),{request:()=>[]});let hook=h.renderHook();const cleanup=await h.runEffect(2);assert.equal(h.trace.find(x=>x[0]==='interval')[2],3000);for(const fn of h.intervals.values())fn();await tick();cleanup();assert.equal(h.intervals.size,0);
  hook.setMode('wire');hook=h.renderHook();await h.runEffect(1);assert.deepEqual(plain(h.state[4]),{});await h.runEffect(0);assert.equal(h.state[2],null);assert.equal(h.state[3],null);assert.deepEqual(plain(h.state[1]),[]);
 }
});

test('log panel mode/filter/scroll/selection controls keep state and detail behavior',async()=>{
 await compare(async h=>{
  let tree=h.render('cY');button(tree,'wire 报文').props.onClick();tree=h.render('cY');nodes(tree,'input')[0].props.onChange({target:{value:'local.test'}});tree=h.render('cY');nodes(tree,'input').find(n=>n.props.type==='checkbox').props.onChange({target:{checked:true}});tree=h.render('cY');const list=nodes(tree,'div').find(n=>n.props.onScroll);h.refs[1].current={scrollHeight:200,scrollTop:160,clientHeight:30};list.props.onScroll();await tick();tree=h.render('cY');nodes(tree,'button').find(n=>n.key==='row-new').props.onClick();await tick();
 },logState(),{},'cY');
});

test('log blob loading, JSON/raw field formatting, request errors and unmount fences are retained',async()=>{
 for(const modern of[false,true]){
  for(const value of[null,undefined,'{"a":1}',{a:1}])for(const name of['body','resBody','resBodyB64']){const h=harness(modern);const field=h.renderHook('lY',['account-a','session-a',name,value]);assert.equal(field.pending,false);assert.equal(field.text,value==null?null:typeof value==='string'&&name!=='body'?value:JSON.stringify(typeof value==='string'?JSON.parse(value):value,null,2));}
  for(const failure of[false,true]){const h=harness(modern,[],{blob:()=>failure?Promise.reject(Error('blob failed')):'{"a":1}'});let field=h.renderHook('lY',['account-a','session-a','body',{$ref:'blob-a',len:30}]);assert.equal(field.pending,true);await h.runEffect();field=h.renderHook('lY',['account-a','session-a','body',{$ref:'blob-a',len:30}]);assert.equal(field.len,30);assert.equal(field.pending,false);assert.equal(field.error,failure?'blob failed':null);assert.equal(field.text,failure?null:'{\n  "a": 1\n}');}
  let release;const h=harness(modern,[],{blob:()=>new Promise(resolve=>release=resolve)});h.renderHook('lY',['account-a','session-a','resBody',{$ref:'late'}]);const cleanup=h.effects[0]();cleanup();release('{"late":true}');await tick();assert.equal(h.state[0].text,null);
 }
});

test('log field DOM and copy success/failure preserve 1500ms status reset and cleanup',async()=>{
 for(const value of[null,'{"a":1}',{$ref:'blob-a',len:30}])for(const data of[{text:null,error:null},{text:null,error:'blob failed'},{text:'fixture text',error:null}]){
  const props={accountId:'account-a',session:'session-a',name:'body',value};equalTrees(harness(false,[data,'idle']).render('oY',props),harness(true,[data,'idle']).render('oY',props));
 }
 for(const copyError of[false,true])await compare(async h=>{
  const props={accountId:'account-a',session:'session-a',name:'resBody',value:'raw text'};button(h.render('oY',props),'复制').props.onClick();await tick();assert.equal(h.state[1],copyError?'fail':'ok');assert.equal(h.trace.find(x=>x[0]==='timeout')[2],1500);const cleanup=h.effects[1]();for(const fn of h.timeouts.values())fn();assert.equal(h.state[1],'idle');cleanup();assert.equal(h.timeouts.size,0);
 },[],{copyError},'oY',{accountId:'account-a',session:'session-a',name:'resBody',value:'raw text'});
});

test('session cards and Docker tabs retain all original markup including ready/error/empty/disabled states',()=>{
 for(const tab of['sessions','pty','repl','logs'])for(const patch of[{},{1:null},{1:[]},{1:[sessions[1]],2:null},{1:[sessions[1]],2:sessions[1].gatewaySessionId},{3:true,4:'docker_console_unavailable'}])equalTrees(harness(false,consoleState({...patch,0:tab})).render(),harness(true,consoleState({...patch,0:tab})).render());
 for(const session of sessions)for(const busy of[false,true]){const props={session,busy,onRestart(){},onRemove(){}};equalTrees(harness(false).render('kZ',props),harness(true).render('kZ',props));}
});

test('session fetching preserves selected ready fallback, 5-second polling and failure rendering',async()=>{
 for(const selected of[null,'gone',sessions[2].gatewaySessionId])for(const behavior of[{},{request:()=>({sessions:[sessions[1]]})},{request:()=>({})},{request:()=>{throw Error('docker_console_unavailable');}}])await compare(async h=>{h.render();await h.runEffect(0);h.render();const cleanup=await h.runEffect(1);assert.equal(h.trace.find(x=>x[0]==='interval')[2],5000);for(const fn of h.intervals.values())fn();await tick();cleanup();assert.equal(h.intervals.size,0);},consoleState({2:selected}),behavior);
 for(const tab of['pty','repl','logs'])for(const modern of[false,true]){const h=harness(modern,consoleState({0:tab}));h.render();await h.runEffect(1);assert.equal(h.intervals.size,0);}
});

test('session restart/remove preserve confirmation/cancel/error, slot index API and refresh; tab selection preserves session',async()=>{
 for(const action of['onRestart','onRemove'])for(const confirm of[false,true])for(const failure of[false,true])await compare(async h=>{
  let tree=h.render();nodes(tree,h.methods.kZ)[0].props[action]();await tick();assert.equal(h.state[3],false);const request=h.trace.find(x=>x[0]==='request');if(!confirm)assert.equal(request,undefined);else assert.equal(request[1],`/admin/docker-console/account-a/sessions/1/${action==='onRestart'?'restart':'remove'}`);tree=h.render();button(tree,'终端').props.onClick();tree=h.render();nodes(tree,'select')[0].props.onChange({target:{value:sessions[2].gatewaySessionId}});
 },consoleState(),{confirm,...failure?{request:()=>{throw Error('mutation failed');}}:{}});
 for(const modern of[false,true]){const h=harness(modern);const tree=h.render('kZ',{session:sessions[0],busy:false,onRestart(){},onRemove(){}});nodes(tree,'button')[0].props.onClick();assert.deepEqual(h.trace[0],['clipboard',sessions[0].gatewaySessionId]);}
});

async function terminalRun(modern,kind,behavior={}){
 const h=harness(modern,[],behavior),props={accountId:'account-a',session:'session a/&',kind};h.render('CZ',props);h.refs[0].current={tag:'terminal-host'};const cleanup=await h.runEffect();const socket=h.sockets[0],terminal=h.terminals[0];
 if(socket){socket.onopen();socket.onmessage({data:kind==='pty'?new Uint8Array([1,2,3]).buffer:JSON.stringify({type:'result',data:'result text'})});socket.onmessage({data:'plain text'});terminal.handlers.data(kind==='pty'?'a\r':'ab\u007fc\r');terminal.handlers.resize({rows:28,cols:90});h.observers[0].callback();for(const fn of h.frames.values())fn();socket.onerror();socket.onclose({code:1006});}
 cleanup();return{h,props};
}
test('terminal PTY/REPL retain ticket URL, binary/text input, resize, events and full unmount cleanup',async()=>{
 for(const kind of['pty','repl'])for(const protocol of['https:','http:']){const a=await terminalRun(false,kind,{protocol}),b=await terminalRun(true,kind,{protocol});assert.deepEqual(plain(b.h.trace),plain(a.h.trace));assert.deepEqual(plain(b.h.state),plain(a.h.state));equalTrees(a.h.render('CZ',a.props),b.h.render('CZ',b.props));const url=b.h.trace.find(x=>x[0]==='socket')[1];assert.equal(url,`${protocol==='https:'?'wss':'ws'}://console.local.test:18080/_console/ws/${kind}?ticket=local-ticket%20%26%2F%23&session=session%20a%2F%26`);assert.ok(b.h.trace.some(x=>x[0]==='disposeTerminal'));assert.ok(b.h.trace.some(x=>x[0]==='disconnect'));if(kind==='repl')assert.ok(b.h.trace.some(x=>x[0]==='send'&&x[1]==='{"type":"line","line":"ac"}'));}
});

test('terminal request rejection, late ticket unmount and reconnect preserve behavior without leaks',async()=>{
 for(const modern of[false,true]){
  const props={accountId:'account-a',session:'session-a',kind:'pty'},h=harness(modern,[],{request:()=>{throw Error('ticket failed');}});h.render('CZ',props);h.refs[0].current={tag:'terminal-host'};const cleanup=await h.runEffect();assert.equal(h.state[0],'error');assert.equal(h.state[1],'ticket failed');button(h.render('CZ',props),'重连').props.onClick();assert.equal(h.state[1],null);assert.equal(h.state[2],1);cleanup();
  let release;const late=harness(modern,[],{request:()=>new Promise(resolve=>release=resolve)});late.render('CZ',props);late.refs[0].current={tag:'terminal-host'};const cancel=late.effects[0]();cancel();release({ticket:'late'});await tick();assert.equal(late.sockets.length,0);
 }
});

test('fit addon computes actual terminal dimensions, minimums, disabled scrollback and idempotent resize',()=>{
 const oldWindow=globalThis.window;
 try{
  const sizes={parent:{height:'100px',width:'200px'},terminal:{'padding-top':'2px','padding-bottom':'3px','padding-left':'4px','padding-right':'5px'}};
  globalThis.window={getComputedStyle:element=>({getPropertyValue:key=>sizes[element.kind][key]})};
  const parent={kind:'parent'},element={kind:'terminal',parentElement:parent};let cleared=0;const resizes=[];
  const terminal={element,options:{scrollback:5000},rows:1,cols:2,_core:{_renderService:{dimensions:{css:{cell:{width:8,height:16}}},clear(){cleared++;}}},resize(cols,rows){this.cols=cols;this.rows=rows;resizes.push([cols,rows]);}};
  const fit=new FitAddon();assert.equal(fit.proposeDimensions(),undefined);fit.activate(terminal);assert.deepEqual(fit.proposeDimensions(),{cols:22,rows:5});fit.fit();fit.fit();assert.equal(cleared,1);assert.deepEqual(resizes,[[22,5]]);
  terminal.options.scrollback=0;assert.equal(fit.proposeDimensions().cols,23);terminal.options.scrollback=1;terminal.options.overviewRuler={width:30};assert.equal(fit.proposeDimensions().cols,20);terminal.options.overviewRuler.width=0;assert.equal(fit.proposeDimensions().cols,22);
  sizes.parent={height:'1px',width:'1px'};assert.deepEqual(fit.proposeDimensions(),{cols:2,rows:1});terminal._core._renderService.dimensions.css.cell.width=0;assert.equal(fit.proposeDimensions(),undefined);fit.fit();assert.equal(cleared,1);
 }finally{globalThis.window=oldWindow;}
});
