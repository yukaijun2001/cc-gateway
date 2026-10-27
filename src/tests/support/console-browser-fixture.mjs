/** Disposable browser fixture; upstream OAuth/proxy traffic stays local. */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {claudeUpstream,forwardingProxy} from './claude-upstream.mjs';
import {JsonStore} from '../../backend/store.mjs';
const upstream=await claudeUpstream(),proxy=await forwardingProxy();
const root=await mkdtemp(path.join(tmpdir(),'console-browser-')),file=path.join(root,'state.json');
const port=39000+Math.floor(Math.random()*900),base=`http://127.0.0.1:${port}`;
const child=spawn(process.execPath,['server.mjs','--port',String(port)],{cwd:new URL('../../',import.meta.url),env:{...process.env,...upstream.env,HOST:'127.0.0.1',NODE_ENV:'test',DATA_FILE:file,OFFLINE_ADMIN_IDENTIFIER:'wt000',OFFLINE_ADMIN_PASSWORD:'00000000',OFFLINE_ADMIN_ROLE:'admin'},stdio:['ignore','ignore','inherit']});
let token;
async function api(route,method='GET',body){const response=await fetch(`${base}/api${route}`,{method,headers:{'content-type':'application/json',...token?{authorization:`Bearer ${token}`}:{ }},...body===undefined?{}:{body:JSON.stringify(body)}});const data=await response.json();if(!response.ok)throw Error(`${route}: ${response.status}`);return data;}
for(let i=0;i<100;i++){try{if((await fetch(`${base}/healthz`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,30));}
token=(await api('/auth/admin-login','POST',{identifier:'wt000',password:'00000000'})).accessToken;
const good=await api('/admin/outbound-proxies','POST',{name:'Browser good proxy',url:proxy.url});
await api(`/admin/outbound-proxies/${good.id}/test`,'POST',{});
await api('/admin/outbound-proxies','POST',{name:'Browser bad proxy',url:'http://127.0.0.1:9'});
const store=new JsonStore(file);await store.init();
await api('/admin/cc-disguise-templates','POST',{name:'Browser template',source:'manual',tools:[],system_blocks:[]});
for(let i=1;i<=3;i++){
 const data=await api('/admin/oauth-accounts/import-rt','POST',{name:`Browser account ${i}`,refresh_token:`browser-refresh-${i}`,inference_backend:'docker'});
 await store.insert('logs',{id:`browser-log-${i}`,trace_id:`browser-trace-${i}`,account_id:data.account.id,user_id:'browser-user',client_id:'browser-client',request_model:i===2?'claude-fable-5':'claude-opus-4-6',input_tokens:100,output_tokens:50,cache_read_input_tokens:30,cache_creation_input_tokens:20,total_tokens:200,cost_usd:0.5,created_at:new Date().toISOString(),status_code:200,path:'/v1/messages',method:'POST',streaming:i===1,duration_ms:100});
}
console.log(`FIXTURE_READY ${base} proxy=${proxy.url}`);
let closing=false;
async function close(){if(closing)return;closing=true;child.kill('SIGTERM');if(child.exitCode===null)await once(child,'exit');await upstream.close();await proxy.close();await rm(root,{recursive:true,force:true});process.exit(0);}
process.on('SIGTERM',close);process.on('SIGINT',close);
child.on('exit',()=>{if(!closing)close();});
