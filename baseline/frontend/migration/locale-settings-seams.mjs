import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { localeSettingsCatalog } from './locale-settings-catalog.mjs';

const groups = new Map();
for (const entry of localeSettingsCatalog) {
  if (!entry.module) continue;
  if (!groups.has(entry.module)) groups.set(entry.module, []);
  groups.get(entry.module).push(`${entry.exportName} as ${entry.name}`);
}
export const localeSettingsImports = [...groups].map(([module, names]) => `import { ${names.join(', ')} } from '${module}';`).join('\n') + "\nimport { ConsoleButton as F, ConsoleCheckbox as bt, ConsoleRadio as iA, ConsoleToggle as bi } from '/src/components/console-buttons.tsx';\n";

export function localeSettingsEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of localeSettingsCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`Locale/settings boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Locale/settings boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceLocaleSettings(source) {
  for (const edit of localeSettingsEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return localeSettingsImports + source;
}
