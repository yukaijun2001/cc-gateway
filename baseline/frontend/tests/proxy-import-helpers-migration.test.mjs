import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{createHash}from'node:crypto';import vm from'node:vm';
import * as migrated from '../../../src/pages/proxies/import-helpers.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/proxy-import-helpers-before-typescript.json',import.meta.url),'utf8'));
const context=vm.createContext({Date,Set,HV:['http','https','socks4','socks4a','socks5','socks5h']});vm.runInContext(fixture.map(x=>x.before).join('\n')+`\nthis.methods={${fixture.map(x=>x.name).join(',')}};`,context);
const plain=value=>JSON.parse(JSON.stringify(value));
function compare(name,...args){const entry=fixture.find(x=>x.name===name);let before,after;try{before={value:context.methods[name](...args)}}catch(error){before={error:error.message}}try{after={value:migrated[entry.exportName](...args)}}catch(error){after={error:error.message}}assert.deepEqual(plain(after),plain(before))}
test('proxy import helpers preserve frozen source, compatibility, preview filtering, labels and errors',()=>{
 for(const entry of fixture)assert.equal(createHash('sha256').update(entry.before).digest('hex'),entry.sha256);
 const rows=[{}, {id:'p1',scheme:'socks5h'}, {id:' ',scheme:'https'}, {id:'p2',scheme:' HTTPS '}, {id:'p3',scheme:'socks5',compatible:false}, {id:'p4',scheme:'http',inference_backend_compatible:false},{id:'p5',scheme:'unsupported'}];
 for(const backend of['native','docker','unknown']){for(const row of rows)compare('fx',row,backend);compare('fj',rows,backend);compare('gT',{candidates:rows,assignments:rows.map(proxy=>({proxy})),proxy_pool_size:7},backend);compare('gT',{},backend)}
 for(const value of['','healthy','unhealthy','untested','unknown',null,undefined])for(const name of['lee','oee'])compare(name,value);
 for(const value of['short','12345678901234567890','12345678901234567890123456'])compare('cee',value);
 for(const value of[undefined,null,'invalid','2000-01-01','2100-01-01'])compare('xT',{cooldown_until:value});
 for(const count of[0,2,10])for(const limit of[0,3]){const row={name:'Name',host:'localhost',display_url:'http://local',username:'User',bound_accounts:[{name:'Bound'}],bound_account_count:count,bound_account_limit:limit};compare('uee',row);compare('dee',row);compare('hee',row,3)}
 compare('uee',{name:'missing bindings'});compare('dee',{});
});
