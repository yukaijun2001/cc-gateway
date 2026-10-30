import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { sharedUiCatalog } from './shared-ui-catalog.mjs';

const groups = new Map();
for (const entry of sharedUiCatalog) {
  if (!entry.module) continue;
  if (!groups.has(entry.module)) groups.set(entry.module, []);
  groups.get(entry.module).push(`${entry.exportName} as ${entry.name}`);
}
export const sharedUiImports = [...groups].map(([module, bindings]) => `import { ${bindings.join(', ')} } from '/src/components/${module}';`).join('\n') + '\n';

/** Extract only the frozen top-level declarations; callers and page markup
 * outside those boundaries remain byte-for-byte unchanged. */
export function sharedUiEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of sharedUiCatalog) {
    const matches = ast.body.filter(node =>
      node.type === 'FunctionDeclaration' && node.id?.name === entry.name ||
      node.type === 'VariableDeclaration' && node.declarations.length === 1 && node.declarations[0].id.type === 'Identifier' && node.declarations[0].id.name === entry.name);
    if (matches.length !== 1) throw new Error(`Shared UI boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Shared UI boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceSharedUi(source) {
  for (const edit of sharedUiEdits(source).toReversed()) source = source.slice(0, edit.start) + edit.after + source.slice(edit.end);
  return sharedUiImports + source;
}
