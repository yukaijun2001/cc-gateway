import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
const require=createRequire(new URL('../../src/package.json',import.meta.url));
const yaml=require('js-yaml');
const root=new URL('../../',import.meta.url);
const run=promisify(execFile);

test('Docker retains infrastructure and publishes the API only through nginx',async()=>{
  const compose=yaml.load(await readFile(new URL('docker/compose.yml',root),'utf8'));
  for(const service of ['gateway','web','postgres','issuer-postgres','redis','redpanda','elasticsearch','kibana','issuer','tls-sidecar','account-runtime-controller','docker-metrics-proxy','log-indexer']) assert(compose.services[service],service);
  assert(!compose.services.caddy);
  assert.equal(compose.services.gateway.build.dockerfile,'server/Dockerfile');
  assert.equal(compose.services.gateway.ports,undefined);
  assert.deepEqual(compose.services.gateway.expose,['3000']);
  assert.deepEqual(compose.services.gateway.networks.edge.aliases,['api']);
  assert.equal(compose.services.gateway.environment.JWT_SECRET_FILE,'/run/secrets/jwt_secret');
  assert.equal(compose.services.gateway.environment.ENABLE_DEVELOPMENT_ACCOUNTS,'false');
  assert.equal(compose.services.gateway.environment.POSTGRES_STATE_TABLE,undefined);
  const dockerfile=await readFile(new URL('docker/web.Dockerfile',root),'utf8');
  assert.match(dockerfile,/FROM nginx:1\.27\.5\n/);
  assert.match(dockerfile,/COPY --from=web-build \/build\/dist\//);
});

test('nginx preserves API URI and SSE and serves real static files',async()=>{
  const config=await readFile(new URL('nginx.conf',root),'utf8');
  assert.match(config,/location \^~ \/v1\//);
  assert.match(config,/location ~ \^\/\(api\|v1\)\//);
  assert.match(config,/set \$gateway http:\/\/api:3000/);
  assert.match(config,/proxy_buffering off/);
  assert.match(config,/proxy_read_timeout 960s/);
  assert.match(config,/location \/assets\//);
  assert.match(config,/try_files \$uri =404/);
  assert.match(config,/try_files \$uri \$uri\/ \/index\.html/);
  assert.match(config,/admin\/kibana\//);
  assert(!config.includes("admin/kibana(?:/|$)"));
  assert.match(config,/location \^~ \/assets\/fonts\.googleapis\.com\//);
  assert.match(config,/default_type text\/css/);
});

test('entrypoint loads retained JWT file secret without logging them',async()=>{
  const folder=await mkdtemp(`${tmpdir()}/cc-entrypoint-test-`);
  try {
    const jwt='test-signing-secret-not-for-production';
    await writeFile(`${folder}/jwt`,jwt);
    const env={...process.env,JWT_SECRET_FILE:`${folder}/jwt`};
    for(const key of ['JWT_SECRET','BOOTSTRAP_ADMIN_PASSWORD','POSTGRES_HOST','REDIS_HOST']) delete env[key];
    const {stdout,stderr}=await run(process.execPath,[new URL('docker/entrypoint.mjs',root).pathname,process.execPath,'-e','console.log(JSON.stringify({jwt:process.env.JWT_SECRET.length}))'],{env});
    assert.deepEqual(JSON.parse(stdout),{jwt:jwt.length});
    assert.equal(stderr,'');
    assert(!stdout.includes(jwt));
  } finally {await rm(folder,{recursive:true,force:true});}
});

test('production API has one canonical Dockerfile in server and documented local environment placeholders',async()=>{
  await access(new URL('server/Dockerfile',root));
  await assert.rejects(access(new URL('docker/Dockerfile',root)),{code:'ENOENT'});
  const env=await readFile(new URL('.env.example',root),'utf8');
  for(const key of ['DATABASE_URL','JWT_SECRET','CORS_ORIGINS','VITE_API_PROXY']) assert(env.includes(key+'='));
  assert(env.includes('docker/.env'));
});

test('Docker auxiliary services execute compiled strict TypeScript modules only', async()=>{
  const compose=yaml.load(await readFile(new URL('docker/compose.yml',root),'utf8'));
  for(const [service,module] of [['tls-sidecar','tls-sidecar'],['account-runtime-controller','account-runtime-controller'],['docker-metrics-proxy','docker-metrics-proxy'],['log-indexer','log-indexer']]) {
    assert(compose.services[service].command.includes(`/app/server/dist/runtime/${module}.js`),service);
    assert(!compose.services[service].command.some(item=>item.includes('/app/docker-services/')));
  }
  const controller=await readFile(new URL('server/src/runtime/account-runtime-controller.ts',root),'utf8');
  assert(controller.includes('"/app/server/dist/runtime/account-runtime-worker.js"'));
  const api=await readFile(new URL('server/Dockerfile',root),'utf8');
  assert(!api.includes('docker/services /app/docker-services'));
  for(const module of ['account-runtime-controller','account-runtime-worker','account-runtime-protocol','account-runtime-backend','docker-metrics-proxy','log-indexer']){
    const wrapper=await readFile(new URL(`docker/services/${module}.mjs`,root),'utf8');
    assert(wrapper.includes(`../../server/dist/runtime/${module}.js`));
    assert(wrapper.split('\n').length<10);
  }
});

test('standalone issuer image compiles strict TS while preserving original CLI compatibility',async()=>{
  const dockerfile=await readFile(new URL('docker/license-issuer/Dockerfile',root),'utf8');
  assert(dockerfile.includes('RUN npm run build && npm prune --omit=dev'));
  assert(dockerfile.includes('ENTRYPOINT ["node", "dist/issuer.js"]'));
  const wrapper=await readFile(new URL('docker/license-issuer/issuer.mjs',root),'utf8');
  assert(wrapper.includes("export * from './dist/issuer.js'"));assert(wrapper.includes('runIssuerCli()'));assert(wrapper.split('\n').length<10);
  const config=JSON.parse(await readFile(new URL('docker/license-issuer/tsconfig.json',root),'utf8'));
  assert.equal(config.compilerOptions.strict,true);assert.equal(config.compilerOptions.noUncheckedIndexedAccess,true);
});
