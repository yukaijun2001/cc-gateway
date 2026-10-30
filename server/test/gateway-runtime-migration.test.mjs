import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {readFile, mkdtemp, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createGatewayRuntime} from '../dist/runtime/gateway-runtime.js';
import {defaultUser} from '../dist/domain/schema.js';
import {setGatewayWorkers} from '../dist/domain/runtime-config.js';

const originalUrl = new URL('../compat/backend/gateway-runtime.mjs', import.meta.url);
const source = JSON.parse(await readFile(new URL('./fixtures/gateway-runtime-before-typescript.json', import.meta.url), 'utf8'));
const baseline = source.replace(/^#![^\n]*\n/, '').replaceAll('import.meta.url', JSON.stringify(originalUrl.href))
  .replace(/from\s*(['"])(\.[^'"]+)\1/g, (_m,_q,relative)=>`from ${JSON.stringify(new URL(relative,originalUrl).href)}`);
const original = (await import(`data:text/javascript;base64,${Buffer.from(baseline).toString('base64')}`)).createGatewayRuntime;
const NOW = Date.parse('2026-10-30T12:00:00Z');
const actors = [
  {id:'admin',role:'admin'}, {id:'va',role:'vendor',vendor_role:'admin'},
  {id:'agent',role:'vendor',vendor_role:'agent'}, {id:'vendor',role:'vendor',vendor_role:'standard',parent_vendor_id:'va',agent_id:'agent'},
  {id:'viewer',role:'account_viewer'}, {id:'user',role:'user'},
];
function normalize(value) {
  if (typeof value === 'string') return value.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,'<uuid>');
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,normalize(v)]));
  return value;
}
async function boot(t, factory, {key = true, seedActors = true} = {}) {
  const directory = await mkdtemp(path.join(tmpdir(),'gateway-runtime-diff-'));
  const env = {...process.env};
  for (const name of ['DATABASE_URL','DATABASE_URL_FILE','REDIS_URL','REDIS_URL_FILE','OFFLINE_ADMIN_IDENTIFIER','OFFLINE_USER_IDENTIFIER','OFFLINE_ADMIN_ID','OFFLINE_USER_ID','REPLICA_SNAPSHOT_DIR','VAULT_ADDR','VAULT_KV_PATH','HTTP_ACCESS_LOG_FILE','OAUTH_TOKEN_ENCRYPTION_KEY_FILE']) delete process.env[name];
  Object.assign(process.env, {NODE_ENV:'test', BACKEND_STORE:'json', DATA_FILE:path.join(directory,'state.json'),
    JWT_SECRET:randomBytes(48).toString('hex'), SECRET_FILES_DIR:directory,
    ENABLE_DEVELOPMENT_ACCOUNTS:'false', INITIALIZE_PRODUCTION_ADMIN:'false', LICENSE_ENFORCEMENT_ENABLED:'false',
    CLAUDE_UPSTREAM_TRANSPORT:'fetch', CLAUDE_USAGE_REFRESH_ENABLED:'false', ALERT_EVALUATION_ENABLED:'false', ONBOARDING_WORKER_ENABLED:'false',
    HTTP_ACCESS_LOG:'false', COOKIE_SECURE:'false', TRUST_PROXY:'false', CORS_ORIGINS:'https://console.unit.test',
    HOST:'127.0.0.1', PORT:'0', REQUEST_TIMEOUT_MS:'3500', HEADERS_TIMEOUT_MS:'4500', KEEP_ALIVE_TIMEOUT_MS:'1000',
  });
  if (key) process.env.OAUTH_TOKEN_ENCRYPTION_KEY = randomBytes(32).toString('hex');
  else delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  setGatewayWorkers(1);
  const runtime = await factory();
  const app = express(); app.use(runtime.routes);
  const server = http.createServer(app);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const tokens = {};
  if (seedActors) for (const actor of actors) {
    await runtime.store.insert('users',defaultUser({...actor,username:actor.id,email:`${actor.id}@unit.test`,status:'active',login_kinds:['admin','user']}));
    tokens[actor.id] = await runtime.backend.createSession(actor.id);
  }
  let closed = false;
  async function close() {
    if (closed) return; closed = true;
    await new Promise(resolve=>server.close(resolve)); await runtime.close();
    for (const name of Object.keys(process.env)) if (!(name in env)) delete process.env[name];
    Object.assign(process.env,env); await rm(directory,{recursive:true,force:true});
  }
  t.after(close);
  async function call(route,{actor,token,method='GET',body,headers={}}={}) {
    const response = await fetch(base+route,{method,headers:{'x-request-id':'runtime-differential',...(actor||token?{authorization:`Bearer ${token??tokens[actor]}`} : {}),...(body!==undefined?{'content-type':'application/json'}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});
    const text = await response.text(); let data; try {data=JSON.parse(text);} catch {data=text;}
    return {status:response.status, data, headers:Object.fromEntries(['content-type','content-security-policy','x-frame-options','x-content-type-options','x-request-id','access-control-allow-origin','access-control-allow-headers','cache-control'].filter(k=>response.headers.has(k)).map(k=>[k,response.headers.get(k)]))};
  }
  return {runtime,call,tokens,directory,close};
}
async function compare(t, operation, options) {
  const old = await boot(t,original,options); const before = await operation(old); await old.close();
  const next = await boot(t,createGatewayRuntime,options); const after = await operation(next); await next.close();
  assert.deepEqual(normalize(after),normalize(before)); return after;
}
test('runtime startup, default catalogs, generated development key, worker readiness and close preserve behavior',async t=>{
  t.mock.timers.enable({apis:['Date'],now:NOW});
  const result = await compare(t,async({runtime,call,directory})=>{
    const state = await runtime.store.read();
    const keyFile=path.join(directory,'.oauth-token-encryption-key');
    const key=await readFile(keyFile,'utf8'); assert.ok(key.trim().length>=40);
    assert.equal((await stat(keyFile)).mode & 0o777,0o600);
    assert.equal(process.env.OAUTH_TOKEN_ENCRYPTION_KEY,key.trim());
    assert.equal(state.users.length,0);
    return {http:runtime.http, groups:state.groups, policies:state.policyTemplates, tls:state.tlsProfiles,
      templates:state.disguiseTemplates, plans:state.plans, pricing:state.modelPricing,
      health:await call('/healthz'),ready:await call('/readyz'),head:await call('/healthz',{method:'HEAD'}),
      invalidMethod:await call('/readyz',{method:'POST'}),missing:await call('/not-a-resource')};
  },{key:false,seedActors:false});
  assert.equal(result.ready.status,200);assert.deepEqual(result.ready.data.onboarding_worker,{enabled:false,running:false});
  assert.ok(result.tls.length>=2);assert.ok(result.templates.length>=2);assert.ok(result.pricing.length>4);
});
test('assembled HTTP router retains six-role permissions, headers, preflight and JSON/error dispatch',async t=>{
  t.mock.timers.enable({apis:['Date'],now:NOW});
  await compare(t,async({call})=>{
    const results=[];
    for(const actor of [undefined,...actors.map(x=>x.id)]) for(const route of [
      '/api/auth/me','/api/clients','/api/groups','/api/admin/users','/api/admin/vendors','/api/admin/groups',
      '/api/admin/oauth-accounts','/api/admin/overview','/api/me/dashboard','/api/me/usage','/api/me/logs',
      '/api/admin/settings','/api/admin/settings/auth_enabled_methods','/api/admin/system/gateway',
      '/api/admin/system/gateway/workers','/api/admin/sk-onboarding/status','/api/plans',
      '/api/admin/invoices/model-pricing','/api/admin/outbound-proxies','/api/admin/tls-profiles',
      '/api/admin/cc-disguise-templates','/api/admin/account-policy-templates','/api/admin/request-logs',
    ]) results.push({actor:actor??null,route,...await call(route,{actor})});
    for(const origin of ['https://console.unit.test','https://other.unit.test','not an origin']) {
      results.push(await call('/api/auth/me',{actor:'admin',headers:{origin}}));
      results.push(await call('/api/auth/me',{method:'OPTIONS',headers:{origin,'access-control-request-headers':'authorization, x-unknown, content-type, x-request-id'}}));
    }
    results.push(await call('/api/admin/groups',{method:'POST',actor:'user',body:{name:'forbidden'}}));
    results.push(await call('/v1/models')); results.push(await call('/v1/messages',{method:'POST',body:{}}));
    return results;
  });
});
test('runtime summary aggregation retains actual usage precedence, cache/multiplier math and owner-scoped captured reports',async t=>{
  t.mock.timers.enable({apis:['Date'],now:NOW});
  const result=await compare(t,async({runtime,call})=>{
    const at=new Date(NOW-1800000).toISOString();
    await runtime.store.insert('groups',{id:'group-bill',name:'billing',cost_multiplier:0.5});
    await runtime.store.insert('clients',{id:'client-bill',name:'key',group_id:'group-bill',user_id:'user',status:'active'});
    await runtime.store.insert('oauthAccounts',{id:'account-bill',name:'account',group_id:'group-bill',status:'active'});
    const row={id:'usage-bill',created_at:at,user_id:'user',client_id:'client-bill',account_id:'account-bill',group_id:'group-bill',request_model:'claude-sonnet-4-5',status_code:200,input_tokens:100,output_tokens:20,cache_read_input_tokens:300,cache_creation_input_tokens:200,cost_official_usd:'0.002',spend_usd:'0.001',billing_multiplier:0.5};
    await runtime.store.insert('usage',row);await runtime.store.insert('logs',{...row,id:'log-bill'});
    const summary=[];
    for(const slice of ['time','group','account','user','model']) summary.push(await call(`/api/admin/overview?slice=${slice}&granularity=hour`,{actor:'admin'}));
    summary.push(await call('/api/me/dashboard',{actor:'user'}),await call('/api/me/usage',{actor:'user'}),await call('/api/me/dashboard',{actor:'viewer'}));
    await runtime.store.insert('settings',{id:'capture',key:'replica_summaries',owner_user_id:'user',value:{'me/dashboard':{marker:'owned-capture'}}});
    summary.push(await call('/api/me/dashboard',{actor:'user'}),await call('/api/me/dashboard',{actor:'viewer'}));
    return summary;
  });
  assert.equal(result[0].data.kpis.total,1);assert.equal(result[0].data.kpis.cache_read,300);
  assert.equal(result[0].data.kpis.cache_write,200);assert.equal(result[0].data.kpis.avg_multiplier,0.5);
  assert.equal(result[0].data.kpis.cache_hit_rate,0.5);assert.equal(result[5].data.kpis.request_count,1);
  assert.equal(result[7].data.kpis.request_count,0);
});
test('runtime settings persistence, managed-key protection, worker bounds and JWT revocation retain semantics',async t=>{
  t.mock.timers.enable({apis:['Date'],now:NOW});
  await compare(t,async({runtime,call,tokens})=>{
    const results=[];
    for(const key of ['unit_setting','license_config','license_instance_id','monitoring_kafka_config']) {
      results.push(await call('/api/admin/settings/'+key,{actor:'admin',method:'PUT',body:{value:{marker:1}}}));
      results.push(await call('/api/admin/settings/'+key,{actor:'user',method:'PATCH',body:{value:{marker:2}}}));
    }
    for(const workers of [0,1,4,64,65,1.5,'bad'])results.push(await call('/api/admin/system/gateway/workers',{actor:'admin',method:'PUT',body:{workers}}));
    results.push(await call('/api/auth/me',{actor:'user'}));
    await runtime.backend.revokeSession(tokens.user);
    results.push(await call('/api/auth/me',{actor:'user'}));
    await runtime.store.update('users','vendor',row=>({...row,status:'disabled'}));
    results.push(await call('/api/auth/me',{actor:'vendor'}));
    return results;
  });
});
