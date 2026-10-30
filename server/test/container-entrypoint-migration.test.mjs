import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const original=JSON.parse(await readFile(new URL('./fixtures/container-entrypoint-before-typescript.json',import.meta.url),'utf8'));
const compiled=new URL('../dist/runtime/container-entrypoint.js',import.meta.url).pathname;
const shim=new URL('../../docker/entrypoint.mjs',import.meta.url).pathname;
function environment(overrides={}){const env={...process.env};for(const key of ['DATABASE_URL','POSTGRES_HOST','POSTGRES_PORT','POSTGRES_USER','POSTGRES_DB','POSTGRES_PASSWORD','POSTGRES_PASSWORD_FILE','REDIS_URL','REDIS_HOST','REDIS_PORT','REDIS_PASSWORD','REDIS_PASSWORD_FILE','JWT_SECRET','JWT_SECRET_FILE'])delete env[key];return {...env,...overrides}}
async function fixture(t){const dir=await mkdtemp(path.join(tmpdir(),'container-entry-migration-'));t.after(()=>rm(dir,{recursive:true,force:true}));const frozen=path.join(dir,'before.mjs');await writeFile(frozen,original);return {dir,entries:[frozen,compiled,shim]}}
function run(entry,args=[],env={},onOutput){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,[entry,...args],{env:environment(env),stdio:['ignore','pipe','pipe']});let stdout='',stderr='';const timer=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('child timed out'))},8000);child.stdout.on('data',chunk=>{stdout+=chunk;onOutput?.(child,stdout)});child.stderr.on('data',chunk=>stderr+=chunk);child.once('error',reject);child.once('close',(code,signal)=>{clearTimeout(timer);resolve({code,signal,stdout,stderr})})})}
const inspect="console.log(JSON.stringify({database:process.env.DATABASE_URL??null,redis:process.env.REDIS_URL??null,jwt:process.env.JWT_SECRET??null,args:process.argv.slice(1)}))";
async function compare(entries,args,env){const results=await Promise.all(entries.map(entry=>run(entry,args,env)));assert.deepEqual(results.slice(1),[results[0],results[0]]);return results[0]}

test('container bootstrap preserves file/env precedence, encoding, optional defaults and command arguments',async t=>{
 const {dir,entries}=await fixture(t);const pg=path.join(dir,'pg'),redis=path.join(dir,'redis'),jwt=path.join(dir,'jwt');await writeFile(pg,'  p@ss:/#?中文  \n');await writeFile(redis,'  redis@:?#  \n');await writeFile(jwt,'  fixture-jwt  \n');
 const configured={POSTGRES_HOST:'postgres',POSTGRES_PORT:'5439',POSTGRES_USER:'user@tenant',POSTGRES_DB:'db/a ?中文',POSTGRES_PASSWORD_FILE:pg,REDIS_HOST:'redis',REDIS_PORT:'6381',REDIS_PASSWORD_FILE:redis,JWT_SECRET_FILE:jwt};
 let result=await compare(entries,[process.execPath,'-e',inspect,'arg space','quote"d'],configured);assert.equal(result.code,0);let data=JSON.parse(result.stdout);const database=new URL(data.database),cache=new URL(data.redis);assert.equal(decodeURIComponent(database.password),'p@ss:/#?中文');assert.equal(decodeURIComponent(database.pathname.slice(1)),'db/a ?中文');assert.equal(decodeURIComponent(cache.password),'redis@:?#');assert.equal(data.jwt,'fixture-jwt');assert.deepEqual(data.args,['arg space','quote"d']);
 result=await compare(entries,[process.execPath,'-e',inspect],{...configured,POSTGRES_PASSWORD:' env-pg ',REDIS_PASSWORD:' env-redis ',JWT_SECRET:' env-jwt '});data=JSON.parse(result.stdout);assert.equal(new URL(data.database).password,'env-pg');assert.equal(data.jwt,'env-jwt');
 result=await compare(entries,[process.execPath,'-e',inspect],{...configured,DATABASE_URL:'kept-db-url',REDIS_URL:'kept-cache-url',POSTGRES_PASSWORD_FILE:'/missing',REDIS_PASSWORD_FILE:'/missing'});data=JSON.parse(result.stdout);assert.equal(data.database,'kept-db-url');assert.equal(data.redis,'kept-cache-url');
 result=await compare(entries,[process.execPath,'-e',inspect],{JWT_SECRET:'retain-untrimmed-without-file '});data=JSON.parse(result.stdout);assert.equal(data.database,null);assert.equal(data.redis,null);assert.equal(data.jwt,'retain-untrimmed-without-file ');
 result=await compare(entries,[process.execPath,'-e',inspect],{POSTGRES_HOST:'postgres',POSTGRES_PASSWORD:'p',REDIS_HOST:'redis',REDIS_PASSWORD:'r'});data=JSON.parse(result.stdout);assert.equal(data.database,'postgresql://claude_gateway:p@postgres:5432/claude_gateway');assert.equal(data.redis,'redis://:r@redis:6379/');
});

test('container bootstrap preserves failure ordering, missing command, spawn errors and child exit status',async t=>{
 const {dir,entries}=await fixture(t);
 for(const [args,env,message] of [[[],{},'docker entrypoint needs a command'],[[process.execPath,'-e',inspect],{POSTGRES_HOST:'postgres',POSTGRES_PASSWORD_FILE:path.join(dir,'missing')},'ENOENT'],[[],{JWT_SECRET_FILE:path.join(dir,'missing')},'ENOENT']]){
  const results=await Promise.all(entries.map(entry=>run(entry,args,env)));for(const r of results){assert.equal(r.code,1);assert.equal(r.stdout,'');assert(r.stderr.includes(message))}
 }
 const failed=await compare(entries,['/does-not-exist/container-bootstrap-test'],{});assert.equal(failed.code,1);assert.equal(failed.stderr,'Failed to start application process\n');
 const exited=await compare(entries,[process.execPath,'-e','process.exit(7)'],{});assert.equal(exited.code,7);
});

test('container bootstrap forwards SIGTERM/SIGINT and preserves conventional exit codes',async t=>{
 const {entries}=await fixture(t);
 for(const [signal,code] of [['SIGTERM',143],['SIGINT',130]]){
  for(const entry of entries){let sent=false;const r=await run(entry,[process.execPath,'-e',"console.log('ready');setInterval(()=>{},1000)"],{},(child,out)=>{if(!sent&&out.includes('ready')){sent=true;child.kill(signal)}});assert.equal(r.code,code);assert.equal(r.signal,null);assert.equal(r.stdout,'ready\n');assert.equal(r.stderr,'')}
 }
});

test('container bootstrap remains import-executed and historical flattened Docker shim resolves',async t=>{
 const {dir,entries}=await fixture(t);
 for(let i=0;i<entries.length;i++){const wrapper=path.join(dir,`import-${i}.mjs`);await writeFile(wrapper,`process.argv=[process.execPath,${JSON.stringify(entries[i])},process.execPath,'-e','console.log("import-ran")'];await import(${JSON.stringify(pathToFileURL(entries[i]).href)});`);const result=await run(wrapper);assert.equal(result.code,0);assert.equal(result.stdout,'import-ran\n')}
 const flat=path.join(dir,'app');await mkdir(path.join(flat,'server/dist/runtime'),{recursive:true});await writeFile(path.join(flat,'docker-entrypoint.mjs'),await readFile(shim));await writeFile(path.join(flat,'server/dist/runtime/container-entrypoint.js'),await readFile(compiled));await writeFile(path.join(flat,'server/package.json'),'{"type":"module"}');const result=await run(path.join(flat,'docker-entrypoint.mjs'),[process.execPath,'-e','console.log("flat-ran")']);assert.equal(result.code,0);assert.equal(result.stdout,'flat-ran\n');assert.equal(result.stderr,'');
});
