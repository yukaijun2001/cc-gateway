import test from 'node:test';
import assert from 'node:assert/strict';
import { createGenericResourceHandler } from '../dist/routes/generic-resource-http.js';
import { createLegacyGenericResource } from './fixtures/legacy-generic-resource.mjs';
const collections=['groups','users','vendors','outboundProxies','policyTemplates','disguiseTemplates','tlsProfiles','oauthAccounts','clients'];
function fixture({capacityDenied=false,licenseException=false}={}){
 const output=[];
 const state=Object.fromEntries(collections.map(name=>[name,[{id:'item',name:'Original',status:'active'},{id:'other',name:'Other'}]]));
 const store={collection:async c=>structuredClone(state[c]),get:async(c,id)=>structuredClone(state[c].find(x=>x.id===id)??null),insert:async(c,x)=>state[c].push(structuredClone(x)),remove:async(c,id)=>state[c]=state[c].filter(x=>x.id!==id),update:async(c,id,fn)=>{const i=state[c].findIndex(x=>x.id===id);return state[c][i]=fn(state[c][i]);},transact:async fn=>fn(state)};
 const definitions=collections.filter(c=>!['oauthAccounts','clients'].includes(c)).map(c=>['/admin/'+c,c,b=>({id:'created',...b})]);definitions.push(['/groups','groups',b=>({id:'created',...b})]);
 const backend={createGroup:async(_u,b)=>{const row={id:'created',...b};state.groups.push(row);return row;},updateGroup:async(_u,id,b)=>store.update('groups',id,row=>({...row,...b})),deleteGroup:async(_u,id)=>store.remove('groups',id)};
 const deps={store,definitions,backend,json:(_r,status,data)=>output.push(['json',status,structuredClone(data)]),error:(_r,...args)=>output.push(['error',...args]),readJson:async()=>({name:'Changed',password:'example'}),backendError:(_r,e)=>{throw e;},groupView:row=>row,exposed:(_c,rows)=>rows,hashPassword:async text=>'hashed:'+text,withTimestamps:row=>({...row,updated_at:'fixed-date'}),checkLicenseCapacity:async()=>({enforced:capacityDenied||licenseException,allowed:!capacityDenied,limit:1}),assertLicenseCapacityInState:()=>{if(licenseException)throw{status:402,code:'license_limit_exceeded',message:'Capacity exceeded'};}};
 return {deps,state,output};
}
test('generic resource migration preserves rows, status codes, actions, projection and license mutation order',async()=>{
 for(const role of ['admin','user','vendor','account_viewer'])for(const collection of collections.filter(c=>!['oauthAccounts','clients'].includes(c)))for(const suffix of ['','/item','/missing','/item/set-default','/item/clone','/item/password','/item/test','/item/unknown'])for(const method of ['GET','HEAD','POST','PUT','PATCH','DELETE']){
  const old=fixture(),now=fixture(),url=new URL('http://localhost/api/admin/'+collection+suffix+'?page=1&limit=2'),user={id:'actor',role};
  const a=await createLegacyGenericResource(old.deps)({method},{},user,url),b=await createGenericResourceHandler(now.deps)({method},{},user,url);
  assert.deepEqual(b,a,[role,collection,suffix,method].join(' '));assert.deepEqual(now.output,old.output);assert.deepEqual(now.state,old.state);
 }
 for(const options of [{capacityDenied:true},{licenseException:true}]){
  const old=fixture(options),now=fixture(options),url=new URL('http://localhost/api/admin/users');
  await createLegacyGenericResource(old.deps)({method:'POST'},{},{id:'a',role:'admin'},url);
  await createGenericResourceHandler(now.deps)({method:'POST'},{},{id:'a',role:'admin'},url);
  assert.deepEqual(now.output,old.output);assert.deepEqual(now.state,old.state);
 }
 const listed=fixture(),url=new URL('http://localhost/api/admin/users?expand=clients&page=1&limit=50');
 await createGenericResourceHandler(listed.deps)({method:'GET'},{},{id:'actor',role:'admin'},url);
 assert.equal(listed.output[0][2].users.length,2);
 assert.equal(listed.output[0][2].total,2);
});

test('the admin user list hides deleted identities but retains disabled and banned users', async () => {
 const listed=fixture();
 listed.state.users=[
  {id:'old',username:'same',deleted_at:'2026-10-30T00:00:00.000Z',status:'disabled'},
  {id:'active',username:'same',status:'active'},
  {id:'banned',username:'blocked',status:'banned'},
  {id:'disabled',username:'paused',status:'disabled'},
 ];
 await createGenericResourceHandler(listed.deps)({method:'GET'},{},{id:'actor',role:'admin'},new URL('http://localhost/api/admin/users?expand=clients&page=1&limit=50'));
 assert.deepEqual(listed.output[0][2].users.map(row=>row.id),['active','banned','disabled']);
 assert.equal(listed.output[0][2].total,3);
});

test('expanding users returns only their current, safely projected clients', async () => {
 const listed=fixture();
 listed.state.users=[{id:'user-a',username:'a'},{id:'user-b',username:'b'}];
 listed.state.clients=[
  {id:'key-a',owner_user_id:'user-a',token_hash:'secret'},
  {id:'key-b',owner_user_id:'user-b',token_hash:'secret'},
  {id:'deleted-key',owner_user_id:'user-a',deleted_at:'2026-10-30T00:00:00.000Z'},
 ];
 listed.deps.exposed=(collection,rows)=>rows.map(row=>{
  if(collection!=='clients') return row;
  const {token_hash,...safe}=row;
  return safe;
 });
 await createGenericResourceHandler(listed.deps)({method:'GET'},{},{id:'actor',role:'admin'},new URL('http://localhost/api/admin/users?expand=clients&page=1&limit=50'));
 const rows=listed.output[0][2].users;
 assert.deepEqual(rows[0].clients,[{id:'key-a',owner_user_id:'user-a'}]);
 assert.deepEqual(rows[1].clients,[{id:'key-b',owner_user_id:'user-b'}]);
});
