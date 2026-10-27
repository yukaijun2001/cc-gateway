/** Executes the shipped target navigation and route guards with mock principals.
 * This verifies client branching only; it does not assert remote backend behavior.
 */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { partFileWith } from '../support/parts.mjs';
import { createHooks, reactModule } from '../support/react.mjs';

const jsx = (type, props) => ({ type, props });
const nav = await partFileWith('function tK(e, t, r = {})');
const login = await partFileWith('identifier: e,\n                    email: e,\n                    password: r');
const router = await partFileWith('function Mbe()');
const guards = await Promise.all(['function kbe()', 'function Nbe()', 'function Pbe()'].map(partFileWith));
const admin = { role: 'admin' };
const vendorAdmin = { role: 'vendor', vendor_role: 'admin' };
const vendorStandard = { role: 'vendor', vendor_role: 'standard' };
const accountViewer = { role: 'account_viewer' };
const user = { role: 'user' };
const permissionViewer = { role: 'user', permissions: ['account_pool_view'] };
let current = { user: null, loading: false };
const context = vm.createContext({ n: { jsx, jsxs: jsx }, Or: () => current, Ma: 'Navigate', mc: 'Outlet' });
vm.runInContext(nav.text, context, { filename: nav.file, timeout: 1000 });
for (const guard of guards) vm.runInContext(guard.text, context, { filename: guard.file, timeout: 1000 });
const plain = value => JSON.parse(JSON.stringify(value));
const menu = (actor, view = 'user', enabled = false) => plain(vm.runInContext(`tK(${JSON.stringify(actor)}, ${JSON.stringify(view)}, {openaiFeaturesEnabled:${enabled}})`, context, { timeout: 1000 }));
const paths = groups => groups.flatMap(group => group.items.map(item => item.path));
const title = (actor, view = 'user') => vm.runInContext(`rK(${JSON.stringify(actor)}, ${JSON.stringify(view)})`, context, { timeout: 1000 });

const userPaths = ['/', '/usage', '/logs', '/clients', '/plans', '/billing', '/settings'];
assert.deepEqual(paths(menu(user)), userPaths);
assert.deepEqual(paths(menu(admin, 'user')), userPaths);
assert.deepEqual(paths(menu(accountViewer)), [...userPaths, '/admin/accounts']);
assert.deepEqual(paths(menu(permissionViewer)), [...userPaths, '/admin/accounts']);
const vendorPaths = ['/admin/accounts', '/admin/archived-accounts', '/admin/proxies', '/usage', '/admin/vendor-usage'];
assert.deepEqual(paths(menu(vendorStandard)), vendorPaths);
assert.deepEqual(paths(menu(vendorAdmin)), [...vendorPaths.slice(0, 3), '/admin/vendors', ...vendorPaths.slice(3)]);
assert.equal(title(admin, 'admin'), '管理员控制台');
assert.equal(title(admin, 'user'), '用户控制台');
assert.equal(title(vendorAdmin), '供应商管理员控制台');
assert.equal(title(vendorStandard), '供应商控制台');
assert.equal(title(accountViewer), '账号观察员控制台');
assert.equal(title(user), '用户控制台');
assert.equal(paths(menu(admin, 'admin')).length, 24);
assert.equal(paths(menu(admin, 'admin', true)).length, 25);
assert.equal(paths(menu(admin, 'admin')).includes('/admin/claude-openai-model-mappings'), false);
assert.equal(paths(menu(admin, 'admin', true)).includes('/admin/claude-openai-model-mappings'), true);
for (const path of ['/admin/plans', '/admin/campaigns', '/admin/users', '/admin/system', '/admin/cc-disguise']) assert.ok(paths(menu(admin, 'admin')).includes(path));
console.log('PASS target menu/title: five roles, admin user view, permission-granted viewer, OpenAI feature gate');

const gate = (name, actor, loading = false) => {
  current = { user: actor, loading };
  return plain(vm.runInContext(`${name}()`, context, { timeout: 1000 }));
};
assert.equal(gate('kbe', null).props.to, '/auth');
assert.equal(gate('kbe', user).type, 'Outlet');
assert.equal(gate('kbe', null, true).props.children, 'Loading…');
assert.equal(gate('Nbe', null).type, 'Outlet');
assert.equal(gate('Nbe', user).props.to, '/');
assert.equal(gate('Pbe', vendorAdmin).props.to, '/admin/accounts');
assert.equal(gate('Pbe', vendorStandard).props.to, '/admin/accounts');
assert.equal(gate('Pbe', null).props.to, '/auth');
const guardMatrix = {
  Ebe: [true, false, false, false, false],
  Dbe: [true, true, false, false, false],
  Obe: [true, true, true, true, false],
  Abe: [true, true, true, false, false],
  Tbe: [true, true, true, false, false],
  Pbe: [true, false, false, true, true],
};
for (const [name, expected] of Object.entries(guardMatrix)) {
  const actual = [admin, vendorAdmin, vendorStandard, accountViewer, user].map(actor => gate(name, actor).type === 'Outlet');
  assert.deepEqual(actual, expected, name);
}
assert.equal(gate('Dbe', vendorStandard).props.to, '/admin/accounts');
assert.equal(gate('Obe', permissionViewer).type, 'Outlet');
console.log('PASS target guard matrix: authentication, vendor home redirect, admin/vendor manager/account viewer boundaries');

const routeContext = vm.createContext({ n: { jsx, jsxs: jsx }, p: { useEffect() {} }, Or: () => () => {}, u4: () => () => {} });
const refs = [...router.text.matchAll(/n\.jsx(?:s)?\(([A-Za-z_$][\w$]*),/g)].map(match => match[1]);
for (const name of refs) routeContext[name] ??= name;
routeContext.Lt = 'Route';
routeContext.Ma = 'Navigate';
vm.runInContext(router.text, routeContext, { filename: router.file, timeout: 1000 });
const nodes = [];
function visit(value, parents = []) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) return value.forEach(item => visit(item, parents));
  const type = value.type === 'Route' ? value.props.element?.type : null;
  const next = ['kbe', 'Nbe', 'Pbe', 'Ebe', 'Dbe', 'Obe', 'Abe', 'Tbe'].includes(type) ? [...parents, type] : parents;
  if (value.type === 'Route' && value.props.path) nodes.push({ path: value.props.path, element: value.props.element, guards: next });
  for (const item of Object.values(value.props || {})) visit(item, next);
}
visit(vm.runInContext('Mbe()', routeContext, { timeout: 1000 }));
assert.equal(nodes.length, 46);
assert.equal(new Set(nodes.map(node => node.path)).size, 46);
assert.equal(nodes.filter(node => node.path !== '*').length, 45);
for (const path of ['/checkout/:planId', '/checkout/result', '/admin/vendors/:id', '/admin/proxy-errors/:proxyId']) assert.ok(nodes.some(node => node.path === path), path);
for (const [path, to] of [['/login', '/auth?mode=password-login'], ['/register', '/auth?mode=password-register'], ['/admin/account', '/admin/accounts'], ['*', '/']]) {
  const node = nodes.find(item => item.path === path);
  assert.equal(node.element.type, 'Navigate');
  assert.equal(node.element.props.to, to);
  assert.equal(node.element.props.replace, true);
}
for (const actor of [admin, vendorAdmin, vendorStandard, accountViewer, user]) {
  for (const path of paths(menu(actor, actor === admin ? 'admin' : 'user'))) {
    const route = nodes.find(node => node.path === path);
    assert.ok(route, `menu route ${path}`);
    for (const guard of route.guards) assert.equal(gate(guard, actor).type, 'Outlet', `${actor.role}/${actor.vendor_role ?? '-'} ${guard} ${path}`);
  }
}
console.log('PASS target route tree: 45 concrete/dynamic/redirect paths plus wildcard, every role menu resolves through its real guards');

function descendants(node) {
  if (!node || typeof node !== 'object') return [];
  return [...(node.type ? [node] : []), ...Object.values(node).flatMap(descendants)];
}
for (const actor of [admin, vendorAdmin, vendorStandard, accountViewer, user]) {
  const hooks = createHooks();
  const navigation = [], requests = [];
  const loginContext = vm.createContext({
    n: { jsx, jsxs: jsx }, p: reactModule(hooks.hooks), ai: () => value => navigation.push(value), io() {},
    Q: async (path, init) => { requests.push({ path, init }); return { accessToken: 'test-token', user: actor }; },
    Or: { setState() {} },
  });
  vm.runInContext(login.text, loginContext, { filename: login.file, timeout: 1000 });
  const render = () => hooks.render(() => vm.runInContext('fK()', loginContext, { timeout: 1000 }));
  const initial = descendants(render());
  initial.find(node => node.type === 'input' && node.props.type === 'text').props.onChange({ target: { value: 'test-principal' } });
  initial.find(node => node.type === 'input' && node.props.type === 'password').props.onChange({ target: { value: 'test-password' } });
  await descendants(render()).find(node => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(requests[0].path, '/auth/admin-login');
  assert.equal(requests[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(requests[0].init.body), { identifier: 'test-principal', email: 'test-principal', password: 'test-password' });
  assert.deepEqual(navigation, [actor.role === 'vendor' ? '/admin/accounts' : '/admin']);
}
console.log('PASS target admin-login submit contract and actual role-dependent redirect for five mock principals');
