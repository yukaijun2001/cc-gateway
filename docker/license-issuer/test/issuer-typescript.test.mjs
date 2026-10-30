import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify, randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import pg from 'pg';
import * as old from './fixtures/issuer-before-typescript.mjs';
import * as next from '../dist/issuer.js';

const run=promisify(execFile);
const keys=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const config=next.configFrom({ISSUER_ISSUER:'http://127.0.0.1:8787',ISSUER_LICENSE_TTL_SEC:'300'});
const databaseUrl=process.env.ISSUER_TEST_DATABASE_URL;

test('issuer strict implementation preserves config, key validation and exact signed claims',async()=>{
  for(const env of [{},{ISSUER_HOST:' loopback ',ISSUER_PORT:'abc',ISSUER_LICENSE_PATH:'///custom///'},{ISSUER_PORT:'65536',ISSUER_LICENSE_TTL_SEC:'59',ISSUER_MAX_BODY_BYTES:'2048'},{ISSUER_DATABASE_URL:' postgres://test ',ISSUER_KEY_ID:' key '}]) assert.deepEqual(next.configFrom(env),old.configFrom(env));
  const input={licenseId:'license',customerId:'customer',instanceId:'instance',usersLimit:3,accountsLimit:null,iat:100};
  const claims=next.licenseClaims(input,config);assert.deepEqual(claims,old.licenseClaims(input,config));
  const signed=next.signLicense(claims,keys.privateKey,config);assert.equal(signed,old.signLicense(claims,keys.privateKey,config));
  const parts=signed.split('.');assert(verify('RSA-SHA256',Buffer.from(parts.slice(0,2).join('.')),keys.publicKey,Buffer.from(parts[2],'base64url')));
  assert.equal(next.derivePublicKey(keys.privateKey),old.derivePublicKey(keys.privateKey));
  const weak=generateKeyPairSync('rsa',{modulusLength:1024,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
  assert.throws(()=>next.validateSigningPrivateKey(weak.privateKey),{message:'issuer_signing_key_must_be_rsa_2048_or_higher'});
  const ec=generateKeyPairSync('ec',{namedCurve:'prime256v1',privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
  assert.throws(()=>next.validateSigningPrivateKey(ec.privateKey),{message:'issuer_signing_key_must_be_rsa_2048_or_higher'});
});

test('issuer actual HTTP preserves authentication, request limits and database-down readiness',async t=>{
  const results=[];
  for(const mod of [old,next]){
    let unavailable=false;
    const identity={customer_id:'customer',instance_id:randomUUID(),application_id:'claude-gateway'};
    const pool={async query(sql,args){if(unavailable)throw Object.assign(new Error('offline'),{code:'08006'});if(sql.includes('FROM issuer_clients'))return {rows:args[0]===mod.activationCodeHash('local-api-key')?[identity]:[]};return {rows:[]};}};
    const issuer=new mod.LicenseIssuer({pool,config:{...config,maxBodyBytes:1024},privateKey:keys.privateKey,logger:{error(){}}});
    const server=mod.createIssuerHttpServer({issuer,logger:{error(){}}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;t.after(()=>new Promise(resolve=>server.close(resolve)));
    const values=[];
    for(const [route,method,auth,body] of [['/healthz','GET',false],['/public-key','GET',false],['/v1/license','POST',false,'{}'],['/missing','GET',true],['/v1/license','GET',true],['/v1/license','POST',true,'{'],['/v1/license','POST',true,'[]'],['/v1/license','POST',true,'{}'],['/v1/license/status','POST',true,'{}'],['/v1/license/status','POST',true,'{"jti":"not-a-uuid"}'],['/v1/license','POST',true,'x'.repeat(1025)]]){
      const r=await fetch(base+route,{method,headers:auth?{authorization:'Bearer local-api-key'}:{},body});values.push({status:r.status,allow:r.headers.get('allow'),data:await r.json()});
    }
    unavailable=true;const r=await fetch(base+'/healthz');values.push({status:r.status,data:await r.json()});results.push(values);
    await new Promise(resolve=>server.close(resolve));
  }
  assert.deepEqual(results[1],results[0]);assert.equal(results[1].at(-1).status,503);
});

test('issuer actual PostgreSQL transactions preserve activation, rotation, binding and revocation',{skip:!databaseUrl},async t=>{
  const admin=new pg.Pool({connectionString:databaseUrl}), pools=[], schemas=[], servers=[];t.after(async()=>{for(const server of servers)await new Promise(resolve=>server.close(resolve));for(const pool of pools)await pool.end();for(const schema of schemas)await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await admin.end();});
  const summaries=[];
  for(const [index,mod]of [old,next].entries()){
    const schema=`issuer_ts_${randomUUID().replaceAll('-','')}`;await admin.query(`CREATE SCHEMA ${schema}`);schemas.push(schema);
    const pool=new pg.Pool({connectionString:databaseUrl,options:`-c search_path=${schema}`});pools.push(pool);await pool.query(mod.schemaSql);
    const identity={customerId:'local-customer',instanceId:randomUUID(),applicationId:'claude-gateway'};
    const credential=await mod.createClientCredential(pool,identity);
    await assert.rejects(mod.createClientCredential(pool,identity),{code:'client_credential_already_exists',status:409});
    const issuer=new mod.LicenseIssuer({pool,config,privateKey:keys.privateKey});const binding=await issuer.authenticate(credential.api_key);assert(binding);
    const code=await mod.createActivationCode(pool,{...identity,usersLimit:3,accountsLimit:5,ttlSec:60,licenseTermSec:3600});
    await assert.rejects(issuer.activate(code.code,{...binding,instance_id:randomUUID()}),{code:'activation_code_binding_mismatch',status:403});
    const server=mod.createIssuerHttpServer({issuer,logger:{error(){}}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));servers.push(server);
    const base=`http://127.0.0.1:${server.address().port}`,headers={authorization:'Bearer '+credential.api_key,'content-type':'application/json'};
    const activation=await fetch(base+'/v1/license',{method:'POST',headers,body:JSON.stringify({authorization_code:code.code})});assert.equal(activation.status,200);const active=await activation.json();const claims=JSON.parse(Buffer.from(active.license.split('.')[1],'base64url'));assert.deepEqual(claims.limits,{users:3,accounts:5});assert.equal(claims.instance_id,identity.instanceId);
    const parts=active.license.split('.');assert(verify('RSA-SHA256',Buffer.from(parts.slice(0,2).join('.')),keys.publicKey,Buffer.from(parts[2],'base64url')));
    await assert.rejects(issuer.activate(code.code,binding),{code:'activation_code_invalid',status:401});
    const refreshed=await issuer.refresh(active.refresh_token,binding);assert.equal(refreshed.license_id,active.license_id);await assert.rejects(issuer.refresh(active.refresh_token,binding),{code:'refresh_token_invalid',status:401});
    const rotations=await Promise.allSettled([issuer.refresh(refreshed.refresh_token,binding),issuer.refresh(refreshed.refresh_token,binding)]);assert.equal(rotations.filter(r=>r.status==='fulfilled').length,1);assert.equal(rotations.filter(r=>r.status==='rejected').length,1);
    const newest=rotations.find(r=>r.status==='fulfilled').value;
    const statusReply=await fetch(base+'/v1/license/status',{method:'POST',headers,body:JSON.stringify({jti:active.license_id})});assert.equal(statusReply.status,200);assert.equal((await statusReply.json()).active,true);
    await mod.revokeIssuerLicense(pool,active.license_id);assert.equal((await issuer.status(active.license_id,binding)).status,'revoked');await assert.rejects(issuer.refresh(newest.refresh_token,binding),{code:'license_revoked',status:403});
    const replacement=await mod.rotateClientCredential(pool,identity);assert.equal(await issuer.authenticate(credential.api_key),null);assert(await issuer.authenticate(replacement.api_key));await mod.revokeClientCredential(pool,identity);assert.equal(await issuer.authenticate(replacement.api_key),null);
    const rows=(await pool.query('SELECT status,users_limit,accounts_limit,revoked_at IS NOT NULL AS revoked FROM issuer_licenses')).rows;
    summaries.push({rows,clients:(await pool.query('SELECT status FROM issuer_clients')).rows,tokens:(await pool.query('SELECT count(*)::integer AS n FROM issuer_refresh_tokens')).rows});

  }
  assert.deepEqual(summaries[1],summaries[0]);
});

test('issuer compatibility CLI uses compiled implementation against actual PostgreSQL',{skip:!databaseUrl},async t=>{
  const admin=new pg.Pool({connectionString:databaseUrl});const schema=`issuer_cli_${randomUUID().replaceAll('-','')}`;await admin.query(`CREATE SCHEMA ${schema}`);t.after(async()=>{await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await admin.end();});
  const identity=['--customer-id','cli-customer','--instance-id',randomUUID()];const env={...process.env,ISSUER_DATABASE_URL:databaseUrl,PGOPTIONS:`-c search_path=${schema}`};
  const entry=new URL('../issuer.mjs',import.meta.url).pathname;
  const call=async args=>JSON.parse((await run(process.execPath,[entry,...args],{env})).stdout);
  const created=await call(['provision-client',...identity]);assert(created.api_key.startsWith('gwk_'));
  const code=await call(['create-code',...identity]);assert(code.code.startsWith('lic_'));
  const rotated=await call(['rotate-client',...identity]);assert.notEqual(rotated.api_key,created.api_key);
  assert.deepEqual(await call(['list']),[]);assert.equal((await call(['revoke-client',...identity])).status,'revoked');
});
