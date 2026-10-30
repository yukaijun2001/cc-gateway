import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { accountPolicyEditorsCatalog } from './account-policy-editors-catalog.mjs';

export const accountPolicyEditorsImports = "import { createAccountPolicyEditors } from '/src/pages/accounts/policy-editors.tsx';\n";
export const accountPolicyEditorsFactory = `\nconst { AccountPolicyEditor: hx, AccountRequestOptionsEditor: Pf, AccountNumberInput: Hi, AccountOptionToggle: vn, AccountOptionWarning: EV, AccountBetaFlagsInput: DV, AccountHeaderOverride: B0, normalizeDockerSessionLimit: Qp, normalizeAccountBetaFlags: NV, accountProtectedHeaders: OV, accountOptionWarnings: YB } = createAccountPolicyEditors({ SystemRewriteEditor: $4, betaFlagPattern: Q4 });\n`;

export function accountPolicyEditorsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of accountPolicyEditorsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`account-policy-editors boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`account-policy-editors boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAccountPolicyEditors(source) {
  for (const edit of accountPolicyEditorsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return accountPolicyEditorsImports + source + accountPolicyEditorsFactory;
}
