import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { accountDetailPanelsCatalog } from './account-detail-panels-catalog.mjs';

export const accountDetailPanelsImports = "import { createAccountDetailPanels, disguiseSourceBadge as Rk, disguiseTemplateOption as gy, reauthorizationModeLabels as cT } from '/src/pages/accounts/account-detail-panels.tsx';\n";
export const accountDetailPanelsFactory = `\nconst { AccountSessionSlots: qZ, AccountDisguisePanel: KZ, AccountDockerPanel: EZ, ReauthorizeAccountDialog: r6 } = createAccountDetailPanels({ Components: { id, NZ }, At, XF, Tf });\n`;

export function accountDetailPanelsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of accountDetailPanelsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`account-detail-panels boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`account-detail-panels boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAccountDetailPanels(source) {
  for (const edit of accountDetailPanelsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return accountDetailPanelsImports + source + accountDetailPanelsFactory;
}
