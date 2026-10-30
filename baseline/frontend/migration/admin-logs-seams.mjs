import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { adminLogsCatalog } from './admin-logs-catalog.mjs';

export const adminLogsImports = "import { createAdminLogsPage } from '/src/pages/admin-logs/admin-logs.tsx';\n";
export const adminLogsFactory = `\nconst {transportPhaseLabels:rre,transportMilliseconds:Jv,transportAddress:Y0,AdminLogsPage:bre,NativeTransportDiagnostics:nre,LogSection:lu,LogValue:fu,LogField:rs,OutboundLogValue:yre,defaultLogFilter:X0,parseLogTimestamp:hre,formatLogTimestamp:QT,truncateLogText:fre,truncateLogPath:mre,logShape:ZT,normalizeLogTimestamp:eP,isTraceSearch:xre,logQuery:gre,formatLogValue:k6,logStatus:tP,responseStatus:Bre,logRewriteReason:cre,padLogNumber:Zo,logDateInput:ure,logDefaults:XT,logBodyLimit:sre,logBlockReasons:ire,logStatuses:are,logBlockSources:lre,logStreamingOptions:ore} = createAdminLogsPage({At,Tf});\n`;

export function adminLogsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of adminLogsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Admin/logs boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Admin/logs boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAdminLogsPage(source) {
  for (const edit of adminLogsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return adminLogsImports + source + adminLogsFactory;
}
