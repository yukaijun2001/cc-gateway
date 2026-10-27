import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {claudeUpstream,forwardingProxy} from '../support/claude-upstream.mjs';
import {consoleForm,elements} from '../support/console-form.mjs';
import {createBundle} from '../support/bundle.mjs';
import {createHooks,reactModule} from '../support/react.mjs';
import {JsonStore} from '../../backend/store.mjs';
const upstream=await claudeUpstream(),proxy=await forwardingProxy(),secondProxy=await forwardingProxy(),root=await mkdtemp(path.join(tmpdir(),'console-integration-'));
const port=37000+Math.floor(Math.random()*1000),base=`http://127.0.0.1:${port}`,file=path.join(root,'data.json');
const child=spawn(process.execPath,['server.mjs','--port',String(port)],{cwd:path.resolve(import.meta.dirname,'../..'),env:{...process.env,...upstream.env,HOST:'127.0.0.1',NODE_ENV:'test',DATA_FILE:file,OFFLINE_ADMIN_IDENTIFIER:'wt000',OFFLINE_ADMIN_PASSWORD:'00000000',OFFLINE_ADMIN_ROLE:'admin'},stdio:['ignore','pipe','pipe']});let stderr='';child.stderr.on('data',v=>stderr+=v);
let token,checks=0;const called=new Set();
async function call(route,method='GET',body){called.add(`${method} ${route.replace(/\?.*/, '')}`);const r=await fetch(`${base}/api${route}`,{method,headers:{'content-type':'application/json',...token?{authorization:`Bearer ${token}`}:{ }},...body===undefined?{}:{body:JSON.stringify(body)},signal:AbortSignal.timeout(5000)});return{status:r.status,body:await r.json()};}
async function ok(route,method='GET',body){const r=await call(route,method,body);assert.ok(r.status>=200&&r.status<300,`${method} ${route}: ${r.status} ${JSON.stringify(r.body)}`);checks++;return r.body;}
const api=async(route,options={})=>{const r=await call(route,options.method||'GET',options.body?JSON.parse(options.body):undefined);if(r.status>=400){const e=new Error(r.body.message||r.body.error);Object.assign(e,{status:r.status,code:r.body.error,detail:r.body});throw e;}return r.body;};
try{
 for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error(stderr);try{if((await fetch(`${base}/healthz`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,30));}
 token=(await ok('/auth/admin-login','POST',{identifier:'wt000',password:'00000000'})).accessToken;
 const usageHooks=createHooks();
 const usageBundle=await createBundle({overrides:{
   p:reactModule(usageHooks.hooks),
   n:{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'Fragment'},
   Q:api
 }});
 const usageCell=usageBundle.resolve('_f'), usageSummary=usageBundle.resolve('dx');
 const renderUsage=data=>{
   const cell=usageCell({usage:data,model:'opus',generatedAt:null});
   const summary=usageSummary({usage:data,generatedAt:null,loading:false,error:'',message:'',scopeLabel:'integration'});
   assert.ok(cell && summary,'current model-usage renderers must return element trees');
   return {cell,summary};
 };
 const emptyModels=await ok('/admin/oauth-accounts/model-usage');assert.equal(emptyModels.summary,null);renderUsage(emptyModels.summary);
 const accounts=[];
 // Claude OAuth (Docker) exposes only the modes present in the current
 // t6(provider, backend) helper.  Native-only OAT/SI flows are covered by
 // the frontend white-box test but cannot be submitted to this Docker-only
 // backend.
 for(const mode of ['new','import','session_key']){
  const form=await consoleForm(api,{props:{canSwitchBackend:true}});
  form.select('oauth_docker');
  await form.click('下一步 →');form.select(mode);
  if(mode==='new'){
   form.fill('账号名（可选）',`test-${mode}`);await form.click('生成授权链接');const linkNode=elements(form.render()).find(n=>n.type==='code');assert.ok(linkNode,`${mode}: authorization link missing; tree=${JSON.stringify(form.render()).slice(-2500)}`);const link=linkNode.props.children;const url=new URL(link);upstream.challenges.set(url.searchParams.get('state'),url.searchParams.get('code_challenge'));form.fill('回调地址或 code#state',`code-${mode}#${url.searchParams.get('state')}`);
   assert.ok(url.searchParams.get('scope')?.includes('user:inference'));
  } else if(mode==='session_key')form.fill('SK / Session Key','sk-ant-sid-first\nsk-ant-sid-second');
  else if(mode==='import'){
   form.fill('账号名',`test-${mode}`);
   form.fill('refresh_token','sk-ant-ort01-test-refresh-token');
  }
  await form.click('下一步 →');await form.click('下一步 →');const createButton=form.button('创建');if(createButton?.props?.disabled) throw Error(`${mode}: create disabled; fields=${JSON.stringify(elements(form.render()).filter(n=>n.props?.label).map(n=>({label:n.props.label,value:n.props.children?.props?.value,children:n.props.children?.props?.children})))}`);await form.click('创建');assert.ok(elements(form.render()).some(n=>n.props?.children==='完成'),`${mode}: ${JSON.stringify(form.render()).slice(-1500)}`);
  accounts.push(mode);console.log(`PASS: frontend → HTTP → upstream → persistence: ${mode}`);
 }
 const listed=await ok('/admin/oauth-accounts?limit=100');assert.equal(listed.accounts.length,4);const withRt=listed.accounts.find(v=>v.name==='test-new'),id=withRt.id;
 // The non-page account-list contract is the compact legacy envelope; the
 // summary/pagination object is returned by page_mode=1, which is what the
 // accounts screen uses for its table metadata.
 const listedPage=await ok('/admin/oauth-accounts?page_mode=1&page_size=100');
 assert.equal(listedPage.summary.total_rows,4);assert.equal(listedPage.summary.available_accounts,4);assert.equal(listedPage.summary.cooldown_accounts,0);
 const detail=await ok(`/admin/oauth-accounts/${id}`);assert.equal(typeof detail.stats.daily_req,'number');assert.equal(detail.account.access_token_enc,undefined);assert.equal(detail.policy.max_sessions,10);
 await ok(`/admin/oauth-accounts/${id}`,'PATCH',{max_sessions:0,policy:{max_sessions:7}});
 assert.equal((await ok(`/admin/oauth-accounts/${id}`)).stats.session_slots.max,0,'an explicit unlimited session setting must override the stored policy');
 assert.equal((await ok(`/admin/oauth-accounts/${id}/session-slots`)).max_sessions,0);
 await ok(`/admin/oauth-accounts/${id}`,'PATCH',{max_sessions:10,policy:{max_sessions:10}});
 const errorTable=usageBundle.resolve('Sr')({rows:detail.recent_errors,columns:[],emptyLabel:'暂无失败请求。'});
 assert.ok(errorTable,'current account error table renderer must return an element tree');
 assert.deepEqual(detail.recent_errors,[]);
 const models=await ok(`/admin/oauth-accounts/model-usage?ids=${id}`);renderUsage(models.accounts[id]);renderUsage(models.summary);
 await ok(`/admin/oauth-accounts/${id}/refresh`,'POST',{});
 const identity=await ok(`/admin/oauth-accounts/${id}/pull-identity`,'POST',{});
 assert.equal(usageBundle.resolve('hd')(identity.subscription_info),'Max','identity must match the actual frontend plan renderer');
 await ok(`/admin/oauth-accounts/${id}/refresh-usage`,'POST',{});
 const observed=await ok(`/admin/oauth-accounts/${id}`);
 assert.equal(observed.stats.claude_utilization.five_hour.utilization,12);
 assert.equal(observed.stats.claude_utilization.seven_day.utilization,24);
 assert.ok(Date.parse(observed.stats.claude_utilization_updated_at));
 await ok(`/admin/oauth-accounts/${id}/clear-error`,'POST',{});await ok(`/admin/oauth-accounts/${id}`,'PATCH',{name:'updated',status:'disabled'});await ok(`/admin/oauth-accounts/${id}`,'PATCH',{status:'active'});
 for(const suffix of ['session-slots','disguise-status'])await ok(`/admin/oauth-accounts/${id}/${suffix}`);
 const template=await ok('/admin/cc-disguise-templates','POST',{name:'Binding regression',source:'manual',tools:[],system_blocks:[]});
 await ok(`/admin/oauth-accounts/${id}/cc-template`,'PUT',{template_id:template.id});
 const disguise=await ok(`/admin/oauth-accounts/${id}/disguise-status`);
 assert.equal(disguise.status,'learned','a bound template must display as bound');assert.equal(disguise.template_name,'Binding regression');
 const disguiseColumnSource=await readFile(new URL('../../source/parts/282-Dee.js',import.meta.url),'utf8');
 const disguiseStart=disguiseColumnSource.indexOf('            key: "disguise",');
 const disguiseEnd=disguiseColumnSource.indexOf('        }, {\n            key: "created_at",',disguiseStart);
 assert.ok(disguiseStart>=0 && disguiseEnd>disguiseStart,'current accounts table must expose the disguise column');
 const columnContext=vm.createContext({n:{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},he:(props)=>({type:'he',props})});
 const disguiseColumn=vm.runInContext('({'+disguiseColumnSource.slice(disguiseStart,disguiseEnd)+'})',columnContext);
 const boundList=(await ok('/admin/oauth-accounts')).accounts.find(v=>v.id===id);
 assert.ok(elements(disguiseColumn.render(boundList)).some(v=>v.props?.children==='已学'),'list template renderer must reflect the bound template');
 assert.equal(boundList.stats.disguise.tools_count,0,'tool count comes from the actual template');
 // 目标站把 template_id 直接交给 Postgres 的 uuid 比较：非 UUID 文本 500（原文 invalid input syntax），
 // 合法 UUID 但不存在才是 404 Template not found。两条都实测过。
assert.equal((await call(`/admin/oauth-accounts/${id}/cc-template`,'PUT',{template_id:'missing-template'})).status,500);
 assert.equal((await call(`/admin/oauth-accounts/${id}/cc-template`,'PUT',{template_id:'11111111-2222-3333-4444-555555555555'})).status,404);
 assert.equal((await ok(`/admin/oauth-accounts/${id}/disguise-status`)).template_id,template.id);
 await ok(`/admin/oauth-accounts/${id}/disguise-template`,'DELETE');
 assert.equal((await ok(`/admin/oauth-accounts/${id}/disguise-status`)).status,'not_learned');
 const unboundList=(await ok('/admin/oauth-accounts')).accounts.find(v=>v.id===id);
 assert.ok(elements(disguiseColumn.render(unboundList)).some(v=>v.props?.children==='未学'));

 await ok(`/admin/oauth-accounts/usage-windows?ids=${id}`);
 const reauth=await ok(`/admin/oauth-accounts/${id}/reauthorize`,'POST',{});upstream.challenges.set(reauth.state,new URL(reauth.url).searchParams.get('code_challenge'));assert.equal((await ok(`/admin/oauth-accounts/${id}/reauthorize/exchange`,'POST',{code:`reauth-code#${reauth.state}`})).account.id,id);assert.equal((await call(`/admin/oauth-accounts/${id}/reauthorize/exchange`,'POST',{code:'reauth-code'})).status,400);
 const bulk=await ok('/admin/oauth-accounts/bulk-refresh','POST',{account_ids:[id],force:true});assert.equal(bulk.success_count,1);assert.equal(bulk.items[0].status,'success');await ok(`/admin/oauth-accounts/bulk-refresh/${bulk.run_id}`);
 const store=new JsonStore(file);await store.init();await store.insert('logs',{id:'test-log',trace_id:'test-trace',account_id:id,user_id:'another-user',client_id:'pool-client',request_model:'claude-opus-4-6',input_tokens:100,output_tokens:50,cache_read_input_tokens:30,cache_creation_input_tokens:20,total_tokens:200,cost_usd:0.5,created_at:new Date().toISOString(),status_code:200});
 const summary=await ok('/admin/oauth-accounts/today-summary');assert.equal(summary.request_count,1);assert.equal('total_tokens' in summary,false);assert.equal(summary.total_cost,0.5);assert.equal(typeof summary.report_generated_at,'string');
 const populatedModels=await ok(`/admin/oauth-accounts/model-usage?ids=${id}`);renderUsage(populatedModels.summary);assert.equal(populatedModels.summary.today.opus,0.5);assert.equal(populatedModels.summary.five_hour.opus,0.5);assert.equal(populatedModels.summary.seven_day.opus,0.5);assert.equal(populatedModels.summary.thirty_day.opus,0.5);assert.equal(populatedModels.summary.today.fable,0);
 const nextHour=new Date(Date.now()+3600000).toISOString();
 await store.update('oauthAccounts',id,v=>({...v,group_ids:['filter-group'],cooldown_until:nextHour,claude_utilization:{five_hour:{utilization:12,resets_at:nextHour},seven_day:{utilization:24},limits:[{kind:'weekly_scoped',scope:{model:{display_name:'fable'}},percent:100,resets_at:nextHour,is_active:true}]},gateway_leases:[{expires_at:Date.now()+60000},{expires_at:Date.now()-60000}]}));
 assert.equal((await ok('/admin/oauth-accounts?group=__none__')).accounts.length,3);
 const grouped=await ok('/admin/oauth-accounts?group=filter-group&page_mode=1');assert.equal(grouped.accounts[0].id,id);assert.equal(grouped.summary.total_rows,4);assert.equal(grouped.summary.available_accounts,3);assert.equal(grouped.summary.cooldown_accounts,1);assert.equal(grouped.pagination.total_rows,1);
 assert.deepEqual((await ok('/admin/oauth-accounts?status=cooldown&recovery_window=2h')).accounts.map(v=>v.id),[id]);
 assert.deepEqual((await ok('/admin/oauth-accounts?fable_recovery_window=2h')).accounts.map(v=>v.id),[id]);
 assert.equal((await ok('/admin/oauth-accounts?recovery_window=15m')).accounts.length,0);
 for(const key of ['today_cost','req_24h','rpm','concurrent','success'])assert.equal((await ok(`/admin/oauth-accounts?sort=${key}&direction=desc`)).accounts[0].id,id);
 assert.equal((await ok('/admin/oauth-accounts?group=filter-group&page_mode=1')).accounts[0].stats.concurrent,1);
 const slotData=await ok(`/admin/oauth-accounts/${id}/session-slots`);
 let expanded=null;
 const slotContext=vm.createContext({p:{useState:()=>[expanded,n=>{expanded=n;}]},n:{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})},fo:v=>String(v??'-')});
 const slotSource=await readFile(new URL('../../source/parts/263-qZ.js',import.meta.url),'utf8');
 vm.runInContext(slotSource,slotContext);
 slotContext.props={slots:slotData.slots,max:slotData.max_sessions,history:slotData.history};
 const slotsTree=vm.runInContext('qZ(props)',slotContext);
 elements(slotsTree).find(v=>v.type==='button').props.onClick();
 slotContext.p.useState=()=>[expanded,()=>{}];
 const expandedTree=vm.runInContext('qZ(props)',slotContext);
 assert.equal(slotData.slots.length,1,'expired leases must not render');
 assert.equal(slotData.slots[0].slot_index,1,'each rendered slot needs a stable index');
 assert.ok(elements(expandedTree).some(v=>v.props?.children==='无绑定客户端'),'expanding a lease must render without missing-field errors');
 await store.update('oauthAccounts',id,v=>({...v,cooldown_until:null,claude_utilization:{seven_day_fable:{utilization:25,resets_at:nextHour}}}));
 assert.deepEqual((await ok('/admin/oauth-accounts?status=fable_available')).accounts.map(v=>v.id),[id]);
 assert.equal((await ok('/admin/oauth-accounts?fable_recovery_window=2h')).accounts.length,0);
 const logs=await ok('/me/logs?limit=100');assert.equal(logs.items.length,1);assert.equal(logs.items[0].cache_read,30);assert.equal((await ok('/me/logs?model=other')).items.length,0);const chart=await ok('/me/usage?range=24h');assert.equal(chart.buckets[0].tokens,200);assert.equal(chart.buckets[0].count,1);await ok('/admin/vendor-usage?since='+encodeURIComponent(new Date(Date.now()-86400000).toISOString()));await ok('/admin/oauth-accounts/effective-capacity');
 const p=await ok('/admin/outbound-proxies','POST',{name:'good',url:proxy.url});const bad=await ok('/admin/outbound-proxies','POST',{name:'bad',url:'http://127.0.0.1:9'});
 const preview=await ok('/admin/oauth-accounts/import-by-session-key/proxy-preview','POST',{session_key_count:2,inference_backend:'docker'});assert.equal(preview.assignments.length,2);
 assert.equal((await call('/admin/oauth-accounts/import-by-session-key/proxy-preview','POST',{session_key_count:501,inference_backend:'docker'})).status,400);
 assert.equal((await ok(`/admin/outbound-proxies/${p.id}/test`,'POST',{})).ok,true);assert.ok(proxy.requests()>0);assert.equal((await ok(`/admin/outbound-proxies/${bad.id}/test`,'POST',{})).ok,false);
 const finishProxyRun=async started=>{
  assert.ok(started.run?.id);
  for(let attempt=0;attempt<150;attempt++){
   const result=await ok(`/admin/outbound-proxies/test-runs/${started.run.id}?limit=500`);
   if(!['queued','running','cancelling'].includes(result.run.status))return result;
   await new Promise(resolve=>setTimeout(resolve,30));
  }
  throw Error('Proxy test run did not finish');
 };
 const all=await finishProxyRun(await ok('/admin/outbound-proxies/test-all','POST',{}));assert.equal(all.run.ok,1);assert.equal(all.run.failed,1);
 const disabled=await finishProxyRun(await ok('/admin/outbound-proxies/test-all-disable-failed','POST',{}));assert.equal(disabled.run.disabled,1);assert.equal(disabled.items.find(v=>v.proxy_id===bad.id).state,'disabled');assert.equal((await ok(`/admin/outbound-proxies/${bad.id}`)).status,'disabled');
 await ok('/admin/settings/outbound_proxy_max_accounts_per_proxy','PUT',{value:'1'});await ok(`/admin/oauth-accounts/${id}`,'PATCH',{outbound_proxy_mode:'manual',outbound_proxy_id:p.id});
 const before=proxy.requests();await ok(`/admin/oauth-accounts/${id}/refresh-usage`,'POST',{});assert.ok(proxy.requests()>before);
 const automatic=await ok('/admin/outbound-proxies','POST',{name:'automatic',url:secondProxy.url});
 await ok(`/admin/oauth-accounts/${id}`,'PATCH',{outbound_proxy_mode:'auto',outbound_proxy_id:automatic.id});
 const autoBefore=secondProxy.requests(),firstBefore=proxy.requests();await ok(`/admin/oauth-accounts/${id}/refresh-usage`,'POST',{});assert.ok(secondProxy.requests()>autoBefore);assert.equal(proxy.requests(),firstBefore);
 await ok(`/admin/oauth-accounts/${id}`,'PATCH',{outbound_proxy_mode:'manual',outbound_proxy_id:p.id});
 await ok(`/admin/outbound-proxies/${automatic.id}`,'PATCH',{status:'disabled'});
 assert.equal((await call('/admin/oauth-accounts/import-token','POST',{oauth_token:'invalid-binding-token',outbound_proxy_mode:'manual',outbound_proxy_id:'missing'})).body.error,'proxy_unavailable');
 assert.equal((await call('/admin/oauth-accounts/import-token','POST',{oauth_token:'full-binding-token',outbound_proxy_mode:'manual',outbound_proxy_id:p.id})).status,409);
 const other=listed.accounts.find(v=>v.id!==id);assert.equal((await call(`/admin/oauth-accounts/${other.id}`,'PATCH',{outbound_proxy_mode:'manual',outbound_proxy_id:p.id})).status,409);assert.equal((await ok(`/admin/oauth-accounts/${other.id}`)).account.outbound_proxy_id,null);
 assert.equal((await ok('/admin/outbound-proxies?available_for_binding=1')).proxies.length,0);assert.equal((await ok(`/admin/outbound-proxies?available_for_binding=1&include_proxy_id=${p.id}`)).proxies.length,1);
 assert.equal((await call(`/admin/outbound-proxies/${p.id}`,'DELETE')).status,409);assert.equal((await call('/admin/outbound-proxies/delete-batch','POST',{ids:[p.id],account_action:'reassign'})).status,409);assert.equal((await ok(`/admin/outbound-proxies/${p.id}`)).status,'active');
 const duplicate=await call('/admin/oauth-accounts/import-token','POST',{refresh_token:'sk-ant-ort01-test-refresh-token'});assert.equal(duplicate.status,409);assert.equal(duplicate.body.overwrite_allowed,true);assert.equal(duplicate.body.existing.id,listed.accounts.find(v=>v.name==='test-import').id);assert.equal('detail' in duplicate.body,false);
 const duplicateForm=await consoleForm(api,{props:{canSwitchBackend:true}});duplicateForm.select('oauth_docker');await duplicateForm.click('下一步 →');duplicateForm.select('import');duplicateForm.fill('账号名','overwritten');duplicateForm.fill('refresh_token','sk-ant-ort01-test-refresh-token');await duplicateForm.click('下一步 →');await duplicateForm.click('下一步 →');await duplicateForm.click('创建');assert.ok(duplicateForm.dialogs.some(v=>v.okLabel==='确认替换'),'the original frontend must ask for duplicate replacement');assert.ok(elements(duplicateForm.render()).some(n=>n.props?.children==='完成'),'UI must confirm and retry duplicate');assert.equal((await ok('/admin/oauth-accounts')).accounts.length,4);
 const count=(await ok('/admin/oauth-accounts')).accounts.length;const failed=await call('/admin/oauth-accounts/import-access-token/batch','POST',{items:[{name:'bad',access_token:'sk-ant-oat01-badabcdefghijklmnopqrst'}],expires_at:Date.now()+86400000});assert.equal(failed.body.ok,0);assert.equal((await ok('/admin/oauth-accounts')).accounts.length,count);
 // 目标站（供应商，带真实分组）对上游 invalid_grant 统一返回
 // 500 {"error":"OAuth refresh failed (<upstream status>): <JSON>"}，
 // 不是 502（502 只用于令牌交换失败）。
 assert.equal((await call('/admin/oauth-accounts/import-rt','POST',{name:'bad refresh',refresh_token:'bad-refresh-token',group_ids:['6836ac45-7d2a-49c2-b748-00bf70a7f204']})).status,500);
 const proxyIdsBeforeImport=new Set((await ok('/admin/outbound-proxies')).proxies.map(v=>v.id));
 const importProxies=await ok('/admin/outbound-proxies/import','POST',{text:proxy.url+'\ninvalid'});assert.equal(importProxies.imported,1);assert.equal(importProxies.failed,1);assert.equal(importProxies.tested,true);assert.equal('proxies' in importProxies,false);
 const addedProxies=(await ok('/admin/outbound-proxies')).proxies.filter(v=>!proxyIdsBeforeImport.has(v.id));assert.equal(addedProxies.length,1);
 const raceProxy=addedProxies[0];const raced=await Promise.all([1,2,3].map(n=>call('/admin/oauth-accounts/import-token','POST',{oauth_token:`concurrent-capacity-${n}`,outbound_proxy_mode:'manual',outbound_proxy_id:raceProxy.id})));assert.deepEqual(raced.map(v=>v.status).sort(),[201,409,409]);assert.equal((await ok(`/admin/outbound-proxies/${raceProxy.id}`)).bound_account_count,1);
 const authenticated=await ok('/admin/outbound-proxies','POST',{name:'auth',url:proxy.url.replace('://','://fixture:password@')});assert.equal(authenticated.url.includes('password'),false);await ok(`/admin/outbound-proxies/${authenticated.id}`,'PATCH',{name:'edited',url:authenticated.url});await ok(`/admin/outbound-proxies/${authenticated.id}/test`,'POST',{});assert.equal(proxy.authorizations.at(-1),'Basic '+Buffer.from('fixture:password').toString('base64'));
 await ok(`/admin/outbound-proxies/${bad.id}`,'PATCH',{status:'active'});await ok('/admin/outbound-proxies/delete-batch','POST',{ids:[bad.id],account_action:'archive'});
 const del=await ok('/admin/oauth-accounts/import-token','POST',{oauth_token:'delete-token-1234'});await ok(`/admin/oauth-accounts/${del.id}`,'DELETE');assert.equal((await call(`/admin/oauth-accounts/${del.id}`)).status,404);
 const persisted=await readFile(file,'utf8');assert.equal(persisted.includes('sk-ant-oat01-test-oauth-token'),false);assert.ok(upstream.calls.some(v=>v.data.grant_type==='refresh_token'));assert.equal(accounts.length,3);
 console.log(`PASS: ${checks} HTTP assertions; Docker OAuth UI modes, OAuth PKCE/replay, account actions/filters/sorts, proxy transport/binding/capacity/rollback, usage filters, duplicate retry, failure persistence, credential encryption`);
 console.log(`PASS: ${called.size} distinct route/method requests`);
}finally{child.kill('SIGTERM');if(child.exitCode===null)await once(child,'exit');await proxy.close();await secondProxy.close();await upstream.close();await rm(root,{recursive:true,force:true});if(stderr)process.stderr.write(stderr);}
