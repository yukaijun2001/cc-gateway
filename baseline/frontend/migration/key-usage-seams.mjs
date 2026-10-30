import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {keyUsageCatalog} from './key-usage-catalog.mjs';
export const keyUsageImports = "import {createKeyUsagePage} from '/src/pages/key-usage/key-usage.tsx';\nimport {j4,S4,bA,FK,$K,CA,k4,HK,UK,zK,GK,Zh,wA,qK,jA,KK,N4,Wr,sl,WK,JK,VK,YK} from '/src/pages/key-usage/key-usage-helpers.ts';\n";
export const keyUsageFactory = '\nconst {KeyUsagePage: XK} = createKeyUsagePage({Components: {f4}});\n';
export function keyUsageEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of keyUsageCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Key usage boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Key usage boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceKeyUsage(source) {
  for(const edit of keyUsageEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return keyUsageImports+source+keyUsageFactory;
}
