import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { vendorsCatalog } from './vendors-catalog.mjs';
export const vendorsImports = "import {createVendorsPage} from '/src/pages/vendors/vendors.tsx';\nimport {createVendorSupport} from '/src/pages/vendors/vendor-support.tsx';\n";
export const vendorsFactory = `
const {Sk,pK,gA,ij,vendorOwnershipLine,gK,vK,BK,_K,yK,bK,ox,Nk,Ek,B4,vA,CK,_4,wK,jK,vB,hbe,DI,OI,BB,fbe,mbe,Op,Yo,xbe,Gw,gbe,qw,vbe,BV,ck,pbe,_B,yB,bB,gf,sj,mK,v4,kk}=createVendorSupport({my,nj});
const _be=createVendorsPage({Components:{ck,dx,_f,yB,bB,_B,pbe},Nk,qw,gbe,v4,Yo,hbe,Op,fbe,mbe,OI,yK,wK,Ek,gf,sj,vbe,ij,BV,ox,kk,mK,bK,jK,vA,_4,my,vendorOwnershipLine,Gw,xbe,BB,DI});
`;
export function vendorsEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of vendorsCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`Vendors boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`Vendors boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceVendors(source){
 for(const edit of vendorsEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return vendorsImports+source+vendorsFactory;
}
