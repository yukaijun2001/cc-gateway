import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import * as current from '../../../src/pages/accounts/import-helpers.ts';
import {defaultAccountPolicy} from '../../../src/pages/accounts/account-helpers.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/account-import-helpers-before-typescript.json',import.meta.url),'utf8'));
const names=Object.fromEntries(fixture.flatMap(x=>[[x.exportName,x.name],...Object.entries(x.additionalExports??{}).map(([old,name])=>[name,old])]));
const ctx=vm.createContext({Date,URL,Error,Number});vm.runInContext(fixture.map(x=>x.before).join('\n')+'\nthis.exports={'+Object.entries(names).map(([name,old])=>JSON.stringify(name)+':'+old).join(',')+'};',ctx);const before=ctx.exports;
const plain=x=>Array.isArray(x)?Array.from(x,plain):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,plain(v)])):x;
function same(name,...args){const a=current[name](...structuredClone(args)),b=before[name](...structuredClone(args));assert.deepEqual(plain(a),plain(b),name);return a;}
test('all import helpers are frozen from pre-migration active declarations',()=>{for(const x of fixture)assert.equal(createHash('sha256').update(x.before).digest('hex'),x.sha256);for(const name of Object.keys(names))assert.ok(name in current,name);});
test('OAT and SI parsing retains line numbers, names, length limits, malformed inputs and deduplication semantics',()=>{
 const oat='sk-ant-oat01-'+'a'.repeat(25),si='sk-ant-si-aaaa.bbbb.cccc';
 for(const text of ['',oat,si,`Account | ${oat}\ninvalid\n${oat}\n\n`,`${'x'.repeat(65)} | ${oat}`,`Account， ${si}\r\ninvalid\r\n${si}`,`${si} suffix`,`${'x'.repeat(65)} | ${si}`,'sk-ant-si-'+ 'x'.repeat(32769)+'.b.c']){same('parseAccessTokens',text);same('parseSiTokens',text);same('parseSessionKeys',text);}
 assert.deepEqual(current.parseSessionKeys('a b，a;c；d\nc'),['a','b','c','d']);
 for(const date of ['2024-02-29T15:32:00Z','2026-10-30T08:00:00Z',0])same('defaultTokenExpiry',date);
});
test('callback URL and code-state normalization preserves stale/empty/encoded handling',()=>{
 for(const code of ['', ' abc#state ', 'abc#state#extra', 'https://example.test/callback?code=abc&state=s%20t','http://localhost:54545/callback?code=abc&state=state','https://example.test/?code=abc','not a url']){same('normalizeOAuthCallback',code);same('oauthCallbackState',code);for(const state of ['','state',' s t '])same('matchesOAuthState',code,state);}
});
test('all import payload modes preserve precedence, proxy allocation, overwrite and group fields',()=>{
 const base={entries:[{name:'Account',accessToken:'fixture-token'}],expiresAt:1800000000000,sessionKeys:['one','two'],outboundProxyId:' p1 ',ccTemplateId:' cc1 ',groupIds:['g1'],namePrefix:' prefix ',policy:{max_rpm:5,weight:2},options:{clean:{systemRewriteRules:''}},inferenceBackend:'native',convertToSi:false};
 for(const mode of ['direct','manual','auto'])for(const overwriteExisting of [false,true])for(const replaceOutboundProxy of [false,true]){
  const input={...base,outboundProxyMode:mode,overwriteExisting,replaceOutboundProxy};same('accessTokenImportPayload',input);same('siTokenImportPayload',input);
  for(const more of [{},{assignedProxyIds:['p1','p2']},{assignedProxyIds:['p1']},{excludeProxyIds:['p1',null],preferredProxyIds:[null,'p2'],convertToSi:true},{policy:{proxy_source:{mode:'direct'},session_keys:['policy override']}}])same('sessionKeyImportPayload',{...input,...more});
 }
});
test('status mapping and summary preserve errors, retryability and display text',()=>{
 for(const message of ['','session_stale_relogin','Session is not fresh enough to grant elevated access','account_session_invalid','Account has no organizations','license_quota_exceeded','cloudflare','ECONNRESET','unrelated'])for(const flags of [{},{ok:true},{duplicate:true},{status:'paused'}]){
  const result={index:0,error:message,...flags};const status=same('accountImportStatus',result);same('isRetryableImportStatus',status);same('accountImportStatusLabel',status);same('accountImportStatusTone',status);same('accountImportSummary',{total:1,ok:flags.ok?1:0,failed:flags.ok?0:1,duplicate:0,results:[result]});
 }
});
test('template choices, vendor-limited policy and overwrite descriptions preserve role/backend semantics',()=>{
 const templates=[{id:'a',name:'A',is_default:true,group_ids:['g'],policy:defaultAccountPolicy},{id:'b',name:'B',is_default:false,group_ids:[]}];
 for(const visible of [true,false]){same('accountPolicyStepLabels',visible);same('vendorImportPolicy',{groupIds:['g'],policyTemplateId:'a',policyVisible:visible,policy:defaultAccountPolicy,maxSessions:5});for(const t of templates)same('visibleTemplatePolicy',visible,t);}
 for(const mode of ['oauth_native','oauth_docker','api_key','other'])same('accountAuthBackend',mode);
 for(const values of [[],templates]){same('defaultPolicyTemplate',values);same('defaultCcTemplateLabel',values);for(const id of ['','a',' b ','missing']){same('selectedCcTemplate',id);same('isValidCcTemplate',id,values);}}
 for(const provider of ['anthropic','openai'])for(const backend of ['native','docker'])same('accountAuthModes',provider,backend);
 for(const authKind of ['oauth','api_key'])for(const provider of ['anthropic','openai'])for(const oauthMode of ['new','import','session_key','session_key_si'])same('accountOverwriteDescription',{authKind,provider,oauthMode});
});
