import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { alertsCatalog } from './alerts-catalog.mjs';

export const alertsImports = "import { createAlertsPage } from '/src/pages/alerts/alerts-page.tsx';\n";
export const alertsFactory = `\nconst {AlertsPage:hne,AlertsToast:dne,alertsTabs:tne,alertMetricLabels:rne,alertChannelLabels:e1,alertChannelPresets:o_,defaultAlertRule:mP,defaultAlertChannel:pP,defaultAlertSummary:nne,alertObject:OB,alertRows:Fh,isAlertTab:sne,alertTimestamp:t1,alertDuration:ine,alertMetric:ane,alertOperator:lne,alertSeverity:xP,alertDeliveryTone:one,alertEvent:cne,alertRuleBadge:une} = createAlertsPage();\n`;

export function alertsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of alertsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Alerts boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Alerts boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAlertsPage(source) {
  for (const edit of alertsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return alertsImports + source + alertsFactory;
}
