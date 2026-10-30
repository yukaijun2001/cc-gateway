import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { lifecyclePagesCatalog } from './lifecycle-pages-catalog.mjs';
export const lifecyclePagesImports = "import {createLifecyclePages} from '/src/pages/lifecycle/lifecycle-pages.tsx';\n";
export const lifecyclePagesFactory = `
const {$te,ene,Fte,Ite,Jre,hP,D6,Yv,Rh,fP,up,O6,Yre,Xre,Qre,Zre,ul,Ih,Xv}=createLifecyclePages({Su});
`;
export function lifecyclePagesEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of lifecyclePagesCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`LifecyclePages boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`LifecyclePages boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceLifecyclePages(source){
 for(const edit of lifecyclePagesEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return lifecyclePagesImports+source+lifecyclePagesFactory;
}
