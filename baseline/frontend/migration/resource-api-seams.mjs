import { parseAst } from 'rolldown/parseAst';

// Only the recorded request expressions change. Render trees, hooks, event
// handlers, permission decisions and response handling stay byte-for-byte intact.
export const resourceImports = `
import { clientResources, groupResources, userResources, licenseResources,
  systemResources, dockerConsoleResources } from '/src/api/resources.ts';
const { status: l9, refresh: o9, offline: c9, online: u9 } = licenseResources;
const { workers: d9, setWorkers: h9 } = systemResources;
const { sessions: qV, restartSession: KV, removeSession: WV, restartContainer: JV,
  ticket: VV, logs: _0, log: YV, blob: QV } = dockerConsoleResources;
`;
function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => walk(child, visit));
    else if (value && typeof value === 'object') walk(value, visit);
  }
}
function replacement(node, source) {
  if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier' || node.callee.name !== 'Q') return null;
  const [path, options] = node.arguments;
  if (!path) return null;
  const text = n => source.slice(n.start, n.end);
  const shape = path.type === 'Literal' ? path.value : path.type === 'TemplateLiteral' ? path.quasis.map(q => q.value.cooked).join('{}') : null;
  if (typeof shape !== 'string' || !/^\/(?:clients(?:[/?]|$)|admin\/(?:clients|groups|users|license|system\/gateway)(?:[/?]|$))/.test(shape)) return null;
  const fail = () => { throw new Error(`Resource API boundary changed: ${text(node)}`); };
  if (node.arguments.length > 2 || options && options.type !== 'ObjectExpression') return fail();
  const props = options?.properties ?? [];
  if (props.some(p => p.type !== 'Property' || p.computed || p.method || !['method', 'body'].includes(p.key.name ?? p.key.value))) return fail();
  const names = props.map(p => p.key.name ?? p.key.value);
  if (new Set(names).size !== names.length) return fail();
  const methodNode = props.find(p => (p.key.name ?? p.key.value) === 'method')?.value;
  if (methodNode && (methodNode.type !== 'Literal' || typeof methodNode.value !== 'string')) return fail();
  const method = methodNode?.value ?? 'GET';
  const body = props.find(p => (p.key.name ?? p.key.value) === 'body')?.value;
  const hasBody = [
    'POST /clients', 'PATCH /clients/{}', 'POST /admin/groups', 'PATCH /admin/groups/{}',
    'POST /admin/groups/clients/{}', 'POST /admin/users/{}/role', 'PATCH /admin/users/{}',
    'POST /admin/users/{}/subscriptions/preview', 'POST /admin/users/{}/subscriptions',
    'POST /admin/users/{}/balance/adjust', 'PUT /admin/license/config',
  ].includes(`${method} ${shape}`);
  if (Boolean(body) !== hasBody) return fail();
  const expressions = path.type === 'TemplateLiteral' ? path.expressions : [];
  const args = expressions.map(text);
  const json = () => {
    if (body?.type !== 'CallExpression' || body.callee.type !== 'MemberExpression' || body.callee.object.name !== 'JSON' || body.callee.property.name !== 'stringify' || body.arguments.length !== 1) return fail();
    return text(body.arguments[0]);
  };
  const call = (resource, name, parameters = args) => `${resource}Resources.${name}(${parameters.join(', ')})`;
  if (shape === '/clients?include_deleted=1' && method === 'GET') return call('client', 'listIncludingDeleted');
  if (shape === '/clients' && method === 'GET') return call('client', 'list');
  if (shape === '/admin/clients/pending' && method === 'GET') return call('client', 'pending');
  if (shape === '/clients' && method === 'POST') return call('client', 'create', [json()]);
  if (shape === '/clients/{}/ips?days=30' && method === 'GET') return call('client', 'ips');
  if (shape === '/clients/{}' && method === 'PATCH') return call('client', 'update', [...args, json()]);
  if (shape === '/clients/{}' && method === 'DELETE') return call('client', 'remove');
  if (shape === '/clients/{}/{}' && method === 'POST') {
    const conditional = expressions[1];
    if (conditional?.type !== 'ConditionalExpression' || conditional.consequent.value !== 'enable' || conditional.alternate.value !== 'disable') return fail();
    return call('client', 'setEnabled', [args[0], text(conditional.test)]);
  }
  for (const action of ['rotate', 'suspend', 'activate']) if (shape === `/clients/{}/${action}` && method === 'POST') return call('client', action);
  for (const action of ['approve', 'reject']) if (shape === `/admin/clients/{}/${action}` && method === 'POST') return call('client', action);
  if (shape === '/admin/groups' && method === 'GET') return call('group', 'list');
  if (shape === '/admin/groups' && method === 'POST' && body) return call('group', 'createSerialized', [text(body)]);
  if (shape === '/admin/groups/{}' && method === 'PATCH' && body) return body.type === 'CallExpression' ? call('group', 'setVendorAssignable', [...args, json()]) : call('group', 'updateSerialized', [...args, text(body)]);
  if (shape === '/admin/groups/{}' && method === 'DELETE') return call('group', 'remove');
  if (shape === '/admin/groups/clients/{}' && method === 'POST') return call('group', 'bindClient', [...args, json()]);
  for (const action of ['ban', 'unban']) if (shape === `/admin/users/{}/${action}` && method === 'POST') return call('user', action);
  if (shape === '/admin/users/{}/subscriptions' && method === 'GET') return call('user', 'subscriptions');
  if (shape === '/admin/users/{}/role' && method === 'POST') return call('user', 'setRole', [...args, json()]);
  if (shape === '/admin/users/{}' && method === 'PATCH') return call('user', 'setPermissions', [...args, json()]);
  if (shape === '/admin/users/{}/subscriptions/preview' && method === 'POST') return call('user', 'previewSubscription', [...args, json()]);
  if (shape === '/admin/users/{}/subscriptions' && method === 'POST') return call('user', 'createSubscription', [...args, json()]);
  if (shape === '/admin/users/{}/balance/adjust' && method === 'POST') return call('user', 'adjustBalance', [...args, json()]);
  if (shape === '/admin/users?{}' && method === 'GET') return call('user', 'list');
  if (shape === '/admin/users?limit=200' && method === 'GET') return call('user', 'list', ['"limit=200"']);
  if (shape === '/admin/license/config' && method === 'GET') return call('license', 'configuration');
  if (shape === '/admin/license/config' && method === 'PUT') return call('license', 'updateConfiguration', [json()]);
  if (shape === '/admin/system/gateway' && method === 'GET') return call('system', 'gateway');
  return fail();
}
export function resourceApiEdits(source) {
  const edits = [];
  walk(parseAst(source), node => {
    const after = replacement(node, source);
    if (after !== null) edits.push({ start: node.start, end: node.end, before: source.slice(node.start, node.end), after });
  });
  return edits.sort((a, b) => a.start - b.start);
}
export function replaceResourceApiCalls(source) {
  const edits = resourceApiEdits(source);
  for (const edit of edits.toReversed()) source = source.slice(0, edit.start) + edit.after + source.slice(edit.end);
  return source;
}
