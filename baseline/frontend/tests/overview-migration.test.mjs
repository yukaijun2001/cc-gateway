import { projectPalette } from '../quality/visual-expectations.mjs';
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
import { createPersonalApi } from '../../../src/api/personal.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/overview-before-typescript.json', import.meta.url), 'utf8'));
const modernSources = [];
for (const module of new Set(fixture.map(entry => entry.module))) {
  const file = new URL(`../../../${module.slice(1)}`, import.meta.url);
  const transformed = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } });
  assert.equal(transformed.errors.length, 0); let source = transformed.code;
  for (const node of parseAst(source).body.toReversed()) {
    if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end);
    else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start);
  }
  modernSources.push(source);
}
const trend = [
  { bucket: '2026-10-28T02:00:00Z', model: 'sonnet', count: 2, tokens: 1400 },
  { bucket: '2026-10-28T01:00:00Z', model: 'haiku', count: 1, tokens: 200 },
  { bucket: '2026-10-28T02:00:00Z', model: 'sonnet', count: 3, tokens: 50 },
];
const report = {
  window: '24h', bucket: 'hour', wallet: { pool: null, quota: null },
  kpis: { requestCount: 2001, successRate: .955, blockedCount: 2, tokenCount: 1250000 },
  modelTrend: trend, topClients: [{ name: 'Client甲', count: 2001, tokens: 1250000 }], topModels: [{ model: 'sonnet', count: 2, tokens: 5000 }],
  recentBlocks: [{ id: '1', created_at: '2026-10-28T02:00:00Z', client_name: 'Client甲', request_model: 'sonnet', block_reason: 'IP拒绝', block_source: 'gw' }],
  report_generated_at: '2026-10-28T02:03:00Z', report_stale: false,
};
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function plain(value, names = new Map()) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, item => plain(item, names));
  if (React.isValidElement(value)) return { type: names.get(value.type) ?? value.type, key: value.key, props: plain(value.props, names) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, names)]));
  return value;
}
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}
function markup(node, names) {
  if (Array.isArray(node)) return node.map(item => markup(item, names));
  if (!React.isValidElement(node)) return node;
  if (typeof node.type === 'function') return React.createElement('section', { key: node.key, 'data-migrated-component': names.get(node.type) });
  const { children, ...props } = node.props;
  return React.createElement(node.type, { ...props, key: node.key }, markup(children, names));
}
function harness(modern, initial = [], behavior = {}) {
  const state = [...initial], effects = [], memos = [], trace = []; let cursor = 0;
  const useState = value => { const index = cursor++; if (!(index in state)) state[index] = value; return [state[index], next => { state[index] = typeof next === 'function' ? next(state[index]) : next; trace.push(['state', index, state[index]]); }]; };
  const useEffect = (fn, deps) => effects.push({ fn, deps });
  const useMemo = (fn, deps) => { memos.push(deps); return fn(); };
  const personalResources = createPersonalApi({ async requestJson(path, options) { trace.push(['request', path, options]); return behavior.request ? behavior.request(path, options) : report; }, async requestText() { throw Error('unexpected text'); } });
  const navigate = path => trace.push(['navigate', path]);
  // Shared migrated controls are represented by identical dependency functions.
  // This test asserts their complete props; their own suites assert their DOM.
  const Segmented = () => null, Chart = () => null, Wallet = () => null, Metrics = () => null, Table = () => null;
  const context = vm.createContext({ n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, p: { useState, useMemo, useEffect }, useState, useMemo, useEffect, ai: () => navigate, useNavigate: () => navigate, personalResources, Error,
    _r: Segmented, SegmentedControl: Segmented, xf: Chart, StackedUsageChart: Chart, Ak: Wallet, WalletSummary: Wallet, qn: Metrics, MetricGrid: Metrics, Sr: Table, ConsoleTable: Table, he: 'span', ConsoleBadge: 'span',
  });
  const bindings = fixture.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',');
  vm.runInContext((modern ? modernSources.join('\n') : projectPalette(fixture.map(entry => entry.before).join('\n'))) + `\nthis.methods={${bindings},SA:${modern ? 'dashboardColors' : 'SA'}};`, context);
  const names = new Map(Object.entries(context.methods).filter(([, value]) => typeof value === 'function').map(([key, value]) => [value, key]));
  for (const [name, value] of Object.entries({ Segmented, Chart, Wallet, Metrics, Table })) names.set(value, name);
  return { state, trace, effects, memos, names, methods: context.methods, components: { Segmented, Chart, Wallet, Metrics, Table }, render(name, props) { cursor = 0; effects.length = 0; memos.length = 0; return context.methods[name](props); } };
}
function compare(before, after, left, right, label) {
  assert.deepEqual(plain(right, after.names), plain(left, before.names), `${label}: full element tree and component props`);
  assert.equal(renderToStaticMarkup(markup(right, after.names)), renderToStaticMarkup(markup(left, before.names)), `${label}: DOM`);
  assert.deepEqual(plain(after.trace), plain(before.trace), `${label}: effects`);
}

test('overview migration freezes active source including paired windows/color constants', () => {
  assert.equal(fixture.length, 8);
  for (const entry of fixture) assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
  const before = harness(false), after = harness(true);
  for (const key of ['oW', 'SA']) assert.deepEqual(plain(after.methods[key]), plain(before.methods[key]));
});

test('overview preserves unavailable/loading/failure, window labels, chart-empty and stale-report DOM branches', () => {
  const empty = { ...report, window: '7d', bucket: 'day', modelTrend: [], topClients: [], topModels: [], recentBlocks: [], report_stale: true };
  for (const initial of [[], ['24h', null, true, '', 0, 'count', 'count'], ['7d', null, false, 'offline', 2, 'count', 'count'], ['24h', report, false, '', 0, 'count', 'count'], ['30d', empty, true, 'refresh failed', 3, 'tokens', 'tokens'], ['unknown', { ...empty, window: 'unknown' }, false, '', 0, 'tokens', 'count']]) {
    const before = harness(false, initial), after = harness(true, initial);
    compare(before, after, before.render('uW'), after.render('uW'), 'overview');
    assert.deepEqual(plain(after.effects.map(item => item.deps)), plain(before.effects.map(item => item.deps)));
    assert.deepEqual(plain(after.memos), plain(before.memos));
    for (const item of [before, after]) {
      const tree = item.render('uW'); const refresh = elements(tree, 'button')[0]; if (refresh) refresh.props.onClick();
      const controls = elements(tree, item.components.Segmented); controls.forEach((node, index) => node.props.onChange(index === 0 ? '30d' : 'tokens'));
      for (const node of elements(tree, item.components.Wallet)) { assert.equal(node.props.wallet, initial[1].wallet); node.props.onRecharge(); node.props.onSubscribe(); }
    }
    compare(before, after, before.render('uW'), after.render('uW'), 'actions');
  }
});

test('overview requests use original endpoint and maintain cancellation across success/failure/finally and refresh', async () => {
  for (const outcome of ['success', 'error', 'non-error']) for (const cancelled of [false, true]) {
    const runs = [];
    for (const modern of [false, true]) {
      let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
      const item = harness(modern, ['30d', report, false, 'old error', 3, 'tokens', 'count'], { request: () => promise });
      item.render('uW'); const cleanup = item.effects[0].fn();
      assert.deepEqual(plain(item.trace), [['state', 2, true], ['state', 3, ''], ['request', '/me/dashboard?window=30d', undefined]]);
      if (cancelled) cleanup();
      if (outcome === 'success') resolve({ ...report, window: '30d' }); else reject(outcome === 'error' ? new Error('dashboard denied') : 'offline');
      await flush();
      if (cancelled) assert.equal(item.trace.length, 3);
      else { assert.equal(item.state[2], false); assert.deepEqual(item.trace.at(-1), ['state', 2, false]); if (outcome !== 'success') assert.equal(item.state[3], outcome === 'error' ? 'dashboard denied' : '统计暂不可用'); }
      runs.push(item);
    }
    compare(runs[0], runs[1], runs[0].render('uW'), runs[1].render('uW'), `${outcome}/${cancelled}`);
  }
});

test('overview chart formatters, rank metric toggles and blocked-request columns preserve all cell renderers', () => {
  for (const bucket of ['hour', 'day', 'other']) for (const metric of ['count', 'tokens', 'other']) {
    const before = harness(false, ['24h', { ...report, bucket }, false, '', 0, metric, metric]), after = harness(true, ['24h', { ...report, bucket }, false, '', 0, metric, metric]);
    const trees = [before.render('uW'), after.render('uW')];
    const values = [before, after].map((item, index) => {
      const tree = trees[index];
      return {
        charts: elements(tree, item.components.Chart).map(node => ({ x: ['bad', '2026-10-28T02:03:00Z'].map(value => node.props.formatX(value)), y: [0, 1500, 1e6].map(value => node.props.formatValue(value)) })),
        ranks: elements(tree, item.methods.hA).map(node => ({ items: node.props.items, values: [0, 1001, 2e6].map(value => node.props.formatValue(value)) })),
        cells: elements(tree, item.components.Table)[0].props.columns.map(column => [
          ...report.recentBlocks,
          { created_at: 'invalid', client_name: null, request_model: null, block_reason: null, block_source: null },
          { created_at: '2026-10-20', client_name: '', request_model: '', block_reason: '', block_source: 'upstream' },
        ].map(row => plain(column.render(row), item.names))),
      };
    });
    assert.deepEqual(plain(values[1]), plain(values[0]), `${bucket}/${metric}`);
  }
});

test('model trends preserve sparse buckets, duplicate aggregation, stable ties, top-six selection and count/token split', () => {
  const before = harness(false), after = harness(true);
  const many = Array.from({ length: 9 }, (_, index) => ({ model: `m${index}`, bucket: index % 2 ? 'b' : 'a', count: 9 - index, tokens: index * 100 }));
  for (const rows of [[], trend, many, [...many, ...many], [{ model: 'zero', bucket: '', count: 0, tokens: 0 }], [{ model: 'negative', bucket: 'b', count: -10, tokens: -20 }]]) for (const kind of ['count', 'tokens', 'other']) {
    const old = before.methods.NA(rows, kind), result = after.methods.NA(rows, kind);
    assert.deepEqual(plain(result), plain(old));
    assert.equal(result.series.length <= 6, true);
  }
  assert.deepEqual(plain(after.methods.NA(trend, 'count')), { xAxis: ['2026-10-28T01:00:00Z', '2026-10-28T02:00:00Z'], series: [{ label: 'sonnet', color: 'var(--chart-model)', points: [0, 5] }, { label: 'haiku', color: 'var(--chart-blue)', points: [1, 0] }] });
  for (const index of [0, 1, 5, 6, 10, -1]) assert.equal(after.methods.cW(index), before.methods.cW(index));
  for (const value of [0, -0, 1.5, -2.5, 999, 1000, -1050, 999999, 1000000, -1250000, NaN, Infinity]) assert.equal(after.methods.Hm(value), before.methods.Hm(value));
  for (const date of ['', 'invalid-date-value', '2026-10-28T02:03:00Z']) for (const bucket of ['hour', 'day', 'other']) assert.equal(after.methods.kA(date, bucket), before.methods.kA(date, bucket));
});

test('rank lists and report freshness retain exact widths, number formatting and null/stale markup', () => {
  const before = harness(false), after = harness(true);
  for (const items of [[], [{ label: 'empty', value: 0 }], [{ label: 'a', value: 100 }, { label: 'b', value: 1 }, { label: 'negative', value: -2 }]]) for (const formatter of [undefined, value => `$${value.toFixed(2)}`]) {
    const props = { items, formatValue: formatter }; compare(before, after, before.render('hA', props), after.render('hA', props), 'rank');
  }
  for (const data of [undefined, null, {}, { report_generated_at: '' }, { report_generated_at: 'invalid' }, report, { ...report, report_stale: true }]) compare(before, after, before.render('Ok', { report: data }), after.render('Ok', { report: data }), 'freshness');
});
