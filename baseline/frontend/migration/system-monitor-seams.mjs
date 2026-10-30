import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { systemMonitorCatalog } from './system-monitor-catalog.mjs';

export const systemMonitorImports = "import { createSystemMonitor } from '/src/pages/system-monitor/system-monitor.tsx';\n";
export const systemMonitorFactory = `\nconst {SM_CACHE_RANGES,smRatio,smCount,smTokens,smMoney,smMono,smTopColumns,SmTopClientColumns,SmCachePanel,SM_NETWORK_WINDOWS,smMs,smPercent,smBits,smClock,smDuration,smMonoCell,smPeerColumns,SmPeerColumns,smPeerStats,SmRttSeries,smBuildSeries,SmCard,SmNote,SmTcpSection,SmProbeColumns,SmProbeSection,smPickClient,SmNetworkPanel,SM_TABS,smReadTab,SysMonPage,SM_BUCKET_LABELS,SM_STALE_BUCKETS,SmCacheColumns,SmTopAccountColumns,SmCacheSeries,SM_NETWORK_REFRESH_MS,SM_MAX_PROBE_SERIES,SM_SERIES_COLORS,SmPeerEgressColumns,SmRetransSeries,SmRateSeries,smPickUpstream,SM_TAB_KEY} = createSystemMonitor({Chart:as});\n`;

export function systemMonitorEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of systemMonitorCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`SystemMonitor boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`SystemMonitor boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceSystemMonitorPage(source) {
  for (const edit of systemMonitorEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return systemMonitorImports + source + systemMonitorFactory;
}
