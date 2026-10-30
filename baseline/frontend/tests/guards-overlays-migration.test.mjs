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
const assemblePreservedConsole = options => assembleConsole({ ...options, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });
import { guardsOverlaysCatalog } from '../migration/guards-overlays-catalog.mjs';
import { guardsOverlaysEdits, guardsOverlaysImports, replaceGuardsOverlays } from '../migration/guards-overlays-seams.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/guards-overlays-before-typescript.json', import.meta.url), 'utf8'));
const modernSources = [];
for (const file of ['permissions/console-access.ts', 'pages/route-guards.tsx', 'components/console-overlays.tsx']) {
  const location = new URL(`../../../src/${file}`, import.meta.url);
  const result = await transform(location.pathname, readFileSync(location, 'utf8'), { lang: file.endsWith('.tsx') ? 'tsx' : 'ts', jsx: { runtime: 'automatic', development: false } });
  assert.equal(result.errors.length, 0);
  let source = result.code;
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
function assertTrees(before, after, label) {
  assert.deepEqual(plain(after), plain(before), `${label}: exact React element structure`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${label}: HTML`);
}
function harness(modern, options = {}) {
  const trace = [], effects = [], listeners = [];
  let state = options.open ?? false;
  let overflow = options.overflow ?? 'scroll';
  const body = { style: { get overflow() { return overflow; }, set overflow(value) { trace.push(['overflow', value]); overflow = value; } } };
  const hooks = { ...React, useState: () => [state, value => { state = value; trace.push(['state', value]); }], useEffect: (effect, dependencies) => effects.push({ effect, dependencies }) };
  const useAuth = () => ({ user: options.user, loading: options.loading });
  const createPortal = (children, destination) => { assert.equal(destination, body); trace.push(['portal', 'body']); return children; };
  const context = vm.createContext({
    ...hooks, p: hooks, n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, _Fragment: React.Fragment,
    Or: useAuth, useAuth, Ma: 'navigate', Navigate: 'navigate', mc: 'outlet', Outlet: 'outlet',
    q9: 'account_pool_view', W9: 'account_policy_hidden', J9: 'account_policy_read_only',
    document: { body }, createPortal, uy: { createPortal },
    window: {
      addEventListener(type, callback, capture) { trace.push(['add', type, capture]); listeners.push({ type, callback, capture }); },
      removeEventListener(type, callback, capture) { trace.push(['remove', type, capture]); const index = listeners.findIndex(listener => listener.type === type && listener.callback === callback && listener.capture === capture); assert.notEqual(index, -1); listeners.splice(index, 1); },
    },
  });
  vm.runInContext((modern ? modernSources.join('\n') : fixture.map(entry => entry.before).join('\n')) + '\nthis.methods={' + fixture.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',') + '};', context);
  return { methods: context.methods, trace, effects, listeners, body,
    run(name, props) { return context.methods[name](props); },
    event(key) { listeners.forEach(listener => listener.callback({ key, preventDefault() { trace.push(['preventDefault']); }, stopPropagation() { trace.push(['stopPropagation']); } })); },
  };
}

test('permission, guards and overlays replace exactly 25 declarations while retaining route tree and callers', () => {
  const before = assemblePreservedConsole({ migrateGuardsOverlays: false });
  const edits = guardsOverlaysEdits(before);
  assert.equal(edits.length, 25);
  assert.deepEqual(guardsOverlaysCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) {
    assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
    assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before);
  }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  const after = assemblePreservedConsole();
  assert.equal(after, guardsOverlaysImports + expected);
  assert.doesNotThrow(() => parseAst(after));
  for (const entry of fixture) assert.equal(after.includes(entry.before), false, entry.name);
});

test('guard extraction rejects changed, missing and duplicate frozen implementations', () => {
  const before = assemblePreservedConsole({ migrateGuardsOverlays: false });
  for (const entry of fixture) {
    assert.throws(() => replaceGuardsOverlays(before.replace(entry.before, '')), /Guards\/overlays boundary changed/);
    assert.throws(() => replaceGuardsOverlays(before.replace(entry.before, entry.before + '\n' + entry.before)), /Guards\/overlays boundary changed|already been declared/);
    assert.throws(() => replaceGuardsOverlays(before.replace(entry.before, entry.before.replace('{', '{/* changed */'))), /Guards\/overlays boundary changed/);
  }
});

test('role predicates and guards preserve six-role access, strict booleans, permissions and all redirect targets', () => {
  const predicates = fixture.filter(entry => entry.module.endsWith('console-access.ts')).map(entry => entry.name);
  const guards = fixture.filter(entry => entry.module.endsWith('route-guards.tsx')).map(entry => entry.name);
  const users = [undefined, null, {}, false, 0, '', { role: 'admin' }, { role: 'vendor', vendor_role: 'admin' }, { role: 'vendor', vendor_role: 'agent' }, { role: 'vendor', vendor_role: 'standard' }, { role: 'account_viewer' }, { role: 'user' }, { role: 'unknown' }];
  for (const role of ['vendor', 'user', 'admin', 'account_viewer', undefined]) for (const value of [undefined, null, false, true, 0, 1, 'true', 'false']) for (const permissions of [undefined, null, [], ['other'], ['account_pool_view'], 'account_pool_view', 'prefix_account_pool_view_suffix']) users.push({ role, can_view_pool_accounts: value, can_view_account_policy: value, can_edit_account_policy: value, account_policy_visible: value, permissions });
  for (const code of ['account_policy_hidden', 'account_policy_read_only', 'other', undefined, null]) users.push({ code });
  const beforePredicates = harness(false), afterPredicates = harness(true);
  for (const user of users) {
    for (const name of predicates) assert.equal(afterPredicates.run(name, user), beforePredicates.run(name, user), name);
    for (const loading of [false, true]) {
      const before = harness(false, { user, loading }), after = harness(true, { user, loading });
      for (const name of guards) assert.deepEqual(plain(after.run(name)), plain(before.run(name)), name);
    }
  }
});

test('modal markup, portal target, Escape capture and exact overflow restoration remain unchanged', () => {
  for (const open of [false, true]) for (const size of [undefined, 'md', 'lg', 'full', '', 'unknown']) for (const footer of [undefined, null, false, 0, '', 'Footer']) {
    const before = harness(false), after = harness(true);
    const props = { open, size, title: '标题', children: React.createElement('div', null, '内容'), footer, onClose() {} };
    assertTrees(before.run('ir', props), after.run('ir', props), 'modal');
    assert.deepEqual(after.trace, before.trace);
  }
  for (const overflow of ['', 'auto', 'scroll', 'hidden']) for (const open of [false, true]) {
    const traces = [];
    for (const modern of [false, true]) {
      const item = harness(modern, { overflow });
      const close = () => item.trace.push(['close']);
      const tree = item.run('ir', { open, onClose: close });
      assert.equal(item.effects[0].dependencies[1], close);
      const cleanup = item.effects[0].effect();
      if (open) {
        assert.equal(item.body.style.overflow, 'hidden');
        assert.equal(item.listeners[0].capture, true);
        item.event('Enter'); item.event('Escape');
        elements(tree, 'button')[0].props.onClick();
        elements(tree, 'div')[0].props.onClick();
        cleanup();
      } else assert.equal(cleanup, undefined);
      assert.equal(item.listeners.length, 0);
      assert.equal(item.body.style.overflow, overflow);
      traces.push(item.trace);
    }
    assert.deepEqual(traces[1], traces[0]);
  }
});

test('drawer keeps closed DOM/inert and dimensions, uncaptured Escape and listener cleanup', () => {
  for (const open of [false, true]) for (const width of [undefined, 0, 320, 520, -1, 1000]) for (const footer of [undefined, null, false, 0, '', 'Footer']) {
    const before = harness(false), after = harness(true);
    const props = { open, width, title: 'Drawer', children: 'content', footer, onClose() {} };
    assertTrees(before.run('bd', props), after.run('bd', props), 'drawer');
  }
  for (const open of [false, true]) {
    const traces = [];
    for (const modern of [false, true]) {
      const item = harness(modern), close = () => item.trace.push(['close']);
      const tree = item.run('bd', { open, onClose: close });
      const cleanup = item.effects[0].effect();
      if (open) { assert.equal(item.listeners[0].capture, undefined); item.event('Escape'); item.event('Enter'); cleanup(); }
      else assert.equal(cleanup, undefined);
      elements(tree, 'button')[0].props.onClick();
      elements(tree, 'div')[0].props.onClick();
      assert.equal(item.body.style.overflow, 'scroll');
      assert.equal(item.listeners.length, 0);
      traces.push(item.trace);
    }
    assert.deepEqual(traces[1], traces[0]);
  }
});

test('tooltip preserves non-element passthrough identity and hover state transitions', () => {
  for (const child of [undefined, null, false, '', 0, 'text', ['one', 'two']]) {
    for (const modern of [false, true]) assert.equal(harness(modern).run('Ck', { children: child }), child);
  }
  for (const content of [undefined, null, '', 0, 'tip', React.createElement('b', null, 'tip')]) {
    const before = harness(false), after = harness(true), child = React.createElement('button', null, 'hover');
    const props = { content, children: child };
    assertTrees(before.run('Ck', props), after.run('Ck', props), 'closed tooltip');
    before.run('Ck', props).props.onMouseEnter(); after.run('Ck', props).props.onMouseEnter();
    assertTrees(before.run('Ck', props), after.run('Ck', props), 'opened tooltip');
    before.run('Ck', props).props.onMouseLeave(); after.run('Ck', props).props.onMouseLeave();
    assertTrees(before.run('Ck', props), after.run('Ck', props), 'closed tooltip');
    assert.deepEqual(after.trace, before.trace);
  }
});
