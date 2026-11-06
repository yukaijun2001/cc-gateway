import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseAst} from 'rolldown/parseAst';
import {transform} from 'rolldown/utils';
import {resolveAuthMode} from '../../../src/pages/auth/auth-mode.ts';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/authentication-before-typescript.json',import.meta.url),'utf8'));
const path=new URL('../../../src/pages/auth/authentication.tsx',import.meta.url);
const output=await transform(path.pathname,readFileSync(path,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});assert.equal(output.errors.length,0);let code=output.code;
for(const n of parseAst(code).body.toReversed()){if(n.type==='ImportDeclaration')code=code.slice(0,n.start)+code.slice(n.end);else if(n.type==='ExportNamedDeclaration'&&n.declaration)code=code.slice(0,n.start)+code.slice(n.declaration.start);}
const stateNames=[];function scan(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.callee?.object?.name==='p'&&n.init?.callee?.property?.name==='useState')stateNames.push(n.id.elements[0].name);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')scan(v);}scan(parseAst(fixture.find(x=>x.name==='dK').before));
const aliases={bk:'LocaleToggle',aK:'AuthProgress',oK:'AuthEmailIcon',lK:'VerificationCodeInput',cK:'AuthLoadingDot'};
const components=Object.fromEntries(Object.values(aliases).map(name=>[name,props=>React.createElement('div',{'data-component':name},props.children)]));
const plain=x=>typeof x==='function'?'<callback>':Array.isArray(x)?Array.from(x,plain):React.isValidElement(x)?{type:typeof x.type==='string'||typeof x.type==='symbol'?x.type:'<component>',key:x.key,props:plain(x.props)}:x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,plain(v)])):x;
function nodes(n,type){if(Array.isArray(n))return n.flatMap(x=>nodes(x,type));if(!React.isValidElement(n))return[];return[...(n.type===type?[n]:[]),...nodes(n.props.children,type)];}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(modern,patch={},behavior={}){
 const state=[],trace=[],effects=[],timers=[],cleanups=[];let cursor=0;
 const modes=['magic_code','password_login','password_register'];
 const auth={authMethods:behavior.methods??modes,...Object.fromEntries(['fetchAuthMethods','sendCode','verifyCode','completeRegister','passwordLogin','passwordRegister'].map(name=>[name,async(...args)=>{trace.push(['auth',name,...args]);if(behavior.fail)throw Error('failed');if(name==='fetchAuthMethods')return behavior.methods??modes;if(name==='verifyCode')return behavior.verify??{needsUsername:true,verifiedToken:'verified'};}]))};
 // Auth action identifiers are code, independent of form input values.
 auth.passwordLogin=auth['passwordLogin'];auth.passwordRegister=auth['passwordRegister'];
 const params=new URLSearchParams(behavior.query??'');
 const hooks={...React,useState(initial){const i=cursor++;if(!(i in state))state[i]=stateNames[i] in patch?patch[stateNames[i]]:typeof initial==='function'?initial():initial;return[state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;trace.push(['state',stateNames[i],plain(state[i])]);}];},useCallback:fn=>fn,useEffect:fn=>effects.push(fn)};
 const fetch=async(path,options)=>{trace.push(['fetch',path,options]);if(behavior.fetch)return behavior.fetch(path,options);return{ok:true,json:async()=>({value:'Example Console'})};};
 const translate=k=>k,nav=path=>trace.push(['navigate',path]),useAuth=fn=>fn(auth);
 const context=vm.createContext({p:hooks,n:jsx,Fragment:React.Fragment,_jsx:jsx.jsx,_jsxs:jsx.jsxs,_Fragment:React.Fragment,...components,...Object.fromEntries(Object.entries(aliases).map(([a,b])=>[a,components[b]])),yk:()=>translate,useTranslation:()=>translate,Ud:()=>[params],useSearchParams:()=>[params],uK:resolveAuthMode,resolveAuthMode,Or:useAuth,useAuth,ai:()=>nav,useNavigate:()=>nav,fetch,consoleApi:{requestJson:async path=>{const response=await fetch('/api'+path,{credentials:'same-origin'});if(!response.ok)throw Error('Unavailable');return response.json();}},Error,setTimeout(fn,delay){timers.push(fn);trace.push(['timer',delay]);return timers.length;},clearTimeout(id){trace.push(['clear',id]);}});
 vm.runInContext(modern?code+'\nthis.Page=AuthenticationPage;this.load=loadAuthSupportEmail;':fixture.map(x=>x.before).join('\n')+'\nthis.Page=dK;this.load=g4;',context);
 return{state,trace,load:context.load,render(){cursor=0;effects.length=0;return context.Page();},async effects(){for(const fn of effects.splice(0)){const c=fn();if(typeof c==='function')cleanups.push(c);}await settle();},cleanup(){cleanups.splice(0).forEach(fn=>fn());},async tick(){for(const fn of timers.splice(0))fn();await settle();}};
}
function trees(a,b){assert.deepEqual(plain(b),plain(a));assert.equal(renderToStaticMarkup(b),renderToStaticMarkup(a));}
async function compare(patch,behavior,action){const out=[];for(const modern of [false,true]){const h=harness(modern,patch,behavior);await action(h);out.push({state:plain(h.state),trace:plain(h.trace),tree:h.render()});}assert.deepEqual(out[1].state,out[0].state);assert.deepEqual(out[1].trace,out[0].trace);trees(out[0].tree,out[1].tree);}
const event={preventDefault(){}};
test('full public authentication retains all modes/steps/DOM and controls',()=>{for(const f of fixture)assert.equal(createHash('sha256').update(f.before).digest('hex'),f.sha256);for(const o of ['magic','password-login','password-register'])for(const d of ['email','verify','username'])for(const patch of [{O:true,o,d},{O:false,o,d},{O:true,o,d,z:true,M:'failed',P:true,$:true,V:30}])trees(harness(false,patch).render(),harness(true,patch).render());});
test('methods and console branding loading preserve fallback, cancellation and cooldown timers',async()=>{for(const behavior of [{},{methods:[]},{methods:['password_login'],query:'mode=magic'},{fail:true}])await compare({P:true,$:false,V:2},behavior,async h=>{h.render();await h.effects();await h.tick();h.cleanup();});for(const fetch of [async()=>({ok:false}),async()=>({ok:true,json:async()=>({value:1})}),async()=>{throw Error('offline');}])await compare({}, {fetch},async h=>{assert.equal(await h.load(),'');});});
test('password login/register and username completion preserve validation, arguments and navigation',async()=>{for(const o of ['password-login','password-register','magic'])for(const fail of [false,true])for(const value of [{m:' email@example.test ',_:' User ',k:'12345678',S:'verified',y:'invite'},{m:'',_:'',k:''},{m:'email',_:'User',k:'short'}])await compare({O:true,o,d:'username',...value},{fail},async h=>{await nodes(h.render(),'form')[0].props.onSubmit(event);});});
test('magic-code send/verify and resend keep exact arguments and refresh transitions',async()=>{for(const fail of [false,true])await compare({O:true,o:'magic',d:'email',m:' mail@example.test '},{fail},async h=>{await nodes(h.render(),'button').find(n=>n.props.children==='auth.continueWithEmail').props.onClick();});for(const verify of [{needsUsername:true,verifiedToken:'verified'},{user:{id:'u'}}])for(const g of ['123456','123','12 34 56'])await compare({O:true,o:'magic',d:'verify',$:true,m:' mail@example.test ',g},{verify},async h=>{await nodes(h.render(),components.VerificationCodeInput)[0].props.onComplete();});});
test('authentication mode switch keeps reset order and administrator navigation',async()=>{await compare({O:true,o:'magic',M:'failed',g:'123456',P:true,$:true},{},async h=>{nodes(h.render(),'button').find(n=>n.props.children==='auth.passwordRegister').props.onClick();});await compare({O:true},{},async h=>{nodes(h.render(),'button').find(n=>n.props.title==='auth.adminLogin').props.onClick();});});
