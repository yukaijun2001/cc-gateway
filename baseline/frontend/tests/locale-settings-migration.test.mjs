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
import { localeSettingsCatalog } from '../migration/locale-settings-catalog.mjs';
import { localeSettingsEdits, localeSettingsImports, replaceLocaleSettings } from '../migration/locale-settings-seams.mjs';
import { messages } from '../../../src/locale/messages.ts';
import { createProfileApi } from '../../../src/api/profile.ts';
const assemblePreservedConsole = options => assembleConsole({ ...options, migrateGuardsOverlays: false, migrateChartsKit: false, migrateBillingPage: false, migrateGroupsPage: false, migrateRequestLogs: false, migratePlansPage: false, migrateUsersPage: false, migrateCheckoutPage: false, migrateOverviewPage: false, migrateClientsPage: false, migrateAdminOverview: false, migrateAccountHelpers: false, migrateAccountSupport:false, migrateAccountDialogs: false, migrateAccountsPage: false, migrateUserEditor: false, migrateAccountComponents: false, migrateAccountPolicyEditors: false, migrateCreateAccount: false, migrateAccountImportHelpers: false, migrateAccountDetails: false, migrateAccountRequestOptions: false, migrateProxyPages: false, migrateProxyImportHelpers: false, migrateAuthentication: false, migrateAccountDetailPanels: false, migrateUsagePage: false, migrateSystemPage: false, migrateDockerConsole: false, migrateOnboardingPage: false, migrateKeyUsagePage: false, migrateAdminLogs: false, migrateVendorsPage:false, migrateModelPricing:false, migrateAlertsPage:false, migrateAuditPage:false, migrateModerationLogsPage:false, migrateLogExportPage:false, migrateVendorUsage:false, migrateVendorDetail:false, migrateConsoleShell:false,migrateConsoleShared:false,migrateSystemMonitorPage:false,migrateAdminKeyUsage:false, migrateConsoleWidgets:false,migrateSystemHelpers:false,migrateHostChartPage:false,migrateHostMonitorPage:false,migrateLifecyclePages:false,migrateLicenseModels:false,migrateHistoryPages:false,migrateCampaigns:false,migrateMetricsPage:false,migrateTemplatePages:false,migrateAdminPlans:false,migrateSystemControlsPage:false });

const fixture = JSON.parse(readFileSync(new URL('./fixtures/locale-settings-before-typescript.json', import.meta.url), 'utf8'));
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
const controlsSource = await script('components/console-controls.tsx');
const modernSource = (await Promise.all(['locale/locale.tsx', 'components/console-buttons.tsx', 'pages/auth-callback.tsx', 'pages/settings.tsx'].map(script))).join('\n');
function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(item => elements(item, type));
  if (!React.isValidElement(node)) return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)];
}
function plain(value) {
  if (typeof value === 'function') return '<callback>';
  if (Array.isArray(value)) return Array.from(value, plain);
  if (React.isValidElement(value)) return { type: typeof value.type === 'string' ? value.type : '<component>', key: value.key, props: plain(value.props) };
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]));
  return value;
}
function assertTrees(before, after, label) {
  assert.deepEqual(plain(after), plain(before), `${label}: element props/keys/order`);
  assert.equal(renderToStaticMarkup(after), renderToStaticMarkup(before), `${label}: full rendered HTML`);
}
function makeHarness(modern, options = {}) {
  const state = [...(options.state ?? [])], trace = [], effects = [];
  let cursor = 0;
  const useState = initial => {
    const index = cursor++;
    if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
    return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; trace.push(['state', index, state[index]]); }];
  };
  const localeValue = { locale: options.locale ?? 'zh', setLocale: value => trace.push(['locale', value]), t: key => options.translationPrefix ? options.translationPrefix + key : messages[options.locale ?? 'zh'][key] ?? messages.en[key] ?? key };
  const useContext = () => localeValue;
  const navigate = target => { trace.push(['navigate', target]); };
  const auth = { user: options.user, fetchMe: async () => { trace.push(['fetchMe']); if (options.fetchMeError) throw options.fetchMeError; }, logout: async () => { trace.push(['logout']); if (options.logoutError) throw options.logoutError; }, setUserFromToken: token => { trace.push(['fromToken', token]); return options.fromToken ? options.fromToken(token) : Promise.resolve(); } };
  const useAuth = selector => selector(auth);
  const params = new URLSearchParams(options.query);
  const profileResources = createProfileApi({ requestJson: async (path, config) => { trace.push(['request', path, config]); return options.request ? options.request() : { ok: true }; }, requestText: async () => { throw new Error('unexpected text'); } });
  const hooks = { ...React, useState, useContext, useCallback: callback => callback, useMemo: callback => callback(), useEffect: (effect, dependencies) => { effects.push({ effect, dependencies }); } };
  const context = vm.createContext({
    ...hooks, p: hooks, n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs,
    messages, profileResources, ai: () => navigate, useNavigate: () => navigate,
    Ud: () => [params], useSearchParams: () => [params], Or: useAuth, useAuth,
    Error, Date,
    localStorage: { getItem(key) { trace.push(['getItem', key]); if (options.storageError) throw options.storageError; return options.stored ?? null; }, setItem(key, value) { trace.push(['setItem', key, value]); if (options.storageError) throw options.storageError; } },
    navigator: { language: options.language ?? 'zh-CN' },
  });
  const originalBindings = 'fK:null,v9,B9,yk,bk,F,bt,iA,bi,hK,hJ,uJ,dJ,g9,messages:sA';
  const modernBindings = 'v9:LocaleProvider,B9:useLocale,yk:useTranslation,bk:LocaleToggle,F:ConsoleButton,bt:ConsoleCheckbox,iA:ConsoleRadio,bi:ConsoleToggle,hK:AuthCallbackPage,hJ:SettingsPage,uJ:settingsRoleLabel,dJ:settingsRegistrationDate,g9:initialLocale,messages';
  vm.runInContext(controlsSource + '\nconst te=FieldLabel, ge=ConsoleInput;\n' + (modern ? modernSource : fixture.map(entry => entry.name==='F'?entry.before.replace('ref: a,','ref: a, "data-icon-contrast": t === "primary" ? "inverse" : undefined,'):entry.before).join('\n')) + `\nthis.methods={${modern ? modernBindings : originalBindings}};`, context);
  const methods = context.methods;
  return { state, trace, effects, methods, auth, localeValue,
    render(name, props) { cursor = 0; return methods[name]?.render ? methods[name].render(props, null) : methods[name](props); },
    runEffects() { for (const { effect } of effects.splice(0)) effect(); },
  };
}

test('locale/settings extract thirteen frozen declarations with unchanged route callers and all other bytes', () => {
  const before = assemblePreservedConsole({ migrateLocaleSettings: false });
  const edits = localeSettingsEdits(before);
  assert.equal(edits.length, 13);
  assert.deepEqual(localeSettingsCatalog, fixture.map(({ before, ...entry }) => entry));
  for (const entry of fixture) {
    assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
    assert.equal(edits.find(edit => edit.name === entry.name).before, entry.before);
  }
  let expected = before;
  for (const edit of edits.toReversed()) expected = expected.slice(0, edit.start) + expected.slice(edit.end);
  const after = assemblePreservedConsole();
  assert.equal(after, localeSettingsImports + expected);
  assert.doesNotThrow(() => parseAst(after));
  for (const entry of fixture) assert.equal(after.includes(entry.before), false, entry.name);
});

test('locale/settings seams fail closed for each missing, changed or duplicated declaration', () => {
  const before = assemblePreservedConsole({ migrateLocaleSettings: false });
  for (const entry of fixture) {
    assert.throws(() => replaceLocaleSettings(before.replace(entry.before, '')), /Locale\/settings boundary changed/);
    assert.throws(() => replaceLocaleSettings(before.replace(entry.before, entry.before + '\n' + entry.before)), /Locale\/settings boundary changed|already been declared/);
    assert.throws(() => replaceLocaleSettings(before.replace(entry.before, entry.before.replace(/(function|const)/, '$1 /* changed */'))), /Locale\/settings boundary changed/);
  }
});

test('all dictionary values, locale initialization and translation interpolation retain original semantics', () => {
  const original = makeHarness(false), migrated = makeHarness(true);
  assert.deepEqual(plain(migrated.methods.messages), plain(original.methods.messages));
  for (const stored of [null, '', 'en', 'zh', 'ZH', 'fr']) for (const language of ['zh-CN', 'ZH-tw', 'en-US', 'fr', '']) {
    const before = makeHarness(false, { stored, language }), after = makeHarness(true, { stored, language });
    assert.equal(after.render('g9'), before.render('g9'));
    assert.deepEqual(after.trace, before.trace);
  }
  for (const locale of ['zh', 'en']) {
    const before = makeHarness(false, { state: [locale] }), after = makeHarness(true, { state: [locale] });
    const oldProvider = before.render('v9', { children: 'content' }), newProvider = after.render('v9', { children: 'content' });
    assert.deepEqual(plain(newProvider.props), plain(oldProvider.props));
    for (const key of [...Object.keys(messages.zh), ...Object.keys(messages.en), 'missing.key', '{0}/{0}/{1}', '', 'toString']) {
      for (const values of [[], ['replacement'], [0, false], [null, undefined]]) {
        let oldResult, newResult;
        try { oldResult = oldProvider.props.value.t(key, ...values); } catch (error) { oldResult = error.name; }
        try { newResult = newProvider.props.value.t(key, ...values); } catch (error) { newResult = error.name; }
        if (typeof oldResult === 'function') assert.equal(String(newResult), String(oldResult), key);
        else assert.equal(newResult, oldResult, key);
      }
    }
    newProvider.props.value.setLocale(locale === 'zh' ? 'en' : 'zh');
    oldProvider.props.value.setLocale(locale === 'zh' ? 'en' : 'zh');
    assert.deepEqual(after.trace, before.trace);
    assert.equal(after.state[0], before.state[0]);
  }
});

test('locale toggle and forwarded button/choice controls retain markup, prop order, refs and click targets', () => {
  for (const locale of ['zh', 'en']) for (const className of [undefined, null, '', 'override']) {
    const before = makeHarness(false, { locale }), after = makeHarness(true, { locale });
    const a = before.render('bk', { className }), b = after.render('bk', { className });
    assertTrees(a, b, 'locale toggle');
    a.props.onClick(); b.props.onClick();
    assert.deepEqual(after.trace, before.trace);
  }
  const before = makeHarness(false), after = makeHarness(true);
  for (const variant of [undefined, '', 'default', 'primary', 'ghost', 'danger', 'unknown', 'toString']) for (const size of [undefined, 'sm', 'md', 'other']) {
    const props = { variant, size, className: 'extra', type: 'submit', disabled: true, 'aria-label': 'test', onClick() {}, children: 'Submit' };
    assertTrees(before.render('F', props), after.render('F', props), 'button');
  }
  for (const name of ['bt', 'iA', 'bi']) for (const label of [undefined, '', 0, false, 'Label', React.createElement('strong', null, 'Bold')]) for (const className of [undefined, '', null, 'extra']) {
    const onClick = () => {}, onChange = () => {}, ref = { current: null };
    const props = { label, className, name: 'choice', defaultChecked: true, onClick, onChange, disabled: true, type: 'radio', 'data-id': 'extra' };
    const a = before.methods[name].render(props, ref), b = after.methods[name].render(props, ref);
    assertTrees(a, b, name);
    assert.equal(elements(b, 'input')[0].props.ref, ref);
    assert.equal(elements(b, 'input')[0].props.onChange, onChange);
    if (name === 'bi') assert.equal(elements(b, 'input')[0].props.onClick, onClick);
    else assert.equal(b.props.onClick, onClick);
  }
});

test('OAuth callback preserves parameter precedence, error text, encoding and asynchronous navigation', async () => {
  const queries = ['', 'error=expired_token', 'error=suspended', 'error=other', 'access_token=a', 'accessToken=legacy', 'access_token=&accessToken=legacy', 'access_token=new&accessToken=old', 'verified_token=verify&email=a%2Bb%40local.test', 'verifiedToken=legacy%2F%26&email=x%40local.test', 'verified_token=&verifiedToken=old&email=x', 'verified_token=new&verifiedToken=old&email=x', 'verified_token=new', 'email=x', 'error=expired_token&access_token=a', 'access_token=a&verified_token=b&email=x'];
  for (const locale of ['zh', 'en']) for (const query of queries) {
    const before = makeHarness(false, { locale, query }), after = makeHarness(true, { locale, query });
    assertTrees(before.render('hK'), after.render('hK'), 'initial callback');
    assert.equal(before.effects[0].dependencies.length, 3);
    assert.equal(after.effects[0].dependencies.length, 3);
    before.runEffects(); after.runEffects();
    await Promise.resolve();
    assert.deepEqual(plain(after.trace), plain(before.trace), query);
    assertTrees(before.render('hK'), after.render('hK'), query);
  }
  const pairs = [];
  for (const modern of [false, true]) {
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    const harness = makeHarness(modern, { query: 'access_token=pending', fromToken: () => pending });
    harness.render('hK'); harness.runEffects();
    assert.equal(harness.trace.some(row => row[0] === 'navigate'), false);
    finish(); await Promise.resolve();
    pairs.push(harness.trace);
  }
  assert.deepEqual(pairs[1], pairs[0]);
});

test('settings page keeps markup, enabled states, dates, role labels and original username initialization', () => {
  const users = [null, undefined, {}, { username: 'test_user', email: 'test@local.test', role: 'user', created_at: '2026-10-30T04:00:00Z' }, { username: '管理员', email: '', role: 'vendor', created_at: 'invalid' }, { username: '', role: 'admin', created_at: '' }];
  const states = [undefined, ['changed_name', false, null, null], [' x ', false, null, null], ['changed_name', true, null, null], ['changed_name', false, '保存失败', null], ['changed_name', false, '', '已保存']];
  for (const user of users) for (const state of states) {
    const before = makeHarness(false, { user, state }), after = makeHarness(true, { user, state });
    assertTrees(before.render('hJ'), after.render('hJ'), 'settings');
    assert.deepEqual(after.state, before.state);
  }
  const before = makeHarness(false), after = makeHarness(true);
  for (const role of [undefined, null, '', 'admin', 'user', 'vendor', 'super_admin']) assert.equal(after.render('uJ', role), before.render('uJ', role));
  for (const date of [undefined, null, '', 0, {}, 'invalid', '2026-02-28', '1970-01-01T00:00:00Z', '2026-10-30T23:59:59+08:00']) assert.equal(after.render('dJ', date), before.render('dJ', date));
});

test('settings update preserves validation, trimmed request, pending state, refresh, success and error ordering', async () => {
  for (const username of [' a ', 'ab-cd', 'abc', 'a'.repeat(32), 'a'.repeat(33), ' 新的用户 ', ' valid_name ']) for (const failure of [null, new Error('后端错误'), { message: '' }, { message: '对象错误' }, { message: null }, { message: 0 }, { message: false }, { message: 42 }, 'network error']) {
    const results = [];
    for (const modern of [false, true]) {
      let complete;
      const pending = new Promise(resolve => { complete = resolve; });
      const harness = makeHarness(modern, { user: { username: 'original', email: 'test@local.test' }, state: [username, false, 'old error', 'old success'], request: async () => { await pending; if (failure) throw failure; return { ok: true }; } });
      const page = harness.render('hJ');
      const button = page.props.children[1].props.children[2].props.children[0];
      const promise = button.props.onClick();
      const during = harness.render('hJ');
      complete(); await promise;
      results.push({ trace: plain(harness.trace), state: plain(harness.state), during, after: harness.render('hJ') });
    }
    assert.deepEqual(results[1].trace, results[0].trace);
    assert.deepEqual(results[1].state, results[0].state);
    assertTrees(results[0].during, results[1].during, 'saving');
    assertTrees(results[0].after, results[1].after, 'after saving');
  }
});

test('settings logout awaits completion before redirect and propagates failures unchanged', async () => {
  for (const failure of [undefined, new Error('logout failed')]) {
    const traces = [];
    for (const modern of [false, true]) {
      const harness = makeHarness(modern, { user: { username: 'original' }, logoutError: failure });
      const page = harness.render('hJ');
      const action = page.props.children[4].props.children.props.onClick;
      if (failure) await assert.rejects(action(), error => error === failure);
      else await action();
      traces.push(harness.trace);
    }
    assert.deepEqual(traces[1], traces[0]);
    assert.deepEqual(traces[1], failure ? [['logout']] : [['logout'], ['navigate', '/auth']]);
  }
});
