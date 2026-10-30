import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { logExportCatalog } from './log-export-catalog.mjs';

export const logExportImports = "import { createLogExportPage } from '/src/pages/log-export/log-export-page.tsx';\n";
export const logExportFactory = `\nconst {LogExportPage:Pre,LogExportSection:op,LogExportToast:Tre,defaultKafkaFields:rN,fullKafkaFields:Cre,defaultKafkaConfig:N6,kafkaCaptureProfiles:wre,kafkaCaptureLabels:jre,kafkaFieldOptions:Sre,kafkaMandatoryLabels:kre,kafkaProtectionStates:E6,kafkaObject:Ll,normalizeKafkaConfig:rP,normalizeKafkaStatus:Nre,kafkaBrokers:nP,kafkaTimestamp:Q0,kafkaBytes:lp,kafkaCount:sP,kafkaLatency:Ere,kafkaRatio:Dre,kafkaWorkerCount:Ore,kafkaTone:Are,kafkaProtectionLabel:iP} = createLogExportPage();\n`;

export function logExportEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of logExportCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`LogExport boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`LogExport boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceLogExportPage(source) {
  for (const edit of logExportEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return logExportImports + source + logExportFactory;
}
