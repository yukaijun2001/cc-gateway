import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import vm from'node:vm';import{createHash}from'node:crypto';import{RE2JS}from're2js';
import * as modern from'../../../src/components/system-rewrite.ts';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/console-widgets-before-typescript.json',import.meta.url),'utf8'));
const engine=JSON.parse(fs.readFileSync(new URL('./fixtures/re2-library-before-npm.json',import.meta.url),'utf8'));
const context=vm.createContext({console,JSON,TextEncoder,TextDecoder,Error,Map,Set,ArrayBuffer,Uint8Array,Int32Array,Ye:(object,key,value)=>(Object.defineProperty(object,key,{value,enumerable:true,configurable:true,writable:true}),value)});
vm.runInContext(engine.before+'\n'+fixture.filter(x=>['F4,xy,VJ,g0,YJ,Gm,XJ','Yp','Ed','QJ','ZJ'].includes(x.name)).map(x=>x.before).join('\n')+'\nthis.old={Yp,Ed,QJ,ZJ,xy,Ov};',context);
const old=context.old,plain=value=>JSON.parse(JSON.stringify(value));
const encode=rules=>rules.map(x=>JSON.stringify(x)).join('\n');
const rule=(find,replace,other={})=>({find,replace,...other});
function attempt(fn){try{return{value:plain(fn())};}catch(error){return{error:error.message};}}

test('bundled RE2 baseline remains frozen and npm replacement preserves pattern flags and matcher semantics',()=>{
 assert.equal(createHash('sha256').update(engine.before).digest('hex'),engine.sha256);
 assert.match(fs.readFileSync(new URL('../source/parts/144-yJ.js',import.meta.url),'utf8'),/@version v2\.8\.6/);
 assert.equal(JSON.parse(fs.readFileSync(new URL('../../../package.json',import.meta.url),'utf8')).dependencies.re2js,'2.8.6');
 for(const flags of[0,RE2JS.CASE_INSENSITIVE,RE2JS.MULTILINE,RE2JS.DOTALL])for(const pattern of['a+','(a)(b)?','^prefix:.*$','(中文|abc)','[[:alpha:]]+','\\p{L}+','x*','a{2,4}','[0-9]+','(?:foo|bar)','\\bword\\b'])for(const input of['aaab','ABC ab a','prefix:abc\nprefix:xyz','中文 abc 123','foo word bar','']){
  const run=Engine=>{const compiled=Engine.compile(pattern,flags),matcher=compiled.matcher(input),matches=[];let count=0;while(matcher.find()){if(++count>100)throw Error('non-terminating matcher');matches.push({start:matcher.start(),end:matcher.end(),groups:Array.from({length:compiled.groupCount()+1},(_,i)=>matcher.group(i))});}return matches;};
  assert.deepEqual(attempt(()=>run(RE2JS)),attempt(()=>run(old.Ov)),`${pattern}/${flags} ${input}`);
 }
});

test('typed rewrite parser preserves validations, RE2 unsupported syntax, error text and row limits',()=>{
 const valid=[[],[rule('a','b')],[rule('(a)(b)','$2$$$1',{regex:true})],[rule('^a','b',{regex:true,flags:'im'})],[rule('x','',{enabled:false})]];
 for(const rows of valid){const text=encode(rows);assert.deepEqual(plain(modern.parseSystemRewriteRules(text).map(({compiled,...rest})=>rest)),plain(old.Yp(text).map(({compiled,...rest})=>rest)));}
 const invalid=[null,123,{},'x'.repeat(32769),'bad json','null','[]',encode([{unknown:true,find:'a',replace:'b'}]),encode([rule('','b')]),encode([rule('a'.repeat(1025),'b')]),encode([rule('a',1)]),encode([rule('a','x'.repeat(4097))]),encode([rule('a','b',{name:1})]),encode([rule('a','b',{name:'x'.repeat(81)})]),encode([rule('a','b',{regex:'yes'})]),encode([rule('a','b',{enabled:1})]),encode([rule('a','b',{flags:'gg'})]),encode([rule('a','b',{flags:'u'})]),encode([rule('a','b',{flags:'i'})]),encode([rule('(a)','$2',{regex:true})]),encode([rule('(a)','$0',{regex:true})]),encode([rule('(?=a)','b',{regex:true})]),encode([rule('(?<=a)b','c',{regex:true})]),encode([rule('(','b',{regex:true})]),encode(Array.from({length:33},()=>rule('a','b')))];
 for(const input of invalid)assert.equal(modern.validateSystemRewriteRules(input),old.Ed(input),String(input).slice(0,120));
});

test('append and preview retain ordering, de-duplication, group replacements, blocks and disabled passthrough',()=>{
 const cases=[encode([]),encode([rule('abc','x')]),encode([rule('abc','')]),encode([rule('a','b'),rule('b','c')]),encode([rule('(a)(b)?','$2-$$-$1',{regex:true})]),encode([rule('^prefix:.*$','',{regex:true,flags:'gm'})]),encode([rule('a','b',{regex:true,flags:'i'})]),encode([rule('a','b',{enabled:false})]),old.xy];
 const inputs=['abc abc a Ab','prefix:first\nprefix:second','Is directory a git repo: yes\nfirst token `[[reply_to_current]]`',['abc',{type:'text',text:'abc abc',cache_control:{type:'ephemeral'}},{type:'image',source:'abc'},'a'],null];
 for(const rules of cases)for(const input of inputs)assert.deepEqual(attempt(()=>modern.applySystemRewriteRules(input,rules)),attempt(()=>old.ZJ(input,rules)));
 for(const a of cases)for(const b of cases)assert.deepEqual(attempt(()=>modern.appendSystemRewriteRules(a,b)),attempt(()=>old.QJ(a,b)));
});

test('parser cache and preview resource limits keep original outcomes',()=>{
 const text=encode([rule('a','b')]);assert.equal(modern.parseSystemRewriteRules(text),modern.parseSystemRewriteRules(text));assert.ok(Object.isFrozen(modern.parseSystemRewriteRules(text)));
 for(let i=0;i<140;i++)modern.parseSystemRewriteRules(encode([rule('a'+i,'b')]));
 for(const[input,rules]of[['a'.repeat(2*1024*1024+1),text],['a'.repeat(10001),text],['a'.repeat(600),encode([rule('a','b'.repeat(4096))])]])assert.deepEqual(attempt(()=>modern.applySystemRewriteRules(input,rules)),attempt(()=>old.ZJ(input,rules)));
});
