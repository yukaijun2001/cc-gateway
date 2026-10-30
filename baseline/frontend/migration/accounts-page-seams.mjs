import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { accountsPageCatalog } from './accounts-page-catalog.mjs';

export const accountsPageImports = "import { createAccountsPage } from '/src/pages/accounts/accounts-page.tsx';\n";
export const accountsPageFactory = `\nconst Dee = createAccountsPage({ Components: { u3, d3, XB, c6, _f, $v, da, dx, $B, Tee, r6, JF, GZ, fee, $4, Aee, Oee, WF, mee }, At, Mk, Xp, See, kee, Qr, xy, La, i6, a6, l6, Bee, Eee, fV, W4, uV, pV, vV, Ed, aV, jV, Gi, Cd, xee, Nee, _V, gee, Bf, lV, VF, hd, ux, eS, tS, rS, o6, J4, JB, Zp, fo, R0, Mh, wee, Lk, jee, q4, hV, oV, cV, bee, Cee, Zk, yee, _ee, dj, hj, uf, uj, i3 });\n`;

export function accountsPageEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of accountsPageCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Accounts/page boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Accounts/page boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAccountsPage(source) {
  for (const edit of accountsPageEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return accountsPageImports + source + accountsPageFactory;
}
