import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm';
import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import React from 'react'; import * as jsxRuntime from 'react/jsx-runtime'; import { renderToStaticMarkup } from 'react-dom/server';
import { transform } from 'rolldown/utils'; import { parseAst } from 'rolldown/parseAst';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/account-components-before-typescript.json', import.meta.url), 'utf8'));
const helpers = JSON.parse(readFileSync(new URL('./fixtures/account-helpers-before-typescript.json', import.meta.url), 'utf8'));
const transformed = [];
for (const module of new Set([...helpers, ...fixture].map(entry => entry.module))) {
  const file = new URL(`../../../${module.slice(1)}`, import.meta.url); const result = await transform(file.pathname, readFileSync(file, 'utf8'), { lang: module.endsWith('tsx') ? 'tsx' : 'ts', jsx: { runtime: 'automatic', development: false } }); assert.equal(result.errors.length, 0); let source = result.code;
  for (const node of parseAst(source).body.toReversed()) {
    if (node.type === 'ImportDeclaration') source = source.slice(0, node.start) + source.slice(node.end);
    else if (node.type === 'ExportNamedDeclaration') source = source.slice(0, node.start) + source.slice(node.declaration.start);
  }
  transformed.push(source);
}
class FixedDate extends Date { constructor(...args) { super(...(args.length ? args : ['2026-10-30T04:00:00Z'])); } static now() { return Date.parse('2026-10-30T04:00:00Z'); } }
const usage = { today: { opus: .12345, fable: 2 }, five_hour: { opus: 0, fable: .8 }, seven_day: { opus: 13.4, fable: null }, thirty_day: { opus: 300, fable: 10 } };
const base = { id: 'acc-a', name: '账户甲', provider: 'anthropic', auth_kind: 'oauth', status: 'active', health_status: 'healthy', inference_backend: 'native', account_type: 'max', subscription_info: { plan: 'max' }, group_ids: ['group-a', 'missing'], created_at: '2026-10-01T02:03:00Z', last_used_at: '2026-10-30T03:15:00Z', max_rpm: 10, max_sessions: 10, stats: { rpm: 8, tpm: 1200, concurrent: 2, daily_req: 103, daily_tok: 2200, daily_cost: .15, active_sessions: 2, cooldown_remaining_seconds: 0, claude_utilization: { five_hour: { utilization: 12.3 }, seven_day: { utilization: 5 }, seven_day_sonnet: { utilization: 10 }, limits: [{ kind: 'weekly_scoped', percent: 60, scope: { model: { display_name: 'Fable' } }, is_active: true }], extra_usage: { is_enabled: true } } } };
function plain(value, names = new Map()) { if (typeof value === 'function') return '<callback>'; if (Array.isArray(value)) return Array.from(value, item => plain(item, names)); if (React.isValidElement(value)) return { type: names.get(value.type) ?? value.type, key: value.key, props: plain(value.props, names) }; if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item, names)])); return value; }
function elements(node, type) { if (Array.isArray(node)) return node.flatMap(item => elements(item, type)); if (!React.isValidElement(node)) return []; return [...(node.type === type ? [node] : []), ...elements(node.props.children, type)]; }
function fullMarkup(node) {
  if (Array.isArray(node)) return node.map(fullMarkup);
  if (!React.isValidElement(node)) return node;
  if (typeof node.type === 'function') return fullMarkup(node.type(node.props));
  const { children, ...props } = node.props;
  for (const key of ['variant', 'tone', 'size', 'color', 'name', 'id']) delete props[key];
  return React.createElement(node.type, { ...props, key: node.key }, fullMarkup(children));
}
function harness(modern) {
  const trace = [];
  const context = vm.createContext({ n: jsxRuntime, _jsx: jsxRuntime.jsx, _jsxs: jsxRuntime.jsxs, Fragment: React.Fragment,
    he: 'span', ConsoleBadge: 'span', F: 'button', ConsoleButton: 'button', bt: 'input', ConsoleCheckbox: 'input', Su: 'div', GroupBadge: 'div',
    Date: FixedDate, window: undefined,
  });
  const entries = [...helpers, ...fixture];
  vm.runInContext((modern ? transformed.join('\n') : entries.map(entry => {let text=entry.before;if(entry.name==='ml')text=text.replace('fable: "var(--accent)"','fable: "var(--chart-fable)"');if(entry.name==='XB')text=text.replace('text-white font-semibold','font-semibold').replace('background: LV(t)','background: "var(--mute-bg)", color: "var(--icon-foreground)"').replace('children: s','"data-account-type": t ?? undefined, children: s');if(entry.name==='AV')text=text.replace('color: s.logoColor','color: "var(--icon-foreground)"');if(entry.name==='PV')text=text.replace('color: eF','color: "var(--icon-foreground)"');return text;}).join('\n')) + `\nthis.methods={${entries.map(entry => `${entry.name}:${modern ? entry.exportName : entry.name}`).join(',')},TV:${modern ? 'dockerArtworkPath' : 'TV'}};`, context);
  const names = new Map(Object.entries(context.methods).filter(([, value]) => typeof value === 'function').map(([key, value]) => [value, key]));
  return { trace, methods: context.methods, names, render(name, props) { return context.methods[name](props); } };
}
function compare(before, after, left, right, label) { assert.deepEqual(plain(right, after.names), plain(left, before.names), `${label}: full tree/props`); assert.equal(renderToStaticMarkup(fullMarkup(right)), renderToStaticMarkup(fullMarkup(left)), `${label}: expanded HTML`); assert.deepEqual(plain(after.trace), plain(before.trace), `${label}: events`); }

test('account presentation freezes thirty active declarations, artwork paths and exact shared-helper alias', () => {
  assert.equal(fixture.length, 30); for (const entry of fixture) assert.equal(createHash('sha256').update(entry.before).digest('hex'), entry.sha256);
  const before = harness(false), after = harness(true); for (const name of ['ml', 'Z4', 'eF', 'TV']) assert.deepEqual(plain(after.methods[name]), plain(before.methods[name]));
  for (const item of [before, after]) assert.equal(item.methods.pl, item.methods.JB);
});

test('account cards preserve provider/backend/status/policy/group/usage branches and fully expanded DOM', () => {
  const rows = [base, { ...base, inference_backend: 'docker', proxy_generation: 3, token_revision: 4 }, { ...base, provider: 'openai', auth_kind: 'api_key', group_ids: [], group_id: 'group-a' }, { ...base, provider: 'openai', stats: { ...base.stats, openai_codex_usage: { five_hour: { used_percent: 80, resets_at: '2026-10-30T05:03:00Z' }, seven_day: { used_percent: 3 } } } }, { ...base, provider: 'openai', stats: { ...base.stats, openai_codex_usage: null } }, { ...base, status: 'disabled', health_status: 'revoked', disabled_at: '2026-10-30T02:00:00Z', last_error: 'expired', recovery_state: 'failed' }, { ...base, stats: { ...base.stats, cooldown: true, cooldown_reason: '限额', cooldown_remaining_seconds: 125, disguise: { learned: true, tools_count: 15 } } }, { ...base, proxy_block_reason: 'proxy offline', last_error: 'old error' }, { ...base, outbound_proxy_id: 'p', last_error: 'Bound outbound proxy is down' }, { ...base, last_error: 'other error', health_status: 'identity_verification_required' }, { ...base, recovery_state: 'scheduled', recovery_attempts: 2, last_error: 'access-only expired' }, { ...base, subscription_info: { plan: 'team', seat_tier: 'premium', fable_access: 'credits_required', extra_usage_enabled: false }, stats: { ...base.stats, fable5_cooldown: true, fable5_cooldown_reason: 'credits', fable5_cooldown_remaining_seconds: 75 } }, { ...base, group_ids: null, group_id: null, email: '', subscription_info: null, stats: { cooldown_remaining_seconds: 0 } }];
  for (const row of rows) for (const selected of [false, true]) {
    const before = harness(false), after = harness(true);
    const props = { row, groups: [{ id: 'group-a', name: 'wutong', color: 'teal' }], selected, selectable: selected, accountPolicyVisible: !selected, modelUsage: selected ? usage : undefined, modelUsageGeneratedAt: selected ? '2026-10-30T03:00:00Z' : undefined };
    compare(before, after, before.render('Tee', props), after.render('Tee', props), 'account card');
  }
});

test('account card selection preserves propagation boundary and open/reauthorize/select callback identity', () => {
  const before = harness(false), after = harness(true); const trees = [];
  for (const item of [before, after]) {
    const onOpen = () => item.trace.push(['open']), onReauthorize = () => item.trace.push(['reauthorize']), onSelect = value => item.trace.push(['select', value]);
    const tree = item.render('Tee', { row: base, groups: [], selectable: true, onOpen, onReauthorize, onSelect });
    const buttons = elements(tree, 'button'); assert.equal(buttons[0].props.onClick, onOpen); assert.equal(buttons[1].props.onClick, onReauthorize); buttons.forEach(button => button.props.onClick());
    const checkbox = elements(tree, 'input')[0]; checkbox.props.onChange({ target: { checked: true } });
    elements(tree, 'div').find(node => node.props.className === 'absolute left-3 top-3 z-10').props.onClick({ stopPropagation() { item.trace.push(['stop']); } }); trees.push(tree);
  }
  compare(before, after, trees[0], trees[1], 'card events');
});

test('model usage summary and windows retain missing/real values, stale messages, refresh behavior and token titles', () => {
  const before = harness(false), after = harness(true);
  for (const data of [undefined, null, usage]) for (const model of ['opus', 'fable', 'unknown']) compare(before, after, before.render('_f', { usage: data, model }), after.render('_f', { usage: data, model }), 'model usage');
  for (const props of [{}, { usage, generatedAt: '2026-10-30T03:00:00Z', message: '已更新', scopeLabel: 'wutong' }, { usage, generatedAt: 'invalid', error: 'offline', message: 'ignored', loading: true }, { error: 'initial error', loading: false }]) {
    const trees = [];
    for (const item of [before, after]) { const onRefresh = () => item.trace.push(['refresh']); const tree = item.render('dx', { ...props, onRefresh }); assert.equal(elements(tree, 'button')[0].props.onClick, onRefresh); onRefresh(); trees.push(tree); } compare(before, after, trees[0], trees[1], 'summary');
  }
  for (const windows of [undefined, {}, { cost_5h: .12, req_5h: 4, tokens_5h: 1500, cost_7d: 2, req_7d: -3, tokens_7d: -5, cost_30d: 12.345, req_30d: 22.9, tokens_30d: '300' }, { cost_5h: null, req_5h: null }]) for (const compact of [false, true]) compare(before, after, before.render('c6', { row: { ...base, usage_windows: windows }, compact }), after.render('c6', { row: { ...base, usage_windows: windows }, compact }), 'windows');
});

test('account recovery/status/throughput presentation retains quota thresholds and policy-hidden slot semantics', () => {
  const before = harness(false), after = harness(true);
  for (const recovery_state of [undefined, 'scheduled', 'running', 'failed']) for (const last_error of [null, 'access-only expired', 'NO REFRESH_TOKEN cannot refresh', 'other']) compare(before, after, before.render('o6', { ...base, recovery_state, last_error, recovery_attempts: 2 }), after.render('o6', { ...base, recovery_state, last_error, recovery_attempts: 2 }), 'recovery');
  for (const rpm of [0, 7, 8, 10, 15]) for (const max_rpm of [0, 10]) compare(before, after, before.render('Pee', { row: { ...base, max_rpm, stats: { ...base.stats, rpm } } }), after.render('Pee', { row: { ...base, max_rpm, stats: { ...base.stats, rpm } } }), 'throughput');
  for (const inference_backend of ['docker', 'native']) for (const policyVisible of [undefined, true, false]) for (const stats of [{}, { session_slots: { used: 8, max: 10 } }, { active_sessions: 1, disguise: { learned: true, tools_count: 21 } }]) compare(before, after, before.render('Mee', { row: { ...base, inference_backend, stats }, policyVisible }), after.render('Mee', { row: { ...base, inference_backend, stats }, policyVisible }), 'runtime');
});

test('avatar, field, metrics, exact provider artwork and percentage bars preserve all display branches', () => {
  const before = harness(false), after = harness(true);
  for (const name of ['', 'abc', '中文']) for (const type of [undefined, 'pro', 'max', 'team', 'enterprise', 'unknown']) for (const size of [undefined, 32]) compare(before, after, before.render('XB', { name, type, size }), after.render('XB', { name, type, size }), 'avatar');
  for (const tone of [undefined, 'warn', 'err', 'ok']) for (const hint of [undefined, '', 'hint']) for (const onClick of [undefined, () => {}]) { const props = { label: '额度', value: 0, hint, tone, title: 'title', onClick }; compare(before, after, before.render('da', props), after.render('da', props), 'metric'); compare(before, after, before.render('U0', { ...props, sub: hint }), after.render('U0', { ...props, sub: hint }), 'tiny metric'); }
  for (const provider of ['anthropic', 'openai']) for (const size of [undefined, 10]) { compare(before, after, before.render('AV', { provider, size }), after.render('AV', { provider, size }), 'provider logo'); compare(before, after, before.render('u3', { provider }), after.render('u3', { provider }), 'provider corner'); }
  for (const name of ['AV', 'u3']) for (const item of [before, after]) assert.throws(() => item.render(name, { provider: 'unknown' }), /Cannot read/);
  for (const props of [{}, { size: 16, className: 'extra' }]) compare(before, after, before.render('PV', props), after.render('PV', props), 'docker logo'); compare(before, after, before.render('d3'), after.render('d3'), 'docker corner');
  compare(before, after, before.render('$v', { label: '名称', value: '甲' }), after.render('$v', { label: '名称', value: '甲' }), 'field');
  for (const percentage of [undefined, null, -1, 0, 69, 70, 89, 90, 100, 130, NaN]) for (const valueLabel of [undefined, '', '未加载']) compare(before, after, before.render('Eh', { label: '7d', percentage, color: 'pink', valueLabel }), after.render('Eh', { label: '7d', percentage, color: 'pink', valueLabel }), 'usage bar');
});

test('account display helpers preserve reset time rounding, missing input, cooldown credits and numeric semantics', () => {
  const before = harness(false), after = harness(true);
  for (const date of [undefined, null, '', 'invalid', '2026-10-30T03:00:00Z', '2026-10-30T04:30:00Z', '2026-10-30T08:12:00Z', '2026-11-01T05:00:00Z']) for (const name of ['MV', 'fd', 'K4']) assert.equal(after.methods[name](date), before.methods[name](date), name);
  for (const value of [undefined, null, {}, { utilization: null }, { utilization: 120 }, { utilization: -2 }, { utilization: 5 }, { utilization: NaN }]) assert.equal(after.methods.vu(value), before.methods.vu(value));
  for (const state of [undefined, null, {}, { is_active: true }, { is_active: false }]) assert.equal(after.methods.U4(state), before.methods.U4(state));
  for (const stats of [undefined, null, {}, { fable5_cooldown: true, fable5_cooldown_remaining_seconds: 61 }, { fable5_cooldown: true, fable5_cooldown_reason: 'Credits required', fable5_cooldown_remaining_seconds: 0 }]) for (const subscription of [undefined, null, {}, { fable_access: 'credits_required', extra_usage_enabled: false }, { fable_access: 'credits_required', extra_usage_enabled: true }, { fable_access: 'unknown' }]) assert.equal(after.methods.H4(stats, subscription), before.methods.H4(stats, subscription));
  for (const cost of [undefined, null, '4', NaN, 0, .001, 10.25]) for (const req of [undefined, null, '2', 0, -3, 1200.9]) assert.equal(after.methods.v0(cost, req), before.methods.v0(cost, req));
});
