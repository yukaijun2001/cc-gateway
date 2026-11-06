import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm';
import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import React from 'react'; import * as jsxRuntime from 'react/jsx-runtime'; import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'rolldown/utils'; import { parseAst } from 'rolldown/parseAst';
import { createOauthAccountsApi } from '../../../src/api/oauth-accounts.ts';
import { createOutboundProxiesApi } from '../../../src/api/outbound-proxies.ts';
import { createDisguiseTemplatesApi } from '../../../src/api/disguise-templates.ts';
import * as access from '../../../src/permissions/console-access.ts';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/account-details-before-typescript.json', import.meta.url), 'utf8'));
const file = new URL('../../../src/pages/accounts/account-details.tsx', import.meta.url);
const transformed = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } }); assert.equal(transformed.errors.length, 0); let source = transformed.code;
for (const node of parseAst(source).body.toReversed()) { if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end); else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start); }
const policy = { account_type: 'max', weight: 1, max_rpm: 100, max_tpm: 2000, max_concurrent: 2, max_sessions: 10, session_ttl_seconds: 300, cooldown_seconds: 10, max_retries: 2, max_daily_req: 0, max_daily_tok: 0, max_daily_cost: 0 };
const options = { clean: { systemRewriteRules: '' } };
const account = { id: 'account-a', name: '账号甲', provider: 'anthropic', auth_kind: 'oauth', status: 'active', health_status: 'healthy', inference_backend: 'native', max_rpm: 100, max_tpm: 2000, max_concurrent: 2, max_sessions: 10, account_type: 'max', options, group_ids: ['g1'], outbound_proxy_id: 'p1', outbound_proxy_name: 'proxy 1', docker_machine_auth_code: 'ABC123', canonical_identity: { email: 'a@local.test' }, subscription_info: { plan: 'max' }, last_used_at: '2026-10-29T01:00:00Z' };
const data = { account, stats: { daily_req: 2, daily_tok: 1000, daily_cost: .025, active_sessions: 1, concurrent: 1, rpm: 2, tpm: 100, cooldown: false, cooldown_remaining_seconds: 0, claude_utilization: { five_hour: { utilization: 20 }, seven_day: { utilization: 5 } } }, recent_errors: [{ id: 'r', created_at: '2026-10-29T02:00:00Z', request_model: 'claude', response_status: 429, block_reason: 'limit', block_source: 'upstream' }], skip_log: [] };
const groups = [{ id: 'g1', name: '甲组' }, { id: 'g2', name: '乙组' }];
const proxies = [{ id: 'p1', name: 'proxy 1' }, { id: 'p2', name: 'proxy 2', bound_account_count: 2, bound_account_limit: 10 }];
const initialFor = (detail = data, tab = 'slots', overrides = {}) => Object.assign([detail, 0, false, null, null, false, null, false, false, ['g1'], policy, policy, tab, options, options, 'p1', 'p1', 'ABC123', 'ABC123', proxies, null, null, null], overrides);
const flush = async () => { for (let index = 0; index < 35; index++) await Promise.resolve(); };
function plain(value, names = new Map()) { if (typeof value === 'function') return '<callback>'; if (Array.isArray(value)) return Array.from(value, item => plain(item, names)); if (React.isValidElement(value)) return { type: names.get(value.type) ?? value.type, key: value.key, props: plain(value.props, names) }; if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, names)])); return value; }
function elements(node, type) { if (Array.isArray(node)) return node.flatMap(item => elements(item, type)); if (!React.isValidElement(node)) return []; return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)]; }
function text(node) { if (Array.isArray(node)) return node.map(text).join(''); if (React.isValidElement(node)) return text(node.props.children); return node == null || typeof node === 'boolean' ? '' : String(node); }
function button(tree, label) { const element = elements(tree, 'button').find(item => text(item.props.children) === label); assert.ok(element, `button ${label}`); return element; }
function markup(node, names) { if (Array.isArray(node)) return node.map(item => markup(item, names)); if (!React.isValidElement(node)) return node; const { children, ...props } = node.props; if (typeof node.type === 'function') return React.createElement('section', { key: node.key, 'data-component': names.get(node.type) }, markup(children, names)); for (const key of ['variant', 'size', 'tone', 'label', 'hint']) delete props[key]; return React.createElement(node.type, { ...props, key: node.key }, markup(children, names)); }
function harness(modern, initial = [], behavior = {}) {
  const refs = []; let refCursor = 0;
  const useRef = value => refs[refCursor++] ?? (refs[refCursor - 1] = { current: value });
  const state = [...initial], trace = [], effects = [], callbacks = [], pending = []; let cursor = 0;
  const useState = value => { const index = cursor++; if (!(index in state)) state[index] = value; return [state[index], next => { state[index] = typeof next === 'function' ? next(state[index]) : next; trace.push(['state', index, state[index]]); }]; };
  const useEffect = (fn, deps) => effects.push({ fn, deps }), useMemo = fn => fn(), useCallback = (fn, deps) => { callbacks.push({ fn, deps }); return fn; };
  const user = 'user' in behavior ? behavior.user : { id: 'admin', role: 'admin' }, useAuth = selector => selector({ user });
  const request = async (path, options) => {
    trace.push(['request', path, options]);
    if (behavior.request) return behavior.request(path, options);
    if (path === '/admin/oauth-accounts/account-a') return behavior.reloadData ?? data;
    if (path.startsWith('/admin/outbound-proxies?')) return { proxies };
    if (path.endsWith('/session-slots')) return { max_sessions: 10, slots: [{ id: 'slot-a' }] };
    if (path.endsWith('/disguise-status')) return { status: 'learned' };
    if (path === '/admin/cc-disguise-templates') return { items: [{ id: 'template-a', name: '原始' }] };
    if (path.endsWith('/refresh')) return { access_token: { masked: 'access***' }, refresh_token: { masked: 'refresh***' }, force_refresh: true, reused_db_token: true, expires_at: '2026-12-01', validity_extended: false };
    if (path.endsWith('/pull-identity')) return { subscription_info: { plan: 'max' } };
    if (path.endsWith('/refresh-usage')) return { access_token_masked: 'access***' };
    return {};
  };
  const transport = { requestJson: request, async requestText() { throw Error('unexpected text'); } };
  const ComponentStubs = Object.fromEntries(['Oh','fT','Dh','qm','qZ','KZ','hx','Pf','id','EZ','JF','WF','r6'].map(name => [name, function ComponentPort() { return null; }]));
  const drawer = function DrawerPort() { return null; }, avatar = function AvatarPort() { return null; }, summary = function SummaryPort() { return null; }, table = function TablePort() { return null; };
  const dependencies = {
    Components: ComponentStubs, W4: (...args) => { trace.push(['modelUsage', ...args]); return { accounts: {}, loading: false }; }, Qr: policy, La: options,
    HZ: () => ({ ...policy }), zZ: (kind, values) => values ?? options, fj: (values, backend) => { trace.push(['filterProxies', backend]); return values; }, zV: values => values, UV: () => null, UZ: (left, right) => JSON.stringify(left) === JSON.stringify(right),
    VF: async (fn, config, force) => { trace.push(['archive', config, force]); if (behavior.archiveError) throw behavior.archiveError; },
    bV: ({ policy, outboundProxyId, policyVisible }) => policyVisible ? { ...policy, outbound_proxy_id: outboundProxyId || null } : { outbound_proxy_id: outboundProxyId || null },
    hT: token => token?.masked ? '已脱敏' : '无', At: { confirm: async (message, config) => { trace.push(['confirm', message, config]); return behavior.confirm !== false; } },
    dT: window => window?.resets_at ?? '', IZ: value => value, uT: value => value, $Z: value => value, FZ: value => value, Ed: value => value === 'invalid-rule' ? 'invalid' : null,
  };
  const shared = {
    Gi: value => value === 'docker' ? 'docker' : 'native', Cd: value => value === 'docker' ? 'Docker' : 'Native', hd: value => value?.plan ?? 'unknown', ux: value => value?.toUpperCase() ?? null, Pk: () => null,
    fo: value => value ?? '-', Zp: value => value ?? '-', Lk: value => `${value ?? 0}秒`, H4: () => null, fd: value => value ?? '', U4: () => '无数据', vu: value => value?.utilization ?? 0, ml: { five_hour: 'blue', seven_day: 'black', fable: 'orange', sonnet: 'green' },
    si: access.isVendor, m4: access.canViewAccountPolicy, p4: access.canEditAccountPolicy, yl: access.isPlatformAdministrator, jk: access.isAccountPolicyHidden, UB: access.isAccountPolicyHiddenError, V9: access.isAccountPolicyReadOnlyError,
    yd: () => trace.push(['hidePolicy']), f9: () => trace.push(['viewPolicy']),
  };
  const context = vm.createContext({ n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, Fragment: React.Fragment, p: { useState, useEffect, useMemo, useCallback, useRef }, Or: useAuth, Q: request, ...shared, ...dependencies, ...ComponentStubs, Error, URLSearchParams, AbortController,
    F: 'button', ConsoleButton: 'button', bt: 'input', ConsoleCheckbox: 'input', he: 'span', ConsoleBadge: 'span', ge: 'input', ConsoleInput: 'input', nt: 'select', ConsoleSelect: 'select', te: 'label', FieldLabel: 'label', bd: drawer, ConsoleDrawer: drawer, XB: avatar, AccountAvatar: avatar, dx: summary, AccountUsageSummary: summary, Sr: table, ConsoleTable: table,
    oauthAccountsResources: createOauthAccountsApi(transport), outboundProxiesResources: createOutboundProxiesApi(transport), disguiseTemplatesResources: createDisguiseTemplatesApi(transport),
    dependencies, window: { setTimeout(fn, delay) { trace.push(['timer', delay]); pending.push(fn); return 1; }, clearTimeout(id) { trace.push(['clearTimer', id]); } },
  });
  vm.runInContext((modern ? source + '\nconst migrated=createAccountDetails(dependencies);this.methods={GZ:migrated.AccountDetails,Ph:migrated.AccountDetailsTab};' : fixture.map(entry => entry.before).join('\n') + '\nthis.methods={GZ,Ph};'), context);
  const names = new Map(Object.entries(context.methods).map(([key, value]) => [value, key])); for (const [key, value] of Object.entries({ ...ComponentStubs, drawer, avatar, summary, table })) names.set(value, key);
  const props = { accountId: 'account-a', groups, open: true, onClose: () => trace.push(['close']), onChange: () => trace.push(['change']), canSwitchBackend: true, groupSelectionRequired: false, ...behavior.props };
  return { state, trace, effects, callbacks, pending, methods: context.methods, names, components: { ...ComponentStubs, drawer, avatar, summary, table }, props, render() { cursor = 0; refCursor = 0; effects.length = 0; callbacks.length = 0; return context.methods.GZ(props); } };
}
// Proxy choices deliberately moved out of detail loading into a cancellable
// policy-tab effect. Retain the frozen comparison for every other side effect.
function relevantTrace(trace) {
  return trace.filter((row, index) => !(row[0] === 'request' && row[1].startsWith('/admin/outbound-proxies?'))
    && !(row[0] === 'state' && row[1] === 19)
    && !(row[0] === 'filterProxies' && trace[index - 1]?.[0] === 'request' && trace[index - 1][1].startsWith('/admin/outbound-proxies?')))
    .map(row => row[0] === 'request' && row[2] && Object.keys(row[2]).length === 1 && 'signal' in row[2] ? [row[0], row[1], undefined] : row);
}
const currentCopy = value => JSON.parse(JSON.stringify(value).replaceAll('直属子账号上的号 · 仅查看；修改由该供应商操作。', '只读查看；修改由账号归属人操作。'));
function compare(before, after, left, right, label) { assert.deepEqual(currentCopy(plain(right, after.names)), currentCopy(plain(left, before.names)), `${label}: full props/tree`); assert.equal(currentCopy(renderToStaticMarkup(markup(right, after.names))), currentCopy(renderToStaticMarkup(markup(left, before.names))), `${label}: HTML`); assert.deepEqual(plain(relevantTrace(after.trace)), plain(relevantTrace(before.trace)), `${label}: side effects`); }

test('account details freezes full active implementation including disabled-account delete and unchanged tab DOM', () => {
  assert.equal(fixture.length, 2); for (const entry of fixture) assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
  assert.ok(fixture[0].before.includes('purgeDisabledAccount'));
  const before = harness(false), after = harness(true); for (const active of [true, false]) compare(before, after, before.methods.Ph({ active, children: '策略' }), after.methods.Ph({ active, children: '策略' }), 'tab');
});

test('details preserve closed/loading/error/read-only and every editable tab render with policy and provider gates', () => {
  const details = [data, { ...data, account: { ...account, status: 'disabled', disabled_at: '2026-10-28', health_status: 'token_error', inference_backend: 'docker' }, skip_log: [{ at: '2026-10-29', reason: 'rpm', count: 3 }] }, { ...data, account: { ...account, provider: 'openai', auth_kind: 'api_key' } }, { ...data, account: { ...account, oauth_credential_kind: 'long_lived_access' } }, { ...data, account: { ...account, oauth_credential_kind: 'session_access', si_token_info: { expires_at: '2026-12-01', role: 'test' }, si_auto_refresh_available: true, si_auto_refresh_error: 'old error' } }];
  for (const detail of details) for (const tab of ['slots', 'disguise', 'policy', 'groups', 'errors', 'runtime']) for (const readOnly of [false, true]) {
    const initial = initialFor(detail, tab), before = harness(false, initial, { props: { readOnly } }), after = harness(true, initial, { props: { readOnly } }); compare(before, after, before.render(), after.render(), `${tab}/${readOnly}`);
  }
  for (const initial of [[], initialFor(null), initialFor(null, 'slots', { 2: true }), initialFor(null, 'slots', { 3: 'offline' })]) { const before = harness(false, initial), after = harness(true, initial); compare(before, after, before.render(), after.render(), 'unloaded'); }
  for (const user of [{ role: 'vendor', can_view_account_policy: false }, { role: 'vendor', can_edit_account_policy: false }, { role: 'vendor', can_edit_account_policy: true }, { role: 'account_viewer' }]) { const before = harness(false, initialFor(data, 'policy'), { user }), after = harness(true, initialFor(data, 'policy'), { user }); compare(before, after, before.render(), after.render(), 'role'); }
});

test('account detail loading preserves normalization and defers proxy choices until policy opens', async () => {
  for (const failure of [false, new Error('offline'), 'network']) {
    const runs = [];
    for (const modern of [false, true]) {
      const item = harness(modern, [], failure ? { request: () => Promise.reject(failure) } : {}); item.render(); await item.callbacks[0].fn();
      assert.equal(item.state[2], false);
      if (!failure) { assert.deepEqual(plain(item.trace.filter(row => row[0] === 'request').map(row => row[1])), modern ? ['/admin/oauth-accounts/account-a'] : ['/admin/oauth-accounts/account-a', '/admin/outbound-proxies?limit=1000&available_for_binding=1&inference_backend=native&include_proxy_id=p1']); assert.deepEqual(plain(item.state[9]), ['g1']); assert.equal(item.state[17], 'ABC123'); }
      else { assert.equal(item.state[3], failure instanceof Error ? 'offline' : 'Failed to load account'); assert.deepEqual(plain(item.state[19]), []); }
      item.props.open = false; item.render(); item.effects[1].fn(); assert.equal(item.state[0], null); assert.equal(item.state[20], null); runs.push(item);
    }
    compare(runs[0], runs[1], runs[0].render(), runs[1].render(), 'load');
  }
});

test('policy proxy catalog and in-flight detail reads abort on close without applying late data', async () => {
  const item = harness(true, initialFor(data, 'slots')); item.render();
  assert.equal(item.effects[4].fn(), undefined);
  item.state[12] = 'policy'; item.render();
  const cleanup = item.effects[4].fn(); await flush();
  const request = item.trace.find(row => row[0] === 'request');
  assert.equal(request[1], '/admin/outbound-proxies?limit=1000&available_for_binding=1&inference_backend=native&include_proxy_id=p1');
  assert.deepEqual(plain(item.state[19]), proxies);
  cleanup(); assert.equal(request[2].signal.aborted, true);
  let finish, signal;
  const closing = harness(true, [], { request: (_path, opts) => { signal = opts.signal; return new Promise(resolve => { finish = resolve; }); } });
  closing.render(); const stop = closing.effects[1].fn(); stop(); finish(data); await flush();
  assert.equal(signal.aborted, true); assert.equal(closing.state[0], null);
});

test('detail tabs preserve disguise load defaults, backend guards and 6000ms notice cleanup', async () => {
  // Session loading intentionally moved to a cancellable polling effect;
  // its behavior is asserted separately below rather than frozen to one GET.
  for (const tab of ['disguise', 'runtime']) for (const failure of [false, true]) {
    const runs = [];
    for (const modern of [false, true]) { const item = harness(modern, initialFor(data, tab), failure ? { request: () => Promise.reject(new Error('offline')) } : {}); item.render(); item.effects[2].fn(); await flush(); runs.push(item); }
    compare(runs[0], runs[1], runs[0].render(), runs[1].render(), 'lazy load');
  }
  for (const setup of [{ props: { canSwitchBackend: false }, tab: 'runtime' }, { detail: { ...data, account: { ...account, provider: 'openai' } }, tab: 'slots' }]) { const runs = []; for (const modern of [false, true]) { const item = harness(modern, initialFor(setup.detail ?? data, setup.tab), { props: setup.props }); item.render(); item.effects[2].fn(); assert.equal(item.state[12], 'policy'); runs.push(item); } assert.deepEqual(plain(runs[1].trace), plain(runs[0].trace)); }
  const runs = []; for (const modern of [false, true]) { const item = harness(modern, initialFor(data, 'slots', { 4: { scope: 'account-actions', tone: 'ok', message: 'ok' } })); item.render(); const cleanup = item.effects[0].fn(); item.pending[0](); cleanup(); runs.push(item); } assert.deepEqual(plain(runs[1].trace), plain(runs[0].trace));
});

test('session details poll every five seconds, preserve real data on errors and ignore responses after close/account switch', async () => {
  const snapshot = { max_sessions: 10, slots: [{ slot_index: 1, status: 'idle', bound_clients: ['wutong'] }], history: [{ action: 'bound', slot_index: 1 }] };
  let requests = 0;
  const item = harness(true, initialFor(data), { request: async () => {
    if (++requests === 2) throw Error('temporary failure');
    return { ...snapshot, slots: snapshot.slots.map(slot => ({ ...slot, reuse_count: requests - 1 })) };
  } });
  item.render();
  const cleanup = item.effects[3].fn();
  await flush();
  assert.equal(item.state[20].slots[0].reuse_count, 0);
  assert.deepEqual(plain(item.trace.filter(row => row[0] === 'timer')), [['timer', 5000]]);
  item.pending.shift()(); await flush();
  assert.equal(item.state[20].slots[0].bound_clients[0], 'wutong');
  assert.equal(item.state[20].history[0].action, 'bound');
  item.pending.shift()(); await flush();
  assert.equal(item.state[20].slots[0].reuse_count, 2);
  cleanup(); assert.ok(item.trace.some(row => row[0] === 'clearTimer'));

  let resolve;
  const switching = harness(true, initialFor(data), { request: () => new Promise(done => { resolve = done; }) });
  switching.render();
  const stop = switching.effects[3].fn();
  stop(); resolve(snapshot); await flush();
  assert.equal(switching.state[20], null);
  assert.equal(switching.pending.length, 0);
  for (const props of [{ open: false }, { accountId: 'other' }]) {
    switching.props = Object.assign(switching.props, props); switching.render();
    assert.equal(switching.effects[3].fn(), undefined);
  }
});

test('status, identity, usage, clear-error, group and machine-code mutation flows retain payloads, notices and busy release', async () => {
  const scenarios = [
    { label: '停用', tab: 'slots', path: '/admin/oauth-accounts/account-a', body: { status: 'disabled' }, method: 'PATCH' },
    { label: '识别套餐', tab: 'slots', path: '/admin/oauth-accounts/account-a/pull-identity', method: 'POST' },
    { label: '刷新用量', tab: 'slots', path: '/admin/oauth-accounts/account-a/refresh-usage', method: 'POST' },
    { label: '清除错误', tab: 'slots', path: '/admin/oauth-accounts/account-a/clear-error', method: 'POST' },
    { label: '保存分组', tab: 'groups', patch: { 9: ['g2'] }, path: '/admin/oauth-accounts/account-a', body: { group_ids: ['g2'], group_id: 'g2' }, method: 'PATCH' },
    { label: '保存机器码', tab: 'runtime', detail: { ...data, account: { ...account, inference_backend: 'docker' } }, patch: { 17: ' new123 ' }, path: '/admin/oauth-accounts/account-a', body: { docker_machine_auth_code: 'NEW123' }, method: 'PATCH' },
  ];
  for (const scenario of scenarios) for (const fails of [false, true]) {
    const runs = [];
    for (const modern of [false, true]) {
      const behavior = fails ? { request: () => Promise.reject(new Error('mutation denied')) } : {};
      const item = harness(modern, initialFor(scenario.detail ?? data, scenario.tab, scenario.patch), behavior); button(item.render(), scenario.label).props.onClick(); await flush();
      const request = item.trace.find(row => row[0] === 'request'); assert.deepEqual(plain(request), ['request', scenario.path, { method: scenario.method, ...(scenario.body ? { body: JSON.stringify(scenario.body) } : {}) }]); assert.equal(item.state[5], false); assert.equal(item.state[4].tone, fails ? 'err' : 'ok'); runs.push(item);
    }
    compare(runs[0], runs[1], runs[0].render(), runs[1].render(), scenario.label);
  }
});

test('policy save retains vendor filtering, hidden/read-only fallback, group validation and policy/options undo', async () => {
  for (const user of [{ role: 'admin' }, { role: 'vendor', can_edit_account_policy: true }, { role: 'vendor', can_view_account_policy: false }]) for (const failure of [null, Object.assign(new Error('hidden'), { code: 'account_policy_hidden' }), Object.assign(new Error('readonly'), { code: 'account_policy_read_only' })]) {
    const runs = [];
    for (const modern of [false, true]) { const item = harness(modern, initialFor(data, 'policy', { 10: { ...policy, weight: 2 }, 15: 'p2' }), { user, ...(failure ? { request: () => Promise.reject(failure) } : {}) }); button(item.render(), '保存').props.onClick(); await flush(); assert.equal(item.state[5], false); runs.push(item); }
    compare(runs[0], runs[1], runs[0].render(), runs[1].render(), 'policy');
  }
  for (const modern of [false, true]) { const item = harness(modern, initialFor(data, 'groups', { 9: [] }), { props: { groupSelectionRequired: true } }); button(item.render(), '保存分组').props.onClick(); await flush(); assert.equal(item.trace.some(row => row[0] === 'request'), false); assert.equal(item.state[4].message, '账号至少需要绑定一个分组'); }
  const runs = []; for (const modern of [false, true]) { const item = harness(modern, initialFor(data, 'policy', { 10: { ...policy, weight: 2 }, 15: 'p2' })); button(item.render(), '撤销更改').props.onClick(); runs.push(item); } compare(runs[0], runs[1], runs[0].render(), runs[1].render(), 'undo');
});

test('refresh and reauthorization ports preserve force flag, SI text, account reload and template mutation', async () => {
  const runs = [];
  for (const modern of [false, true]) {
    const item = harness(modern, initialFor(data, 'disguise')); let tree = item.render();
    button(tree, '刷新 Token').props.onClick(); tree = item.render(); elements(tree, item.components.WF)[0].props.onConfirm({ force: true }); await flush();
    assert.equal(item.state[4].tone, 'ok'); assert.ok(item.state[4].message.includes('access***'));
    tree = item.render(); elements(tree, item.components.KZ)[0].props.onBind('template-a'); await flush();
    tree = item.render(); elements(tree, item.components.KZ)[0].props.onClear(); await flush();
    tree = item.render(); elements(tree, item.components.r6)[0].props.onSuccess({ account: { status: 'disabled', token_revision: 12 } }); await flush(); assert.ok(item.state[4].message.includes('仍保持停用')); runs.push(item);
  }
  compare(runs[0], runs[1], runs[0].render(), runs[1].render(), 'refresh/template/reauth');
});

test('backend switching, archive and permanent deletion preserve confirmations, rights/disabled gate and callback order', async () => {
  for (const confirm of [false, true]) for (const action of ['backend', 'archive', 'delete']) {
    const runs = [];
    for (const modern of [false, true]) {
      const detail = action === 'delete' ? { ...data, account: { ...account, status: 'disabled' } } : data;
      const item = harness(modern, initialFor(detail, 'runtime'), { confirm }); let tree = item.render();
      if (action === 'backend') button(tree, '切换到 Docker 内置运行时').props.onClick();
      if (action === 'delete') button(tree, '删除').props.onClick();
      if (action === 'archive') { button(tree, '归档').props.onClick(); tree = item.render(); await elements(tree, item.components.JF)[0].props.onConfirm(true); }
      await flush(); assert.equal(item.state[5], false); if (!confirm && action !== 'archive') assert.equal(item.trace.some(row => row[0] === 'request'), false); runs.push(item);
    }
    compare(runs[0], runs[1], runs[0].render(), runs[1].render(), action);
  }
  for (const user of [{ role: 'vendor' }, { role: 'account_viewer' }]) for (const modern of [false, true]) { const item = harness(modern, initialFor({ ...data, account: { ...account, status: 'disabled' } }), { user }); assert.equal(elements(item.render(), 'button').some(node => text(node.props.children) === '删除'), false); }
  for (const modern of [false, true]) { const item = harness(modern, initialFor(data), { archiveError: new Error('archive offline') }); button(item.render(), '归档').props.onClick(); const confirm = elements(item.render(), item.components.JF)[0].props.onConfirm; await assert.rejects(confirm(false), /归档账号失败：archive offline/); assert.equal(item.state[5], false); }
});
