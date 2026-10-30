import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { dockerConsoleCatalog } from './docker-console-catalog.mjs';

export const dockerConsoleImports = "import { createDockerConsolePanels } from '/src/pages/accounts/docker-console-panels.tsx';\n";
// Keep NZ initialized at its original position, before account-detail factories
// capture it. The logs/session/terminal helpers are private to the typed factory.
export const dockerConsoleFactory = 'const { DockerConsole: NZ } = createDockerConsolePanels({ copyText: Tf });';

export function dockerConsoleEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of dockerConsoleCatalog) {
    const names = entry.name.split(',');
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration'
      ? names.includes(node.id?.name)
      : node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && names.includes(declaration.id.name)));
    if (matches.length !== 1) throw new Error(`Docker console boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`Docker console boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: entry.name === 'NZ' ? dockerConsoleFactory : '' });
  }
  return edits.sort((a,b)=>a.start-b.start);
}

export function replaceDockerConsole(source) {
  for (const edit of dockerConsoleEdits(source).toReversed()) source = source.slice(0,edit.start)+edit.after+source.slice(edit.end);
  return dockerConsoleImports+source;
}
