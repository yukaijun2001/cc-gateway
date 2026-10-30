import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { systemPageCatalog } from './system-page-catalog.mjs';

export const systemPageImports = "import { createSystemPage } from '/src/pages/system/system-page.tsx';\n";
export const systemPageFactory = `\nconst Kne = createSystemPage({ Components: { kne, vp, Bne, _ne, yne, wne, jne, $h }, AB, AP, Ane, DP, EP, Ene, Fne, Gne, Hne, IP, Ine, L6, LP, Lne, M6, Mne, NP, Nne, OP, PP, Pne, R6, Rne, SP, TB, TP, Tf, Tne, Une, Zv, a1, c1, cS, cu, dS, eB, fS, fp, fs, gp, hp, i1, kP, l1, mS, mp, o1, oS, ou, pp, s1, sf, uS, vx, xp, zne, $ne });\n`;

export function systemPageEdits(source) {
  const ast = parseAst(source), edits = [];
  for (const entry of systemPageCatalog) {
    const matches = ast.body.filter(node => node.type === 'FunctionDeclaration' && node.id?.name === entry.name || node.type === 'VariableDeclaration' && node.declarations.some(declaration => declaration.id.type === 'Identifier' && declaration.id.name === entry.name));
    if (matches.length !== 1) throw new Error(`System/page boundary changed: ${entry.name} (${matches.length} declarations)`);
    const node = matches[0], before = source.slice(node.start, node.end);
    if (createHash('sha256').update(before).digest('hex') !== entry.sha256) throw new Error(`System/page boundary changed: ${entry.name} (source differs)`);
    edits.push({ name: entry.name, start: node.start, end: node.end, before, after: '' });
  }
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceSystemPage(source) {
  for (const edit of systemPageEdits(source).toReversed()) source = source.slice(0, edit.start) + source.slice(edit.end);
  return systemPageImports + source + systemPageFactory;
}
