import { projectSeries } from '../quality/visual-expectations.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm';
import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import React from 'react'; import * as jsxRuntime from 'react/jsx-runtime'; import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'rolldown/utils'; import { parseAst } from 'rolldown/parseAst';
import { createMonitoringApi } from '../../../src/api/monitoring.ts';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/admin-overview-before-typescript.json', import.meta.url), 'utf8'));
const colorsFixture = JSON.parse(readFileSync(new URL('./fixtures/admin-overview-colors-before-override.json', import.meta.url), 'utf8'));
const sources = [];
for (const module of new Set(fixture.map(entry => entry.module))) {
  const file = new URL(`../../../${module.slice(1)}`, import.meta.url); const result = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } }); assert.equal(result.errors.length, 0); let code = result.code;
  for (const node of parseAst(code).body.toReversed()) { if (node.type === 'ImportDeclaration') code = code.slice(0, node.start) + code.slice(node.end); else if (node.type === 'ExportNamedDeclaration') code = code.slice(0, node.start) + code.slice(node.declaration.start); } sources.push(code);
}
const kpis = { total: 2345, successRate: .955, blocked: 2, activeAccounts: 3, activeUsers: 9, totalTokens: 10000, totalCost: .0505, avgMultiplier: .5, cacheHitRate: .9 };
const series = [{ t: '2026-10-28T02:00:00Z', label: 'model-a', v: 1 }, { t: '2026-10-28T01:00:00Z', label: 'model-b', v: '4' }, { t: '2026-10-28T02:00:00Z', label: 'model-a', v: 6 }];
const report = { kpis, series, top: { users: [{ label: 'user-a', v: 2 }], models: [], clients: null }, since: '2026-10-01', until: '2026-10-07', report_generated_at: '2026-10-07T12:00:00Z' };
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function plain(value, names = new Map()) { if (typeof value === 'function') return '<callback>'; if (Array.isArray(value)) return Array.from(value, item => plain(item, names)); if (React.isValidElement(value)) return { type: names.get(value.type) ?? value.type, key: value.key, props: plain(value.props, names) }; if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, names)])); return value; }
function elements(node, type) { if (Array.isArray(node)) return node.flatMap(item => elements(item, type)); if (!React.isValidElement(node)) return []; return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)]; }
function markup(node, names) { if (Array.isArray(node)) return node.map(item => markup(item, names)); if (!React.isValidElement(node)) return node; if (typeof node.type === 'function') return React.createElement('section', { key: node.key, 'data-component': names.get(node.type) }); const { children, ...props } = node.props; return React.createElement(node.type, { ...props, key: node.key }, markup(children, names)); }
function harness(modern, initial = [], behavior = {}) {
  const state = [...initial], trace = [], effects = [], memos = []; let cursor = 0;
  const useState = value => { const index = cursor++; if (!(index in state)) state[index] = value; return [state[index], next => { state[index] = typeof next === 'function' ? next(state[index]) : next; trace.push(['state', index, state[index]]); }]; };
  const useEffect = (fn, deps) => effects.push({ fn, deps }), useMemo = (fn, deps) => { memos.push(deps); return fn(); };
  const useAuth = selector => selector({ user: behavior.user });
  const Segmented = () => null, Table = () => null, Chart = () => null, Metrics = () => null, Freshness = () => null;
  const monitoringResources = createMonitoringApi({ async requestJson(path, options) { trace.push(['request', path, options]); return behavior.request ? behavior.request() : report; }, async requestText() { throw Error('unexpected text'); } });
  const context = vm.createContext({ n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, Fragment: React.Fragment, p: { useState, useEffect, useMemo }, useState, useEffect, useMemo, Or: useAuth, useAuth, URLSearchParams,
    monitoringResources, _r: Segmented, SegmentedControl: Segmented, Sr: Table, ConsoleTable: Table, xf: Chart, StackedUsageChart: Chart, qn: Metrics, MetricGrid: Metrics, Ok: Freshness, ReportFreshness: Freshness,
  });
  const baseline = projectSeries(fixture.map(entry => entry.before).join('\n')) + (behavior.restoreColors === false ? '' : '\n' + colorsFixture.before.replace('["var(--accent)", "var(--info)", "var(--ok)", "var(--warn)", "var(--err)", "var(--ink-2)"]', '["var(--chart-model)", "var(--chart-blue)", "var(--chart-green)", "var(--chart-amber)", "var(--chart-red)", "var(--chart-purple)"]'));
  vm.runInContext((modern ? sources.join('\n') : baseline) + `\nthis.methods={${fixture.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',')},BJ:${modern ? 'adminOverviewGranularities' : 'BJ'}};`, context);
  const names = new Map(Object.entries(context.methods).filter(([, value]) => typeof value === 'function').map(([key, value]) => [value, key])); for (const [key, value] of Object.entries({ Segmented, Table, Chart, Metrics, Freshness })) names.set(value, key);
  return { state, trace, effects, memos, names, methods: context.methods, components: { Segmented, Table, Chart, Metrics, Freshness }, render(name, props) { cursor = 0; effects.length = 0; memos.length = 0; return context.methods[name](props); } };
}
function compare(before, after, left, right, label) { assert.deepEqual(plain(right, after.names), plain(left, before.names), `${label}: tree/props`); assert.equal(renderToStaticMarkup(markup(right, after.names)), renderToStaticMarkup(markup(left, before.names)), `${label}: HTML`); assert.deepEqual(plain(after.trace), plain(before.trace), `${label}: effects`); }

test('admin overview freezes ten active declarations; independently demonstrates missing-color regression and recovered original palette', () => {
  assert.equal(fixture.length, 10); for (const entry of [...fixture, colorsFixture]) assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
  assert.throws(() => harness(false, [], { restoreColors: false }).methods.mJ('model-a'), /AA is not defined/);
  const before = harness(false), after = harness(true); for (const label of ['', 'a', 'sonnet', '中文模型', 'a'.repeat(200)]) assert.equal(after.methods.mJ(label), before.methods.mJ(label));
  for (const name of ['vJ', 'BJ']) assert.deepEqual(plain(after.methods[name]), plain(before.methods[name]));
});

test('admin overview route key preserves user/role/vendor identity across all roles and null users', () => {
  for (const user of [undefined, null, { id: 'a', role: 'admin' }, { id: 'b', role: 'vendor', vendor_role: 'admin' }, { id: 'b', role: 'vendor', vendor_role: 'agent' }, { id: 'b', role: 'vendor', vendor_role: 'standard' }, { id: 'c', role: 'user' }, { id: 'd', role: 'account_viewer' }]) { const before = harness(false, [], { user }), after = harness(true, [], { user }); compare(before, after, before.render('_J'), after.render('_J'), 'route'); }
});

test('admin overview preserves initial/error/stale/cached loading markup, refresh and both selectors', () => {
  for (const initial of [[], ['time', 'day', {}, 0, false, 'denied'], ['time', 'day', { 'time:day': report }, 0, false, null], ['group', 'hour', { 'group:hour': { ...report, since: null } }, 2, true, 'stale'], ['model', 'day', { 'model:day': report }, 0, false, 0]]) {
    const before = harness(false, initial), after = harness(true, initial); compare(before, after, before.render('yJ'), after.render('yJ'), 'overview'); assert.deepEqual(plain(after.effects.map(item => item.deps)), plain(before.effects.map(item => item.deps)));
    for (const item of [before, after]) { const tree = item.render('yJ'); elements(tree, 'button')[0].props.onClick(); elements(tree, item.components.Segmented).forEach((element, index) => element.props.onChange(index === 0 ? 'account' : 'hour')); }
    compare(before, after, before.render('yJ'), after.render('yJ'), 'selectors');
  }
});

test('admin report cache preserves query encoding, functional merge, cancellation and permissive message handling', async () => {
  for (const outcome of ['ok', new Error('denied'), null, 'network', { message: 0 }, { message: '' }, { message: 'custom error' }]) for (const cancelled of [false, true]) {
    const runs = [];
    for (const modern of [false, true]) {
      let resolve, reject; const pending = new Promise((yes, no) => { resolve = yes; reject = no; }); const item = harness(modern, ['model +', 'hour', { 'time:day': report }, 2, false, 'previous'], { request: () => pending });
      item.render('yJ'); const cleanup = item.effects[0].fn(); assert.deepEqual(plain(item.trace), [['state', 4, true], ['state', 5, null], ['request', '/admin/overview?slice=model+%2B&granularity=hour', undefined]]); if (cancelled) cleanup(); if (outcome === 'ok') resolve(report); else reject(outcome); await flush();
      if (cancelled) assert.equal(item.trace.length, 3); else { assert.equal(item.state[4], false); if (outcome === 'ok') assert.deepEqual(plain(Object.keys(item.state[2])), ['time:day', 'model +:hour']); else assert.equal(item.state[5], outcome?.message ?? '加载失败'); } runs.push(item);
    }
    compare(runs[0], runs[1], runs[0].render('yJ'), runs[1].render('yJ'), 'request');
  }
});

test('admin metrics retains real cost/multiplier/cache row and all numeric fallbacks', () => {
  const before = harness(false), after = harness(true);
  for (const values of [kpis, { ...kpis, blocked: 0, totalCost: null, avgMultiplier: null, cacheHitRate: null }, { ...kpis, totalCost: 0, avgMultiplier: 1, cacheHitRate: 0 }, { ...kpis, totalCost: '5', avgMultiplier: '0.5', cacheHitRate: '0.4' }]) compare(before, after, before.render('fJ', { kpis: values }), after.render('fJ', { kpis: values }), 'metrics');
  for (const value of [null, undefined, 0, 1000, '42', 'bad', NaN]) assert.equal(after.methods.zm(value), before.methods.zm(value));
});

test('admin chart preserves overwrite semantics, sparse labels, numeric fallback and formatter; rankings retain rows and cells', () => {
  const before = harness(false), after = harness(true);
  for (const rows of [[], series, [{ t: 0, label: '', v: 'bad' }, { t: null, label: 'x', v: -4 }]]) for (const granularity of ['hour', 'day']) {
    const left = before.render('xJ', { series: rows, granularity }), right = after.render('xJ', { series: rows, granularity }); compare(before, after, left, right, 'chart');
    const old = elements(left, before.components.Chart)[0], current = elements(right, after.components.Chart)[0]; if (old) { for (const value of ['bad-string-time', '2026-10-28T02:00:00Z']) assert.equal(current.props.formatX(value), old.props.formatX(value)); if (rows === series) assert.deepEqual(plain(current.props.series[0].points), [0, 6]); }
  }
  for (const top of [{}, report.top, { users: null, clients: [], models: [], blocks: [] }]) compare(before, after, before.render('gJ', { top }), after.render('gJ', { top }), 'rankings');
  for (const rows of [[], [{ label: 'a', v: 0 }], [{ label: '', v: 'bad' }, { label: 'a', v: 100 }, { label: 'a', v: -2 }]]) {
    const left = before.render('jv', { title: 'Top', rows, emptyLabel: 'none' }), right = after.render('jv', { title: 'Top', rows, emptyLabel: 'none' }); compare(before, after, left, right, 'rank table');
    const a = elements(left, before.components.Table)[0], b = elements(right, after.components.Table)[0]; for (let index = 0; index < rows.length; index++) for (let column = 0; column < 2; column++) compare(before, after, a.props.columns[column].render(a.props.rows[index]), b.props.columns[column].render(b.props.rows[index]), 'rank cell');
  }
});
