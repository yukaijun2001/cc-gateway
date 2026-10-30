import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {adminPlansCatalog} from './admin-plans-catalog.mjs';
export const adminPlansImports = "import {createAdminPlansPages} from '/src/pages/admin-plans/admin-plans.tsx';\nimport {qT,qv,Kv,Wv,Vte,Xte} from '/src/pages/admin-plans/admin-plans-helpers.ts';\n";
export const adminPlansFactory = '\nconst {AdminPlansPage: Wte,AdminSubscriptionsPage: Yte,PlansPricingPage: Qte} = createAdminPlansPages({At,Components: {Jte}});\n';
export function adminPlansEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of adminPlansCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Admin plans boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Admin plans boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceAdminPlans(source) {
  for(const edit of adminPlansEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return adminPlansImports+source+adminPlansFactory;
}
