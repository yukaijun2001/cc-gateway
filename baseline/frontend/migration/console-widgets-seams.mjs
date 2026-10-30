import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { consoleWidgetsCatalog } from './console-widgets-catalog.mjs';
import { re2LibraryCatalog } from './re2-library-catalog.mjs';
export const consoleWidgetsImports = "import { DonutChart as f4, VendorSelect as $B, SystemRewriteEditor as $4, AccountUsageHistory as fT, useAccountModelUsage as W4 } from '/src/components/console-widgets.tsx';\nimport {defaultSystemRewriteRules as F4,defaultSystemRewriteText as xy,parseSystemRewriteRules as Yp,validateSystemRewriteRules as Ed,appendSystemRewriteRules as QJ,applySystemRewriteRules as ZJ} from '/src/components/system-rewrite.ts';\n";
export function consoleWidgetsEdits(source) {
 const ast=parseAst(source),edits=[];
 for(const entry of consoleWidgetsCatalog){const names=entry.name.split(',');const matches=ast.body.filter(node=>node.type==='FunctionDeclaration'?names.includes(node.id?.name):node.type==='VariableDeclaration'&&node.declarations.some(d=>d.id.type==='Identifier'&&names.includes(d.id.name)));if(matches.length!==1)throw Error(`Console widgets boundary changed: ${entry.name} (${matches.length} declarations)`);const node=matches[0],before=source.slice(node.start,node.end);if(createHash('sha256').update(before).digest('hex')!==entry.sha256)throw Error(`Console widgets boundary changed: ${entry.name} (source differs)`);edits.push({name:entry.name,start:node.start,end:node.end,before});}
 const start=source.indexOf(re2LibraryCatalog.start),end=source.indexOf(re2LibraryCatalog.end,start),before=source.slice(start,end);if(start<0||end<=start||createHash('sha256').update(before).digest('hex')!==re2LibraryCatalog.sha256)throw Error('Bundled RE2 boundary changed');edits.push({name:'Bundled RE2',start,end,before});
 return edits.sort((a,b)=>a.start-b.start);
}
export function replaceConsoleWidgets(source){for(const edit of consoleWidgetsEdits(source).toReversed())source=source.slice(0,edit.start)+source.slice(edit.end);return consoleWidgetsImports+source;}
