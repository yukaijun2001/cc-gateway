/** Opt-in real Docker daemon lifecycle, no Claude call and no user credentials. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
test('real Docker account worker start/health/restart/stop/logs/remove is project-isolated',{skip:process.env.RUN_ACCOUNT_RUNTIME_DOCKER_TEST!=='1',timeout:120000},async()=>{
 const ns=`gw-runtime-test-${Date.now()}`,network=`${ns}-net`,tag=`${ns}:test`,controller=`${ns}-controller`,hash='b'.repeat(64),key=randomBytes(32).toString('hex');
 const docker=(...args)=>execFileSync('docker',args,{cwd:root,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();
 let built=false;
 try{
  execFileSync('docker',['build','-q','-t',tag,'-f','-','.'],{cwd:root,encoding:'utf8',stdio:['pipe','pipe','pipe'],input:'FROM claude-gateway:local\nCOPY docker/services /app/docker-services\nCOPY src/backend /app/backend\n'});built=true;
  docker('network','create',network);
  docker('run','-d','--name',controller,'--user','0:0','--network',network,'-p','127.0.0.1::2376','-v','/var/run/docker.sock:/var/run/docker.sock:ro','-e',`ACCOUNT_RUNTIME_CONTROL_TOKEN=${key}`,'-e',`ACCOUNT_RUNTIME_NAMESPACE=${ns}`,'-e',`ACCOUNT_RUNTIME_NETWORK=${network}`,'-e',`ACCOUNT_RUNTIME_IMAGE=${tag}`,tag,'node','/app/docker-services/account-runtime-controller.mjs');
  const binding=JSON.parse(docker('inspect',controller))[0].NetworkSettings.Ports['2376/tcp'][0];
  const base=`http://127.0.0.1:${binding.HostPort}`;
  for(let n=0;n<50;n++){try{if((await fetch(`${base}/healthz`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  const call=async(action='',method='GET')=>{const response=await fetch(`${base}/v1/accounts/${hash}${action?`/${action}`:''}`,{method,headers:{'x-account-runtime-control-token':key}});assert.equal(response.status,200);return response.json();};
  let state=await call('start','POST');assert.equal(state.running,true);assert.equal(state.namespace,ns);assert.equal(state.container_name,`${ns}-account-${hash}`);
  for(let n=0;n<80;n++){state=await call();if(state.ready)break;await new Promise(r=>setTimeout(r,200));}
  assert.equal(state.ready,true);assert.equal(state.health,'healthy');
  const worker=JSON.parse(docker('inspect',state.container_id))[0];assert.equal(worker.Config.Labels['claude-gateway.namespace'],ns);assert.equal(worker.HostConfig.ReadonlyRootfs,true);assert.equal(worker.HostConfig.Init,true);assert.equal(worker.HostConfig.Binds,null);assert.ok(worker.Config.Env.every(v=>!v.includes(key)));assert.equal(worker.Config.User,'node');
  const before=state.started_at;await new Promise(r=>setTimeout(r,20));state=await call('restart','POST');assert.equal(state.running,true);assert.notEqual(state.started_at,before);
  const logs=await call('logs');assert.ok(logs.entries.some(row=>row.message.includes('Account runtime worker listening')));
  state=await call('stop','POST');assert.equal(state.running,false);assert.equal(state.ready,false);
  assert.notEqual(state.exit_code,137,'stop must not need SIGKILL after losing an early SIGTERM');
  // Intentionally do not wait for HTTP readiness between restart and stop.
  // Without an init process, SIGTERM arriving before Node installs its handler
  // can be ignored by PID 1 and consume Docker's full shutdown grace period.
  const quickStopExitCodes=[state.exit_code];
  for(let n=0;n<3;n++){
   state=await call('restart','POST');assert.equal(state.running,true);
   state=await call('stop','POST');assert.equal(state.running,false);
   assert.notEqual(state.exit_code,137,'immediate restart→stop must not force-kill the worker');
   quickStopExitCodes.push(state.exit_code);
  }
  state=await call('remove','POST');assert.equal(state.state,'missing');
  console.log(`Verified real Docker lifecycle, worker HTTP health, readonly/user=node/init=true, project namespace, actual stdout log, and immediate restart→stop exit codes ${quickStopExitCodes.join(',')}. No external Claude inference performed.`);
 }finally{
  try{const own=docker('ps','-aq','--filter',`label=claude-gateway.namespace=${ns}`);if(own)docker('rm','-f',...own.split('\n'));}catch{}
  try{docker('rm','-f',controller);}catch{}
  try{docker('network','rm',network);}catch{}
  if(built)try{docker('image','rm',tag);}catch{}
 }
});
