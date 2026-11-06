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
import { sharedUiCatalog } from '../migration/shared-ui-catalog.mjs';
import { sharedUiEdits, sharedUiImports, replaceSharedUi } from '../migration/shared-ui-seams.mjs';
import * as suppliers from '../../../src/components/supplier-options.ts';
import * as formatters from '../../../src/components/chart-formatters.ts';
const assemblePreservedConsole = options => assembleConsole({ ...options, migratePages: false, migrateLocaleSettings: false, migrateGuardsOverlays: false, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });

const fixture = JSON.parse(readFileSync(new URL('./fixtures/shared-ui-before-typescript.json', import.meta.url), 'utf8'));
const context = vm.createContext({ n: jsxRuntime });
vm.runInContext(fixture.map(entry => entry.name==='O9'?projectAxes(entry.before):entry.before).join('\n') + '\nthis.methods = {' + fixture.filter(entry => entry.exportName).map(entry => entry.name).join(',') + '};', context);
const original = context.methods;
async function loadTsx(file) {
  const location = new URL(`../../../src/components/${file}`, import.meta.url);
  const result = await transform(location.pathname, readFileSync(location, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } });
  assert.equal(result.errors.length, 0);
  const source = result.code.replaceAll('"react"', JSON.stringify(import.meta.resolve('react'))).replaceAll('"react/jsx-runtime"', JSON.stringify(import.meta.resolve('react/jsx-runtime')));
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}
const controls = await loadTsx('console-controls.tsx');
const charts = await loadTsx('console-mini-charts.tsx');
const modernModules = { 'console-controls.tsx': controls, 'console-mini-charts.tsx': charts, 'supplier-options.ts': suppliers, 'chart-formatters.ts': formatters };
const migrated = Object.fromEntries(fixture.filter(entry => entry.exportName).map(entry => [entry.name, modernModules[entry.module][entry.exportName]]));
function plain(value) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, plain);
  if (React.isValidElement(value)) return { type: value.type, key: value.key, props: plain(value.props) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
  return value;
}
function renderPair(name, props) {
  const before = original[name](props), after = migrated[name](props);
  assert.deepEqual(plain(after), plain(before), `${name}: React element props/keys/order`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${name}: HTML`);
  return after;
}
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}

test('shared UI extracts exactly 22 frozen declarations and changes no callers or unrelated bytes', () => {
  const before = assemblePreservedConsole({ migrateSharedUi: false });
  const edits = sharedUiEdits(before);
  assert.equal(edits.length, 22);
  assert.equal(fixture.length, 22);
  assert.deepEqual(sharedUiCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) {
    assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
    assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before);
  }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  const after = assemblePreservedConsole();
  assert.equal(after, sharedUiImports + expected);
  assert.doesNotThrow(() => parseAst(after));
  for (const entry of fixture) assert.equal(after.includes(entry.before), false, entry.name);
  assert.equal((after.match(/\bfunction (?:_r|te|ge|nt|Sr|qn|O9|A9)\(/g) || []).length, 0);
});

test('shared UI seam refuses missing, renamed or modified frozen declarations', () => {
  const before = assemblePreservedConsole({ migrateSharedUi: false });
  for (const entry of fixture) {
    assert.throws(() => replaceSharedUi(before.replace(entry.before, '')), /Shared UI boundary changed/);
    assert.throws(() => replaceSharedUi(before.replace(entry.before, entry.before + '\n' + entry.before)), /Shared UI boundary changed|already been declared/);
    assert.throws(() => replaceSharedUi(before.replace(entry.before, entry.before.replace('{', '{/* changed */'))), /Shared UI boundary changed/);
  }
});

test('shared form components retain exact markup, truthy children and attribute forwarding', () => {
  const child = React.createElement('strong', null, '原有内容');
  for (const className of [undefined, '', 'custom', null]) {
    for (const hint of [undefined, null, false, '', 0, '提示', child]) renderPair('te', { label: child, hint, children: child, className });
    renderPair('Ga', { children: [child, ' tail'], className });
    renderPair('tj', { children: child, className });
    const onChange = () => {}, ref = { current: null };
    renderPair('ge', { id: 'input', className, type: 'text', value: '值', onChange, disabled: true, placeholder: '保留', 'aria-label': 'Label', 'data-extra': 'extra', ref });
    const select = renderPair('nt', { id: 'select', className, defaultValue: 'one', onChange, name: 'choice', disabled: true, children: [React.createElement('option', { key: 'one', value: 'one' }, 'One'), React.createElement('option', { key: 'two', value: 'two' }, 'Two')] });
    assert.equal(elements(select, 'select')[0].props.onChange, onChange);
  }
  for (const tone of [undefined, 'ok', 'warn', 'err', 'info', 'mute', 'accent', 'unknown', '', null, 'toString']) renderPair('he', { tone, children: child });
});

test('segmented control and table retain callback payload identity, selection, keys and render order', () => {
  for (const value of ['first', 'second', '', 0]) {
    const options = [{ value: 'first', label: 'First' }, { value: 'second', label: React.createElement('b', null, 'Second') }, { value: '', label: '' }, { value: 0, label: 0 }];
    const calls = [], onChange = value => calls.push(value);
    const tree = renderPair('_r', { options, value, onChange });
    for (const button of elements(tree, 'button')) button.props.onClick();
    assert.deepEqual(calls, options.map(option => option.value));
    assert.equal(elements(tree, 'button').filter(button => button.props['aria-pressed']).length, 1);
  }
  renderPair('_r', { options: [], value: '', onChange() {} });
  for (const density of [undefined, 'default', 'comfortable', 'unknown']) for (const clickable of [false, true]) {
    const rows = [{ id: 'r1', name: 'One' }, { name: 'Two' }, { id: 0, name: 'Zero' }, { id: '', name: 'Blank' }];
    const visits = [], selected = [];
    const columns = [{ key: 'name', header: 'Name', className: null, style: { width: 80 }, render: row => { visits.push(row.name); return row.name; } }, { key: 'node', header: React.createElement('i', null, 'Node'), className: 'detail', render: row => React.createElement('b', null, row.name) }];
    const tree = renderPair('Sr', { rows, columns, density, ...(clickable ? { onRowClick: row => selected.push(row) } : {}) });
    assert.deepEqual(visits, [...rows, ...rows].map(row => row.name));
    const bodyRows = elements(tree, 'tr').slice(1);
    assert.deepEqual(bodyRows.map(row => row.key), ['r1', '1', '0', '']);
    if (clickable) { bodyRows.forEach(row => row.props.onClick()); rows.forEach((row, index) => assert.equal(selected[index], row)); }
    else bodyRows.forEach(row => assert.equal(row.props.onClick, undefined));
  }
  for (const emptyLabel of [undefined, '', null, 0, '没有数据', React.createElement('b', null, 'Empty')]) renderPair('Sr', { rows: [], columns: [], emptyLabel });
});

test('metric grid retains column mappings, tones and zero/false sublabel rendering', () => {
  for (const cols of [undefined, 2, 3, 4, 5, 0, 1, 6, null, '3']) for (const sub of [undefined, null, false, '', 0, '说明']) {
    renderPair('qn', { cols, items: [undefined, 'ok', 'warn', 'err', 'accent', 'unknown'].map((tone, index) => ({ label: `Metric ${index}`, value: index, sub, tone })) });
  }
  renderPair('qn', { items: [] });
});

test('mini SVG charts retain exact coordinates, path strings and degenerate inputs', () => {
  for (const points of [[], [0], [5, 5], [-10, 0, 20], [0.001, 0.999, 0.1, 1.1], [8, 1, 2, 10], [-3, -1], [1, 0, 1, 0]]) {
    for (const dimensions of [{}, { width: 0, height: 0 }, { width: 1, height: 4, color: '#abc' }, { width: 137.3, height: 43.7, color: 'var(--accent)' }]) {
      renderPair('O9', { points, ...dimensions });
      renderPair('A9', { points, ...dimensions });
    }
  }
});

test('supplier option formatting preserves search grammar, reference identity and first-match semantics', () => {
  const options = [
    { value: 'alpha', label: '管理员', hint: 'US region', identity: 'Alpha@Example.Test', parent: '上级' },
    { value: 'beta', label: '第二', hint: '', identity: null, parent: '' },
    { value: 'beta', label: '重复', hint: 'duplicate', identity: 'suffix' },
    { value: '', label: 'Blank' },
    { value: '0', label: 'Zero', hint: '0' },
  ];
  for (const row of options) {
    assert.equal(migrated._9(row), original._9(row));
    assert.equal(migrated.aA(row), original.aA(row));
  }
  for (const query of ['', ' ', '\t\n', 'ALPHA', 'us', '上级', '不存在', 'beta', '0', ' 管理员 ']) {
    const before = original.y9(options, query), after = migrated.y9(options, query);
    assert.deepEqual(after, before);
    if (!query.trim()) { assert.equal(after, options); assert.equal(before, options); }
    after.forEach((row, index) => assert.equal(row, before[index]));
  }
  for (const value of ['', 'beta', 'alpha', 'missing']) for (const empty of ['', '全部']) assert.equal(migrated.b9(options, value, empty), original.b9(options, value, empty));
  assert.equal(migrated.b9(options, 'beta', '全部'), '第二');
});

test('shared chart formatters preserve all numeric thresholds, rounding and invalid-number semantics', () => {
  const values = [NaN, Infinity, -Infinity, -0, 0, Number.MIN_VALUE, Number.MAX_VALUE, Number.EPSILON, -0.5, -1.5, 0.49, 0.5, 999.94, 999.95, 999.99, 1000, -1000, 1049, 1050, 999999, 1e6, -1e6];
  for (const exponent of [-12, -4, -1, 0, 1, 3, 6, 12]) for (const scale of [1, 2, 2.5, 5, 7.5, 10]) for (const offset of [-1e-10, 0, 1e-10]) values.push((scale + offset) * 10 ** exponent);
  for (const value of values) for (const name of ['T9', 'P9', 'M9', 'dA', 'L9', 'R9']) assert.ok(Object.is(migrated[name](value), original[name](value)), `${name}(${value})`);
  assert.equal(migrated.T9, migrated.dA);
  assert.equal(migrated.P9, migrated.L9);
  assert.equal(migrated.M9, migrated.R9);
});
