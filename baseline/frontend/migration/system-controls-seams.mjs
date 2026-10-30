import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { systemControlsCatalog } from './system-controls-catalog.mjs';

export const systemControlsImports = "import { createSystemControls } from '/src/pages/system/system-controls.tsx';\n";
export const systemControlsFactory = `\nconst {SettingsFields:$h,moderationCategoryNames:T6,defaultModerationCategoryRules:P6,defaultInboundModeration:_P,InboundModerationSettings:Bne,defaultRequestLogCategories:yP,RequestLogCategorySettings:_ne,ConsoleIdentifierSettings:yne,freezeRuleSetting:bP,maxFreezeRules:r1,maxFreezeMinutes:n1,builtinFreezeRules:bne,defaultFreezeRules:nf,parseFreezeRules:CP,newFreezeRuleId:Cne,FreezeRuleSettings:wne,proxyFailoverSetting:wP,ProxyFailoverSettings:jne} = createSystemControls({PlusIcon:a_,TrashIcon:pd,SaveIcon:nte});\n`;

export function systemControlsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of systemControlsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`SystemControls boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`SystemControls boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceSystemControlsPage(source) {
  for (const edit of systemControlsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return systemControlsImports + source + systemControlsFactory;
}
