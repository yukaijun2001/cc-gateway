import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { consoleSharedCatalog } from './console-shared-catalog.mjs';
export const consoleSharedImports = "import {createVendorsRoute,jh,lA,Bv,oA,_v,cA,yv,uA,q9,nj,W9,J9,E4,tW,Xee,Qee,sS,i_,wT,Zee,ete,jT,Pl,tte,rte,a_,f6,tp,nte,ste,ite,ST,ate,m6,pd,kT,lte,NT,au,Hv,Kw,ybe} from '/src/components/console-shared.tsx';\n";
export const consoleSharedFactory = `
const Bbe=createVendorsRoute(_be);
`;
export function consoleSharedEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of consoleSharedCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`ConsoleShared boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`ConsoleShared boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceConsoleShared(source){
 for(const edit of consoleSharedEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return consoleSharedImports+source+consoleSharedFactory;
}
