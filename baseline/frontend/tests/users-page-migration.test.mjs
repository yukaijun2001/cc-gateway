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
import { createUsersApi } from '../../../src/api/users.ts';
import { createGroupsApi } from '../../../src/api/groups.ts';
import { createClientsApi } from '../../../src/api/clients.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/users-page-before-typescript.json', import.meta.url), 'utf8'));
const file = new URL('../../../src/pages/admin-users.tsx', import.meta.url);
const transformed = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: 'tsx', jsx: { runtime: 'automatic', development: false } });
assert.equal(transformed.errors.length, 0);
let modernSource = transformed.code;
for (const node of parseAst(modernSource).body.toReversed()) {
  if (node.type === 'ImportDeclaration') modernSource = modernSource.slice(0, node.start) + modernSource.slice(node.end);
  else if (node.type === 'ExportNamedDeclaration') modernSource = modernSource.slice(0, node.start) + modernSource.slice(node.declaration.start);
}
const factoryBindings = new Set(['Kte', 'zte', 'b6', 'C6', 'zi']);
const groups = [{ id: 'group/a', name: '甲组' }, { id: 'group-b', name: '备用<&>' }];
const clients = ['pending', 'active', 'suspended', 'other'].map((status, index) => ({ id: `client-${index}`, name: `客户端 ${index}`, status, group_id: index === 1 ? 'group/a' : null, created_at: index === 0 ? 'invalid' : '2026-10-20T02:03:00Z' }));
const user = { id: 'user/a', email: 'a@local.test', username: '测试用户', role: 'user', status: 'active', permissions: ['account_pool_view'], clients };
const settle = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

function plain(value, names = new Map()) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, item => plain(item, names));
  if (React.isValidElement(value)) return { type: names.get(value.type) ?? value.type, key: value.key, props: plain(value.props, names) };
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, names)]));
  return value;
}
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}
function button(tree, text) { const result = elements(tree, 'button').find(node => node.props.children === text); assert.ok(result, text); return result; }
function markup(node, names) {
  if (Array.isArray(node)) return node.map(item => markup(item, names));
  if (!React.isValidElement(node)) return node;
  if (typeof node.type === 'function') return React.createElement('section', { key: node.key, 'data-migrated-component': names.get(node.type) });
  const { children, ...props } = node.props;
  // These tags stand in for shared controls whose exact implementations have
  // independent parity tests. Keep every page DOM attribute/class untouched.
  for (const key of ['variant', 'size', 'tone', 'label', 'onClose', 'onError', 'user']) if (typeof props[key] === 'object' || key !== 'size') delete props[key];
  return React.createElement(node.type, { ...props, key: node.key }, markup(children, names));
}
function makeHarness(modern, initial = [], behavior = {}) {
  const state = [...initial], trace = [], effects = [], callbacks = [], timers = new Map(); let cursor = 0, nextTimer = 0;
  const useState = value => { const index = cursor++; if (!(index in state)) state[index] = value; return [state[index], next => { state[index] = typeof next === 'function' ? next(state[index]) : next; trace.push(['state', index, state[index]]); }]; };
  const useEffect = (fn, deps) => effects.push({ fn, deps });
  const useCallback = (fn, deps) => { callbacks.push({ fn, deps }); return fn; };
  const transport = { async requestJson(path, options) { trace.push(['request', path, options]); if (behavior.request) return behavior.request(path, options); return path.startsWith('/admin/users?') ? { users: [user], total: 1 } : path === '/admin/groups' ? { items: groups } : {}; }, async requestText() { throw Error('unexpected text transport'); } };
  const alert = message => { trace.push(['alert', message]); };
  const confirm = async (message, options) => { trace.push(['confirm', message, options]); return behavior.confirm !== false; };
  const context = vm.createContext({
    n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, Fragment: React.Fragment,
    p: { useState, useEffect, useCallback }, useState, useEffect, useCallback, Error, URLSearchParams,
    F: 'button', ConsoleButton: 'button', ge: 'input', ConsoleInput: 'input', nt: 'select', ConsoleSelect: 'select',
    Ga: 'section', ConsoleToolbar: 'section', te: 'label', FieldLabel: 'label', he: 'span', ConsoleBadge: 'span', Gte: 'user-editor',
    userResources: createUsersApi(transport), groupResources: createGroupsApi(transport), clientResources: createClientsApi(transport),
    _6: { user: '普通用户', account_viewer: '账号观察员', admin: '管理员' }, UT: { account_pool_view: '账号池只读' }, At: { alert, confirm },
    setTimeout(fn, delay) { const id = ++nextTimer; trace.push(['timer', id, delay]); timers.set(id, fn); return id; },
    clearTimeout(id) { trace.push(['clearTimer', id]); timers.delete(id); },
  });
  const init = modern ? '\nconst migrated = createUsersPageComponents({UserEditor:Gte,roleLabels:_6,permissionLabels:UT,alert:At.alert,confirm:At.confirm});' : '';
  const bindings = fixture.map(entry => `${entry.name}:${modern ? `${factoryBindings.has(entry.name) ? 'migrated.' : ''}${entry.exportName}` : entry.name}`).join(',');
  vm.runInContext((modern ? modernSource : fixture.map(entry => {if(entry.name==='b6')return 'function b6(e,vendorRole){const tone=e==="account_viewer"?"info":"mute";const vendorLabels={agent:"总代理",admin:"供应商管理员",standard:"供应商"};return n.jsx(he,{tone,children:e==="vendor"?vendorLabels[vendorRole??""]??"供应商":_6[String(e)]??"未知角色"});}';if(entry.name==='w6')return 'function w6(e){const labels={active:"正常",banned:"已封禁",disabled:"已停用",suspended:"已停用",pending:"待审核",inactive:"未激活",deleted:"已删除"};return n.jsx(he,{tone:e==="active"?"ok":e==="banned"?"err":"warn",children:labels[e??""]??"未知状态"});}';if(entry.name==='Ute')return 'function Ute(e){const labels={active:"启用",pending:"待审核",suspended:"已停用",disabled:"已停用",rejected:"已驳回",deleted:"已删除"};return n.jsx(he,{tone:e==="active"?"ok":e==="pending"?"warn":["suspended","disabled","rejected"].includes(e)?"err":"mute",children:labels[e]??"未知状态"});}';return entry.before;}).join('\n')) + init + `\nthis.methods={${bindings}};`, context);
  const names = new Map(Object.entries(context.methods).filter(([, value]) => typeof value === 'function').map(([key, value]) => [value, key]));
  return { state, trace, effects, callbacks, timers, names, methods: context.methods,
    render(name, props) { cursor = 0; effects.length = 0; callbacks.length = 0; return context.methods[name](props); },
    flushTimers() { for (const [id, fn] of timers) { timers.delete(id); fn(); } },
  };
}
function assertPair(before, after, beforeTree, afterTree, label) {
  assert.deepEqual(plain(afterTree, after.names), plain(beforeTree, before.names), `${label}: element props/keys/order`);
  assert.equal(renderToStaticMarkup(markup(afterTree, after.names)), renderToStaticMarkup(markup(beforeTree, before.names)), `${label}: rendered HTML`);
  assert.deepEqual(plain(after.trace), plain(before.trace), `${label}: side effects`);
}

test('users migration uses eleven independently frozen declarations with stable hashes', () => {
  assert.equal(fixture.length, 11);
  for (const entry of fixture) assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256, entry.name);
  for (const modern of [false, true]) assert.equal(makeHarness(modern).methods.GT, 50);
  assert.doesNotMatch(readFileSync(file, 'utf8'), /\bany\b|@ts-ignore|@ts-nocheck|\beval\s*\(/);
});

test('users list preserves loading/empty/populated DOM, controls, page boundaries and row/editor ports', () => {
  for (const initial of [[], [[], [], 0, 1, '', false, null], [[user], groups, 101, 1, '', false, null], [[user], groups, 101, 3, ' a ', false, null], [[], groups, 100, 2, '', true, { message: 'Error<&>', tone: 'err' }]]) {
    const before = makeHarness(false, initial), after = makeHarness(true, initial);
    const a = before.render('Kte'), b = after.render('Kte'); assertPair(before, after, a, b, 'users page');
    assert.deepEqual(plain(after.callbacks.map(item => item.deps)), plain(before.callbacks.map(item => item.deps)));
    assert.deepEqual(plain(after.effects.map(item => item.deps)), plain(before.effects.map(item => item.deps)));
    for (const harness of [before, after]) {
      let tree = harness.render('Kte'); elements(tree, 'input')[0].props.onChange({ target: { value: '  new search  ' } });
      tree = harness.render('Kte'); harness.effects[1].fn();
      const row = elements(tree, harness.methods.zte)[0]; if (row) { assert.equal(row.props.user, user); row.props.onError('row failed'); }
      elements(tree, harness.methods.qte)[0].props.onClose();
      if (initial[2] > 50) { button(tree, '上一页').props.onClick(); button(tree, '下一页').props.onClick(); }
    }
    assertPair(before, after, before.render('Kte'), after.render('Kte'), 'list events');
  }
});

test('users loading preserves actual URLs, concurrent API start, defaults, errors and finally ordering', async () => {
  for (const responseCase of ['ok', 'empty', 'error', 'non-error']) {
    const runs = [];
    for (const modern of [false, true]) {
      const pending = []; const harness = makeHarness(modern, [[user], groups, 200, 4, ' a+b / 中文 ', false, null], { request(path) { return new Promise((resolve, reject) => pending.push({ path, resolve, reject })); } });
      harness.render('Kte'); const result = harness.callbacks[0].fn();
      assert.equal(harness.state[5], true); assert.equal(pending.length, 2, 'both resources start before either resolves');
      assert.deepEqual(pending.map(item => item.path), ['/admin/users?expand=clients&page=4&limit=50&search=a%2Bb+%2F+%E4%B8%AD%E6%96%87', '/admin/groups']);
      if (responseCase === 'error') pending[0].reject(new Error('users denied'));
      else if (responseCase === 'non-error') pending[0].reject('offline');
      else pending[0].resolve(responseCase === 'empty' ? {} : { users: [user], total: 151 });
      pending[1].resolve(responseCase === 'empty' ? {} : { items: groups }); await result;
      assert.equal(harness.state[5], false);
      assert.deepEqual(harness.trace.at(-1), ['state', 5, false]);
      if (responseCase === 'error' || responseCase === 'non-error') { assert.equal(harness.state[6].message, responseCase === 'error' ? 'users denied' : '加载失败'); assert.equal(harness.state[2], 200); }
      runs.push(harness);
    }
    assertPair(runs[0], runs[1], runs[0].render('Kte'), runs[1].render('Kte'), responseCase);
  }
});

test('user/client rows preserve every render branch, expansion, edit close and callback identities', () => {
  for (const status of ['active', 'banned', 'other']) for (const list of [undefined, null, [], clients]) for (const initial of [[false, false, false], [true, false, false], [true, true, true]]) {
    const props = { user: { ...user, status, clients: list }, groups, onChange() {}, onError() {} };
    const before = makeHarness(false, initial), after = makeHarness(true, initial);
    assertPair(before, after, before.render('zte', props), after.render('zte', props), 'client row');
    for (const harness of [before, after]) {
      let tree = harness.render('zte', props); button(tree, initial[0] ? '收起' : '展开').props.onClick(); button(tree, '编辑').props.onClick();
      tree = harness.render('zte', props); const editor = elements(tree, 'user-editor')[0];
      assert.equal(editor.props.user, props.user); assert.equal(editor.props.onChange, props.onChange); assert.equal(editor.props.onError, props.onError); editor.props.onClose();
    }
    assertPair(before, after, before.render('zte', props), after.render('zte', props), 'row interactions');
  }
});

test('all seven user/client mutation handlers preserve method/path/body, confirmation, busy state and errors', async () => {
  const scenarios = [
    { action: '封禁', path: '/admin/users/user/a/ban', confirmation: '封禁 a@local.test？\n该用户名下所有 client 将立刻失效。' },
    { action: '解封', path: '/admin/users/user/a/unban', status: 'banned' },
    { action: '审核通过', path: '/admin/clients/client-0/approve' },
    { action: '驳回', path: '/admin/clients/client-0/reject', confirmation: '驳回并删除客户端「客户端 0」？此操作不可恢复。' },
    { action: '停用', path: '/clients/client-1/suspend', confirmation: '停用客户端「客户端 1」？用户将无法继续使用该 client。' },
    { action: '启用', path: '/clients/client-2/activate' },
    ...['', 'auto', 'group/a'].map(value => ({ action: 'select', value, path: '/admin/groups/clients/client-0', body: JSON.stringify({ groupId: !value || value === 'auto' ? null : value }) })),
  ];
  for (const scenario of scenarios) for (const outcome of ['ok', 'cancel', 'error', 'non-error', 'alert']) {
    const runs = [];
    for (const modern of [false, true]) {
      let resolve, reject; const pending = new Promise((yes, no) => { resolve = yes; reject = no; });
      const harness = makeHarness(modern, [true, false, false], { confirm: outcome !== 'cancel', request: () => pending });
      const props = { user: { ...user, status: scenario.status ?? user.status }, groups, onChange: () => harness.trace.push(['change']), ...(outcome === 'alert' ? {} : { onError: message => harness.trace.push(['error', message]) }) };
      const tree = harness.render('zte', props);
      const result = scenario.action === 'select' ? elements(tree, 'select')[0].props.onChange({ target: { value: scenario.value } }) : button(tree, scenario.action).props.onClick();
      await settle();
      const cancelled = scenario.confirmation && outcome === 'cancel';
      if (cancelled) { assert.equal(harness.state[1], false); assert.equal(harness.trace.filter(item => item[0] === 'request').length, 0); }
      else {
        assert.equal(harness.state[1], true);
        assert.deepEqual(plain(harness.trace.find(item => item[0] === 'request')), ['request', scenario.path, { method: 'POST', ...(scenario.body ? { body: scenario.body } : {}) }]);
        if (outcome === 'error' || outcome === 'alert') reject(new Error('mutation denied')); else if (outcome === 'non-error') reject(null); else resolve({});
      }
      await result; assert.equal(harness.state[1], false);
      if (scenario.confirmation) assert.deepEqual(plain(harness.trace[0]), ['confirm', scenario.confirmation, { danger: true }]);
      if (!cancelled) assert.deepEqual(harness.trace.at(-1), ['state', 1, false]);
      runs.push(harness);
    }
    assert.deepEqual(plain(runs[1].trace), plain(runs[0].trace), `${scenario.action}/${outcome}`);
  }
});

test('toast preserves null/success/error markup, close identity, 3500ms expiry and cleanup', () => {
  for (const toast of [null, { message: 'Success<&>', tone: 'ok' }, { message: '失败', tone: 'err' }, { message: '', tone: 'other' }]) {
    const runs = [];
    for (const modern of [false, true]) {
      const harness = makeHarness(modern); const onClose = () => harness.trace.push(['close']);
      const tree = harness.render('qte', { toast, onClose }); const cleanup = harness.effects[0].fn();
      if (toast) { assert.equal(elements(tree, 'button')[0].props.onClick, onClose); harness.flushTimers(); cleanup(); }
      else { assert.equal(cleanup, undefined); assert.equal(harness.timers.size, 0); }
      runs.push({ harness, tree });
    }
    assertPair(runs[0].harness, runs[1].harness, runs[0].tree, runs[1].tree, 'toast');
  }
});

test('user badges, error adapter and date helpers preserve unknown/null/valid values', () => {
  const before = makeHarness(false), after = makeHarness(true);
  for (const name of ['b6', 'w6', 'Ute']) for (const value of [undefined, null, '', 'admin', 'user', 'account_viewer', 'active', 'banned', 'pending', 'suspended', 'unknown']) assertPair(before, after, before.render(name, value), after.render(name, value), name);
  for (const value of [undefined, null, [], ['unknown'], ['account_pool_view'], ['account_pool_view', 'unknown', 'account_pool_view']]) assertPair(before, after, before.render('C6', value), after.render('C6', value), 'permissions');
  for (const name of ['j6', 'zT']) for (const value of [undefined, null, '', 0, 1, 'invalid', '2026-10-20T02:03:00Z', '2024-02-29']) assert.equal(after.render(name, value), before.render(name, value), name);
  for (const error of [new Error('denied'), new Error(''), 'network', null]) for (const callback of [false, true]) {
    for (const harness of [before, after]) harness.methods.zi(error, callback ? message => harness.trace.push(['errorCallback', message]) : undefined);
    assert.deepEqual(plain(after.trace), plain(before.trace));
  }
});
