import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { hostMonitorCatalog } from './host-monitor-catalog.mjs';

export const hostMonitorImports = "import { createHostMonitor } from '/src/pages/host-monitor/host-monitor.tsx';\n";
export const hostMonitorFactory = `\nconst {HostMonitorPage:cbe,KibanaPage:dbe,NetworkQualityPanel:qye,TraceRouteView:Gye,HostSection:Ds,HostGrid:dg,HostNote:cb,HostAlerts:Vye,HostOverview:Yye,HostCpuCores:Xye,HostCpuPanel:Qye,HostMemoryPanel:Zye,HostDiskPanel:tbe,HostNetworkPanel:rbe,HostContainers:sbe,hostHelper_Rye:Rye,hostHelper_Hye:Hye,hostHelper_yu:yu,hostHelper_ok:ok,hostHelper_CI:CI,hostHelper_Uye:Uye,hostHelper_zye:zye,hostHelper_Ns:Ns,hostHelper_ms:ms,hostHelper_Dollarl:$l,hostHelper_ga:ga,hostHelper_Gs:Gs,hostHelper_Hd:Hd,hostHelper_js:js,hostHelper_Kye:Kye,hostHelper_Un:Un,hostHelper_ny:ny,hostHelper_Uw:Uw,hostHelper_ebe:ebe,hostHelper_nbe:nbe,hostHelper_gB:gB,hostHelper_Dp:Dp,hostHelper_ibe:ibe,hostHelper_wI:wI,hostHelper_zw:zw,hostHelper_ube:ube,hostHelper_Iye:Iye,hostHelper_bI:bI,hostHelper_Fye:Fye,hostHelper_Dollarye:$ye,hostHelper_sy:sy,hostHelper_Lx:Lx,hostHelper_iy:iy,hostHelper_go:go,hostHelper_Rx:Rx,hostHelper_Ix:Ix,hostHelper_Wye:Wye,hostHelper_Jye:Jye,hostHelper_Os:Os,hostHelper_jI:jI,hostHelper_abe:abe,hostHelper_SI:SI,hostHelper_kI:kI,hostHelper_NI:NI,hostHelper_lbe:lbe,hostHelper_obe:obe,hostHelper_EI:EI} = createHostMonitor({Chart:as});\n`;

export function hostMonitorEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of hostMonitorCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`HostMonitor boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`HostMonitor boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceHostMonitorPage(source) {
  for (const edit of hostMonitorEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return hostMonitorImports + source + hostMonitorFactory;
}
