import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { usageCatalog } from './usage-catalog.mjs';

export const usageImports = "import { createUsagePage } from '/src/pages/usage/usage.tsx';\nimport { SK, kK, Qh, BA, cf, $m, zB, Jp, Dk, y4, NK, vf, b4, _A, C4, EK, DK, OK, yA, AK, w4, Kr, nl, TK, PK, MK, LK, RK } from '/src/pages/usage/usage-helpers.ts';\n";
export const usageFactory = '\nconst { UsagePage: IK } = createUsagePage({ Components: { $B, f4 } });\n';

export function usageEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of usageCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error('Usage boundary changed: ' + entry.name + ' (' + matches.length + ' declarations)');
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error('Usage boundary changed: ' + entry.name + ' (source differs)');
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceUsagePage(source) {
  for (const edit of usageEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return usageImports + source + usageFactory;
}
