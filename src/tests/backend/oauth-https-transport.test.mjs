import assert from 'node:assert/strict';
import https from 'node:https';
import {once} from 'node:events';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {JsonStore} from '../../backend/store.mjs';
import {ClaudeGateway} from '../../backend/claude-gateway.mjs';
import {openSecret, sealSecret} from '../../backend/integrations.mjs';

const root=await mkdtemp(path.join(tmpdir(),'oauth-https-transport-'));
const names=['CURL_CA_BUNDLE','OAUTH_TOKEN_ENDPOINT','OAUTH_TOKEN_ENCRYPTION_KEY','OAUTH_HTTP_TRANSPORT','NO_PROXY','no_proxy'];
const previous=Object.fromEntries(names.map(n=>[n,process.env[n]]));
let server,mode='ok',calls=0;
try {
 const cert=path.join(root,'cert.pem'),key=path.join(root,'key.pem');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
 server=https.createServer({cert:await readFile(cert),key:await readFile(key)},async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);
  assert.equal(body.grant_type,'refresh_token');assert.ok(body.refresh_token.startsWith('fixture-refresh-'));calls++;
  res.writeHead(mode==='ok'?200:401,{'content-type':'application/json'});
  res.end(JSON.stringify(mode==='ok'?{access_token:'fixture-access-rotated',refresh_token:'fixture-refresh-rotated',expires_in:3600}:{error:'invalid_grant'}));
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 Object.assign(process.env,{CURL_CA_BUNDLE:cert,OAUTH_TOKEN_ENDPOINT:`https://localhost:${server.address().port}/token`,OAUTH_TOKEN_ENCRYPTION_KEY:'fixture-only-encryption-key',OAUTH_HTTP_TRANSPORT:'curl',NO_PROXY:'localhost',no_proxy:'localhost'});
 const file=path.join(root,'state.json'),store=await new JsonStore(file).init();
 await store.transact(s=>s.oauthAccounts.push({id:'fixture-account',provider:'anthropic',status:'active',access_token_enc:sealSecret('fixture-access-old'),refresh_token_enc:sealSecret('fixture-refresh-old'),token_expires_at:new Date(Date.now()-120000).toISOString()}));
 const gateway=new ClaudeGateway({store});const account=(await store.collection('oauthAccounts'))[0];
 assert.equal(await gateway.tokenFor(account),'fixture-access-rotated');assert.equal(calls,1);
 const persisted=(await (await new JsonStore(file).init()).collection('oauthAccounts'))[0];
 assert.equal(openSecret(persisted.refresh_token_enc),'fixture-refresh-rotated');
 assert.ok(Date.parse(persisted.token_expires_at)>Date.now());
 assert.equal((await readFile(file,'utf8')).includes('fixture-refresh-rotated'),false);
 mode='rejected';const before=persisted.refresh_token_enc;const result=await gateway.refreshAccount(account);
 assert.equal(result.ok,false);assert.equal(result.http_status,401);
 assert.equal((await store.collection('oauthAccounts'))[0].refresh_token_enc,before);
 console.log('OAuth HTTPS transport: PASS (real curl HTTPS refresh, rotated credentials persisted encrypted, reload, rejected refresh preserves credentials)');
} finally {
 for(const [k,v] of Object.entries(previous))v===undefined?delete process.env[k]:process.env[k]=v;
 server?.closeAllConnections();if(server)await new Promise(r=>server.close(r));await rm(root,{recursive:true,force:true});
}
