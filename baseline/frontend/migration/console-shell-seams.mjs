import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { consoleShellCatalog } from './console-shell-catalog.mjs';

export const consoleShellImports = "import { consoleDialogs as At } from '/src/shell/dialogs.tsx';\nimport { createConsoleShell } from '/src/shell/console-shell.tsx';\n";
export const consoleRouteComponentNames = ['dK','hK','fK','XK','IK','uW','xW','EW','$W','JW','ZW','oJ','hJ','QK','Dee','Kee','Lee','Sbe','Bbe','bbe','Wee','_J','ute','Ste','Ote','Mte','Rte','$te','Kte','Qte','tre','bre','Pre','Hre','Gre','Kre','ene','hne','vne','Kne','cbe','SysMonPage','dbe'];
// Page bindings are read at render time, after every page factory has initialized.
export const consoleShellFactory = 'const { ConsoleRoot: Lbe } = createConsoleShell({ Components: {' + consoleRouteComponentNames.map(name => `get ${name}() { return ${name}; }`).join(',') + '} });';

export function consoleShellEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of consoleShellCatalog) {
    const names = entry.name.split(',');
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration'
      ? names.includes(node.id?.name)
      : node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && names.includes(declaration.id.name)));
    if (matches.length !== 1) throw new Error(`Console shell boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Console shell boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a,b)=>a.start-b.start);
}

export function replaceConsoleShell(source) {
  for (const edit of consoleShellEdits(source).toReversed()) source = source.slice(0,edit.start)+edit.after+source.slice(edit.end);
  return consoleShellImports+source+'\n'+consoleShellFactory+'\n';
}
