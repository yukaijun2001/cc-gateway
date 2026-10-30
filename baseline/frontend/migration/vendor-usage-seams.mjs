import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {vendorUsageCatalog} from './vendor-usage-catalog.mjs';
export const vendorUsageImports = "import {createVendorUsagePage} from '/src/pages/vendor-usage/vendor-usage.tsx';\nimport {Ww,AI,Kp,Cbe,wbe,jbe,ay,cd,Jw} from '/src/pages/vendor-usage/vendor-usage-helpers.ts';\n";
export const vendorUsageFactory = '\nconst {VendorUsagePage: Sbe,UsageStatistic: Ap,UsagePagination: TI} = createVendorUsagePage({Components: {$B},CK});\n';
export function vendorUsageEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of vendorUsageCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Vendor usage boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Vendor usage boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceVendorUsage(source) {
  for(const edit of vendorUsageEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return vendorUsageImports+source+vendorUsageFactory;
}
