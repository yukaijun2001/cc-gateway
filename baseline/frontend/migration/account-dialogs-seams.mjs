import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { accountDialogsCatalog } from './account-dialogs-catalog.mjs';

export const accountDialogsImports = "import { createAccountDialogs } from '/src/pages/accounts/dialogs.tsx';\n";
export const accountDialogsFactory = `\nconst { RefreshTokenDialog: DZ, RefreshTokenConfirmation: WF, ArchiveAccountsDialog: JF, BackendSwitchProgressDialog: mee, BulkRefreshProgressDialog: Oee, PolicyOverrideDialog: Aee } = createAccountDialogs({ isErrorAccount: iV, normalizeInferenceBackend: Gi, validateSystemRewriteRules: Ed, PolicyEditor: hx, RequestOptionsEditor: Pf });\n`;

export function accountDialogsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of accountDialogsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`account-dialogs boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`account-dialogs boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAccountDialogs(source) {
  for (const edit of accountDialogsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return accountDialogsImports + source + accountDialogsFactory;
}
