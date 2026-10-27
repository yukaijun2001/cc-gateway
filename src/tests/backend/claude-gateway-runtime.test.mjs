import assert from 'node:assert/strict';
import test from 'node:test';
import { ClaudeGateway } from '../../backend/claude-gateway.mjs';
import { sealSecret } from '../../backend/integrations.mjs';
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = 'runtime-gateway-test-key';
const profile = {cipher_suites:[4865],extensions:[0,10,43],curves:[29],point_formats:[0],signature_algorithms:[1027],alpn_protocols:['http/1.1'],supported_versions:[772,771],key_share_groups:[29],psk_modes:[1]};
const store = {collection:async name=>name==='tlsProfiles'?[{...profile,id:'tls',is_default:true}]:[]};
const account = {id:'account-runtime-test',provider:'anthropic',inference_backend:'docker',access_token_enc:sealSecret('one-shot-claude-oauth-token')};
const env = {ACCOUNT_RUNTIME_CONTROLLER_URL:'http://controller:2376',ACCOUNT_RUNTIME_CONTROL_TOKEN:'test-control-token-012345678901234567890',CLAUDE_UPSTREAM_TRANSPORT:'utls'};
test('docker inference actually routes via controller with refreshed token, request TLS and proxy; native bypasses controller',async()=>{
 let nativeCalls=0, runtimeCalls=0,captured;
 const gateway=new ClaudeGateway({store,env,fetchImpl:async()=>{nativeCalls++;return new Response('{}');},runtimeFetchImpl:async(url,opts)=>{runtimeCalls++;captured={url,opts};return new Response('{"usage":{"input_tokens":3}}');}});
 gateway.accountProxy=async()=>({ok:true,proxyUrl:'http://user:secret@proxy.test:8080'});
 gateway.refreshAccount=async row=>{row.access_token_enc=sealSecret('fresh-claude-token');return {ok:true};};
 let result=await gateway.upstream({...account},{model:'claude-test',stream:true},{forceRefresh:true,endpoint:'https://api.anthropic.com/v1/messages/count_tokens',headers:{'user-agent':'claude-code/2.1.280','x-app':'cli','x-stainless-runtime':'bun','x-runtime-secret':'must-not-leak'}});
 assert.equal(result.response.status,200);result.cleanup();
 assert.equal(nativeCalls,0);assert.equal(runtimeCalls,1);
 assert.equal(captured.opts.headers.authorization,'Bearer fresh-claude-token');
 assert.equal(captured.opts.headers['x-runtime-proxy'],'http://user:secret@proxy.test:8080');
 assert.equal(captured.opts.headers['accept-encoding'],'identity');
 assert.equal(captured.opts.headers['user-agent'],'claude-code/2.1.280');assert.equal(captured.opts.headers['x-app'],'cli');assert.equal(captured.opts.headers['x-stainless-runtime'],'bun');assert.equal(captured.opts.headers['x-runtime-secret'],undefined);
 assert.equal(captured.opts.headers['x-anthropic-endpoint'],'https://api.anthropic.com/v1/messages/count_tokens');
 assert.deepEqual(JSON.parse(Buffer.from(captured.opts.headers['x-runtime-tls-profile'],'base64url')).cipher_suites,[4865]);
 assert.doesNotMatch(captured.url,/account-runtime-test/);
 result=await gateway.upstream({...account,inference_backend:'native'},{model:'claude-test'});result.cleanup();
 assert.equal(nativeCalls,1);assert.equal(runtimeCalls,1);
});
test('missing controller fails closed and never silently uses native',async()=>{
 let called=false;
 const gateway=new ClaudeGateway({store,env:{},fetchImpl:async()=>{called=true;return new Response('{}');}});
 const result=await gateway.upstream(account,{});
 assert.equal(result.status,503);assert.equal(result.error,'account_runtime_unavailable');assert.equal(called,false);
});
test('utls mode without a configured profile fails before any network call',async()=>{
 const gateway=new ClaudeGateway({store:{collection:async()=>[]},env});
 const result=await gateway.upstream(account,{});assert.equal(result.status,503);assert.equal(result.error,'tls_profile_not_configured');
});

test('explicitly disabled accounts are never selected in persistent or fallback scheduling',async()=>{
 const row={...account,status:'active',enabled:false};
 for(const persistent of [false,true]){
  const state={oauthAccounts:[{...row}]};
  const fixture={collection:async()=>state.oauthAccounts,...(persistent?{transact:async fn=>fn(state)}:{})};
  const gateway=new ClaudeGateway({store:fixture});
  assert.deepEqual(await gateway.accounts(),[]);
  assert.equal((await gateway.selectAccount()).account,null);
  state.oauthAccounts[0].enabled=true;
  assert.equal((await gateway.selectAccount()).account.id,row.id);
 }
});
