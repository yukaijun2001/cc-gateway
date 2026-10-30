import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import vm from'node:vm';import React from'react';import*as jsxRuntime from'react/jsx-runtime';import{renderToStaticMarkup}from'react-dom/server';import{transform}from'rolldown/utils';import{parseAst}from'rolldown/parseAst';import{createOutboundProxiesApi}from'../../../src/api/outbound-proxies.ts';import{createProxyErrorsApi}from'../../../src/api/proxy-errors.ts';import{createSettingsApi}from'../../../src/api/settings.ts';import{createVendorsApi}from'../../../src/api/vendors.ts';import{ApiError}from'../../../src/api/client.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/proxies-before-typescript.json',import.meta.url),'utf8'));
const file=new URL('../../../src/pages/proxies/proxies.tsx',import.meta.url),compiled=await transform(file.pathname,readFileSync(file,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(compiled.errors.length,0);let modernSource=compiled.code;
for(const node of parseAst(modernSource).body.toReversed()){if(node.type==='ImportDeclaration')modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.end);else if(node.type==='ExportNamedDeclaration'&&node.declaration)modernSource=modernSource.slice(0,node.start)+modernSource.slice(node.declaration.start)}
function ConsoleModal({open,title,children,footer}){return open?React.createElement('section',null,React.createElement('h2',null,title),children,footer):null}
function ConsoleButton({children,disabled}){return React.createElement('button',{disabled},children)}
function ConsoleBadge({children,tone}){return React.createElement('span',{'data-tone':tone},children)}
function ConsoleCheckbox({checked,disabled,label}){return React.createElement('label',null,React.createElement('input',{type:'checkbox',checked,disabled,readOnly:true}),label)}
function ConsoleInput({value}){return React.createElement('input',{value,readOnly:true})}
function ConsoleSelect({children,value,disabled}){return React.createElement('select',{value,disabled,readOnly:true},children)}
function FieldLabel({label,children}){return React.createElement('label',null,label,children)}
function ConsoleToolbar({children}){return React.createElement('nav',null,children)}
function ConsoleTable({rows,columns,emptyLabel}){return React.createElement('table',null,React.createElement('tbody',null,rows.length?rows.map(row=>React.createElement('tr',{key:row.id},columns.map(column=>React.createElement('td',{key:column.key},column.render(row))))):React.createElement('tr',null,React.createElement('td',null,emptyLabel))))}
function SegmentedControl({options,value}){return React.createElement('div',{'data-value':value},options.map(option=>React.createElement('span',{key:option.value},option.label)))}
const functionNames=new Map(fixture.map(x=>[x.exportName,x.name]));
function plain(value){if(typeof value==='function')return'<callback>';if(value instanceof Set)return{set:[...value]};if(Array.isArray(value))return Array.from(value,plain);if(React.isValidElement(value))return{type:typeof value.type==='string'?value.type:value.type===React.Fragment?'Fragment':functionNames.get(value.type.name)??value.type.name,key:value.key,props:plain(value.props)};if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,plain(item)]));return value}
function nodes(node,type){if(Array.isArray(node))return node.flatMap(x=>nodes(x,type));if(!React.isValidElement(node))return[];return[...(node.type===type?[node]:[]),...nodes(node.props.children,type),...nodes(node.props.footer,type)]}
function equalTrees(before,after,html=true){assert.deepEqual(plain(after),plain(before));if(html)assert.equal(renderToStaticMarkup(after),renderToStaticMarkup(before))}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const proxy={id:'proxy-1',name:'Local <proxy>',status:'active',scheme:'socks5h',host:'127.0.0.1',port:10080,is_owner:true,bound_account_count:2,bound_account_limit:5,health_status:'healthy',last_health_latency_ms:12,last_quality_checked_at:'2026-10-30T12:00:00Z',last_quality_upload_kbps:81,success_count:2,fail_count:1,last_used_at:'2026-10-30T12:00:00Z'};
const rows=[proxy,{...proxy,id:'proxy-2',is_owner:false,status:'disabled',health_status:'unhealthy',last_quality_error:'local error',address_hidden:true},{...proxy,id:'proxy-3',cooldown_until:'2100-01-01',at_bound_account_limit:true}];
const run={id:'run-1',status:'running',mode:'quality',ok:1,failed:2,slow:3,disabled:1,done:7,total:10,concurrency:4,running:3,disable_failed:false,notice:'fixture notice'};
const problems=[{proxy_id:'proxy-1',name:'Problem',state:'failed',error:'failed <message>',display_url:'local://1'},{proxy_id:'proxy-2',state:'slow',upload_kbps:3},{proxy_id:'proxy-3',state:'disabled'}];
const summary={total:3,categories:{auth_failed:2,timeout:1},proxies:[{proxy_id:'proxy-1',proxy_name:'Local',proxy_host:'localhost',proxy_port:1,proxy_exists:true,total:3,account_count:2,categories:{auth_failed:2,timeout:1},sources:{health_check:3},last_at:'2026-10-30T12:00:00Z',last_reason:'reason <text>'}]};
const errorSettings={level:'basic',retention_days:7,updated_at:'2026-10-30T12:00:00Z'};
function poolState(patch={}){const state=[rows,1,120,false,'','','','','',false,'',false,[],new Set,null,false,[],0,new Set,false,[],new Set,'0','0',false,false,null,[],[],false,false,false,false,[],null,false,false];for(const[index,value]of Object.entries(patch))state[index]=value;state.splice(22,0,false);return state}
function harness(modern,initial=[],behavior={}){
 const state=[...initial],trace=[],effects=[],refs=[],intervals=new Map(),timeouts=new Map();let cursor=0,refCursor=0,id=0;
 const useState=initial=>{const index=cursor++;if(!(index in state))state[index]=typeof initial==='function'?initial():initial;return[state[index],value=>{state[index]=typeof value==='function'?value(state[index]):value;trace.push(['state',index,plain(state[index])])}]};
 const auth={role:'admin',...behavior.user};const useAuth=selector=>selector({user:auth});const navigate=(...args)=>trace.push(['navigate',plain(args)]);const confirm=async(message,options)=>{trace.push(['confirm',message,plain(options)]);return behavior.confirm!==false};
 const transport={async requestJson(path,options){trace.push(['request',path,plain(options)]);if(behavior.request)return behavior.request(path,options);if(path.startsWith('/admin/outbound-proxies?'))return{proxies:rows,total:120};if(path==='/admin/settings')return[{key:'outbound_proxy_max_accounts_per_proxy',value:'5'}];if(path==='/admin/vendors')return{items:[{id:'vendor-1',username:'Vendor',status:'active'}]};if(path.endsWith('/vendor-grants'))return{vendor_ids:['vendor-1'],assignment_locked:false};if(path.endsWith('/test'))return{ok:true,health_status:'healthy',latency_ms:12,observed_ip:'127.0.0.1',cloudflare_ok:true,cloudflare_colo:'LOCAL',upstream_latency_ms:10,upload_kbps:81};if(path.endsWith('/delete-batch'))return{deleted:1,archived_accounts:1,reassigned_accounts:0};if(path.endsWith('/import'))return{imported:2,failed:0};if(path.endsWith('/latest'))return{run:null};if(path.includes('/test-runs'))return{run,items:problems};if(path==='/admin/proxy-error-events/settings')return errorSettings;if(path.startsWith('/admin/proxy-error-events/summary'))return summary;return{}},async requestText(){throw Error('unexpected text')}};
 const context=vm.createContext({n:jsxRuntime,p:{useState,useEffect:fn=>effects.push(fn),useMemo:fn=>fn(),useCallback:fn=>fn,useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial}),useId:()=>':proxy-dialog:'},Error,Array,Number,Math,String,Object,Set,Date,URLSearchParams,ApiError,Ia:ApiError,ConsoleModal,ir:ConsoleModal,ConsoleButton,F:ConsoleButton,ConsoleBadge,he:ConsoleBadge,ConsoleCheckbox,bt:ConsoleCheckbox,ConsoleInput,ge:ConsoleInput,ConsoleSelect,nt:ConsoleSelect,ConsoleToolbar,Ga:ConsoleToolbar,FieldLabel,te:FieldLabel,ConsoleTable,Sr:ConsoleTable,SegmentedControl,_r:SegmentedControl,useAuth,Or:useAuth,useNavigate:()=>navigate,ai:()=>navigate,accountCapabilities:u=>({canToggleGlobalProxySwitch:u?.role==='admin'}),Mk:u=>({canToggleGlobalProxySwitch:u?.role==='admin'}),isVendor:u=>u?.role==='vendor',si:u=>u?.role==='vendor',confirm,At:{confirm},outboundProxiesResources:createOutboundProxiesApi(transport),proxyErrorsResources:createProxyErrorsApi(transport),settingsResources:createSettingsApi(transport),vendorsResources:createVendorsApi(transport),setTimeout(fn,ms){const next=++id;timeouts.set(next,fn);trace.push(['timeout',next,ms]);return next},clearTimeout(timer){timeouts.delete(timer);trace.push(['clearTimeout',timer])},window:{setTimeout(fn,ms){const next=++id;timeouts.set(next,fn);trace.push(['timeout',next,ms]);return next},clearTimeout(timer){timeouts.delete(timer);trace.push(['clearTimeout',timer])},setInterval(fn,ms){const next=++id;intervals.set(next,fn);trace.push(['interval',next,ms]);return next},clearInterval(timer){intervals.delete(timer);trace.push(['clearInterval',timer])}}});
 const init=modern?'\nconst migrated=createProxyPages({confirm});':'';
 vm.runInContext((modern?modernSource:fixture.map(x=>x.before).join('\n'))+init+`\nthis.methods={${fixture.map(x=>`${x.name}:${modern?'migrated.'+x.exportName:x.name}`).join(',')}};`,context);
 return{state,trace,effects,refs,intervals,timeouts,methods:context.methods,render(name='Uee',props){cursor=0;refCursor=0;effects.length=0;return context.methods[name](props??{onToast:value=>trace.push(['toast',plain(value)])})},async runEffect(index=0){const cleanup=effects[index]();await tick();return cleanup},props(extra={}){return{onClose:()=>trace.push(['close']),onConfirm:async value=>{trace.push(['deleteConfirm',value]);if(behavior.failure)throw behavior.failure},...extra}}};
}
function button(tree,text){return nodes(tree,ConsoleButton).find(x=>typeof x.props.children==='string'&&x.props.children===text)}
function table(tree){return nodes(tree,ConsoleTable)[0]}
function cell(tree,row,key){return table(tree).props.columns.find(x=>x.key===key).render(row)}
async function compare(action,initial=poolState(),behavior={},name='Uee'){const result=[];for(const modern of[false,true]){const h=harness(modern,initial.map(x=>x instanceof Set?new Set(x):x),behavior);await action(h);result.push({trace:plain(h.trace),state:plain(h.state),tree:h.render(name)})}assert.deepEqual(result[1].trace,result[0].trace);assert.deepEqual(result[1].state,result[0].state);equalTrees(result[0].tree,result[1].tree,false);return result[1]}

test('proxy pages preserve all 24 frozen declarations and complete page/pool/error/progress DOM',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 for(const user of[{role:'admin'},{role:'vendor'},{role:'account_viewer'}])for(const state of[poolState(),poolState({0:[],2:0,3:true}),poolState({9:true,10:'local proxy',12:[{line:2,input:'bad',error:'bad line'}]}),poolState({14:{mode:'quality',scope:'selected',concurrency:4,markSlow:true,cleanup:true},21:new Set(['proxy-1'])}),poolState({15:true,16:problems,17:1,18:new Set(['proxy-1','proxy-3'])}),poolState({20:['proxy-1'],25:true,26:proxy,27:[{id:'v1',username:'Vendor',status:'suspended'}],28:['v1'],31:true,32:true,33:['v1']}),poolState({34:run})]){const a=harness(false,state,{user}),b=harness(true,state,{user});equalTrees(a.render(),b.render());}
 for(const status of['queued','running','cancelling','cancelled','failed','completed'])for(const compact of[false,true])for(const total of[0,10]){const a=harness(false),b=harness(true),props={run:{...run,status,total},compact,stopping:status==='cancelling',onStop(){},onDismiss(){},onShowProblems(){}};equalTrees(a.render('Yk',props),b.render('Yk',props))}
 for(const state of[[null,'basic','7',false,'24h','','',null,false],[errorSettings,'detailed','14',false,'7d','timeout','health_check',summary,true]])equalTrees(harness(false,state).render('Gee'),harness(true,state).render('Gee'));
 for(const toast of[null,{tone:'ok',message:'Good'},{tone:'err',message:'Bad'}]){const a=harness(false),b=harness(true);equalTrees(a.render('qee',a.props({toast})),b.render('qee',b.props({toast})));}
 for(const role of['admin','vendor'])equalTrees(harness(false,[],{user:{role}}).render('Kee'),harness(true,[],{user:{role}}).render('Kee'),false);
});

test('proxy list loading preserves query construction, permission settings branch, errors and stale-response fence',async()=>{
 for(const user of[{role:'admin'},{role:'vendor'}])for(const failure of[false,true])await compare(async h=>{h.render();await h.runEffect()},poolState({1:2,5:'  abc  ',6:'active',7:'healthy',8:'socks5h'}),{user,request:path=>{if(failure)throw Error('load failed');return path==='/admin/settings'?[]:{proxies:rows,total:3}}});
 for(const modern of[false,true]){const requests=[];const h=harness(modern,poolState(),{request:(path)=>path==='/admin/settings'?[]:new Promise(resolve=>requests.push(resolve))});h.render();h.effects[0]();h.state[1]=2;h.render();h.effects[0]();requests[1]({proxies:[rows[1]],total:1});await tick();requests[0]({proxies:[rows[0]],total:9});await tick();assert.equal(h.state[0][0].id,'proxy-2');assert.equal(h.state[2],1)}
});

test('proxy search/filter and selection preserve debounce reset, page state and set semantics',async()=>{
 await compare(async h=>{let tree=h.render();nodes(tree,ConsoleInput)[0].props.onChange({target:{value:'  search  '}});h.render();const cleanup=h.effects[4]();for(const fn of h.timeouts.values())fn();cleanup();tree=h.render();for(const select of nodes(tree,ConsoleSelect).slice(0,3))select.props.onChange({target:{value:'active'}});tree=h.render();table(tree).props.columns[0].header.props.onChange();tree=h.render();cell(tree,rows[0],'select').props.onChange();button(tree,'下一页').props.onClick();button(tree,'重置筛选').props.onClick()});
});

test('proxy row tests/status/grants preserve actual request serialization, notifications and reload',async()=>{
 for(const action of['测试','停用','错误日志','分配供应商'])for(const confirm of[false,true])for(const failure of[false,true])await compare(async h=>{const tree=h.render(),controls=cell(tree,rows[0],'actions');button(controls,action).props.onClick({stopPropagation(){}});await tick();if(action==='分配供应商'&&!failure){const updated=h.render();await button(updated,'保存分配').props.onClick()}},poolState(),{confirm,...failure?{request:()=>{throw Error('mutation failed')}}:{}});
});

test('proxy batch deletion preserves selected ids, archive/reassign action, cleanup and previous-page fallback',async()=>{
 for(const page of[1,2])for(const action of['archive','reassign'])await compare(async h=>{let tree=h.render();await nodes(tree,h.methods.Ree)[0].props.onConfirm(action)},poolState({0:[rows[0]],1:page,20:['proxy-1'],21:new Set(['proxy-1']),15:true,16:[problems[0]],18:new Set(['proxy-1'])}));
 await compare(async h=>{await button(h.render(),'一键删除 (2)').props.onClick()},poolState({21:new Set(['proxy-1','proxy-3'])}));
});

test('proxy import and account binding limit preserve validation, payload and failures',async()=>{
 for(const response of[{imported:2,failed:0},{imported:1,failed:1,errors:[{line:2,input:'invalid',error:'bad'}]},new Error('import failed')])await compare(async h=>{await button(h.render(),'导入').props.onClick()},poolState({9:true,10:'  fixture-line  '}),{request:(path)=>{if(path.endsWith('/import')){if(response instanceof Error)throw response;return response}return path==='/admin/settings'?[]:{proxies:rows,total:3}}});
 for(const value of['','-1','NaN','2.5','200001'])await compare(async h=>{await button(h.render(),'保存限制').props.onClick()},poolState({22:value}),{});
});

test('proxy run start/cleanup/stop controls preserve selected/all configuration and disabled-run confirmation',async()=>{
 for(const cleanup of[false,true])for(const selected of[false,true])await compare(async h=>{button(h.render(),cleanup?'测试并清理失败':'一键测试').props.onClick();let tree=h.render();button(tree,'开始测试').props.onClick();await tick()},poolState({21:new Set(selected?['proxy-1']:[])}));
 for(const confirm of[false,true])await compare(async h=>{await button(h.render(),'一键测试所有并禁用失败代理').props.onClick()},poolState(),{confirm});
});

test('proxy error settings and summary preserve filters, retention validation, reload and navigation',async()=>{
 for(const value of['0','91','1.5','14'])await compare(async h=>{await button(h.render('Gee'),'保存').props.onClick()},[errorSettings,'detailed',value,false,'24h','timeout','health_check',summary,false],{},'Gee');
 await compare(async h=>{let tree=h.render('Gee');await h.runEffect(0);h.render('Gee');await h.runEffect(1);tree=h.render('Gee');table(tree).props.onRowClick({...summary.proxies[0],id:'proxy-1'});},[errorSettings,'basic','7',false,'24h','timeout','health_check',summary,false],{},'Gee');
});

test('proxy delete dialog preserves reset, error handling and busy close guards',async()=>{
 for(const busy of[false,true])for(const failure of[undefined,new Error('delete failed'),'opaque']){const outputs=[];for(const modern of[false,true]){const h=harness(modern,[],{failure}),props=h.props({open:true,count:2,busy});let tree=h.render('Ree',props);await h.runEffect();tree=h.render('Ree',props);nodes(tree,'input')[1].props.onChange();tree=h.render('Ree',props);nodes(tree,ConsoleButton)[1].props.onClick();await tick();tree=h.render('Ree',props);tree.props.onClose();outputs.push({trace:plain(h.trace),state:plain(h.state),tree})}assert.deepEqual(outputs[1].trace,outputs[0].trace);assert.deepEqual(outputs[1].state,outputs[0].state);equalTrees(outputs[0].tree,outputs[1].tree)}
});

test('proxy test hook preserves resume cancellation, active polling finish once, stop, conflict and timer cleanup',async()=>{
 for(const modern of[false,true]){
  const h=harness(modern,[run,false,false],{request:path=>({run:{...run,status:'completed'}})});let result=h.render('Vk',{onFinished:value=>h.trace.push(['finished',value.id]),resumeLatest:false});await h.runEffect(0);await result.start({scope:'all'});assert.equal(h.trace.filter(x=>x[0]==='finished').length,1);
  h.state[0]=run;result=h.render('Vk',{onFinished:value=>h.trace.push(['finished',value.id]),resumeLatest:false});await h.runEffect(0);await result.start({scope:'all'});h.state[0]=run;h.refs[1].current=run.id;h.render('Vk',{onFinished:value=>h.trace.push(['finished',value.id]),resumeLatest:false});const cleanup=await h.runEffect(2);for(const fn of h.intervals.values())fn();await tick();assert.equal(h.state[0].status,'completed');cleanup();assert.equal(h.intervals.size,0);
  const conflict=harness(modern,[],{request:()=>{throw new ApiError(409,'conflict','busy',{run})}});const hook=conflict.render('Vk',{});await assert.rejects(hook.start({scope:'all'}),/已有进行中/);assert.equal(conflict.state[0].id,run.id);assert.equal(conflict.state[1],false);
 }
});

test('proxy hook stop and resume preserve cancellations, endpoint selection, failure flags and callback receiver',async()=>{
 for(const modern of[false,true]) {
  let release;
  const wait=new Promise(resolve=>release=resolve);
  const resumed=harness(modern,[],{request:()=>wait});resumed.render('Vk',{});const cleanup=resumed.effects[1]();cleanup();release({run});await tick();assert.equal(resumed.state[0],null);
  for(const status of['running','cancelled']) {
   const h=harness(modern,[run,false,false],{request:()=>({run:{...run,status}})});let receiver;
   const hook=h.render('Vk',{resumeLatest:false,onFinished:function(){receiver=this;h.trace.push(['finished'])}});h.effects[0]();h.refs[1].current=run.id;await hook.stop();assert.equal(h.state[2],status==='running');assert.equal(h.trace.filter(x=>x[0]==='finished').length,status==='running'?0:1);if(status!=='running')assert.equal(receiver,h.refs[0]);
   const request=h.trace.find(x=>x[0]==='request');assert.equal(request[1],'/admin/outbound-proxies/test-runs/run-1/cancel');assert.equal(request[2].body,'{}');
  }
  const failed=harness(modern,[run,false,false],{request:()=>{throw Error('stop failed')}});const hook=failed.render('Vk',{resumeLatest:false});await assert.rejects(hook.stop(),/stop failed/);assert.equal(failed.state[2],false);
  const inactive=harness(modern,[{...run,status:'completed'},false,false]);const closed=inactive.render('Vk',{resumeLatest:false});await closed.stop();closed.dismiss();assert.equal(inactive.state[0],null);assert.equal(inactive.trace.some(x=>x[0]==='request'),false);
 }
});

test('proxy toast timeout and pure run/time/count helpers preserve original results',async()=>{
 for(const modern of[false,true]){const h=harness(modern),props=h.props({toast:{message:'done',tone:'ok'}});h.render('qee',props);const cleanup=await h.runEffect();assert.deepEqual(h.trace.find(x=>x[0]==='timeout').slice(2),[3500]);for(const fn of h.timeouts.values())fn();cleanup();assert.equal(h.timeouts.size,0);assert.ok(h.trace.some(x=>x[0]==='close'))}
 const a=harness(false),b=harness(true);
 for(const status of['queued','running','cancelling','cancelled','failed','completed'])for(const mode of['connectivity','quality'])for(const slow of[0,3]){const value={...run,status,mode,slow};for(const method of['so','Jk','VZ'])assert.deepEqual(plain(b.methods[method](value)),plain(a.methods[method](value)))}
 for(const value of[null,undefined,'','invalid','2026-10-30T12:30:00Z'])for(const method of['rx','yT','Fee','$ee','nS'])assert.equal(b.methods[method](value),a.methods[method](value));
 for(const value of[{}, {timeout:1,auth_failed:3,other:2}])assert.deepEqual(plain(b.methods.nx(value)),plain(a.methods.nx(value)));
 for(const value of['id/a b',''])assert.equal(b.methods.d6(value),a.methods.d6(value));
});
