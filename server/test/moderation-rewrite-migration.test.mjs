import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import http from 'node:http';
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = '{{SECRET_gtpne95o}}';
const {sealSecret,openSecret} = await import('../compat/backend/integrations.mjs');
const {setKafkaRuntimeConfig}=await import('../dist/domain/kafka-runtime.js');
setKafkaRuntimeConfig({enabled:false});
async function pair(name){const source=JSON.parse(await readFile(new URL(`./fixtures/${name}-before-typescript.json`,import.meta.url),'utf8')).replace(/from\s*(['"])(\.[^'"]+)\1/g,(_m,_q,s)=>`from ${JSON.stringify(new URL(s,new URL(`../compat/backend/${name}.mjs`,import.meta.url)).href)}`);return [await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`),await import(`../dist/domain/${name}.js`)];}
const moderation=await pair('inbound-moderation'),rewrite=await pair('console-system-rewrite');
const NOW=Date.parse('2026-10-29T12:00:00Z');
function normalize(v){const ids=new Map();return JSON.parse(JSON.stringify(v,(_k,x)=>{if(typeof x==='string'&&x.startsWith('v1.'))return {decrypted:openSecret(x)};if(typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9-]{27}$/.test(x)){if(!ids.has(x))ids.set(x,`<uuid-${ids.size}>`);return ids.get(x);}return x;}));}
async function outcome(fn){try{return {value:await fn()};}catch(e){return {error:{name:e.name,message:e.message,status:e.status,code:e.code}};}}
async function compare(mods,run){const values=[];for(const mod of mods)values.push(normalize(await outcome(()=>run(mod))));assert.deepEqual(values[1],values[0]);return values[1];}

test('moderation normalization, secrets and validation retain old coercions and error order',async()=>{
 const inputs=[undefined,null,[],true,'x',{}, {enabled:'1',api_key:' key123456789 '}, {api_key_enc:sealSecret('old-key')}, {api_key_enc:'v1.bad'}, {policy_mode:'bad',endpoint:'',model:'',api_base_url:'not-url'}, {enabled:true}, {enabled:true,api_key:'key',endpoint:'no-slash'}, {api_key:'key',endpoint:'/%20valid'}];
 for(const v of inputs)for(const name of ['normalizeInboundModeration','publicInboundModeration','validateInboundPatch','moderationSecretFields'])await compare(moderation,mod=>mod[name](v));
 for(const category of moderation[0].MODERATION_CATEGORIES)for(const threshold of [undefined,null,'',0,-1,2,.5,'0.2','bad',true])for(const action of ['block','log','invalid'])await compare(moderation,mod=>mod.normalizeInboundModeration({category_rules:{[category]:{threshold,action}}}));
});

test('moderation payload traversal preserves user/tool/search boundaries and text ordering',async()=>{
 const blocks=['a',' ',null,2,{type:'text',text:'b'},{type:'tool_result',content:['c',{type:'text',text:'d'}]},{type:'search_result',result:'e'},{content:'f'},{type:'image',content:'g'}];
 for(const content of [...blocks,blocks,[blocks,blocks]])for(const role of ['user','assistant','system',null])await compare(moderation,mod=>mod.moderationTextParts({messages:[{role,content}]}));
 for(const value of [null,{},[],{messages:[null,false,{role:'user'}]}])await compare(moderation,mod=>mod.moderationTextParts(value));
});

test('moderation allow/block, contextual relaxation, provider failures and log persistence remain equivalent',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 const base={enabled:true,api_key_enc:sealSecret('local-key'),api_base_url:'http://127.0.0.1',endpoint:'/moderations'};
 const answers=[null,{}, {results:[]},{results:[{},{}]},{results:[null]}, {results:[{flagged:false}]},{results:[{flagged:true,categories:{violence:true,'violence/graphic':true},category_scores:{violence:.8,'violence/graphic':.7,unsupported:1}}]}];
 for(const answer of answers)for(const policy_mode of ['category_rules','provider_flagged'])for(const contextual of [false,true])for(const persistence of ['insert','transact','failed','off'])await compare(moderation,async mod=>{
  const writes=[],requests=[],store=persistence==='transact'?{transact(fn){const state={};fn(state);writes.push(state);}}:{insert(_name,row){if(persistence==='failed')throw Error('store failed');writes.push(row);}};
  const result=await mod.runInboundModeration({store,recordLogs:persistence!=='off',config:{...base,policy_mode},payload:{messages:[{role:'user',content:contextual?[{type:'tool_result',content:'hello'}]:'hello'}]},client:{id:'c',name:'test'},traceId:'trace',fetchImpl:async(url,options)=>{requests.push({url,method:options.method,body:options.body,headers:options.headers});return new Response(JSON.stringify(answer),{status:200});}});
  return {result,writes,requests};
 });
 for(const failure of [403,429,500,'invalid-json','timeout','network'])await compare(moderation,async mod=>{
  const writes=[];const result=await mod.runInboundModeration({store:{insert(_n,row){writes.push(row);}},config:base,payload:{messages:[{role:'user',content:'test'}]},fetchImpl:async()=>{if(typeof failure==='number')return new Response('{}',{status:failure});if(failure==='invalid-json')return new Response('bad');throw Error(failure==='timeout'?'request timeout':'network unavailable');}});return {result,writes};
 });
 for(const config of [{},{enabled:true},base])for(const payload of [{},null,{messages:[{role:'user',content:'test'}]}])await compare(moderation,mod=>mod.runInboundModeration({config,payload,fetchImpl:async()=>new Response('{"results":[{}]}')}));
});

test('moderation moved code uses actual loopback transport with the unchanged wire payload',async t=>{
 t.mock.timers.enable({apis:['Date'],now:NOW});
 const requests=[];const server=http.createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;requests.push({method:req.method,url:req.url,auth:req.headers.authorization,body});res.writeHead(200,{'content-type':'application/json'});res.end('{"results":[{"flagged":false,"categories":{},"category_scores":{}}]}');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 await compare(moderation,mod=>mod.runInboundModeration({config:{enabled:true,api_key_enc:sealSecret('loopback-only'),api_base_url:`http://127.0.0.1:${server.address().port}`,endpoint:'/v1/moderations'},payload:{messages:[{role:'user',content:'test'}]}}));
 assert.deepEqual(requests[1],requests[0]);assert.equal(requests[1].auth,'Bearer loopback-only');assert.equal(JSON.parse(requests[1].body).input,'test');
});

test('system rewrite keeps JSON-lines validation, append dedupe, limits, and option preservation',async()=>{
 const valid={find:'old',replace:'new'},text=JSON.stringify(valid);
 const rules=[undefined,null,1,'','\n',text,text+'\n'+text,'bad','[]','null','{}',JSON.stringify({...valid,unknown:true}),JSON.stringify({...valid,flags:'ii'}),JSON.stringify({...valid,flags:'i'}),JSON.stringify({...valid,regex:true,find:'('}),JSON.stringify({...valid,enabled:'true'}),JSON.stringify({...valid,find:'x'.repeat(1025)}),Array(33).fill(text).join('\n'),' '.repeat(32769)];
 const accounts=[{id:'a',options:{extra:1,clean:{x:2,systemRewriteRules:text}}},{id:'b',options:null},{id:'c'}];
 for(const rule of rules)for(const mode of ['append','replace','bad'])for(const enabled of [true,false,'true'])await compare(rewrite,mod=>mod.systemRewriteUpdates(accounts,{mode,enabled,rules:rule}));
 await compare(rewrite,mod=>{const output=mod.systemRewriteUpdates(accounts,{mode:'append',enabled:true,rules:text+'\n'+JSON.stringify({...valid,name:'same'})+'\n'+JSON.stringify({find:'other',replace:'next',regex:true,flags:'i'})});assert.equal(output[0].account,accounts[0]);return output;});
});
