import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { accountDetailsCatalog } from './account-details-catalog.mjs';

export const accountDetailsImports = "import { createAccountDetails } from '/src/pages/accounts/account-details.tsx';\n";
export const accountDetailsFactory = `\nconst { AccountDetails: GZ, AccountDetailsTab: Ph } = createAccountDetails({ Components: { Oh, fT, Dh, qm, qZ, KZ, hx, Pf, id, EZ, JF, WF, r6 }, W4, Qr, La, HZ, zZ, fj, zV, UV, UZ, VF, bV, hT, At, dT, IZ, uT, $Z, FZ, Ed });\n`;

export function accountDetailsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of accountDetailsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`account-details boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`account-details boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAccountDetails(source) {
  for (const edit of accountDetailsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return accountDetailsImports + source + accountDetailsFactory;
}
