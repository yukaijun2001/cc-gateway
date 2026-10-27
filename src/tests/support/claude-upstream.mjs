import http from 'node:http';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
export async function claudeUpstream(){
 const calls=[],challenges=new Map(),issuedTokens=[];let serial=0;
 const server=http.createServer(async(req,res)=>{
  let text='';for await(const chunk of req)text+=chunk;
  const data=req.headers['content-type']?.includes('json')?JSON.parse(text||'{}'):Object.fromEntries(new URLSearchParams(text));
  const send=(status,body)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body));};
  calls.push({path:req.url,method:req.method,data,authorization:req.headers.authorization,cookie:req.headers.cookie});
  if(req.url==='/token'){
   if(data.refresh_token?.includes('bad')||data.code==='bad')return send(401,{error:'invalid_grant'});
   if(data.grant_type==='authorization_code'){
    if(!data.code_verifier||!data.state)return send(400,{error:'pkce_missing'});
    const expected=challenges.get(data.state);if(expected&&createHash('sha256').update(data.code_verifier).digest('base64url')!==expected)return send(400,{error:'pkce_mismatch'});
   }
   serial++;
   const accessToken=`sk-ant-oat01-${String(serial).padStart(24,'0')}`;
   issuedTokens.push(accessToken);
   const refreshToken=data.grant_type==='refresh_token'&&data.refresh_token ? data.refresh_token : `sk-ant-ort01-${String(serial).padStart(24,'0')}`;
   return send(200,{access_token:accessToken,expires_in:Number(data.expires_in)||3600,refresh_token:refreshToken});
  }
  if(req.url==='/api/organizations')return send(req.headers.cookie?.includes('bad')?401:200,[{uuid:'test-org'}]);
  if(req.url==='/api/oauth/claude_cli/authorize'){challenges.set(data.state,data.code_challenge);return send(200,{redirect_uri:`http://callback.test/?code=session-code&state=${data.state}`});}
  if(req.headers.authorization?.includes('bad'))return send(401,{error:'invalid_token'});
  if(req.url==='/profile')return send(200,{email:'fixture@example.test',account_uuid:'fixture-id',subscription:{type:'max'}});
  if(req.url==='/usage')return send(200,{five_hour:{utilization:12,resets_at:new Date(Date.now()+3600000).toISOString()},seven_day:{utilization:24}});
  if(req.url==='/v1/models')return send(200,{data:[{id:'claude-sonnet-4-6',type:'model'}]});
  if(req.url==='/trace'){res.writeHead(200);return res.end('ip=127.0.0.1\ncolo=TEST\n');}
  return send(404,{error:'not_found'});
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}`;
 const env={OAUTH_TOKEN_ENDPOINT:`${base}/token`,OAUTH_USERINFO_URL:`${base}/profile`,CLAUDE_USAGE_URL:`${base}/usage`,CLAUDE_PROBE_URL:`${base}/v1/models`,CLAUDE_SESSION_API_BASE:base,PROXY_TEST_URL:`${base}/trace`,PROXY_TEST_TIMEOUT_MS:'200',OAUTH_TIMEOUT_MS:'1000',OAUTH_TOKEN_ENCRYPTION_KEY:'console-fixture-encryption-key-32-bytes'};
 return {base,env,calls,challenges,issuedTokens,close:()=>new Promise(resolve=>server.close(resolve))};
}
export async function forwardingProxy({ delayMs = 0 } = {}){
 let requests=0;const authorizations=[];
 const server=http.createServer((req,res)=>{requests++;authorizations.push(req.headers['proxy-authorization']);const target=new URL(req.url);const {['proxy-authorization']:ignored,...headers}=req.headers;const forward=()=>{const next=http.request(target,{method:req.method,headers:{...headers,host:target.host}},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});next.on('error',()=>{res.writeHead(502);res.end();});req.pipe(next);};if(delayMs>0)setTimeout(forward,delayMs);else forward();});
 server.listen(0,'127.0.0.1');await once(server,'listening');return {url:`http://127.0.0.1:${server.address().port}`,requests:()=>requests,authorizations,close:()=>new Promise(resolve=>server.close(resolve))};
}
