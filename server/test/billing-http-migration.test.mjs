import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BackendError } from '../dist/services/backend-error.js';
import * as migrated from '../dist/routes/billing-http.js';
const source = JSON.parse(await readFile(new URL('./fixtures/billing-http-before-typescript.json',import.meta.url),'utf8')).replace('./service.mjs',new URL('../compat/backend/service.mjs',import.meta.url).href);
const original = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const paths=['/plans','/me/billing','/subscription','/subscription/pending','/subscription/preview','/subscription/subscribe','/subscription/activate','/subscription/order/order%20id','/admin/plans','/admin/plans/subscriptions','/admin/plans/subscriptions/grant','/admin/plans/subscriptions/id%2F2','/admin/plans/p%20id','/admin/users/user%20id/subscriptions','/admin/users/u/subscriptions/preview','/admin/users/u/balance/adjust','/other','/subscription/other','/admin/plans/x/y','/admin/plans/%ZZ'];
const actors=[null,{id:'a',role:'admin'},{id:'v',role:'vendor',vendor_role:'admin'},{id:'v',role:'vendor',vendor_role:'agent'},{id:'v',role:'vendor',vendor_role:'standard'},{id:'r',role:'account_viewer'},{id:'u',role:'user'}];
async function invoke(mod,pathname,method,user,{failure=null,listWrapper=false,parseFailure=false}={}) {
  const calls=[],req={method},res={};
  const backend=new Proxy({}, {get(_target,key) { return async (...args)=>{ calls.push([key,...args]); if(failure) throw failure; return key==='listSubscriptions' ? listWrapper ? {subscriptions:[{id:'s'}]} : [{id:'s'}] : {method:key}; }; }});
  let returned,thrown;
  try {returned=await mod.handleBillingApi({req,res,url:new URL(pathname,'http://local.test'),user,backend,json:(_r,status,body)=>{calls.push(['json',status,body]);return 'sent';},error:(_r,status,code,message)=>{calls.push(['error',status,code,message]);return 'error';},readJson:async()=>{calls.push(['read']);if(parseFailure)throw Error('parse failed');return {user_id:'target',amount:'0.5'};}});}catch(e){thrown={name:e.name,message:e.message,status:e.status,code:e.code};}
  return {returned,thrown,calls};
}
test('billing HTTP migration preserves complete path/method/six-role dispatch and responses', async()=>{
 for(const path of paths)for(const prefix of ['', '/api'])for(const method of ['GET','HEAD','POST','PATCH','DELETE','PUT'])for(const user of actors) {
   const options={listWrapper:method==='GET'};
   assert.deepEqual(await invoke(migrated,prefix+path,method,user,options),await invoke(original,prefix+path,method,user,options),`${method} ${prefix+path} ${user?.role}`);
 }
});
test('billing HTTP preserves domain error identity, parse failure and unexpected exceptions',async()=>{
 for(const path of paths)for(const method of ['GET','POST','PATCH'])for(const options of [{failure:new BackendError(409,'conflict','original message')},{failure:Error('unexpected')},{parseFailure:true},{listWrapper:true}]) {
   assert.deepEqual(await invoke(migrated,path,method,actors[1],options),await invoke(original,path,method,actors[1],options));
 }
});
