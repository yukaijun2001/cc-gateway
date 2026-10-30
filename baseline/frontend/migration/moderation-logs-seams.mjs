import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { moderationLogsCatalog } from './moderation-logs-catalog.mjs';

export const moderationLogsImports = "import { createModerationLogsPage } from '/src/pages/moderation-logs/moderation-logs-page.tsx';\n";
export const moderationLogsFactory = `\nconst {ModerationLogsPage:Hre,defaultModerationFilter:Vv,moderationErrorCodes:Mre,moderationPageSize:lS,moderationPad:cp,moderationTimestamp:Lre,moderationDate:aP,moderationId:lP,moderationTone:Rre,moderationDecision:Ire,moderationCategories:Fre,moderationQuery:$re} = createModerationLogsPage();\n`;

export function moderationLogsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of moderationLogsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`ModerationLogs boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`ModerationLogs boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceModerationLogsPage(source) {
  for (const edit of moderationLogsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return moderationLogsImports + source + moderationLogsFactory;
}
