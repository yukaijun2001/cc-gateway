import { parseAst } from 'rolldown/parseAst';
import { extendedResourceCatalog } from './extended-resource-catalog.mjs';
export const extendedResourceImports = `\nimport { ${[...new Set(extendedResourceCatalog.map(c => c.resource + 'Resources'))].join(', ')} } from '/src/api/extended-resources.ts';\n`;
const keys = new Map(extendedResourceCatalog.map(c => [JSON.stringify([c.shape, c.method, c.body, c.signal]), c]));
function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => walk(child, visit));
    else if (value && typeof value === 'object') walk(value, visit);
  }
}
// These 12 call sites have a separate dynamic path constructor, tracked explicitly
// instead of being silently passed through a falsely "typed" generic request API.
export const dynamicResourceCalls = new Set([
  'Q(sr)', 'Q(nn)', 'Q(Nr)',
  'Q(`${Hp}/${e}?states=failed,slow,disabled&limit=500`)', 'Q(`${Hp}/latest`)', 'Q(`${Hp}/${x}?limit=1`)',
]);
function parseRequest(node, source) {
  const text = n => source.slice(n.start, n.end);
  const fail = () => { throw new Error(`Extended resource API boundary changed: ${text(node)}`); };
  const [path, options] = node.arguments;
  const shape = path?.type === 'Literal' ? path.value : path?.type === 'TemplateLiteral' ? path.quasis.map(q => q.value.cooked).join('{}') : null;
  if (typeof shape !== 'string' || !shape.startsWith('/')) return null;
  if (node.arguments.length > 2 || options && options.type !== 'ObjectExpression') return fail();
  const props = options?.properties ?? [];
  if (props.some(p => p.type !== 'Property' || p.computed || p.method || !['method', 'body', 'signal'].includes(p.key.name ?? p.key.value))) return fail();
  const names = props.map(p => p.key.name ?? p.key.value);
  if (new Set(names).size !== names.length) return fail();
  const methodNode = props.find(p => (p.key.name ?? p.key.value) === 'method')?.value;
  if (methodNode && (methodNode.type !== 'Literal' || typeof methodNode.value !== 'string')) return fail();
  const method = methodNode?.value ?? 'GET';
  const bodyNode = props.find(p => (p.key.name ?? p.key.value) === 'body')?.value;
  const signalNode = props.find(p => (p.key.name ?? p.key.value) === 'signal')?.value;
  const body = bodyNode ? bodyNode.type === 'CallExpression' ? 'json' : bodyNode.type === 'Literal' ? 'literal' : 'serialized' : 'none';
  const catalog = keys.get(JSON.stringify([shape, method, body, Boolean(signalNode)]));
  if (!catalog) return fail();
  const inputs = path.type === 'TemplateLiteral' ? [...path.expressions] : [];
  if (bodyNode) {
    if (body === 'json') {
      if (bodyNode.callee.type !== 'MemberExpression' || bodyNode.callee.computed || bodyNode.callee.object.name !== 'JSON' || bodyNode.callee.property.name !== 'stringify' || bodyNode.arguments.length !== 1) return fail();
      inputs.push(bodyNode.arguments[0]);
    } else inputs.push(bodyNode);
  }
  if (signalNode) inputs.push(signalNode);
  return { catalog, inputs, after: `${catalog.resource}Resources.${catalog.operation}(${inputs.map(text).join(', ')})` };
}
export function extendedResourceEdits(source) {
  const edits = [];
  walk(parseAst(source), node => {
    if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier' || node.callee.name !== 'Q') return;
    const request = parseRequest(node, source);
    if (request) edits.push({ start: node.start, end: node.end, before: source.slice(node.start, node.end), after: request.after,
      inputs: request.inputs.map(input => ({ start: input.start - node.start, end: input.end - node.start })),
      resource: request.catalog.resource, operation: request.catalog.operation });
  });
  return edits.sort((a,b) => a.start-b.start);
}
export function replaceExtendedResourceApiCalls(source) {
  for (const edit of extendedResourceEdits(source).toReversed()) source = source.slice(0, edit.start) + edit.after + source.slice(edit.end);
  return source;
}
