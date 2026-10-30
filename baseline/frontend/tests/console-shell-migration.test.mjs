import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';import React from 'react';import * as jsxRuntime from 'react/jsx-runtime';import {renderToStaticMarkup} from 'react-dom/server';import {transform} from 'rolldown/utils';import {parseAst} from 'rolldown/parseAst';import * as access from '../../../src/permissions/console-access.ts';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/console-shell-before-typescript.json',import.meta.url),'utf8'));
const sources=[];for(const name of ['navigation.ts','dialogs.tsx','console-shell.tsx']){const path=new URL('../../../src/shell/'+name,import.meta.url),out=await transform(path.pathname,fs.readFileSync(path,'utf8'),{lang:name.endsWith('tsx')?'tsx':'ts',jsx:{runtime:'automatic',development:false}});assert.equal(out.errors.length,0);let source=out.code;for(const node of parseAst(source).body.toReversed()){if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);if(node.type==='ExportNamedDeclaration'&&node.declaration)source=source.slice(0,node.start)+source.slice(node.declaration.start);}sources.push(source);}
const names={$9:'LightThemeIcon',H9:'DarkThemeIcon',U9:'SystemThemeIcon',tK:'consoleNavigation',rK:'consoleRoleLabel',N9:'useDialogQueue',rl:'resolveDialog',E9:'ConsoleDialog',D9:'ConsoleDialogHost',G9:'ThemeToggle',nK:'ConsoleLayout',sK:'normalizeConsoleTitle',iK:'setConsoleTitle',Mbe:'ConsoleRoutes',Lbe:'ConsoleRoot'};
const componentNames=['dK','hK','fK','XK','IK','uW','xW','EW','$W','JW','ZW','oJ','hJ','QK','Dee','Kee','Lee','Sbe','Bbe','bbe','Wee','_J','ute','Ste','Ote','Mte','Rte','$te','Kte','Qte','tre','bre','Pre','Hre','Gre','Kre','ene','hne','vne','Kne','cbe','SysMonPage','dbe'];
const nodeNames=['RouteTreeProvider','Routes','Route','Navigate','RequireSession','RequireGuest','RequirePlatformAdministrator','RequireVendorManager','RequireAccountPoolAccess','RequireAdminConsole','RequireAccountOperator','RequireUserConsole','LocaleProvider','LocaleToggle','NavLink','Outlet','SegmentedControl','ConsoleButton','ConsoleInput'];
const components=Object.fromEntries([...componentNames,...nodeNames].map(name=>[name,Object.defineProperty(function(props){return React.createElement('section',{'data-component':name},props.children);},'name',{value:name})]));
const aliases={qq:'RouteTreeProvider',_q:'Routes',Lt:'Route',Ma:'Navigate',kbe:'RequireSession',Nbe:'RequireGuest',Ebe:'RequirePlatformAdministrator',Dbe:'RequireVendorManager',Obe:'RequireAccountPoolAccess',Abe:'RequireAdminConsole',Tbe:'RequireAccountOperator',Pbe:'RequireUserConsole',v9:'LocaleProvider',bk:'LocaleToggle',t4:'NavLink',mc:'Outlet',_r:'SegmentedControl',F:'ConsoleButton',ge:'ConsoleInput'};
function plain(value){if(typeof value==='function')return'<callback>';if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return{type:typeof value.type==='string'?value.type:value.type===React.Fragment?'Fragment':names[value.type.name]??value.type.name,key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,plain(v)]));return value;}
function nodes(tree,type){if(Array.isArray(tree))return tree.flatMap(x=>nodes(x,type));if(!React.isValidElement(tree))return[];return[...(tree.type===type?[tree]:[]),...nodes(tree.props.children,type)];}
function text(tree){if(Array.isArray(tree))return tree.map(text).join('');if(React.isValidElement(tree))return text(tree.props.children);return tree==null||typeof tree==='boolean'?'':String(tree);}
function markup(tree){if(Array.isArray(tree))return tree.map(markup);if(!React.isValidElement(tree))return tree;if(typeof tree.type==='function')return React.createElement('section',{'data-component':names[tree.type.name]??tree.type.name,key:tree.key},markup(tree.props.children));const{children,...props}=tree.props;for(const k of Object.keys(props))if(k.startsWith('on')||k==='ref')delete props[k];return React.createElement(tree.type,{...props,key:tree.key},markup(children));}
function equalTrees(a,b){assert.deepEqual(plain(b),plain(a));assert.equal(renderToStaticMarkup(markup(b)),renderToStaticMarkup(markup(a)));}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],events=new Map();let cursor=0;
 const user=behavior.user??{id:'admin',role:'admin',username:'Admin',email:'admin@example.test'};
 const auth={user,logout:async()=>trace.push(['logout']),fetchMe:async()=>trace.push(['fetchMe'])};
 const features={enabled:behavior.enabled??true,load:async()=>trace.push(['loadFeatures'])};
 const sidebar={viewAs:behavior.viewAs??'admin',sidebarOpen:behavior.sidebarOpen??false,setViewAs:value=>trace.push(['viewAs',value]),toggleSidebar:()=>trace.push(['toggleSidebar']),setSidebarOpen:value=>trace.push(['sidebarOpen',value])};
 const theme={theme:behavior.theme??'system',setTheme:value=>trace.push(['theme',value])};
 const request=async()=>{trace.push(['request','/admin/settings/console-identifier']);if(behavior.request)return behavior.request();return{value:'console <label>'};};
 const title=async()=>{trace.push(['publicTitle']);if(behavior.publicTitle)return behavior.publicTitle();return' Public Console ';};
 const useState=initial=>{const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value;trace.push(['state',i,plain(state[i])]);}];};
 const document={title:'start'};const window={addEventListener(event,fn){events.set(event,fn);trace.push(['listen',event]);},removeEventListener(event,fn){if(events.get(event)===fn)events.delete(event);trace.push(['unlisten',event]);}};
 const ctx=vm.createContext({p:{useState,useEffect:(fn,deps)=>effects.push({fn,deps})},n:jsxRuntime,_jsx:jsxRuntime.jsx,_jsxs:jsxRuntime.jsxs,Fragment:React.Fragment,Promise,Set,Map,Error,Object,Array,document,window,...components,...Object.fromEntries(Object.entries(aliases).map(([key,value])=>[key,components[value]])),Or:selector=>selector?selector(auth):auth,u4:selector=>selector?selector(features):features,m9:()=>sidebar,F9:()=>theme,Bk:()=>features.enabled,ai:()=>url=>trace.push(['navigate',url]),yl:access.isPlatformAdministrator,si:access.isVendor,Eu:access.isVendorAdministrator,isVendorAgent:access.isVendorAgent,fy:access.canViewAccountPool,settingsResources:{listConsoleIdentifier:request},x4:'Claude',DEFAULT_DOCUMENT_TITLE:'Claude',g4:title,fetchPublicConsoleTitle:title,routeComponents:Object.fromEntries(componentNames.map(name=>[name,components[name]]))});
 vm.runInContext((modern?sources.join('\n')+'\nconst tK=consoleNavigation,rK=consoleRoleLabel,D9=ConsoleDialogHost;const migrated=createConsoleShell({Components:routeComponents});':fixture.map(x=>x.before).join('\n'))+`\nthis.methods={${Object.entries(names).filter(([old])=>!['$9','H9','U9'].includes(old)).map(([old,name])=>old+':'+(modern?['Mbe','Lbe'].includes(old)?'migrated.'+name:name:old)).join(',')}};this.dialogs=${modern?'consoleDialogs':'At'};`,ctx);
 return{state,trace,effects,events,document,methods:ctx.methods,dialogs:ctx.dialogs,render(name,props){cursor=0;effects.length=0;return ctx.methods[name](props);},async runEffect(index=0){const cleanup=effects[index].fn();await flush();return cleanup;}};
}
const roles=[null,{id:'a',role:'admin'},{id:'v1',role:'vendor',vendor_role:'admin'},{id:'v2',role:'vendor',vendor_role:'agent'},{id:'v3',role:'vendor',vendor_role:'standard'},{id:'u',role:'user'},{id:'o',role:'account_viewer'},{id:'p',role:'user',permissions:['account_pool_view']}];

test('shell freezes 20 declaration groups and preserves navigation for all six roles and feature combinations',()=>{
 assert.equal(fixture.length,20);for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 const a=setup(false),b=setup(true);for(const user of roles)for(const view of['user','admin','other'])for(const enabled of[true,false,undefined]){assert.deepEqual(plain(b.methods.tK(user,view,{openaiFeaturesEnabled:enabled})),plain(a.methods.tK(user,view,{openaiFeaturesEnabled:enabled})));assert.equal(b.methods.rK(user,view),a.methods.rK(user,view));}
 for(const value of['',null,undefined,' title ',12,{},'中文'])assert.equal(b.methods.sK(value),a.methods.sK(value));
});

test('layout keeps exact sidebar/mobile/backdrop/user view/navigation markup and all theme SVGs',()=>{
 for(const user of roles)for(const viewAs of['user','admin'])for(const sidebarOpen of[true,false])for(const enabled of[true,false]){const behavior={user,viewAs,sidebarOpen,enabled},a=setup(false,['Custom Console'],behavior),b=setup(true,['Custom Console'],behavior);equalTrees(a.render('nK'),b.render('nK'));}
 for(const theme of['light','dark','system']){const a=setup(false,[],{theme}),b=setup(true,[],{theme});equalTrees(a.render('G9'),b.render('G9'));for(const h of[a,b])for(const button of nodes(h.render('G9'),'button'))button.props.onClick();assert.deepEqual(b.trace,a.trace);}
});

test('layout preserves navigation active class, mobile close, view selection, logout and identifier refresh/unmount',async()=>{
 for(const request of[undefined,()=>Promise.reject(Error('offline'))]){const runs=[];for(const modern of[false,true]){const h=setup(modern,[],{request,sidebarOpen:true});let tree=h.render('nK');nodes(tree,'button').find(n=>text(n)==='☰').props.onClick();nodes(tree,components.SegmentedControl)[0].props.onChange('user');const link=nodes(tree,components.NavLink)[0];link.props.onClick();assert.ok(link.props.className({isActive:true}).includes('border-primary'));assert.ok(link.props.className({isActive:false}).includes('border-transparent'));await nodes(tree,'button').find(n=>text(n)==='退出').props.onClick();const cleanup=await h.runEffect();h.events.get('console-identifier-updated')();await flush();cleanup();assert.equal(h.events.size,0);runs.push(h);}assert.deepEqual(plain(runs[1].trace),plain(runs[0].trace));equalTrees(runs[0].render('nK'),runs[1].render('nK'));}
 for(const modern of[false,true]){let release;const h=setup(modern,[],{request:()=>new Promise(resolve=>release=resolve)});h.render('nK');const cleanup=h.effects[0].fn();cleanup();release({value:'late'});await flush();assert.equal(h.state[0],'');}
});

test('route tree preserves every path, guard nesting, redirect, root wrapper and auth/features startup',async()=>{
 const a=setup(false),b=setup(true);equalTrees(a.render('Mbe'),b.render('Mbe'));for(const h of[a,b]){await h.runEffect(0);await h.runEffect(1);}assert.deepEqual(b.trace,a.trace);
 const paths=nodes(b.render('Mbe'),components.Route).map(node=>node.props.path).filter(Boolean);assert.equal(paths.length,47);assert.ok(paths.includes('/admin/onboarding'));assert.ok(paths.includes('/admin/system-monitor'));assert.ok(paths.includes('/key-usage'));
 equalTrees(a.render('Lbe'),b.render('Lbe'));for(const h of[a,b]){const cleanup=await h.runEffect();assert.equal(h.document.title,'Public Console');h.events.get('console-identifier-updated')();await flush();cleanup();}assert.deepEqual(b.trace,a.trace);
 for(const modern of[false,true]){let release;const h=setup(modern,[],{publicTitle:()=>new Promise(resolve=>release=resolve)});h.render('Lbe');const cleanup=h.effects[0].fn();cleanup();release('late');await flush();assert.equal(h.document.title,'start');}
});

test('dialog queue keeps FIFO promises, default/custom labels, listener snapshots and subscription cleanup',async()=>{
 for(const modern of[false,true]){const h=setup(modern);h.render('N9');const cleanup=await h.runEffect();const a=h.dialogs.alert('one'),b=h.dialogs.confirm('two',{title:'Confirm',danger:true,okLabel:'Go',cancelLabel:'Stop'}),c=h.dialogs.prompt('three',{initial:'seed'});assert.equal(h.state[0].length,3);assert.equal(h.state[0][0].okLabel,'知道了');assert.equal(h.state[0][1].danger,true);h.methods.rl(undefined);assert.equal(await a,undefined);h.methods.rl(false);assert.equal(await b,false);h.methods.rl('typed');assert.equal(await c,'typed');assert.equal(h.state[0].length,0);cleanup();h.dialogs.alert('detached');assert.equal(h.state[0].length,0);h.methods.rl(undefined);}
});

test('alert/confirm/prompt preserve modal markup, key handling, positive/cancel/backdrop results and host selection',async()=>{
 for(const kind of['alert','confirm','prompt'])for(const action of['accept','cancel','backdrop','Escape','Enter','inputEnter']){const runs=[];for(const modern of[false,true]){const h=setup(modern);h.render('N9');await h.runEffect();const result=h.dialogs[kind]('body',{initial:'seed'});const req=h.state[0][0];h.state.length=0;h.state.push('typed');const tree=h.render('E9',{req});for(const effect of h.effects)effect.fn();let resolved=false;result.then(()=>resolved=true);if(action==='accept')nodes(tree,components.ConsoleButton).at(-1).props.onClick();if(action==='cancel')nodes(tree,'button')[0].props.onClick();if(action==='backdrop')nodes(tree,'div')[0].props.onClick();if(action==='Escape'||action==='Enter')h.events.get('keydown')({key:action,stopPropagation:()=>h.trace.push(['stop'])});if(action==='inputEnter'&&kind==='prompt')nodes(tree,components.ConsoleInput)[0].props.onKeyDown({key:'Enter',preventDefault:()=>h.trace.push(['prevent'])});await flush();if(!resolved)h.methods.rl(null);const value=await result;runs.push({tree,trace:plain(h.trace),value});}equalTrees(runs[0].tree,runs[1].tree);assert.deepEqual(runs[1].trace,runs[0].trace);assert.equal(runs[1].value,runs[0].value);}
 for(const modern of[false,true]){const h=setup(modern);assert.equal(h.render('D9'),null);h.render('N9');await h.runEffect();h.dialogs.alert('first');const host=h.render('D9');assert.equal(host.key,'1');assert.equal(host.props.req.body,'first');h.methods.rl(undefined);}
});

test('production imports typed shell and dialogs and removes every frozen legacy declaration',async()=>{
 const {assemblePreservedConsole}=await import('../migration/preserved-console.mjs');
 const {consoleShellEdits,replaceConsoleShell,consoleShellFactory,consoleShellImports}=await import('../migration/console-shell-seams.mjs');
 const source=assemblePreservedConsole({migrateConsoleShell:false}),edits=consoleShellEdits(source);
 assert.equal(edits.length,fixture.length);
 let expected=source;for(const edit of edits.toReversed())expected=expected.slice(0,edit.start)+expected.slice(edit.end);
 const production=assemblePreservedConsole();
 assert.equal(production,consoleShellImports+expected+'\n'+consoleShellFactory+'\n');
 assert.equal(replaceConsoleShell(source),production);
 for(const entry of fixture)assert.ok(!production.includes(entry.before),entry.name);
 assert.throws(()=>consoleShellEdits(source.replace('function Lbe()', 'function missingRoot()')),/Lbe \(0 declarations\)/);
 assert.throws(()=>consoleShellEdits(source.replace('let k9 = 0;', 'let k9 = 1;')),/k9 \(source differs\)/);
});
