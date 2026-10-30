import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { createAccountCatalog } from './create-account-catalog.mjs';

export const createAccountImports = "import { createCreateAccountDialog } from '/src/pages/accounts/create-account.tsx';\n";
export const createAccountFactory = `\nconst fee = createCreateAccountDialog({ Components: { Yk, hx, Pf },Vk,Jk,s_,La,Qr,wV,Bk,H0,tee,fj,VB,Qp,e6,QF,ZF,L0,LZ,Iv,gT,At,yV,ree,gx,Fv,$0,Yh,Zm,TZ,MZ,F0,oT,Ed,Tf,xT,fx,uee,nee,c3,iee,oee,lee,dee,t6,cee,hee,CV,see,gy,aee,df,Zj });\n`;

export function createAccountEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of createAccountCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`create-account boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`create-account boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceCreateAccount(source) {
  for (const edit of createAccountEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return createAccountImports + source + createAccountFactory;
}
