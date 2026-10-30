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
import { billingPageCatalog } from '../migration/billing-page-catalog.mjs';
import { billingPageEdits, billingPageImports, replaceBillingPage } from '../migration/billing-page-seams.mjs';
import { groupsPageEdits, groupsPageImports } from '../migration/groups-page-seams.mjs';
import { createPersonalApi } from '../../../src/api/personal.ts';
const assemblePreservedConsole = options => assembleConsole({ ...options, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });
const fixture = JSON.parse(readFileSync(new URL('./fixtures/billing-page-before-typescript.json', import.meta.url), 'utf8'));
async function script(file) {
  const location = new URL(`../../../src/${file}`, import.meta.url);
  const result = await transform(location.pathname, readFileSync(location, 'utf8'), { lang: file.endsWith('.tsx') ? 'tsx' : 'ts', jsx: { runtime: 'automatic', development: false } });
  assert.equal(result.errors.length, 0);
  let source = result.code;
  for (const node of parseAst(source).body.toReversed()) {
    if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end);
    else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start);
  }
  return source;
}
const controlSource = await script('components/console-controls.tsx');
const modernSource = (await Promise.all(['pages/billing/wallet-formatters.ts', 'pages/billing/billing-formatters.ts', 'pages/billing/wallet.tsx', 'pages/billing/billing-components.tsx', 'pages/billing.tsx'].map(script))).join('\n');
const now = Date.parse('2026-10-30T12:00:00Z');
class FixedDate extends Date { static now() { return now; } }
const windows = { '5h': '5 小时', '1d': '24 小时', '7d': '7 天', '30d': '30 天' };
const durations = { '5h': 5 * 3600e3, '1d': 24 * 3600e3, '7d': 168 * 3600e3, '30d': 720 * 3600e3 };
function plain(value) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, plain);
  if (React.isValidElement(value)) return { type: typeof value.type === 'string' || typeof value.type === 'symbol' ? value.type : '<component>', key: value.key, props: plain(value.props) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
  return value;
}
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}
function assertTrees(before, after, label) {
  assert.deepEqual(plain(after), plain(before), `${label}: props/keys/element ordering`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${label}: actual HTML`);
}
function harness(modern, initial = [], behavior = {}) {
  const state = [...initial], trace = [], effects = [], refs = [];
  let cursor = 0, refCursor = 0;
  const useState = initialValue => { const index = cursor++; if (!(index in state)) state[index] = initialValue; return [state[index], value => { state[index] = value; trace.push(['state', index, value]); }]; };
  const useRef = initialValue => { const index = refCursor++; return refs[index] ??= { current: initialValue }; };
  const hooks = { ...React, useState, useRef, useEffect: (effect, dependencies) => effects.push({ effect, dependencies }) };
  const personalResources = createPersonalApi({ requestJson: async (path, options) => { trace.push(['request', path, options]); return behavior.request ? behavior.request() : null; }, requestText: async () => { throw new Error('unexpected text'); } });
  const context = vm.createContext({ ...hooks, p: hooks, n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, _Fragment: React.Fragment, E4: windows, tW: durations, Date: FixedDate, personalResources });
  vm.runInContext(controlSource + '\nconst he=ConsoleBadge,Sr=ConsoleTable;\n' + (modern ? modernSource : fixture.map(entry => entry.before).join('\n')) + '\nthis.methods={' + fixture.map(entry => `${JSON.stringify(entry.name)}:${modern ? entry.exportName : entry.name}`).join(',') + '};', context);
  return { state, trace, effects, refs, methods: context.methods, render(name, props) { cursor = 0; refCursor = 0; return context.methods[name](props); } };
}
function billingData(overrides = {}) {
  return { wallet: { pool: null, quota: null }, balance: { currency: 'CNY' }, payments: [], subscriptionHistory: [], dailyUsage: [], ...overrides };
}
const emptyWallet = { pool: null, quota: null };

test('billing and wallet migration extracts exactly 26 frozen functions and groups remain independently wired', () => {
  const before = assemblePreservedConsole({ migrateBillingPage: false }), edits = billingPageEdits(before);
  assert.equal(edits.length, 26);
  assert.deepEqual(billingPageCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) { assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256); assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before); }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  assert.equal(assemblePreservedConsole(), billingPageImports + expected);
  const withBilling = assemblePreservedConsole();
  expected = withBilling;
  for (const edit of groupsPageEdits(withBilling).toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  assert.equal(assembleConsole({ migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false }), groupsPageImports + expected);
});

test('billing extraction rejects stale, missing and duplicated boundaries', () => {
  const before = assemblePreservedConsole({ migrateBillingPage: false });
  for (const entry of fixture) {
    assert.throws(() => replaceBillingPage(before.replace(entry.before, '')), /Billing\/page boundary changed/);
    assert.throws(() => replaceBillingPage(before.replace(entry.before, entry.before.replace('{', '{/* changed */'))), /Billing\/page boundary changed/);
    assert.throws(() => replaceBillingPage(before.replace(entry.before, entry.before + '\n' + entry.before)), /Billing\/page boundary changed|already been declared/);
  }
});

test('wallet, currency and date formatters preserve threshold rounding, fallbacks and unknown values', () => {
  const before = harness(false), after = harness(true);
  for (const value of [0, -0, 0.0099, 0.01, 1.005, -12.345, 9999.999, NaN, Infinity]) for (const precision of [undefined, 0, 2, 4]) assert.equal(after.methods.aj(value, precision), before.methods.aj(value, precision));
  for (const currency of [undefined, null, '', 'USD', 'usd', 'CNY', 'RMB', 'JPY', 'EUR', 'GBP', 'unknown']) {
    assert.equal(after.render('DW', currency), before.render('DW', currency));
    for (const value of [undefined, null, '', 0, '5.125', 12.345, -12.345, 'invalid', true]) assert.equal(after.methods.Pp(value, currency), before.methods.Pp(value, currency));
  }
  for (const value of [undefined, null, '', 'invalid', '2026-10-31', '2026-10-30T12:00:01Z', '2026-10-30T11:59:59Z', '2026-11-02T12:00:00Z']) for (const name of ['ZK', 'eW', 'o0', 'OW']) assert.ok(Object.is(after.render(name, value), before.render(name, value)), name);
  for (const kind of ['5h', '1d', '7d', '30d', 'unknown']) for (const minutes of [-1, 0, .1, .49, .5, 59, 60, 61, 1439, 1440, 1500, 2880]) {
    const value = new Date(now - (durations[kind] ?? 0) + minutes * 60000).toISOString();
    assert.equal(after.methods.rW(value, kind), before.methods.rW(value, kind));
  }
  for (const status of [undefined, null, '', 'quota', 'pool', 'paid', 'pending', 'failed', 'merged', 'active', 'cancelled', 'other']) for (const name of ['AW', 'TW', 'PW', 'MW', 'LW', 'RW']) assert.equal(after.render(name, status), before.render(name, status));
});

test('wallet summary and all cap/balance states retain complete markup and callback identity', () => {
  const before = harness(false), after = harness(true);
  const pools = [null, { plan_name: 'Pool' }, { plan_name: '', usable: false }, { plan_name: 'Expired', expires_at: '2026-10-29T00:00:00Z' }, { plan_name: 'Soon', expires_at: '2026-11-01T00:00:00Z' }, { plan_name: 'Invalid', expires_at: 'invalid' }, { plan_name: 'Caps', usable: false, caps: { '5h': { limit: 10, used: 10, windowStart: '2026-10-30T10:00:00Z' }, '1d': { limit: 100, used: 85 }, '7d': null } }];
  for (const pool of pools) for (const quota of [null, { plan_name: 'Quota', balance: 0 }, { plan_name: null, balance: -0.1234 }, { plan_name: 'Balance', balance: 1234.567 }]) for (const compact of [undefined, false, true]) {
    const onRecharge = () => {}, onSubscribe = () => {}, props = { wallet: { pool, quota }, compact, onRecharge, onSubscribe };
    assertTrees(before.render('Ak', props), after.render('Ak', props), 'wallet');
  }
  for (const limit of [0, 1, 10]) for (const used of [-1, 0, 0.001, 0.0099, 0.01, 7.99, 8, 9.99, 10, 15]) for (const kind of ['5h', 'unknown']) assertTrees(before.render('sW', { limit, used, kind }), after.render('sW', { limit, used, kind }), 'window');
  for (const tone of ['ok', 'mute', 'warn', 'err', 'accent', 'unknown']) assertTrees(before.render('ef', { tone, children: 'Label' }), after.render('ef', { tone, children: 'Label' }), 'wallet badge');
  for (const source of ['pool', 'quota', 'none', 'unknown']) assertTrees(before.render('lW', { currentSource: source, pool: { plan_name: '' }, quota: { plan_name: null } }), after.render('lW', { currentSource: source, pool: { plan_name: '' }, quota: { plan_name: null } }), 'wallet source');
});

test('daily billing chart retains heights, topup markers, ref-gated hover, tooltip precision and alignment', () => {
  const daily = Array.from({ length: 5 }, (_, index) => ({ day: `2026-10-${25 + index}`, spend_usd: [0, .001, 1.2, -1, 8][index], topup_cny: index % 2 ? 25.5 : 0 }));
  for (const maxDailySpend of [0, .01, 8]) for (const currency of ['CNY', 'USD']) {
    const before = harness(false), after = harness(true), props = { daily, maxDailySpend, currency };
    assertTrees(before.render('IW', props), after.render('IW', props), 'daily chart');
    for (let index = 0; index < daily.length; index++) {
      for (const item of [before, after]) {
        const tree = item.render('IW', props);
        tree.props.ref.current = {};
        tree.props.children[0].props.children[index].props.onMouseEnter();
      }
      assertTrees(before.render('IW', props), after.render('IW', props), 'daily hover');
      for (const item of [before, after]) item.render('IW', props).props.children[0].props.onMouseLeave();
      assert.deepEqual(after.state, before.state);
    }
  }
});

test('billing page preserves loading/error/empty and complete subscriptions/payment rendering with legacy active fallback', () => {
  const subscriptions = ['active', 'pending', 'cancelled', 'merged', 'other'].map((status, index) => ({ id: `s${index}`, plan_name: `Plan ${index}`, plan_type: index % 2 ? 'quota' : 'pool', status, created_at: '2026-09-01', starts_at: index % 2 ? null : '2026-09-02', expires_at: index % 2 ? '2026-11-01' : null, price: index * 50, currency: 'CNY', balance: index * 3 }));
  const payments = ['paid', 'pending', 'failed', 'other'].map((status, index) => ({ id: `p${index}`, status, amount: index ? index * 10 : -5, created_at: '2026-10-01', paid_at: index % 2 ? null : '2026-10-02', trade_no: index ? `trade-${index}` : '', out_trade_no: index ? `out-${index}` : null }));
  const rich = billingData({ wallet: { pool: { plan_name: 'Subscription', expires_at: '2026-11-01' }, quota: { plan_name: 'Quota', balance: 25.5 } }, activeSubscriptions: [subscriptions[0]], subscriptionHistory: subscriptions, payments, dailyUsage: [{ day: '2026-10-29', spend_usd: 1.5, topup_cny: 10 }, { day: '2026-10-30', spend_usd: 3.2, topup_cny: 0 }] });
  for (const state of [[null, null], [null, 'Failed'], [billingData(), null], [rich, null], [{ ...rich, activeSubscriptions: null, activeSubscription: subscriptions[0] }, null], [{ ...rich, activeSubscriptions: [], activeSubscription: subscriptions[0] }, null], [{ ...rich, dailyUsage: null }, null]]) {
    const before = harness(false, state), after = harness(true, state);
    assertTrees(before.render('$W'), after.render('$W'), 'billing page');
  }
});

test('billing load preserves resource URL, original returned data identity and truthy error fallback', async () => {
  const data = billingData({ wallet: emptyWallet });
  for (const failure of [null, new Error('Network unavailable'), { message: '' }, { message: 0 }, { message: 'object failure' }]) {
    const results = [];
    for (const modern of [false, true]) {
      const item = harness(modern, [], { request: async () => { if (failure) throw failure; return data; } });
      item.render('$W');
      item.effects[0].effect();
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
      if (!failure) assert.equal(item.state[0], data);
      results.push({ state: plain(item.state), trace: plain(item.trace), tree: item.render('$W') });
    }
    assert.deepEqual(results[1].state, results[0].state);
    assert.deepEqual(results[1].trace, results[0].trace);
    assertTrees(results[0].tree, results[1].tree, 'billing loaded');
  }
});
