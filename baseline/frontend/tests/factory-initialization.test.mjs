import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transform} from 'rolldown/utils';
import {parseAst} from 'rolldown/parseAst';
import {unboundReferences,browserGlobals} from '../migration/javascript-bindings.mjs';
import {assemblePreservedConsole} from '../migration/preserved-console.mjs';

function checkFactoryDependencies(source){
 const ast=parseAst(source),declarations=new Map();
 function bind(node,position){
  if(!node)return;
  if(node.type==='Identifier')declarations.set(node.name,position);
  if(node.type==='ObjectPattern')for(const property of node.properties)bind(property.value,position);
  if(node.type==='ArrayPattern')for(const element of node.elements)bind(element,position);
 }
 for(const node of ast.body){
  if(node.type==='FunctionDeclaration')bind(node.id,0);
  if(node.type==='ImportDeclaration')for(const specifier of node.specifiers)bind(specifier.local,0);
  if(node.type==='VariableDeclaration')for(const declaration of node.declarations)bind(declaration.id,node.start);
 }
 const failures=[];
 for(const node of ast.body){
  if(node.type!=='VariableDeclaration')continue;
  for(const declaration of node.declarations){
   const initializer=declaration.init;
   if(initializer?.type!=='CallExpression'||!initializer.callee?.name?.startsWith('create'))continue;
   function inspect(value,parent,key){
    if(!value||typeof value!=='object')return;
    // Deferred component getters and callbacks read their binding when invoked.
    if(['FunctionExpression','ArrowFunctionExpression'].includes(value.type))return;
    if(value.type==='Identifier'&&!(parent?.type==='Property'&&key==='key')&&!(parent?.type==='MemberExpression'&&key==='property'&&!parent.computed)){
     const position=declarations.get(value.name);
     if(position===undefined&&!browserGlobals.includes(value.name))failures.push(`${initializer.callee.name} captures undeclared ${value.name}`);
     if(position>node.start)failures.push(`${initializer.callee.name} captures ${value.name} before its declaration`);
    }
    for(const[childKey,child]of Object.entries(value)){
     if(Array.isArray(child))child.forEach(item=>inspect(item,value,childKey));else inspect(child,value,childKey);
    }
   }
   inspect(initializer);
  }
 }
 assert.deepEqual(failures,[]);
}

test('every production factory reads initialized imported/function/variable dependencies',()=>{
 const source=assemblePreservedConsole();checkFactoryDependencies(source);
 assert.ok(source.includes('disguiseTemplateOption as gy'),'shared template formatter stays bound for create-account and onboarding');
});


test('scope audit catches missing imports while respecting block, parameter, destructuring and class bindings',()=>{
 const source=`import {Widget as View} from 'ui'; const {item=unknownDefault}=source; function outer({value: argument},...rest) { var local; if(argument) { let block=rest; local=block; } function nested(){return local+missing;} return {View, nested}; } class Model extends Base { [method]() { return this.value + missingMethod; } } for(const entry of entries){entry.id;} try { throw item; } catch({message}) { log(message); } export {outer};`;
 const names=unboundReferences(parseAst(source)).map(x=>x.name).sort();
 assert.deepEqual(names,['Base','entries','log','method','missing','missingMethod','source','unknownDefault'].sort());
});

test('assembled production console has no unbound identifiers in any page, callback, factory or export',()=>{
 const source=assemblePreservedConsole(),unbound=unboundReferences(parseAst(source),browserGlobals);
 const details=[...new Set(unbound.map(({name,start})=>`${name} at line ${source.slice(0,start).split('\n').length}`))];
 assert.deepEqual(details,[]);
});


test('static TypeScript composition has initialized factories and zero unbound references',async()=>{
 const url=new URL('../../../src/console-application.tsx',import.meta.url),result=await transform(url.pathname,readFileSync(url,'utf8'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
 assert.deepEqual(result.errors,[]);checkFactoryDependencies(result.code);
 assert.deepEqual(unboundReferences(parseAst(result.code),browserGlobals),[]);
});
