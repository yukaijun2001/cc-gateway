import {createHash} from 'node:crypto';
import {parseAst} from 'rolldown/parseAst';
import {accountSupportCatalog} from './account-support-catalog.mjs';
export const accountSupportImports = "import {iV,bV,RV,HV,UV,zV,VF,YF,XF,OZ,IZ,uT,FZ,$Z,HZ,UZ,dT,hT,zZ,Eee,createAccountSupport} from '/src/pages/accounts/account-support-helpers.ts';\nimport {AccountUsageDial as Dh,AccountDetailValue as qm,AccountDetailStatistic as Oh,AccountNotice as id} from '/src/pages/accounts/account-support.tsx';\n";
export const accountSupportFactory = '\nconst {Zm,F0} = createAccountSupport({At});\n';
export function accountSupportEdits(source) {
  const ast=parseAst(source),edits=[];
  for(const entry of accountSupportCatalog) {
    const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'&&node.id?.name===entry.name||node.type==='VariableDeclaration'&&node.declarations.some(declaration=>declaration.id.type==='Identifier'&&declaration.id.name===entry.name));
    if(matches.length!==1)throw new Error('Account support boundary changed: '+entry.name+' ('+matches.length+' declarations)');
    const node=matches[0],before=source.slice(node.start,node.end);
    if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw new Error('Account support boundary changed: '+entry.name+' (source differs)');
    edits.push({name:entry.name,start:node.start,end:node.end,before,after:''});
  }
  return edits.sort((a,b)=>a.start-b.start);
}
export function replaceAccountSupport(source) {
  for(const edit of accountSupportEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);
  return accountSupportImports+source+accountSupportFactory;
}
