import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { metricsCatalog } from './metrics-catalog.mjs';

export const metricsImports = "import { createMetricsPage } from '/src/pages/metrics/metrics-page.tsx';\n";
export const metricsFactory = `\nconst {MetricsPage:Kre,MetricsBody:Wre,MetricsVolumeTable:dP,metricsWindows:qre,metricsLatency:Lh,metricsRate:Z0,metricsCount:ha} = createMetricsPage();\n`;

export function metricsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of metricsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Metrics boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Metrics boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceMetricsPage(source) {
  for (const edit of metricsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return metricsImports + source + metricsFactory;
}
