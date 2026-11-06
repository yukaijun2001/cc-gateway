import { projectAxes } from '../quality/visual-expectations.mjs';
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
const assemblePreservedConsole = options => assembleConsole({ ...options, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });
import { chartsKitCatalog } from '../migration/charts-kit-catalog.mjs';
import { chartsKitEdits, chartsKitImports, replaceChartsKit } from '../migration/charts-kit-seams.mjs';
import { chartAxisMaximum, chartTickStep, compactChartNumber } from '../../../src/components/chart-formatters.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/charts-kit-before-typescript.json', import.meta.url), 'utf8'));
async function script(file) {
  const location = new URL(`../../../src/${file}`, import.meta.url);
  const result = await transform(location.pathname, readFileSync(location, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } });
  assert.equal(result.errors.length, 0);
  let source = result.code;
  for (const node of parseAst(source).body.toReversed()) {
    if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end);
    else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start);
  }
  return source;
}
const chartSource = await script('components/console-interactive-charts.tsx');
const kitSource = await script('pages/ui-kit.tsx');
const supportSource = (await Promise.all(['components/console-controls.tsx', 'components/console-buttons.tsx', 'components/console-mini-charts.tsx', 'components/console-overlays.tsx'].map(script))).join('\n');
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
  assert.deepEqual(plain(after), plain(before), `${label}: exact element props/coordinates/path/keys`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${label}: HTML`);
}
function harness(modern, initial = []) {
  const state = [...initial], trace = [];
  let cursor = 0;
  const useState = initialValue => { const index = cursor++; if (!(index in state)) state[index] = initialValue; return [state[index], value => { state[index] = value; trace.push(['state', index, value]); }]; };
  const hooks = { ...React, useState, useMemo: callback => callback(), useEffect() {} };
  const context = vm.createContext({
    ...hooks, p: hooks, n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, _Fragment: React.Fragment,
    chartAxisMaximum, chartTickStep, compactChartNumber, T9: chartAxisMaximum, P9: chartTickStep, M9: compactChartNumber, dA: chartAxisMaximum, L9: chartTickStep, R9: compactChartNumber,
    jh: 44, lA: 12, Bv: 12, oA: 24, _v: 44, cA: 12, yv: 12, uA: 24,
    createPortal: child => child, document: { body: {} },
  });
  const aliases = 'const F=ConsoleButton,bt=ConsoleCheckbox,iA=ConsoleRadio,bi=ConsoleToggle,_r=SegmentedControl,te=FieldLabel,ge=ConsoleInput,nt=ConsoleSelect,he=ConsoleBadge,tj=ConsoleSmallTag,qn=MetricGrid,O9=MiniLineChart,A9=MiniBarChart,Ck=ConsoleTooltip,bd=ConsoleDrawer,ir=ConsoleModal,Ga=ConsoleToolbar,Sr=ConsoleTable;';
  vm.runInContext(supportSource + '\n' + aliases + '\n' + (modern ? chartSource + '\n' + kitSource : fixture.map(entry => (entry.name==='QK'?entry.before:projectAxes(entry.before)).replace('color: "var(--ok)",', 'color: "var(--chart-green)",').replace('color: "var(--accent)",', 'color: "var(--chart-model)",')).join('\n')) + '\nthis.methods={' + fixture.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',') + '};', context);
  return { state, trace, methods: context.methods, render(name, props) { cursor = 0; return context.methods[name](props); } };
}

test('three charts and complete UI Kit replace exactly four frozen declarations', () => {
  const before = assemblePreservedConsole({ migrateChartsKit: false }), edits = chartsKitEdits(before);
  assert.equal(edits.length, 4);
  assert.deepEqual(chartsKitCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) { assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256); assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before); }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  assert.equal(assemblePreservedConsole(), chartsKitImports + expected);
  for (const entry of fixture) {
    assert.throws(() => replaceChartsKit(before.replace(entry.before, '')), /Charts\/kit boundary changed/);
    assert.throws(() => replaceChartsKit(before.replace(entry.before, entry.before.replace('{', '{/* changed */'))), /Charts\/kit boundary changed/);
    assert.throws(() => replaceChartsKit(before.replace(entry.before, entry.before + '\n' + entry.before)), /Charts\/kit boundary changed|already been declared/);
  }
});

test('compact stacked chart preserves reverse stack, coordinates, totals and mouse tooltip behavior', () => {
  for (const values of [[], [0], [5, 5], [-1, 2, 0], [0.2, 1.3, 4.5, 8, 2, 3, 1]]) for (const width of [0, 1, 600, 817.25]) {
    const props = { labels: values.map((_, index) => `L${index}`), series: [{ label: 'one', color: '#123', values }, { label: 'two', color: '#abc', values: values.map(value => value / 2) }], width, height: 157.5 };
    const before = harness(false), after = harness(true);
    assertTrees(before.render('h4', props), after.render('h4', props), 'compact chart');
    for (let index = 0; index < values.length; index++) {
      for (const item of [before, after]) {
        const group = elements(item.render('h4', props), 'g')[index];
        group.props.onMouseMove({ clientX: 215, clientY: 180, currentTarget: { ownerSVGElement: { getBoundingClientRect: () => ({ left: 35, top: 20 }) } } });
      }
      assert.deepEqual(plain(after.state), plain(before.state));
      assertTrees(before.render('h4', props), after.render('h4', props), 'compact hover');
      for (const item of [before, after]) elements(item.render('h4', props), 'g')[index].props.onMouseLeave();
      assert.deepEqual(after.state, before.state);
    }
  }
});

test('interactive charts preserve empty/negative/zero/fractional geometry and formatter invocation semantics', () => {
  const cases = [[], [{ label: 'empty', color: 'red', points: [] }], ...[[0], [5], [5, 5], [-5, -2], [-3, 0, 5], [1.2, 0, 3.9, 1], [1, 2, 3, 4, 5, 6, 7, 8, 9]].map(points => [{ label: 'first', color: 'red', points }, { label: 'second', color: 'blue', points: points.map(value => value * .5) }])];
  for (const name of ['xf', 'I9']) for (const series of cases) for (const dimensions of [{}, { width: 100, height: 50 }, { width: 817.25, height: 157.5 }]) for (const formatted of [false, true]) {
    const calls = [[], []], trees = [];
    for (let version = 0; version < 2; version++) {
      const item = harness(version === 1);
      const props = { series, xLabels: series[0]?.points.map((_, index) => `time${index}`), ...dimensions, ...(formatted ? { formatX: label => { calls[version].push(['x', label]); return `X:${label}`; }, formatY: value => { calls[version].push(['y', value]); return `Y:${value}`; }, formatValue: (value, label) => { calls[version].push(['value', value, label]); return `${label}:${value}`; } } : {}) };
      const initial = item.render(name, props);
      trees.push(initial);
    }
    assertTrees(trees[0], trees[1], name);
    assert.deepEqual(calls[1], calls[0]);
  }
});

test('interactive chart hover clamps/nearest-point selection, tooltip alignment and leave state remain exact', () => {
  for (const name of ['xf', 'I9']) for (const points of [[5], [2, 3], [-3, 0, 8, 4, -2, 7, 9]]) for (const pointer of [-100, 10, 30, 50, 100, 200, 360, 500, 1000]) {
    const results = [];
    for (const modern of [false, true]) {
      const item = harness(modern), formatted = [];
      const props = { series: [{ label: 'one', color: 'red', points }, { label: 'two', color: 'blue', points: points.map(value => value / 2) }], xLabels: points.map((_, index) => index === 0 ? '' : `Label ${index}`), formatValue(value, label) { formatted.push([value, label]); return `${label}:${value}`; } };
      const first = item.render(name, props);
      elements(first, 'svg')[0].props.onMouseMove({ clientX: pointer, currentTarget: { getBoundingClientRect: () => ({ left: 10, width: 400 }) } });
      const hovered = item.render(name, props);
      elements(hovered, 'svg')[0].props.onMouseLeave();
      results.push({ trace: plain(item.trace), hovered, leave: item.render(name, props), formatted });
    }
    assert.deepEqual(results[1].trace, results[0].trace);
    assert.deepEqual(results[1].formatted, results[0].formatted);
    assertTrees(results[0].hovered, results[1].hovered, `${name} hovered`);
    assertTrees(results[0].leave, results[1].leave, `${name} left`);
  }
});

test('UI Kit retains complete page markup, segmented selection and modal/drawer open/close behavior', () => {
  for (const initial of [[false, false, 'a'], [true, false, 'b'], [false, true, 'c'], [true, true, 'a']]) {
    const before = harness(false, initial), after = harness(true, initial);
    assertTrees(before.render('QK'), after.render('QK'), 'UI Kit');
    for (const item of [before, after]) {
      let page = item.render('QK');
      page.props.children[2].props.children[2].props.onChange('c');
      page.props.children[6].props.children[1].props.onClick();
      page.props.children[6].props.children[2].props.onClick();
      page = item.render('QK');
      page.props.children[6].props.children[4].props.onClose();
      page.props.children[6].props.children[5].props.onClose();
    }
    assert.deepEqual(after.trace, before.trace);
    assertTrees(before.render('QK'), after.render('QK'), 'UI Kit after actions');
  }
});
