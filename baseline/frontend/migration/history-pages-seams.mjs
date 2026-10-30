import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { historyPagesCatalog } from './history-pages-catalog.mjs';
export const historyPagesImports = "import {createHistoryPages} from '/src/pages/history/history-pages.tsx';\n";
export const historyPagesFactory = `
const {Lee,Wee,ep,CT}=createHistoryPages({u6,nS,rx,nx,hf,tx});
`;
export function historyPagesEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of historyPagesCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`HistoryPages boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`HistoryPages boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceHistoryPages(source){
 for(const edit of historyPagesEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return historyPagesImports+source+historyPagesFactory;
}
