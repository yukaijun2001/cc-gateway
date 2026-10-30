import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { templatePagesCatalog } from './template-pages-catalog.mjs';
export const templatePagesImports = "import {createTemplatePages} from '/src/pages/templates/template-pages.tsx';\n";
export const templatePagesFactory = `
const {Ote,Mte,ute,IV,FV,$V,sx,kte,Nte,Dte,RT,zv,IT,Gv,Ate,FT,Tte,Pte,$T,ote,cte,Ete}=createTemplatePages({At,zd,La,Qr,Rk,Components:{hx,Pf,f6,a_,Qee,rte,pd,m6,sS,i_}});
`;
export function templatePagesEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of templatePagesCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`TemplatePages boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`TemplatePages boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceTemplatePages(source){
 for(const edit of templatePagesEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return templatePagesImports+source+templatePagesFactory;
}
