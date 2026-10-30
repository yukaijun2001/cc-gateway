import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { auditCatalog } from './audit-catalog.mjs';

export const auditImports = "import { createAuditPage } from '/src/pages/audit/audit-page.tsx';\n";
export const auditFactory = `\nconst {AuditPage:vne,auditActions:A6,auditAction:gP,auditResourceTypes:fne,defaultAuditFilter:Qv,auditPageSize:mne,auditPad:dp,auditTimestamp:vP,auditResourceId:pne,auditSince:xne,auditUntil:gne,auditJson:BP} = createAuditPage();\n`;

export function auditEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of auditCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Audit boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Audit boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceAuditPage(source) {
  for (const edit of auditEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return auditImports + source + auditFactory;
}
