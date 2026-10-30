import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {vendorDetailCatalog} from './vendor-detail-catalog.mjs';
export const vendorDetailImports = "import {createVendorDetailPage} from '/src/pages/vendors/vendor-detail.tsx';\n";
export const vendorDetailFactory = '\nconst {VendorDetailPage: bbe} = createVendorDetailPage({Components: {dx,ck},B4,_4,my,ybe,Kw});\n';
export function vendorDetailEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of vendorDetailCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Vendor detail boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Vendor detail boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceVendorDetail(source) {
  for(const edit of vendorDetailEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return vendorDetailImports+source+vendorDetailFactory;
}
