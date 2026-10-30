import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { userEditorCatalog } from './user-editor-catalog.mjs';

const groups = new Map();
for (const entry of userEditorCatalog) {
  if (!entry.module || entry.name === 'Gte') continue;
  if (!groups.has(entry.module)) groups.set(entry.module, []);
  groups.get(entry.module).push(`${entry.exportName} as ${entry.name}`);
  for (const [name, exported] of Object.entries(entry.additionalExports ?? {})) groups.get(entry.module).push(`${exported} as ${name}`);
}
export const userEditorFactory = `\nconst Gte = createUserEditor({ confirm: At.confirm, userRoleBadge: role => b6(role), userPermissionBadges: permissions => C6(permissions), handleUserOperationError: (error, callback) => zi(error, callback) });\n`;
export const userEditorImports = "import { createUserEditor } from '/src/pages/admin-user-editor.tsx';\n" + [...groups].map(([module, names]) => `import { ${names.join(', ')} } from '${module}';`).join('\n') + '\n';

export function userEditorEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of userEditorCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`user-editor boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`user-editor boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceUserEditor(source) {
  for (const edit of userEditorEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return userEditorImports + source + userEditorFactory;
}
