import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = 'onboarding-typescript-differential-test';
const { sealSecret } = await import('../compat/backend/integrations.mjs');
const root = new URL('../compat/backend/onboarding-worker.mjs', import.meta.url);
const frozen = JSON.parse(await readFile(new URL('./fixtures/onboarding-worker-before-typescript.json', import.meta.url), 'utf8'));
const source = frozen.replace(/from (["'])(\.[^"']+)\1/g, (_m, _q, specifier) => `from ${JSON.stringify(new URL(specifier, root).href)}`);
const original = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const migrated = await import('../dist/domain/onboarding-worker.js');
const NOW = Date.parse('2026-10-29T12:00:00Z');
const iso = offset => new Date(NOW + offset).toISOString();
class Store {
  constructor(extra = {}, failures = 0) {
    this.data = structuredClone({ onboardingQueue: [], onboardingTasks: [], onboardingRuns: [], onboardingEvents: [], oauthAccounts: [], users: [], outboundProxies: [], ...extra });
    this.failures = failures; this.events = []; this.tail = Promise.resolve();
  }
  async collection(name) { await this.tail; return structuredClone(this.data[name] || []); }
  async get(name, id) { await this.tail; return structuredClone((this.data[name] || []).find(row => row.id === id) || null); }
  enqueue(fn) { const p = this.tail.then(fn); this.tail = p.catch(() => {}); return p; }
  async insert(name, row) { return this.enqueue(() => { (this.data[name] ||= []).push(structuredClone(row)); this.events.push(['insert',name,row]); return structuredClone(row); }); }
  async update(name, id, updater) { return this.enqueue(() => { if (name === 'onboardingQueue' && this.failures-- > 0) throw Error('temporary store error'); const rows = this.data[name] || [], i = rows.findIndex(row => row.id === id); if (i < 0) return null; rows[i] = typeof updater === 'function' ? updater(structuredClone(rows[i])) : {...rows[i], ...updater}; this.events.push(['update', name, id, rows[i]]); return structuredClone(rows[i]); }); }
  async transact(fn) { return this.enqueue(async () => { const state = structuredClone(this.data); const result = await fn(state); this.data = state; return result; }); }
}
function stable(value) { const ids = new Map(); return JSON.parse(JSON.stringify(value, (_key, item) => { if (typeof item === 'string' && /^[a-f0-9]{8}-[a-f0-9-]{27}$/.test(item)) { if (!ids.has(item)) ids.set(item, `<uuid-${ids.size}>`); return ids.get(item); } return item; })); }
const encryptedKey = sealSecret('sk-local-test');
const queue = (id='q', patch={}) => ({id, status:'pending', task_id:'t', session_key_enc:encryptedKey, config:{}, created_at:iso(-1000), updated_at:iso(-1000), ...patch});
const task = patch => ({id:'t', enabled:true, batch_size:1, check_interval_seconds:10, proxy_mode:'direct', ...patch});
async function compare(run) { const results = []; for (const mod of [original,migrated]) results.push(stable(await run(mod))); assert.deepEqual(results[1],results[0]); return results[1]; }
async function outcome(fn) { try { return await fn(); } catch(e) { return {error:{name:e.name,message:e.message,code:e.code}}; } }

test('onboarding item preserves recovery, ownership, result mapping and finalization failures', async t => {
  t.mock.timers.enable({apis:['Date'],now:NOW});
  const results = [null, {}, {ok:true,account_id:'a'}, {status:'success'}, {duplicate:true}, {code:'account_already_exists'}, {code:'invalid_session_key'}, {code:'proxy_capacity_exceeded'}, {results:[]}, {results:[{ok:true,account:{id:'a'}}]}];
  for (const result of results) for (const failures of [0,1,2]) await compare(async mod => {
    const item=queue(), store=new Store({onboardingQueue:[item],onboardingTasks:[task()]},failures), logs=[];
    const output=await mod.processOnboardingItem({store,item,processItem:()=>result,log:x=>logs.push(x)});
    return {output,data:store.data,events:store.events,logs};
  });
  for (const scenario of ['missing-key','missing-owner','vendor-owner','admin-owner','recovery','throws','log-throws']) await compare(async mod => {
    const item=queue('q',{...(scenario==='missing-key'?{session_key_enc:'bad'}:{}),...(scenario.endsWith('owner')?{created_by_user_id:'owner'}:{})});
    const store=new Store({onboardingQueue:[item],onboardingTasks:[task()],users:scenario==='admin-owner'?[{id:'owner',role:'admin'}]:scenario==='vendor-owner'?[{id:'owner',role:'vendor',vendor_role:'standard'}]:[],oauthAccounts:scenario==='recovery'?[{id:'recovered',onboarding_queue_id:'q'}]:[]});
    let calls=0;
    const output=await mod.processOnboardingItem({store,item,processItem:()=>{calls++;if(scenario==='throws')throw Object.assign(Error('import-error'),{code:'test'});return {ok:true};},log:()=>{if(scenario==='log-throws')throw Error('log-error');}});
    return {output,data:store.data,calls};
  });
  for (const options of [{},{store:new Store()},{store:new Store(),item:{}}]) await compare(mod => outcome(()=>mod.processOnboardingItem(options)));
});

test('onboarding queue preserves triggers, lease expiry, manual snapshots, order and concurrency', async t => {
  t.mock.timers.enable({apis:['Date'],now:NOW});
  for (const patch of [{},{enabled:false},{batch_size:3},{batch_size:2,min_available_accounts:1,available_accounts_operator:'lt'},{min_rpm:2,rpm_operator:'gt'},{request_concurrency:2,request_concurrency_operator:'lt'},{last_run_at:iso(-9999)},{last_run_at:'bad'},{min_rpm:1,min_available_accounts:3,condition_mode:'any'}]) {
    const seed={onboardingQueue:[queue('later',{created_at:iso(-500)}),queue('earlier',{created_at:iso(-2000)})],onboardingTasks:[task(patch)],oauthAccounts:[{id:'a',status:'active',gateway_leases:[{id:'expired',expires_at:NOW-1},{id:'live',expires_at:NOW+1}]}],logs:[{trace_id:'trace',created_at:iso(0)}],usage:[{trace_id:'trace',created_at:iso(0)},{trace_id:'second',created_at:iso(0)}]};
    for (const concurrency of [1,2,0,'bad',100]) await compare(async mod=>{
      const store=new Store(seed), calls=[];
      const output=await mod.processOnboardingQueue({store,concurrency,processItem:({item,input,user})=>{calls.push({id:item.id,input,user});return {ok:true,account_id:`a-${item.id}`};}});
      return {output,calls,data:store.data};
    });
  }
  for (const rowPatch of [{status:'running',updated_at:'bad'},{status:'running',updated_at:iso(-1000)},{status:'running',updated_at:iso(0)},{task_id:null},{task_id:null,config:{proxy_mode:'direct',cc_template_id:null,group_ids:['snapshot']}},{config:{proxy_mode:'direct',cc_template_id:null,account_options:{x:1}}}]) await compare(async mod=>{
    const store=new Store({onboardingQueue:[queue('q',rowPatch)],onboardingTasks:[task({proxy_mode:'manual',manual_proxy_id:'original',cc_template_id:'old'})]});
    const calls=[];const output=await mod.processOnboardingQueue({store,claimTimeoutMs:500,processItem:({input})=>{calls.push(input);return {ok:true};}});
    return {output,calls,data:store.data};
  });
});

test('worker scheduler preserves disabled coercions, stop/drain, counters and failure logging', async t => {
  t.mock.timers.enable({apis:['Date'],now:NOW});
  for (const enabled of ['false','0',' OFF ','disabled','true','yes',undefined]) await compare(async mod=>{
    const store=new Store({onboardingQueue:[queue()],onboardingTasks:[task()]}), logs=[];
    const before=mod.onboardingWorkerStatus();
    const worker=mod.startOnboardingWorker({store,env:{ONBOARDING_WORKER_ENABLED:enabled},firstDelayMs:86400000,processItem:()=>({ok:true}),log:x=>logs.push(x)});
    const result=await worker.tick();await worker.stop();const after=worker.status();
    return {result,logs,after:{...after,processed:after.processed-before.processed,succeeded:after.succeeded-before.succeeded,failed:after.failed-before.failed},stopped:await worker.tick(),data:store.data};
  });
  await compare(async mod=>{
    const logs=[];const worker=mod.startOnboardingWorker({store:{collection(){throw Error('private details')}},env:{},firstDelayMs:86400000,log:x=>logs.push(x)});
    const result=await worker.tick();await worker.stop();return {result,logs};
  });
  await compare(async mod=>{
    const store=new Store({onboardingQueue:[queue('one'),queue('two')],onboardingTasks:[task({batch_size:2})]});
    let release,started;const blocked=new Promise(r=>release=r),entered=new Promise(r=>started=r);let calls=0;
    const worker=mod.startOnboardingWorker({store,env:{},firstDelayMs:86400000,processItem:async()=>{calls++;started();await blocked;return {ok:true};}});
    const first=worker.tick();await entered;const second=worker.tick();const stopping=worker.stop();release();const result=await first;assert.deepEqual(await second,result);await stopping;
    return {result,calls,data:store.data,stopped:await worker.tick()};
  });
});
