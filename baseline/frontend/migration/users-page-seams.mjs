import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { usersPageCatalog } from './users-page-catalog.mjs';

const groups = new Map();
for (const entry of usersPageCatalog) {
  if (!entry.module || ['Kte', 'zte', 'b6', 'C6', 'zi'].includes(entry.name)) continue;
  if (!groups.has(entry.module)) groups.set(entry.module, []);
  groups.get(entry.module).push(`${entry.exportName} as ${entry.name}`);
  for (const [name, exported] of Object.entries(entry.additionalExports ?? {})) groups.get(entry.module).push(`${exported} as ${name}`);
}
export const usersPageFactory = `\nconst { UsersPage: Kte, UserClientRow: zte, userRoleBadge: b6, userPermissionBadges: C6, handleUserOperationError: zi } = createUsersPageComponents({ UserEditor: Gte, roleLabels: _6, permissionLabels: UT, alert: At.alert, confirm: At.confirm });\n`;
export const usersPageImports = "import { createUsersPageComponents } from '/src/pages/admin-users.tsx';\n" + [...groups].map(([module, names]) => `import { ${names.join(', ')} } from '${module}';`).join('\n') + '\n';

export function usersPageEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of usersPageCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Users/page boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Users/page boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceUsersPage(source) {
  for (const edit of usersPageEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return usersPageImports + source + usersPageFactory;
}
