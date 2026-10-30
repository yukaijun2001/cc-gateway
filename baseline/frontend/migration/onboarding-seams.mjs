import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { onboardingCatalog } from './onboarding-catalog.mjs';
export const onboardingImports = "import { createOnboardingPage } from '/src/pages/onboarding/onboarding.tsx';\nimport { createOnboardingComponents } from '/src/pages/onboarding/onboarding-components.tsx';\nimport { createOnboardingHelpers } from '/src/pages/onboarding/onboarding-runtime-helpers.ts';\n";
export const onboardingFactory = `
const {tN,yte,G0,q0,AT,TT,Ml,v6,K0,Up,PT,MT,bte,aS,LT,sp,ip,ap,Uv,Cte,wte,fte,rp,mte,pte,xte,gte,iS,vte,s6,XZ,QZ,ZZ,mT,pT,eee,I0,eN,dte,hte,Qk,Qj,YZ,n6,Xk,g6,np,ET,DT,OT}=createOnboardingHelpers({zd,La,df});
const {_te,Bte,z0,p6,x6,l_,Ql,Vo,jte}=createOnboardingComponents({Components:{Ck,Pf,Yk,m6,sS,i_,pd,ete,Pl},Vk,Jk,mte,pte,fte,vte,iS,gy,xte,eN,LT,aS,Ml});
const Ste=createOnboardingPage({Components:{Xee,Pl,ite,pd,a_,lte,i_,ste,kT,tp,Zee,ate,f6,jT,tte,wT,ST,Bte,Ck,Ql,Vo,_te,bd,jte,l_},OT,mT,pT,s6,XZ,yte,np,G0,At,Up,eee,wte,DT,ET,MT,K0,PT,df,Zj,sp,ip,ap,Uv,Ml,AT,TT,QZ,ZZ,Cte});
`;
export function onboardingEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of onboardingCatalog){
  const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===entry.name));
  if(matches.length!==1)throw new Error(`Onboarding boundary changed: ${entry.name} (${matches.length} declarations)`);
  const node=matches[0],before=source.slice(node.start,node.end);
  if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error(`Onboarding boundary changed: ${entry.name} (source differs)`);
  edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
 }
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceOnboarding(source){
 for(const edit of onboardingEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
 return onboardingImports+source+onboardingFactory;
}
