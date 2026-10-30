import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { systemHelpersCatalog } from './system-helpers-catalog.mjs';
export const systemHelpersImports = "import {AB,SP,kP,oS,Nne,cS,hp,uS,s1,fp,M6,L6,mp,i1,pp,a1,l1,xp,o1,NP,sf,TB,gp,dS,Zv,eB,ou,Ene,EP,Dne,One,Ane,Tne,Pne,Mne,Lne,Rne,DP,OP,cu,AP,Ine,Fne,TP,PP,fs,$ne,MP,c1,vx,hS,LP,RP,fS,mS,R6,Hne,IP,Une,zne,Gne,vp} from '/src/pages/system/system-helpers.tsx';\n";
export const systemHelpersFactory = "";
export function systemHelpersEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of systemHelpersCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`SystemHelpers boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`SystemHelpers boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceSystemHelpers(source){
 for(const edit of systemHelpersEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return systemHelpersImports+source+systemHelpersFactory;
}
