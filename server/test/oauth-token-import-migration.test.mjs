import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import * as migrated from '../dist/domain/oauth-token-import.js';
import {openSecret} from '../dist/domain/integrations.js';
const source=JSON.parse(await readFile(new URL('./fixtures/oauth-token-import-before-typescript.json',import.meta.url),'utf8')).replace(/from\s*(['"])(\.[^'"]+)\1/g,(_m,_q,s)=>`from ${JSON.stringify(new URL(s,new URL('../compat/backend/oauth-token-import.mjs',import.meta.url)).href)}`);
const original=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const NOW=Date.parse('2026-10-30T12:00:00Z'),env={OAUTH_TOKEN_ENCRYPTION_KEY:randomBytes(32).toString('hex')};
process.env.LICENSE_ENFORCEMENT='false';
const actor={id:'admin',role:'admin'},input={access_token:'local-test-token',email:'test@example.invalid'};
function store(seed={}){const db={oauthAccounts:[],outboundProxies:[],settings:[],policyTemplates:[],disguiseTemplates:[],onboardingQueue:[],users:[],...structuredClone(seed)};let chain=Promise.resolve();return {db,async read(){return structuredClone(db);},async collection(n){return structuredClone(db[n]||[]);},transact(fn){const operation=chain.then(()=>fn(db));chain=operation.catch(()=>{});return operation;}};}
function normal(v){const ids=new Map();return JSON.parse(JSON.stringify(v,(_k,x)=>{if(typeof x==='string'&&x.startsWith('v1.'))return {plaintext:openSecret(x,{env})};if(typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9-]{27}$/.test(x)){if(!ids.has(x))ids.set(x,`<id-${ids.size}>`);return ids.get(x);}return x;}));}
async function result(fn){try{return {value:await fn()};}catch(e){return {error:{name:e.name,message:e.message,status:e.status,statusCode:e.statusCode,code:e.code,detail:e.detail}};}}
async function compare(fn){const a=normal(await result(()=>fn(original))),b=normal(await result(()=>fn(migrated)));assert.deepEqual(b,a);return b;}

test('OAuth import metadata validation, nested credential guards and binding preserve errors and allowlists',async()=>{
 for(const value of [null,undefined,{},[],{access_token:'a'},{policy:{maxCreditTokens:2,passthroughMaxTokens:true}},{password:'x'},{policy:{apiKey:'x'}},{token:2},{options:{minCacheCreationTokens:null}},{name:'x',extra:true}])for(const allowTokenInputs of [true,false])await compare(mod=>mod.rejectCredentialMutation(value,{allowTokenInputs}));
 for(const value of [undefined,{},input,{name:'changed',inference_backend:'docker',extra:1}])await compare(mod=>mod.oauthAccountPatch(value));
 for(const mode of [undefined,'direct','manual','auto','other'])for(const id of [undefined,'p','missing'])for(const capacity of [0,1])await compare(mod=>mod.validateProxyBinding(store({settings:[{key:'outbound_proxy_max_accounts_per_proxy',value:capacity}],outboundProxies:[{id:'p',status:'active'}],oauthAccounts:[{id:'a',outbound_proxy_id:'p'}]}).db,{outbound_proxy_mode:mode,outbound_proxy_id:id}));
});
test('OAuth import success, policy defaults and six-role validation match frozen implementation',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 const actors=[null,actor,{id:'va',role:'vendor',vendor_role:'admin'},{id:'v',role:'vendor',vendor_role:'standard'},{id:'a',role:'vendor',vendor_role:'agent'},{id:'viewer',role:'account_viewer'},{id:'u',role:'user'}];
 const inputs=[input,{},null,{...input,access_token:2},{...input,access_token:'short'},{...input,access_token:'bad token'},{...input,provider:'bad'},{...input,inference_backend:'bad'},{...input,expires_at:NOW/1000+100},{...input,expires_at:NOW},{...input,expires_in:3600},{...input,max_concurrency:1001},{...input,policy_template_id:'missing'},{...input,cc_template_id:'missing'},{refresh_token:'local-refresh-token'},{...input,group_ids:['g2'],policy:{max_rpm:2},options:{clean:{enabled:false}}}];
 for(const user of actors)for(const data of inputs){
  const seed={policyTemplates:[{id:'pt',is_default:true,policy:{max_rpm:10},group_ids:['g']}],disguiseTemplates:[{id:'cc',is_default:true}]};
  if(user?.role==='vendor'&&user.vendor_role==='admin'&&data&&['max_concurrency','policy','options'].some(key=>Object.hasOwn(data,key))){
   const s=store(seed),before=structuredClone(s.db);
   const output=await result(()=>migrated.importClaudeOAuthToken({store:s,user,input:data,env,clock:()=>NOW}));
   assert.equal(output.error?.code,'account_policy_hidden');assert.equal(output.error?.status,403);
   assert.deepEqual(s.db,before,'denied policy overrides cannot persist an account');
  }else await compare(async mod=>{const s=store(seed);const output=await result(()=>mod.importClaudeOAuthToken({store:s,user,input:data,env,clock:()=>NOW}));return {output,db:s.db};});
 }
});
test('OAuth import duplicate and reauthorization keep original owner, billing history, disabled status and queue idempotency',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 for(const replace of [false,true])await compare(async mod=>{const s=store({policyTemplates:[{id:'legacy-policy',is_default:true,account_options:{clean:{forceCacheTtl5m:false}}}]});await mod.importClaudeOAuthToken({store:s,user:actor,input,env});Object.assign(s.db.oauthAccounts[0],{owner_user_id:'owner',status:'disabled',group_ids:['g'],usage:{cost:'0.5'},stats:{calls:3},outbound_proxy_mode:'direct'});const oldId=s.db.oauthAccounts[0].id;const second=await result(()=>mod.importClaudeOAuthToken({store:s,user:actor,input:{...input,access_token:'fresh-local-token',overwrite_existing:replace},env}));assert.equal(s.db.oauthAccounts.length,1);assert.equal(s.db.oauthAccounts[0].id,oldId);assert.equal(s.db.oauthAccounts[0].status,'disabled');return {second,db:s.db};});
 await compare(async mod=>{const s=store({policyTemplates:[{id:'legacy-policy',is_default:true,account_options:{clean:{forceCacheTtl5m:false}}}],onboardingQueue:[{id:'q',status:'running'}]});const a=await mod.importClaudeOAuthToken({store:s,user:actor,input,env,onboardingQueueId:'q'});const b=await mod.importClaudeOAuthToken({store:s,user:actor,input:{access_token:'different-local-token'},env,onboardingQueueId:'q'});assert.equal(s.db.oauthAccounts.length,1);assert.equal(s.db.onboardingQueue[0].status,'imported');return {a,b,db:s.db};});
 await compare(async mod=>{const s=store({policyTemplates:[{id:'legacy-policy',is_default:true,account_options:{clean:{forceCacheTtl5m:false}}}]});const results=await Promise.all([result(()=>mod.importClaudeOAuthToken({store:s,user:actor,input,env})),result(()=>mod.importClaudeOAuthToken({store:s,user:actor,input,env}))]);assert.equal(s.db.oauthAccounts.length,1);return {results,db:s.db};});
});
test('OAuth import uses actual identity HTTP, keeps request and public secret projection',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});const calls=[];
 const server=http.createServer((req,res)=>{calls.push({url:req.url,auth:req.headers.authorization});res.writeHead(req.url==='/denied'?401:200,{'content-type':'application/json'});res.end(JSON.stringify({email:'upstream@example.invalid',id:'upstream-id',subscription:{plan:'max',nested:{access_token:'private',safe:1}}}));});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 for(const path of ['/profile','/denied'])await compare(async mod=>{const s=store({policyTemplates:[{id:'legacy-policy',is_default:true,account_options:{clean:{forceCacheTtl5m:false}}}]});const output=await mod.importClaudeOAuthToken({store:s,user:actor,input:{access_token:'local-test-token'},env:{...env,OAUTH_USERINFO_URL:`http://127.0.0.1:${server.address().port}${path}`}});assert.equal('access_token_enc' in output.account,false);return {output,db:s.db};});assert.deepEqual(calls[0],calls[1]);assert.equal(calls[0].auth,'Bearer local-test-token');
});
test('OAuth account updates preserve missing errors, proxy capacity and unrelated metadata changes',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 for(const patch of [{name:'new'},{status:'active'},{status:'disabled'},{outbound_proxy_mode:'manual',outbound_proxy_id:'p'},{status:'archived'}])for(const id of ['a','missing'])await compare(async mod=>{const s=store({oauthAccounts:[{id:'a',status:'disabled',outbound_proxy_id:'p',outbound_proxy_mode:'manual',inference_backend:'native'}],outboundProxies:[{id:'p',status:'disabled'}]});const output=await result(()=>mod.updateOAuthAccount(s,id,patch));return {output,db:s.db};});
});


test('new accounts opt into 5m cache TTL while legacy template and reauthorization settings remain unchanged',async()=>{
 for(const [seed,expected] of [[{},true],[{policyTemplates:[{id:'old',is_default:true,account_options:{}}]},false]]){
  const s=store(seed);
  await migrated.importClaudeOAuthToken({store:s,user:actor,input,env});
  assert.equal(s.db.oauthAccounts[0].options.clean.forceCacheTtl5m,expected);
  assert.equal(s.db.oauthAccounts[0].max_sessions,100);
  s.db.oauthAccounts[0].options.clean.forceCacheTtl5m=false;
  s.db.oauthAccounts[0].max_sessions=10;
  await migrated.importClaudeOAuthToken({store:s,user:actor,input:{...input,overwrite_existing:true},env});
  assert.equal(s.db.oauthAccounts.length,1);
  assert.equal(s.db.oauthAccounts[0].options.clean.forceCacheTtl5m,false);
  assert.equal(s.db.oauthAccounts[0].max_sessions,10);
 }
});
