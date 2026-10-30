import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { pageCatalog } from './page-catalog.mjs';

const groups = new Map();
for (const entry of pageCatalog) {
  if (!groups.has(entry.module)) groups.set(entry.module, []);
  groups.get(entry.module).push(`${entry.exportName} as ${entry.name}`);
}
export const pageImports = [...groups].map(([module, bindings]) => `import { ${bindings.join(', ')} } from '/src/pages/${module}';`).join('\n') + '\n';

/** Page extraction fails closed if any reviewed declaration changes. */
export function pageEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of pageCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name);
    if (matches.length !== 1) throw new Error(`Page boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Page boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replacePages(source) {
  for (const edit of pageEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return pageImports + source;
}
