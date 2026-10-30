import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'rolldown/utils';
import { parseAst } from 'rolldown/parseAst';
import { assemblePreservedConsole as assembleConsole } from '../migration/preserved-console.mjs';
import { pageCatalog } from '../migration/page-catalog.mjs';
import { pageEdits, pageImports, replacePages } from '../migration/page-seams.mjs';
import { createProfileApi } from '../../../src/api/profile.ts';
const assemblePreservedConsole = options => assembleConsole({ ...options, migrateLocaleSettings: false, migrateGuardsOverlays: false, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });

const fixture = JSON.parse(readFileSync(new URL('./fixtures/pages-before-typescript.json', import.meta.url), 'utf8'));
const modernSources = [];
for (const module of new Set(fixture.map(entry => entry.module))) {
  const file = new URL(`../../../src/pages/${module}`, import.meta.url);
  const transformed = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: module.endsWith('tsx') ? 'tsx' : 'ts', jsx: { runtime: 'automatic', development: false } });
  assert.equal(transformed.errors.length, 0);
  let source = transformed.code;
  // Replace only imports/exports to inject the same hook/router/API dependencies
  // into both independent implementations. The page body is not rewritten.
  for (const node of parseAst(source).body.toReversed()) {
    if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end);
    else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start);
  }
  modernSources.push(source);
}

function plain(value) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, plain);
  if (React.isValidElement(value)) return { type: value.type, key: value.key, props: plain(value.props) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
  return value;
}
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}
function makeHarness(modern, initialState = [], behavior = {}) {
  const state = [...initialState], refs = [], trace = [], timers = [];
  let stateCursor = 0, refCursor = 0;
  const useState = initial => {
    const index = stateCursor++;
    if (!(index in state)) state[index] = initial;
    return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; trace.push(['state', index, state[index]]); }];
  };
  const useRef = initial => {
    const index = refCursor++;
    return refs[index] ??= { current: initial };
  };
  const navigate = target => { trace.push(['navigate', target]); if (behavior.navigateError) throw behavior.navigateError; };
  const token = value => { trace.push(['token', value]); if (behavior.tokenError) throw behavior.tokenError; };
  const useAuth = { setState: value => trace.push(['auth', value]) };
  const profileResources = createProfileApi({
    async requestJson(path, options) {
      trace.push(['request', path, options]);
      return behavior.request ? behavior.request() : { access_token: 'local-test-token', user: { role: 'admin' } };
    },
    async requestText() { throw new Error('unexpected text request'); },
  });
  const context = vm.createContext({
    n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs,
    p: { useState, useRef }, useState, useRef, ai: () => navigate, useNavigate: () => navigate,
    io: token, setAccessToken: token, Or: useAuth, useAuth, profileResources, Error,
    setTimeout(callback, delay) { trace.push(['timer', delay]); timers.push(callback); },
  });
  const bindings = fixture.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',');
  vm.runInContext((modern ? modernSources.join('\n') : fixture.map(entry => entry.before).join('\n')) + `\nthis.methods={${bindings}};`, context);
  return { state, trace, timers,
    render(name, props) { stateCursor = 0; refCursor = 0; return context.methods[name](props); },
    flushTimers() { while (timers.length) timers.shift()(); },
  };
}
function assertTrees(before, after, label) {
  assert.deepEqual(plain(after), plain(before), `${label}: element props/order/keys`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${label}: rendered HTML`);
}

test('named pages replace exactly six frozen declarations and preserve every route and unrelated byte', () => {
  const before = assemblePreservedConsole({ migratePages: false });
  const edits = pageEdits(before);
  assert.equal(edits.length, 6);
  assert.deepEqual(pageCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) {
    assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
    assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before);
  }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  const after = assemblePreservedConsole();
  assert.equal(after, pageImports + expected);
  assert.doesNotThrow(() => parseAst(after));
  for (const entry of fixture) assert.equal(after.includes(entry.before), false, entry.name);
  assert.ok(after.includes('element: n.jsx(fK, {})'));
  assert.ok(after.includes("from '/src/pages/admin-login.tsx'"));
});

test('page extraction refuses missing, modified or duplicate declarations', () => {
  const before = assemblePreservedConsole({ migratePages: false });
  for (const entry of fixture) {
    assert.throws(() => replacePages(before.replace(entry.before, '')), /Page boundary changed/);
    assert.throws(() => replacePages(before.replace(entry.before, entry.before + '\n' + entry.before)), /Page boundary changed|already been declared/);
    assert.throws(() => replacePages(before.replace(entry.before, entry.before.replace('{', '{/* changed */'))), /Page boundary changed/);
  }
});

test('administrator login preserves exact markup across initial, entered, failed and loading states', () => {
  for (const initial of [[], ['', '', '', false], ['管理员@example.test', 'password', '', false], ['admin', '', 'Invalid credentials', false], [' spaced ', ' p&<" ', '', true], ['', '', '请求失败', true]]) {
    const before = makeHarness(false, initial), after = makeHarness(true, initial);
    assertTrees(before.render('fK'), after.render('fK'), 'admin login');
    for (const harness of [before, after]) {
      const inputs = elements(harness.render('fK'), 'input');
      inputs[0].props.onChange({ target: { value: 'new-user' } });
      inputs[1].props.onChange({ target: { value: 'new-password' } });
    }
    assert.deepEqual(plain(after.trace), plain(before.trace));
    assertTrees(before.render('fK'), after.render('fK'), 'changed credentials');
  }
});

test('administrator login preserves pending state, payload, token/store ordering and all six role redirects', async () => {
  for (const user of [{ role: 'admin' }, { role: 'vendor', vendor_role: 'admin' }, { role: 'vendor', vendor_role: 'standard' }, { role: 'vendor', vendor_role: 'agent' }, { role: 'user' }, { role: 'super_admin' }]) {
    const traces = [], trees = [];
    for (const modern of [false, true]) {
      let resolve;
      const pending = new Promise(done => { resolve = done; });
      const harness = makeHarness(modern, ['user@local.test', ' exact password ', 'old error', false], { request: () => pending });
      const promise = elements(harness.render('fK'), 'form')[0].props.onSubmit({ preventDefault() { harness.trace.push(['preventDefault']); } });
      assert.deepEqual(harness.state, ['user@local.test', ' exact password ', '', true]);
      trees.push(harness.render('fK'));
      resolve({ access_token: 'local-test-token', user });
      await promise;
      assert.deepEqual(harness.state, ['user@local.test', ' exact password ', '', false]);
      assert.equal(harness.trace.find(row => row[0] === 'auth')[1].user, user);
      traces.push(plain(harness.trace));
      assert.deepEqual(traces.at(-1).map(row => row[0]), ['preventDefault', 'state', 'state', 'request', 'token', 'auth', 'navigate', 'state']);
      assert.deepEqual(traces.at(-1).find(row => row[0] === 'request'), ['request', '/auth/admin-login', { method: 'POST', body: '{"identifier":"user@local.test","email":"user@local.test","password":" exact password "}' }]);
      assert.equal(traces.at(-1).find(row => row[0] === 'navigate')[1], user.role === 'vendor' ? '/admin/accounts' : '/admin');
    }
    assert.deepEqual(traces[1], traces[0]);
    assertTrees(trees[0], trees[1], 'pending submission');
  }
});

test('administrator login preserves API and downstream failure text, skips later actions and clears loading', async () => {
  const failures = [
    { request: () => Promise.reject(new Error('Invalid credentials')) },
    { request: () => Promise.reject('network failure') },
    { request: () => Promise.reject(null) },
    { tokenError: new Error('Storage denied') },
    { navigateError: new Error('Router failure') },
  ];
  for (const behavior of failures) {
    const traces = [], trees = [];
    for (const modern of [false, true]) {
      const harness = makeHarness(modern, ['admin', 'password', '', false], behavior);
      await elements(harness.render('fK'), 'form')[0].props.onSubmit({ preventDefault() {} });
      assert.equal(harness.state[3], false);
      assert.ok(harness.state[2]);
      traces.push(plain(harness.trace));
      trees.push(harness.render('fK'));
    }
    assert.deepEqual(traces[1], traces[0]);
    assertTrees(trees[0], trees[1], 'failed submission');
  }
});

test('auth progress, email icon, loading dot and mode selection preserve all existing render branches', () => {
  const before = makeHarness(false), after = makeHarness(true);
  for (const current of ['email', 'verify', 'username', '', 'password', undefined, null]) assertTrees(before.render('aK', { current }), after.render('aK', { current }), 'auth progress');
  for (const name of ['oK', 'cK']) assertTrees(before.render(name), after.render(name), name);
  for (const mode of ['password-login', 'password-register', 'magic', '', 'password', undefined, null, false, 0, {}, []]) assert.equal(after.render('uK', mode), before.render('uK', mode));
});

test('verification code preserves input attributes, digit filtering, paste, focus and delayed completion', () => {
  for (const value of ['', '1', '123', '123456', '12345678', '12 456', ' 2 4 6', 'abcdef']) for (const disabled of [undefined, false, true]) {
    const before = makeHarness(false), after = makeHarness(true);
    const props = { value, disabled, onChange() {}, onComplete() {} };
    assertTrees(before.render('lK', props), after.render('lK', props), 'verification input');
  }
  const actions = [
    (tree, inputs) => inputs[0].props.onChange({ target: { value: 'x1y2' } }),
    (tree, inputs) => inputs[5].props.onChange({ target: { value: '9' } }),
    (tree, inputs) => inputs[2].props.onChange({ target: { value: '' } }),
    (tree, inputs) => inputs[2].props.onChange({ target: { value: 'abc' } }),
    ...['Backspace', 'Enter', 'ArrowLeft', 'ArrowRight', 'Escape'].flatMap(key => [0, 2, 5].map(index => (tree, inputs, trace) => inputs[index].props.onKeyDown({ key, preventDefault() { trace.push(['preventDefault']); } }))),
    ...['', 'text', 'a1b2', '12345678', '12-34-56', ' 9 '].map(text => (tree, inputs, trace) => tree.props.onPaste({ preventDefault() { trace.push(['preventDefault']); }, clipboardData: { getData(type) { trace.push(['clipboard', type]); return text; } } })),
    (tree, inputs, trace) => inputs[3].props.onFocus({ target: { select() { trace.push(['select', 3]); } } }),
  ];
  for (const value of ['', '12', '123456', '12 456']) for (const action of actions) {
    const traces = [];
    for (const modern of [false, true]) {
      const harness = makeHarness(modern);
      const tree = harness.render('lK', { value, onChange: next => harness.trace.push(['change', next]), onComplete: () => harness.trace.push(['complete']) });
      const inputs = elements(tree, 'input');
      inputs.forEach((input, index) => input.props.ref({ focus() { harness.trace.push(['focus', index]); } }));
      action(tree, inputs, harness.trace);
      const beforeTimer = harness.trace.length;
      harness.flushTimers();
      if (harness.trace.some(row => row[0] === 'timer')) assert.deepEqual(harness.trace[beforeTimer], ['complete']);
      traces.push(plain(harness.trace));
    }
    assert.deepEqual(traces[1], traces[0], `code=${JSON.stringify(value)}`);
  }
});
