import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {createConfiguredStore} from '../../backend/adapters.mjs';
import {BackendService} from '../../backend/service.mjs';
import {sealSecret} from '../../backend/integrations.mjs';
import {handleMonitoringApi} from '../../backend/monitoring-api.mjs';
import {ClaudeGateway} from '../../backend/claude-gateway.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
test('real HTTP inference persists latency, content TTFT, errors and gateway rejections',{timeout:60000},async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'gateway-metrics-'));
 const table=`metrics_test_${randomUUID().replaceAll('-','')}`;
 const databaseUrl=process.env.METRICS_TEST_DATABASE_URL||'';
 const encryption=randomBytes(32).toString('hex');
 const previousEncryption=process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
 t.after(()=>{if(previousEncryption===undefined)delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;else process.env.OAUTH_TOKEN_ENCRYPTION_KEY=previousEncryption;});
 const storageEnv={STORAGE_BACKEND:databaseUrl?'postgres':'json',DATABASE_URL:databaseUrl,POSTGRES_STATE_TABLE:table};
 const dataFile=path.join(dir,'state.json');
 let pool,ownTable=false,store,child,upstream,slowServer,output='';
 async function stop(){if(!child||child.exitCode!==null)return;const c=child;await new Promise(resolve=>{const timer=setTimeout(()=>c.kill('SIGKILL'),3000);c.once('exit',()=>{clearTimeout(timer);resolve();});c.kill('SIGTERM');});}
 t.after(async()=>{await stop();for(const server of [slowServer,upstream])if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}await store?.close?.();if(ownTable)await pool.query(`DROP TABLE "${table}"`);await pool?.end();await rm(dir,{recursive:true,force:true});});
 if(databaseUrl){const {Pool}=await import('pg');pool=new Pool({connectionString:databaseUrl,max:2});await pool.query(`CREATE TABLE "${table}" (id SMALLINT PRIMARY KEY,state JSONB NOT NULL,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);ownTable=true;}
 store=createConfiguredStore({dataFile,env:storageEnv});await store.init();
 const backend=new BackendService(store,{env:{NODE_ENV:'test'}});await backend.init();
 const client=await backend.createClient({id:'metrics-admin',role:'admin'},{name:'metrics HTTP fixture'});
 await store.insert('oauthAccounts',{id:'oa_metrics_fixture',name:'metrics@example.test',email:'metrics@example.test',provider:'anthropic',auth_kind:'oauth',inference_backend:'native',status:'active',enabled:true,access_token_enc:sealSecret('metrics-upstream-token',{env:{OAUTH_TOKEN_ENCRYPTION_KEY:encryption}}),usage:{}});
 let mode='success',upstreamRequests=0;
 upstream=http.createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;
  const payload=JSON.parse(raw);assert.equal(req.headers.authorization,'Bearer metrics-upstream-token');upstreamRequests++;
  if(mode==='error'){res.writeHead(429,{'content-type':'application/json'});return res.end(JSON.stringify({type:'error',error:{type:'rate_limit_error',message:'fixture limit'}}));}
  if(mode==='abort'){res.writeHead(200,{'content-type':'text/event-stream'});res.write('event: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":2}}}\n\n');return setTimeout(()=>res.destroy(),30);}
  if(!payload.stream){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({type:'message',content:[{type:'text',text:'fixture'}],usage:{input_tokens:2,output_tokens:1}}));}
  res.writeHead(200,{'content-type':'text/event-stream'});
  res.write(': heartbeat\n\nevent: message_start\ndata: {"type":"message_start","message":{"usage":{"input_tokens":2}}}\n\n');
  await delay(60);
  if(mode!=='metadata'&&!mode.startsWith('stream_error')){
   const content='event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"fixture"}}\n\n';
   res.write(content.slice(0,70));await delay(20);res.write(content.slice(70));
  }
  if(mode.startsWith('stream_error')||mode==='partial_error'){
   const type=mode==='stream_error_rate'?'rate_limit_error':mode==='stream_error_model'?'not_found_error':mode==='stream_error_unknown'?'provider_new_error':'overloaded_error';
   const error=`event: error\ndata: ${JSON.stringify({type:'error',error:{type,message:'fixture overload'}})}\n\n`;
   res.write(error.slice(0,44));await delay(20);return res.end(error.slice(44));
  }
  res.end('event: message_delta\ndata: {"type":"message_delta","usage":{"output_tokens":1}}\n\nevent: message_stop\ndata: {"type":"message_stop"}\n\n');
 });
 upstream.listen(0,'127.0.0.1');await once(upstream,'listening');
 const free=net.createServer();free.listen(0,'127.0.0.1');await once(free,'listening');const port=free.address().port;await new Promise(resolve=>free.close(resolve));
 const base=`http://127.0.0.1:${port}`;
 const env={PATH:process.env.PATH,HOME:dir,NODE_ENV:'test',HOST:'127.0.0.1',PORT:String(port),...storageEnv,DATA_FILE:dataFile,POSTGRES_POOL_MAX:'2',SECRET_FILES_DIR:path.join(dir,'secrets'),OAUTH_TOKEN_ENCRYPTION_KEY:encryption,REDIS_URL:'',HTTP_ACCESS_LOG:'false',COOKIE_SECURE:'false',LOCAL_AUTH_METHODS:'password_login',ENABLE_DEVELOPMENT_ACCOUNTS:'true',ALERT_EVALUATION_ENABLED:'false',KAFKA_ENABLED:'false',CLAUDE_UPSTREAM_RETRIES:'0',CLAUDE_UPSTREAM_TRANSPORT:'fetch',ANTHROPIC_MESSAGES_URL:`http://127.0.0.1:${upstream.address().port}/v1/messages`};
 async function start(){child=spawn(process.execPath,[path.join(root,'server.mjs')],{cwd:root,env,stdio:['ignore','pipe','pipe']});child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);for(let n=0;n<160;n++){if(child.exitCode!==null)throw Error('isolated metrics HTTP server failed to start');try{if((await fetch(`${base}/readyz`,{signal:AbortSignal.timeout(200)})).ok)return;}catch{}await delay(50);}throw Error('isolated metrics server readiness timeout');}
 await start();
 const auth=await fetch(`${base}/api/auth/admin-login`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({identifier:'admin@local.test',password:'LocalAdmin@2026'})}).then(r=>r.json());assert.ok(auth.accessToken);
 async function metrics(query='window=1h'){const response=await fetch(`${base}/api/admin/metrics?${query}`,{headers:{authorization:`Bearer ${auth.accessToken}`}});return {status:response.status,body:await response.json()};}
 let lastBody='';
 async function inference(stream=false){const prior=(await store.collection('logs')).length;const response=await fetch(`${base}/v1/messages`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${client.token}`},body:JSON.stringify({model:'claude-fixture',max_tokens:4,stream,messages:[{role:'user',content:'fixture request'}]})});try{lastBody=await response.text();}catch{}for(let n=0;n<200;n++){if((await store.collection('logs')).length>prior)break;await delay(10);}return response.status;}
 let result=await metrics();assert.equal(result.body.errorRate.total,0);assert.equal(result.body.latency.p50,null);assert.equal(result.body.firstToken.p50,null);assert.equal(Date.parse(result.body.until)-Date.parse(result.body.since),3600000);
 assert.equal(await inference(),200);assert.equal(await inference(true),200);
 mode='metadata';assert.equal(await inference(true),200);
 mode='error';assert.equal(await inference(),429);
 mode='abort';await inference(true);
 const preStreamError=(await store.collection('billingFailures')).length;
 for(const errorMode of ['stream_error','partial_error']){
  mode=errorMode;const accountBefore=(await store.collection('oauthAccounts'))[0];assert.equal(await inference(true),200);assert.match(lastBody,/event: error/);assert.match(lastBody,/fixture overload/);
  const failed=(await store.collection('logs')).at(-1);assert.equal(failed.status,'error');assert.equal(failed.status_code,529);assert.equal(failed.upstream_http_status,200);assert.equal(failed.upstream_error_type,'overloaded_error');assert.equal(failed.block_source,'up');assert.equal(failed.block_reason,'overloaded_error');assert.equal(failed.first_token_ms,null);assert.equal(failed.spend_usd||0,0);
  const accountAfter=(await store.collection('oauthAccounts'))[0];assert.equal(accountAfter.usage.last_status_code,529);assert.equal(accountAfter.usage.last_error,'overloaded_error');assert.equal(accountAfter.usage.input_tokens,accountBefore.usage.input_tokens);assert.equal(accountAfter.usage.output_tokens,accountBefore.usage.output_tokens);
 }
 assert.equal((await store.collection('billingFailures')).length,preStreamError,'failed SSE streams must bypass successful billing settlement');
 await store.update('oauthAccounts','oa_metrics_fixture',old=>({...old,status:'disabled'}));assert.equal(await inference(),503);
 let logs=await store.collection('logs');assert.equal(logs.length,8);
 const streamLog=logs.find(row=>row.streaming&&row.first_token_ms!==null);assert.ok(streamLog.first_token_ms>=60);assert.ok(streamLog.first_token_ms<=streamLog.latency_ms);
 assert.equal(logs.filter(row=>Number.isFinite(row.first_token_ms)).length,1,'metadata/heartbeats and failed streams must not create TTFT samples');
 result=await metrics();assert.equal(result.status,200);assert.equal(result.body.errorRate.total,8);assert.equal(result.body.errorRate.ok,3);assert.equal(result.body.errorRate.gw,1);assert.equal(result.body.errorRate.up,4);assert.equal(result.body.latency.n,3);assert.equal(result.body.firstToken.n,1);assert.equal(result.body.firstToken.byModel[0].model,'claude-fixture');assert.equal(result.body.firstToken.p50,streamLog.first_token_ms);assert.ok(result.body.errorRate.byReason.some(row=>row.source==='up'&&row.reason==='upstream_error'));assert.equal(result.body.errorRate.byReason.find(row=>row.reason==='overloaded_error'&&row.source==='up').n,2);assert.equal(result.body.volume.byAccount.find(row=>row.label==='metrics@example.test').n,7);assert.equal(result.body.volume.byAccount.find(row=>row.label==='—').n,1);
 await store.transact(state=>{state.logs.push({...logs[0],id:'old-real-shape',created_at:new Date(Date.now()-2*3600000).toISOString()});state.logs.push({...logs[0],id:'invalid-date',created_at:'not-a-time'});});
 assert.equal((await metrics()).body.errorRate.total,8);assert.equal((await metrics('window=24h')).body.errorRate.total,9);assert.equal((await metrics('from=not-a-time')).status,400);
 const before=(await metrics()).body;await stop();await start();const after=(await metrics()).body;assert.deepEqual(after.errorRate,before.errorRate);assert.deepEqual(after.firstToken,before.firstToken);
 assert.equal(upstreamRequests,7);assert.equal(output.includes('metrics-upstream-token'),false);assert.equal(output.includes(client.token),false);
 await store.update('oauthAccounts','oa_metrics_fixture',old=>({...old,status:'active'}));mode='success';
 process.env.OAUTH_TOKEN_ENCRYPTION_KEY=encryption;
 const slowGateway=new ClaudeGateway({store,backend,env});
 let settled=0,completed;
 for(const [method,wait] of [['releaseAccount',120],['updateAccountMetrics',120],['settleBilling',220]]){const original=slowGateway[method].bind(slowGateway);slowGateway[method]=async(...args)=>{await delay(wait);if(method==='settleBilling')settled++;return original(...args);};}
 slowServer=http.createServer((req,res)=>{completed=slowGateway.handle(req,res).catch(error=>{res.destroy(error);throw error;});});slowServer.listen(0,'127.0.0.1');await once(slowServer,'listening');
 for(const stream of [false,true]){
  const started=Date.now();const response=await fetch(`http://127.0.0.1:${slowServer.address().port}/v1/messages`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${client.token}`},body:JSON.stringify({model:'claude-fixture',max_tokens:4,stream,messages:[{role:'user',content:'latency fixture'}]})});await response.text();await completed;assert.equal(response.status,200);
  const logged=(await store.collection('logs')).at(-1);assert.equal(logged.streaming,stream);assert.equal(logged.status,'success');assert.ok(Date.now()-started-logged.latency_ms>=430,`latency ${logged.latency_ms}ms must exclude release/update/billing delays`);assert.equal((await store.collection('oauthAccounts'))[0].usage.last_latency_ms,logged.latency_ms);
 }
 assert.equal(settled,2);
 for(const [errorMode,type,status] of [['stream_error_rate','rate_limit_error',429],['stream_error_model','not_found_error',404],['stream_error_unknown','provider_new_error',502]]){
  mode=errorMode;const response=await fetch(`http://127.0.0.1:${slowServer.address().port}/v1/messages`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${client.token}`},body:JSON.stringify({model:'claude-fixture',max_tokens:4,stream:true,messages:[{role:'user',content:'semantic error fixture'}]})});const body=await response.text();await completed;assert.equal(response.status,200);assert.match(body,new RegExp(type));const logged=(await store.collection('logs')).at(-1);assert.equal(logged.status,'error');assert.equal(logged.status_code,status);assert.equal(logged.upstream_http_status,200);assert.equal(logged.block_reason,type);assert.equal(logged.upstream_error_type,type);assert.equal(logged.block_source,'up');assert.equal(logged.first_token_ms,null);assert.equal(settled,2,'semantic stream errors must never settle as successful requests');
 }
 console.log(`PASS metrics real HTTP and ${databaseUrl?'PostgreSQL isolated-table':'temporary JSON'} persistence: success/nonstream, split SSE TTFT, metadata-only stream, 429, stream abort/error before+after content, no-account block, 1h/24h, invalid dates, process restart, latency excludes post-response DB/billing; no production data/Claude request`);
});

test('metrics database failure returns 503 rather than fabricated zero statistics',async()=>{
 let result;await handleMonitoringApi({req:{method:'GET'},res:{},u:{role:'admin'},url:new URL('http://fixture/api/admin/metrics'),store:{async collection(){throw Error('unavailable');}},json:(_res,status,body)=>{result={status,body};}});
 assert.equal(result.status,503);assert.equal(result.body.error,'metrics_store_unavailable');assert.equal('errorRate' in result.body,false);
});
