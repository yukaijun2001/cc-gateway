import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { ApiError, createConsoleApiClient } from '../../../src/api/client.ts';
import { createConsoleState, consoleActions } from '../../../src/store/console-state.ts';
import { useAuth, preservedStore } from '../../../src/store/preserved-console.ts';

const part = name => readFile(new URL(`../source/parts/${name}`, import.meta.url), 'utf8');
const override = name => readFile(new URL(`../source/local-overrides/${name}`, import.meta.url), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function environment(seed = {}) {
  const values = new Map(Object.entries(seed)), requests = [], timers = new Map(), effects = [], watchers = [];
  let sequence = 0;
  const replies = [];
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const fetch = async (url, options) => {
    const {signal,...comparable}=options;
    if(signal)assert.ok(signal instanceof AbortSignal,'native abort signal');
    requests.push({ url, options: plain(comparable) });
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    assert.ok(reply, `Unexpected fetch ${url}`);
    return new Response(reply.raw ?? JSON.stringify(reply.body), { status: reply.status ?? 200 });
  };
  const schedule = (callback, delay) => { const id = ++sequence; timers.set(id, { callback, delay }); return id; };
  const cancel = id => timers.delete(id);
  return { values, requests, timers, effects, watchers, replies, storage, fetch, schedule, cancel,
    client: { fetch, storage: () => storage, decodeBase64: value => atob(value), now: () => 1000, schedule, cancel, redirectToLogin: () => effects.push(['redirect', '/login']) },
    ui: { storage: () => storage, applyTheme: value => effects.push(['theme', value]), initializeTheme: value => effects.push(['initial', value]), watchSystemTheme: callback => { watchers.push(callback); return () => undefined; } },
  };
}
async function baseline(env) {
  const dy = initialize => {
    let state;
    const setState = patch => { const value = typeof patch === 'function' ? patch(state) : patch; if (value !== state) state = { ...state, ...value }; };
    state = initialize(setState);
    return { getState: () => state, setState };
  };
  const context = vm.createContext({
    fetch: env.fetch, localStorage: env.storage, atob, Date: { now: () => 1000 },
    setTimeout: env.schedule, clearTimeout: env.cancel, Ye() {},
    window: { location: { set href(value) { env.effects.push(['redirect', value]); } } },
    p: { createContext: () => ({}) }, dy, runConsoleRequest: run => run(),
  });
  const constants = await override('044-Zq.js');
  vm.runInContext(constants.slice(constants.indexOf('const Zw =')) + await part('045-Ia.js') + await override('046-l4.js') + await override('047-o4.js') + '\nthis.testApi={Q,c4,io,l4};this.testStores={Or,u4,m9};', context);
  return { api: { requestJson: context.testApi.Q, requestText: context.testApi.c4, setToken: context.testApi.io, refresh: context.testApi.l4 },
    auth: context.testStores.Or.getState(), features: context.testStores.u4.getState(), sidebar: context.testStores.m9.getState(),
    state: () => ({ auth: plain(context.testStores.Or.getState()), features: plain(context.testStores.u4.getState()), sidebar: plain(context.testStores.m9.getState()) }),
  };
}
async function pair(seed) {
  const oldEnv = environment(seed), newEnv = environment(seed);
  const old = await baseline(oldEnv), api = createConsoleApiClient(newEnv.client), modern = createConsoleState(api, newEnv.ui);
  newEnv.effects.length = 0;
  return { old, modern, api, oldEnv, newEnv,
    respond(...responses) { oldEnv.replies.push(...responses); newEnv.replies.push(...responses); },
    compare() {
      const { theme, ...current } = modern.store.getState();
      assert.deepEqual(plain(current), old.state());
      assert.deepEqual(newEnv.requests, oldEnv.requests);
      assert.deepEqual([...newEnv.values], [...oldEnv.values]);
      assert.deepEqual(newEnv.effects, oldEnv.effects);
      assert.deepEqual([...newEnv.timers.values()].map(x => x.delay), [...oldEnv.timers.values()].map(x => x.delay));
    },
  };
}
const result = async fn => { try { return { value: await fn() }; } catch (error) { return { error: { name: error.name, message: error.message, status: error.status, code: error.code, detail: error.detail } }; } };

test('typed auth actions match original responses, requests and state transitions', async () => {
  const p = await pair();
  const cases = [
    ['fetchAuthMethods', [], { methods: ['password_login', 'magic_code'] }],
    ['fetchAuthMethods', [], { methods: [] }],
    ['sendCode', ['user@example.invalid'], { is_new_user: false }],
    ['verifyCode', ['user@example.invalid', '123456'], { needs_username: true, verified_token: 'verification-test' }],
    ['verifyCode', ['user@example.invalid', '123456'], { access_token: 'token-test', user: { id: 'u', role: 'user' } }],
    ['completeRegister', ['user@example.invalid', 'name', 'verify-test', 'invite'], { access_token: 'register-test', user: { id: 'u2' } }],
    ['passwordLogin', ['user@example.invalid', 'test-password'], { access_token: 'login-test', user: { id: 'u3' } }],
    ['passwordRegister', ['user@example.invalid', 'name', 'test-password', ''], { access_token: 'register-test', user: { id: 'u4' } }],
    ['fetchMe', [], { id: 'u5', role: 'admin' }],
    ['setUserFromToken', ['callback-token'], { id: 'u6', role: 'vendor' }],
    ['logout', [], { ok: true }],
  ];
  for (const [method, args, body] of cases) {
    p.api.invalidate();
    p.respond({ body });
    assert.deepEqual(plain(await result(() => p.modern.auth[method](...args))), plain(await result(() => p.old.auth[method](...args))), method);
    p.compare();
  }
});

test('typed auth and feature errors preserve original catch/propagation semantics', async () => {
  const p = await pair();
  for (const [method, args] of [['fetchAuthMethods', []], ['sendCode', ['x']], ['verifyCode', ['x', '1']], ['passwordLogin', ['x', 'y']], ['fetchMe', []], ['setUserFromToken', ['x']], ['logout', []]]) {
    p.respond({ status: 503, body: { error: 'unavailable', message: 'test failure' } });
    assert.deepEqual(plain(await result(() => p.modern.auth[method](...args))), plain(await result(() => p.old.auth[method](...args))), method);
    p.compare();
  }
  for (const response of [{ body: { openai_features_enabled: true } }, { body: { openai_features_enabled: 'true' } }, { status: 500, body: {} }]) {
    p.api.invalidate(); p.respond(response); await p.old.features.load(); await p.modern.features.load(); p.compare();
  }
});

test('HTTP 401 refresh/retry, public auth errors, fallback errors and text match original transport', async () => {
  const scenarios = [
    ['/admin/groups', [{ status: 401, body: {} }, { body: { access_token: 'renewed' } }, { body: { ok: true } }]],
    ['/admin/groups', [{ status: 401, body: {} }, { body: { access_token: 'renewed' } }, { status: 403, body: { error: 'denied', detail: 'policy' } }]],
    ['/admin/groups', [{ status: 401, body: {} }, { status: 401, body: {} }]],
    ['/auth/me', [{ status: 401, body: {} }, { status: 401, body: {} }]],
    ['/auth/login', [{ status: 401, body: { error: 'invalid_credentials' } }]],
    ['/admin/test', [{ status: 502, raw: 'not json' }]],
  ];
  for (const [path, replies] of scenarios) {
    const p = await pair({ access_token: 'existing' }); p.respond(...replies);
    const options = { method: 'POST', body: '{}', headers: { 'x-test': '1' } };
    assert.deepEqual(plain(await result(() => p.modern.requestJson(path, options))), plain(await result(() => p.old.api.requestJson(path, options))), path);
    p.compare();
  }
  const p = await pair(); p.respond({ raw: 'plain text' });
  assert.equal(await p.modern.requestText('/text'), await p.old.api.requestText('/text')); p.compare();
});

test('scheduled refresh preserves timer delay, replacement and expiry redirect', async () => {
  const token = `x.${btoa(JSON.stringify({ exp: 200 }))}.signature`;
  const p = await pair({ access_token: token }); p.compare();
  assert.equal([...p.newEnv.timers.values()][0].delay, 79000);
  p.respond({ status: 401, body: {} });
  await [...p.oldEnv.timers.values()][0].callback();
  [...p.newEnv.timers.values()][0].callback();
  await new Promise(resolve => setImmediate(resolve));
  p.compare();
  p.old.api.setToken('invalid-token'); p.api.setToken('invalid-token'); p.compare();
});

test('Redux named slices expose stable legacy selectors and exact sidebar/theme effects', async () => {
  const p = await pair({ 'cc.viewAs': 'vendor', 'cc.theme': 'system' });
  for (const [name, args] of [['setViewAs', ['admin']], ['setSidebarOpen', [true]], ['toggleSidebar', []]]) {
    p.old.sidebar[name](...args); p.modern.sidebar[name](...args); p.compare();
  }
  p.modern.theme.setTheme('dark');
  assert.equal(p.modern.store.getState().theme.theme, 'dark');
  assert.equal(p.newEnv.storage.getItem('cc.theme'), 'dark');
  assert.deepEqual(p.newEnv.effects.at(-1), ['theme', 'dark']);
  const before = p.newEnv.effects.length; p.newEnv.watchers[0](); assert.equal(p.newEnv.effects.length, before);
  p.modern.theme.setTheme('system'); p.newEnv.watchers[0](); assert.deepEqual(p.newEnv.effects.at(-1), ['theme', 'system']);
  preservedStore.dispatch(consoleActions.auth.patch({ user: { id: 'selector-user' }, loading: false }));
  const snapshot = useAuth.getState(); assert.equal(useAuth.getState(), snapshot);
  function View() { return React.createElement('span', null, useAuth(value => value.user?.id)); }
  assert.equal(renderToString(React.createElement(Provider, { store: preservedStore }, React.createElement(View))), '<span>selector-user</span>');
  preservedStore.dispatch(consoleActions.auth.hideAccountPolicy());
  assert.equal(useAuth.getState().user.account_policy_access, 'hidden');
});

test('RTK request wrapper returns the original transport Error instance', async () => {
  const env = environment(), api = createConsoleApiClient(env.client), runtime = createConsoleState(api, env.ui);
  const error = new ApiError(403, 'policy_denied', 'Denied', { nested: true });
  env.replies.push(error);
  await assert.rejects(runtime.requestJson('/test'), actual => actual === error);
});

test('login render markup is unchanged by transport extraction', async () => {
  const before = await part('080-fK.js'), after = await override('080-fK.js');
  const render = source => source.slice(source.indexOf('    return n.jsx("div"'), source.indexOf('\nconst Sk ='));
  assert.equal(render(after), render(before));
});
