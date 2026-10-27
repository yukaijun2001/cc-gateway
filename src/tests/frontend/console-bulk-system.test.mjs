import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root=await mkdtemp(path.join(tmpdir(),'console-system-'));
const port=38000+Math.floor(Math.random()*900),base=`http://127.0.0.1:${port}`;
const child=spawn(process.execPath,['server.mjs','--port',String(port)],{cwd:path.resolve(import.meta.dirname,'../..'),env:{...process.env,HOST:'127.0.0.1',NODE_ENV:'test',DATA_FILE:path.join(root,'state.json'),OFFLINE_ADMIN_IDENTIFIER:'fixture',OFFLINE_ADMIN_PASSWORD:'fixture-password',OFFLINE_ADMIN_ROLE:'admin'},stdio:['ignore','ignore','pipe']});
let token,stderr='';child.stderr.on('data',v=>stderr+=v);
async function call(route,method='GET',body){const r=await fetch(`${base}/api${route}`,{method,headers:{'content-type':'application/json',...token?{authorization:`Bearer ${token}`}:{ }},...body===undefined?{}:{body:JSON.stringify(body)}});return {status:r.status,data:await r.json()};}
async function ok(route,method,body){const r=await call(route,method,body);assert.ok(r.status>=200&&r.status<300,`${route}: ${r.status}`);return r.data;}
try {
 for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error(stderr);try{if((await fetch(`${base}/healthz`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,30));}
 token=(await ok('/auth/admin-login','POST',{identifier:'fixture',password:'fixture-password'})).accessToken;
 const original=JSON.stringify({name:'original',find:'original',replace:'retained'}),added=JSON.stringify({name:'new',find:'new',replace:'saved'});
 const ids=[];
 for(let i=0;i<2;i++)ids.push((await ok('/admin/oauth-accounts/import-token','POST',{oauth_token:`fixture-system-token-${i}`,options:{clean:{systemRewriteEnabled:false,systemRewriteRules:original,keep:'clean'},other:{keep:'options'}}})).id);
 const bulk=body=>call('/admin/oauth-accounts/bulk-system-rewrite','POST',{account_ids:ids,...body});
 assert.equal((await bulk({mode:'append',enabled:true,rules:added})).status,200);
 const first=(await ok(`/admin/oauth-accounts/${ids[0]}`)).account;
 assert.equal(first.options.clean.systemRewriteEnabled,true,'batch save must update the field read by the detail editor');
 assert.equal(first.options.clean.systemRewriteRules.split('\n').length,2,'append must retain original rules');
 assert.equal(first.options.clean.keep,'clean');assert.deepEqual(first.options.other,{keep:'options'});
 assert.equal((await bulk({mode:'append',enabled:true,rules:JSON.stringify({find:'new',replace:'saved',name:'renamed'})})).status,200);
 assert.equal((await ok(`/admin/oauth-accounts/${ids[0]}`)).account.options.clean.systemRewriteRules.split('\n').length,2,'deduplication ignores the rule label');
 assert.equal((await bulk({mode:'replace',enabled:false,rules:added})).status,200);
 for(const id of ids){const a=(await ok(`/admin/oauth-accounts/${id}`)).account;assert.equal(a.options.clean.systemRewriteEnabled,false);assert.equal(a.options.clean.systemRewriteRules,added);}
 const before=await Promise.all(ids.map(id=>ok(`/admin/oauth-accounts/${id}`)));
 for(const body of [{mode:'invalid',enabled:true,rules:added},{mode:'replace',enabled:'yes',rules:added},{mode:'replace',enabled:true,rules:'invalid JSON'},{mode:'replace',enabled:true,rules:JSON.stringify({find:'(',replace:'x',regex:true})}])assert.equal((await bulk(body)).status,400,'invalid input must be rejected');
 assert.deepEqual(await Promise.all(ids.map(id=>ok(`/admin/oauth-accounts/${id}`))),before,'rejection must leave every selected account unchanged');
 // The second account would exceed the 32-rule limit when appending. The first
 // account must not be changed before the second account's validation fails.
 const full=Array.from({length:32},(_,i)=>JSON.stringify({find:`rule-${i}`,replace:''})).join('\n');
 await ok(`/admin/oauth-accounts/${ids[1]}`,'PATCH',{options:{clean:{systemRewriteRules:full}}});
 const unchanged=await ok(`/admin/oauth-accounts/${ids[0]}`);
 assert.equal((await bulk({mode:'append',enabled:true,rules:added})).status,400);
 assert.deepEqual(await ok(`/admin/oauth-accounts/${ids[0]}`),unchanged,'validation is atomic across accounts');
 console.log('PASS: bulk System editor fields persist; append/dedupe/replace; options retained; invalid input and multi-account rollback');
}finally{child.kill('SIGTERM');if(child.exitCode===null)await once(child,'exit');await rm(root,{recursive:true,force:true});if(stderr)process.stderr.write(stderr);}
