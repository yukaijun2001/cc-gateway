import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { proxyPagesCatalog } from './proxies-catalog.mjs';

export const proxyPagesImports = "import { createProxyPages } from '/src/pages/proxies/proxies.tsx';\n";
export const proxyPagesFactory = `\nconst { OutboundProxiesPage: Kee, ProxyPoolPanel: Uee, ProxyErrorsPanel: Gee, ProxyToast: qee, DeleteProxiesDialog: Ree, proxyErrorWindows: u6, proxyErrorTone: nS, formatProxyErrorTime: rx, sortProxyErrorCounts: nx, proxyErrorPath: d6, PROXY_PAGE_SIZE: BT, formatProxyTime: yT, proxyHealthLabel: Fee, proxyHealthTone: $ee, proxyBindingLabel: Hee, proxyLogLevels: bT, proxySummaryLabel: zee, PROXY_POLL_INTERVAL: WZ, isProxyRunActive: so, proxyRunSummary: Jk, loadProxyRunProblems: JZ, useProxyTestRun: Vk, proxyRunBadge: VZ, ProxyRunProgress: Yk, proxyErrorCategories: hf, proxyErrorSources: tx } = createProxyPages({ confirm: At.confirm });\n`;

export function proxyPagesEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of proxyPagesCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`proxies boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`proxies boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceProxyPages(source) {
  for (const edit of proxyPagesEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return proxyPagesImports + source + proxyPagesFactory;
}
