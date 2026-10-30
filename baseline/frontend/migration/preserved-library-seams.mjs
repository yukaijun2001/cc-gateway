import { parseAst } from 'rolldown/parseAst';

/** Remove bundled dependency implementations; retain all business declarations. */
export function replaceChartLibrary(source) {
  const start = source.indexOf('function I6(e) {');
  const end = source.indexOf('function Uz(e) {', start);
  if (start < 0 || end < start) throw new Error('Original chart dependency boundary changed');
  return source.slice(0, start) + `
import { ResponsiveContainer as zle, LineChart as Mye, CartesianGrid as pz,
  XAxis as Sz, YAxis as kz, Tooltip as pxe, Line as wz } from 'recharts';
` + source.slice(end);
}

export function replaceIconLibrary(source) {
  const start = source.indexOf('const Jee = e =>');
  const end = source.indexOf('    ote = () =>', start);
  if (start < 0 || end < start) throw new Error('Original icon dependency boundary changed');
  const section = source.slice(start, end).replace(/,\s*$/, ';');
  const icons = [];
  for (const node of parseAst(section).body) {
    if (node.type !== 'VariableDeclaration') continue;
    for (const entry of node.declarations) {
      if (entry.init?.type === 'CallExpression' && entry.init.callee.name === 'Vn') {
        const [name, paths] = entry.init.arguments;
        // Keep the exact captured SVG path data instead of replacing icon artwork.
        icons.push(`const ${entry.id.name} = Vn(${JSON.stringify(name.value)}, ${section.slice(paths.start, paths.end)});`);
      }
    }
  }
  if (icons.length !== 23) throw new Error('Original icon inventory changed');
  return source.slice(0, start) + "import { createLucideIcon as Vn } from 'lucide-react';\n" + icons.join('\n') + '\nconst ' + source.slice(end).trimStart();
}
