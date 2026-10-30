import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {adminKeyUsageCatalog} from './admin-key-usage-catalog.mjs';
export const adminKeyUsageImports = "import {AdminKeyUsagePage as Gre} from '/src/pages/admin-key-usage/admin-key-usage.tsx';\nimport {oP,cP,uP,Ure,zre} from '/src/pages/admin-key-usage/admin-key-usage-helpers.ts';\n";
export const adminKeyUsageFactory = '';
export function adminKeyUsageEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of adminKeyUsageCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Admin key usage boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Admin key usage boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceAdminKeyUsage(source) {
  for(const edit of adminKeyUsageEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return adminKeyUsageImports+source+adminKeyUsageFactory;
}
