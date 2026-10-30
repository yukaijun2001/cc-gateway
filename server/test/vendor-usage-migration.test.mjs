import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as migrated from '../dist/domain/vendor-usage-queries.js';
const source=JSON.parse(await readFile(new URL('./fixtures/vendor-usage-queries-before-typescript.json',import.meta.url),'utf8')).replace(/from\s*(['"])(\.[^'"]+)\1/g,(_m,_q,s)=>`from ${JSON.stringify(new URL(s,new URL('../compat/backend/vendor-usage-queries.mjs',import.meta.url)).href)}`);
const original=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const NOW=Date.parse('2026-10-30T12:00:00Z');
const actors=[{id:'admin',role:'admin'},{id:'agent',role:'vendor',vendor_role:'agent'},{id:'va',role:'vendor',vendor_role:'admin'},{id:'v',role:'vendor',vendor_role:'standard'},{id:'viewer',role:'account_viewer'},{id:'user',role:'user'}];
function store(seed={}){const db={vendorUsageQueries:[],vendors:[{id:'va',agent_id:'agent'},{id:'v',parent_vendor_id:'va'},{id:'deleted',parent_vendor_id:'va',deleted_at:'yes'}],oauthAccounts:[...actors.map(a=>({id:`acc-${a.id}`,owner_user_id:a.id,name:a.id})),{id:'acc-deleted',owner_user_id:'deleted'}],logs:[],usage:[],clients:[],groups:[],...structuredClone(seed)};return {db,async collection(n){return structuredClone(db[n]||[]);},async get(n,id){return structuredClone(db[n].find(r=>r.id===id)||null);},async remove(n,id){db[n]=db[n].filter(r=>r.id!==id);},async update(n,id,fn){const i=db[n].findIndex(r=>r.id===id);if(i<0)throw Error('missing');db[n][i]=fn(db[n][i]);return structuredClone(db[n][i]);},async transact(fn){return fn(db);}};}
async function invoke(mod,s,u,method='POST',tail=[],body={range:'all'},query=''){let response;let thrown;try{await mod.handleVendorUsageQueries({req:{method},res:{},store:s,u,url:new URL('http://local.test/'+query),readJson:async()=>body,json:(_r,status,data)=>{response={status,data};return response;},error:(_r,status,code,message)=>{response={status,code,message};return response;}},tail);}catch(e){thrown={name:e.name,message:e.message};}return {response,thrown};}
async function drain(s){for(let n=0;n<300;n++){if(!s.db.vendorUsageQueries.some(r=>['queued','running'].includes(r.status)))return;await new Promise(r=>setTimeout(r,5));}throw Error('query did not finish');}
function normal(value){const ids=new Map();return JSON.parse(JSON.stringify(value,(_k,x)=>{if(typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9-]{27}$/.test(x)){if(!ids.has(x))ids.set(x,`<id-${ids.size}>`);return ids.get(x);}return x;}));}
async function compare(fn){const a=normal(await fn(original));const b=normal(await fn(migrated));assert.deepEqual(b,a);return b;}
function logs(){return [...actors.map((a,i)=>({id:`log-${i}`,account_id:`acc-${a.id}`,user_id:'caller',created_at:'2026-10-30T00:00:00Z',request_model:i%2?'claude-opus':'claude-fable',cost:i%2?'0.2':'0.1',total_tokens:(2n**53n+1n).toString(),request_count:2})),{id:'ghost',account_id:'missing',created_at:'2026-10-30T00:00:00Z',cost:'1e-7',total_tokens:'1'},{id:'unassigned',user_id:'v',created_at:'2026-10-29T16:30:00Z',cost:'-.01',input_tokens:1,output_tokens:2,cache_read_input_tokens:3,cache_creation_input_tokens:4},{id:'bad-date',created_at:'bad',cost:99}];}

test('vendor usage six-role owner scopes, dedupe, decimal totals and Beijing buckets match frozen implementation',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 for(const actor of actors)for(const granularity of ['day','hour','minute'])await compare(async mod=>{const s=store({logs:logs(),usage:logs()});const created=await invoke(mod,s,actor,'POST',[],{range:'all',granularity});await drain(s);const id=s.db.vendorUsageQueries[0].id;const polled=await invoke(mod,s,actor,'GET',[id]);assert.equal(polled.response.data.task.status,'succeeded');if(actor.role==='admin'){assert.equal(polled.response.data.result.totals.tokens,'54043195528445969');assert.equal(polled.response.data.result.totals.cost,'0.8900001');}return {created,polled,db:s.db};});
});
test('vendor usage validation, defaults, method errors and owner filters retain response envelopes',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 const inputs=[{}, {granularity:'year'}, {since:'bad',until:'2026-01-01'}, {since:'2026-11-01',until:'2026-10-01'}, {range:'all',owner_user_id:'v'}, {range:'all',owner_user_id:'deleted'}, {range:'all',owner_user_id:'outside'}, {range:'all',granularity:'toString'}, {since:null,until:null}];
 for(const actor of actors)for(const input of inputs)await compare(async mod=>{const s=store({logs:logs()});const result=await invoke(mod,s,actor,'POST',[],input);await drain(s);return {result,db:s.db};});
 for(const actor of actors)for(const method of ['GET','HEAD','DELETE','PATCH'])for(const tail of [[],['missing'],['%XX'],['a','b']])await compare(mod=>invoke(mod,store(),actor,method,tail));
});
test('vendor usage cancellation, concurrent owner guard, TTL and queued/running recovery remain equivalent',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 await compare(async mod=>{const s=store();const first=await invoke(mod,s,actors[1]);const duplicate=await invoke(mod,s,actors[1]);assert.equal(duplicate.response.status,409);const cancel=await invoke(mod,s,actors[1],'DELETE',[s.db.vendorUsageQueries[0].id]);assert.equal(cancel.response.data.cancelled,true);await new Promise(r=>setTimeout(r,35));return {first,duplicate,cancel,db:s.db};});
 await compare(async mod=>{const input={range:'all',granularity:'day'};const s=store({logs:logs(),vendorUsageQueries:[{id:'old',status:'queued',created_at:'2026-10-28T12:00:00Z',input,owner_user_id:'admin',actor_role:'admin'},{id:'running',status:'running',created_at:new Date(NOW).toISOString(),input,owner_user_id:'admin',actor_role:'admin'},{id:'queued',status:'queued',created_at:new Date(NOW).toISOString(),input,owner_user_id:'v',actor_role:'vendor'}]});const response=await invoke(mod,s,actors[0],'GET',['running']);await drain(s);assert.equal(s.db.vendorUsageQueries.length,2);assert.ok(s.db.vendorUsageQueries.every(r=>r.status==='succeeded'));return {response,db:s.db};});
});
test('vendor usage pagination, result privacy and foreign-owner access match frozen code',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 const many=Array.from({length:105},(_,i)=>({id:`a${i}`,account_id:`a${i}`,created_at:new Date(NOW-i*86400000).toISOString(),cost:'0.01',total_tokens:'10'}));
 await compare(async mod=>{const s=store({logs:many});await invoke(mod,s,actors[0]);await drain(s);const id=s.db.vendorUsageQueries[0].id;const output=[];for(const query of ['', '?page=2&account_page=2','?page=0','?page=-1','?page=1.5','?account_page=bad','?page=9007199254740992'])output.push(await invoke(mod,s,actors[0],'GET',[id],{},query));assert.equal(output[0].response.data.result.days.length,100);assert.equal(output[1].response.data.result.days.length,5);assert.equal(output[1].response.data.result.accounts.length,5);assert.equal('owner_user_id' in output[0].response.data.task,false);output.push(await invoke(mod,s,actors[1],'GET',[id]));return output;});
});
test('vendor usage worker failure preserves failed task state and original message',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 await compare(async mod=>{const s=store();const originalCollection=s.collection;s.collection=async n=>{if(n==='logs')throw Error('read failed');return originalCollection(n);};const created=await invoke(mod,s,actors[0]);await drain(s);assert.equal(s.db.vendorUsageQueries[0].status,'failed');assert.equal(s.db.vendorUsageQueries[0].error,'read failed');return {created,db:s.db};});
});
