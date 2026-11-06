import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import {parseAst} from 'rolldown/parseAst';
import {transform} from 'rolldown/utils';
import {assemblePreservedConsole} from '../migration/preserved-console.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const read=relative=>readFileSync(path.join(root,relative),'utf8');
function boundNames(node) {
  if(!node)return [];
  if(node.type==='Identifier')return [node.name];
  if(node.type==='ObjectPattern')return node.properties.flatMap(item=>boundNames(item.value??item.argument));
  if(node.type==='ArrayPattern')return node.elements.flatMap(boundNames);
  if(node.type==='RestElement')return boundNames(node.argument);
  return [];
}
function walk(node,visit,parent=null,key=null) {
  if(!node||typeof node!=='object')return;
  if(node.type)visit(node,parent,key);
  for(const [name,value] of Object.entries(node)) {
    if(['loc','start','end','range'].includes(name))continue;
    if(Array.isArray(value))for(const item of value)walk(item,visit,node,name);
    else if(value&&typeof value==='object')walk(value,visit,node,name);
  }
}
function references(node) {
  const names=new Set();
  walk(node,(current,parent,key)=>{
    if(current.type==='Identifier'&&!(parent?.type==='Property'&&key==='key'&&!parent.computed)&&!(parent?.type==='MemberExpression'&&key==='property'&&!parent.computed))names.add(current.name);
  });
  return names;
}
function canonical(node) {
  if(Array.isArray(node))return node.map(canonical);
  if(!node||typeof node!=='object')return node;
  return Object.fromEntries(Object.entries(node).filter(([key])=>!['start','end','loc','range','raw','parenthesized','extra'].includes(key)).map(([key,value])=>[key,canonical(value)]));
}
function records(source) {
  return parseAst(source).body.flatMap(node=>{
    if(node.type==='ImportDeclaration')return node.specifiers.map(specifier=>({kind:'import',bound:[specifier.local.name],refs:new Set(),source:node.source.value.replace(/^\/src\//,'./'),binding:canonical(specifier)}));
    if(node.type==='VariableDeclaration')return node.declarations.map(declaration=>({kind:node.kind,bound:boundNames(declaration.id),refs:references(declaration.init),declaration:canonical(declaration)}));
    if(node.type==='FunctionDeclaration')return [{kind:'function',bound:boundNames(node.id),refs:references(node.body),declaration:canonical(node)}];
    if(node.type==='ExportNamedDeclaration')return [{kind:'export',declaration:canonical(node)}];
    throw Error(`Unexpected top-level statement in console composition: ${node.type}`);
  });
}
function reachableRecords(source) {
  const all=records(source),reachable=new Set(['Lbe']);
  let changed=true;
  while(changed) {
    changed=false;
    for(const record of all)if(record.bound?.some(name=>reachable.has(name)))for(const name of record.refs)if(!reachable.has(name)){reachable.add(name);changed=true;}
  }
  return all.filter(record=>record.bound?.some(name=>reachable.has(name)));
}
function signatures(list) {
  return list.map(({refs,bound,...rest})=>rest);
}

// This is a test-only projection of the frozen migration assembly. Production
// imports its checked-in TypeScript graph and never runs this transformation.
test('static production composition preserves reachable import aliases, factory arguments and initialization order',()=>{
  const expected=signatures(reachableRecords(assemblePreservedConsole().replace('userRoleBadge: role => b6(role)', 'userRoleBadge: (role, vendorRole) => b6(role, vendorRole)')));
  const production=records(read('src/console-application.tsx'));
  assert.deepEqual(signatures(production.filter(record=>record.kind!=='export')),expected);
  const exports=production.filter(record=>record.kind==='export');
  assert.equal(exports.length,1);
  assert.deepEqual(exports[0].declaration.specifiers.map(specifier=>[specifier.local.name,specifier.exported.name]),[['Lbe','ConsoleApplication']]);
  assert.equal(exports[0].declaration.source,null);
  const source=read('src/console-application.tsx');
  assert.ok(source.includes('createConsoleShell'));
  assert.ok(source.includes('createCreateAccountDialog'));
  assert.ok(source.includes('createOnboardingPage'));
  assert.notDeepEqual(signatures(records(source.replace('Components: { Yk, hx, Pf }','Components: { Yk, hx, Pf: hx }')).filter(record=>record.kind!=='export')),expected,'changing an injected component must be detected');
});

function resolveLocal(owner,specifier) {
  const stripped=specifier.split(/[?#]/)[0];
  if(!stripped.startsWith('.')&&!stripped.startsWith('/src/'))return null;
  const candidate=stripped.startsWith('/src/')?path.join(root,stripped.slice(1)):path.resolve(path.dirname(owner),stripped);
  const file=[candidate,...['.ts','.tsx','.js','.mjs','.json','.css','/index.ts','/index.tsx'].map(extension=>candidate+extension)].find(file=>existsSync(file)&&statSync(file).isFile());
  assert.ok(file,`Unresolved local import ${specifier} from ${path.relative(root,owner)}`);
  return file;
}
const forbiddenPath=file=>/(?:^|\/)src\/source(?:\/|$)|(?:^|\/)test\/fixtures(?:\/|$)|(?:^|\/)scripts\/preserved-console\.mjs$/.test(file);
async function runtimeGraph(entry) {
  const queue=[path.join(root,entry)],visited=new Map();
  while(queue.length) {
    const file=queue.shift();if(visited.has(file))continue;
    const relative=path.relative(root,file).split(path.sep).join('/');
    assert.ok(!forbiddenPath(relative),`Migration baseline entered runtime graph: ${relative}`);
    const source=readFileSync(file,'utf8');
    assert.doesNotMatch(source,/@ts-(?:nocheck|ignore)\b/,`Type checking suppressed in ${relative}`);
    assert.ok(/\.(?:ts|tsx|css|json)$/.test(file)||relative.startsWith('baseline/frontend/public/assets/vendor/'),`Untyped local application module: ${relative}`);
    const dependencies=[];
    if(file.endsWith('.css')) {
      for(const match of source.matchAll(/@import\s+["']([^"']+)["']/g))dependencies.push(match[1]);
    } else if(!file.endsWith('.json')) {
      const output=await transform(file,source,{lang:file.endsWith('.tsx')?'tsx':file.endsWith('.ts')?'ts':'js',jsx:{runtime:'automatic',development:false}});
      assert.equal(output.errors.length,0,relative);
      walk(parseAst(output.code),node=>{
        if(['ImportDeclaration','ExportAllDeclaration','ExportNamedDeclaration'].includes(node.type)&&node.source)dependencies.push(node.source.value);
        if(node.type==='ImportExpression') {assert.equal(node.source.type,'Literal',`Unreviewed computed runtime import: ${relative}`);dependencies.push(node.source.value);}
        if(node.type==='CallExpression'&&node.callee.type==='Identifier'&&node.callee.name==='require') {assert.equal(node.arguments[0]?.type,'Literal',`Unreviewed computed require: ${relative}`);dependencies.push(node.arguments[0].value);}
      });
    }
    visited.set(file,dependencies);
    for(const dependency of dependencies) {
      assert.equal(typeof dependency,'string',relative);
      assert.ok(!dependency.startsWith('virtual:')&&!dependency.startsWith('\0'),`Virtual application dependency: ${relative} -> ${dependency}`);
      const local=resolveLocal(file,dependency);if(local)queue.push(local);
    }
  }
  return visited;
}
test('App and its complete runtime graph use static checked TypeScript without migration baselines or virtual modules',async()=>{
  const graph=await runtimeGraph('src/main.tsx');
  const relative=[...graph.keys()].map(file=>path.relative(root,file).split(path.sep).join('/'));
  assert.ok(relative.includes('src/App.tsx'));
  assert.ok(relative.includes('src/console-application.tsx'));
  assert.ok(relative.filter(file=>/\.tsx?$/.test(file)).length>100,`Unexpectedly short production graph: ${relative.length}`);
  const app=await transform('App.tsx',read('src/App.tsx'),{lang:'tsx',jsx:{runtime:'automatic',development:false}});
  const imports=parseAst(app.code).body.filter(node=>node.type==='ImportDeclaration');
  assert.ok(imports.some(node=>resolveLocal(path.join(root,'src/App.tsx'),node.source.value)===path.join(root,'src/console-application.tsx')));
  assert.ok(!imports.some(node=>String(node.source.value).includes('virtual:')));
});

function scriptInSandbox(relative,bindings,exports) {
  let source=read(relative);
  for(const node of parseAst(source).body.toReversed()) {
    if(node.type==='ImportDeclaration')source=source.slice(0,node.start)+source.slice(node.end);
    else if(node.type==='ExportNamedDeclaration'||node.type==='ExportDefaultDeclaration')source=source.slice(0,node.start)+source.slice(node.declaration?node.declaration.start:node.end);
  }
  source=source.replaceAll('import.meta.dirname',JSON.stringify(path.join(root,'baseline/frontend/migration')));
  const context=vm.createContext({...bindings});
  vm.runInContext(source+`;this.result={${exports.join(',')}};`,context);
  return context.result;
}
test('production asset and input-digest scripts read only production sources and static assets',()=>{
  const accesses=[];
  const observe=value=>{const relative=path.relative(root,String(value)).split(path.sep).join('/');accesses.push(relative);assert.ok(!forbiddenPath(relative),`Build read migration baseline: ${relative}`);assert.ok(!relative.startsWith('../'),relative);};
  const fs={readFileSync(file,...args){observe(file);return readFileSync(file,...args);},readdirSync(file,...args){observe(file);return readdirSync(file,...args);}};
  const {frontendInputDigest}=scriptInSandbox('baseline/frontend/migration/build-inputs.mjs',{...fs,path,createHash},['frontendInputDigest']);
  const digest=frontendInputDigest();assert.match(digest,/^[a-f0-9]{64}$/);assert.equal(frontendInputDigest(),digest);
  assert.ok(accesses.includes('src/console-application.tsx'));
  assert.ok(accesses.includes('src/App.tsx'));
  assert.ok(accesses.includes('baseline/frontend/migration/console-assets.mjs'));
  assert.ok(accesses.includes('src/styles/console.css'));
  const {consoleStaticAssets,consoleAssets}=scriptInSandbox('baseline/frontend/migration/console-assets.mjs',{...fs,path,frontendInputDigest},['consoleStaticAssets','consoleAssets']);
  const assets=consoleStaticAssets();assert.ok(assets.has('favicon.png'));assert.ok(assets.size>1);
  for(const name of assets.keys())assert.match(name,/^(?:favicon\.png|assets\/fonts\.(?:googleapis|gstatic)\.com\/)/);
  const plugin=consoleAssets(),emitted=[];
  plugin.generateBundle.call({getModuleIds(){return [path.join(root,'src/console-application.tsx')];},emitFile(asset){emitted.push(asset);},error(message){throw Error(message);}});
  const manifest=emitted.find(asset=>asset.fileName==='build-manifest.json');assert.ok(manifest);
  const parsed=JSON.parse(manifest.source);assert.equal(parsed.frontend_inputs_sha256,digest);assert.equal(parsed.application_entry,'src/console-application.tsx');assert.equal(parsed.legacy_application_modules,0);
  for(const invalid of ['baseline/frontend/source/parts/001.js','virtual:preserved-console','src/pages/untyped.js'])assert.throws(()=>plugin.generateBundle.call({getModuleIds(){return [invalid.startsWith('virtual:')?invalid:path.join(root,invalid)];},error(message){throw Error(message);},emitFile(){}}),/Legacy console|Untyped application/);
  const vite=read('vite.config.ts');assert.doesNotMatch(vite,/preserved-console|virtual:/);assert.match(vite,/baseline\/frontend\/migration\/console-assets\.mjs/);
  for(const script of ['baseline/frontend/migration/console-assets.mjs','baseline/frontend/migration/build-inputs.mjs'])for(const node of parseAst(read(script)).body)if(node.type==='ImportDeclaration')assert.ok(!/preserved-console|(?:catalog|seams)\.mjs|fixtures|source\//.test(node.source.value),`${script}: ${node.source.value}`);
});
