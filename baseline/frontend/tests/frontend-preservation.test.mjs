import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseAst } from 'rolldown/parseAst';
import { assemblePreservedConsole } from '../migration/preserved-console.mjs';

const read = path => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const hash = source => createHash('sha256').update(source).digest('hex');
const baseline = JSON.parse(read('baseline/frontend/source/parts/slices.json'));
const overrides = JSON.parse(read('baseline/frontend/source/local-overrides/manifest.json'));
const resources = JSON.parse(read('baseline/frontend/tests/fixtures/resource-api-before-typescript.json'));
const extendedResources = JSON.parse(read('baseline/frontend/tests/fixtures/extended-resource-before-typescript.json'));
const dynamicResources = JSON.parse(read('baseline/frontend/tests/fixtures/dynamic-resource-before-typescript.json'));
const sharedUi = JSON.parse(read('baseline/frontend/tests/fixtures/shared-ui-before-typescript.json'));
const pages = JSON.parse(read('baseline/frontend/tests/fixtures/pages-before-typescript.json'));
const localeSettings = JSON.parse(read('baseline/frontend/tests/fixtures/locale-settings-before-typescript.json'));
const guardsOverlays = JSON.parse(read('baseline/frontend/tests/fixtures/guards-overlays-before-typescript.json'));
const chartsKit = JSON.parse(read('baseline/frontend/tests/fixtures/charts-kit-before-typescript.json'));
const billingPage = JSON.parse(read('baseline/frontend/tests/fixtures/billing-page-before-typescript.json'));
const groupsPage = JSON.parse(read('baseline/frontend/tests/fixtures/groups-page-before-typescript.json'));
const requestLogs = JSON.parse(read('baseline/frontend/tests/fixtures/request-logs-before-typescript.json'));
const plansPage = JSON.parse(read('baseline/frontend/tests/fixtures/plans-before-typescript.json'));
const usersPage = JSON.parse(read('baseline/frontend/tests/fixtures/users-page-before-typescript.json'));
const checkoutPage = JSON.parse(read('baseline/frontend/tests/fixtures/checkout-before-typescript.json'));
const overviewPage = JSON.parse(read('baseline/frontend/tests/fixtures/overview-before-typescript.json'));
const clientsPage = JSON.parse(read('baseline/frontend/tests/fixtures/clients-before-typescript.json'));
const adminOverview = JSON.parse(read('baseline/frontend/tests/fixtures/admin-overview-before-typescript.json'));
const accountHelpers = JSON.parse(read('baseline/frontend/tests/fixtures/account-helpers-before-typescript.json'));
const accountSupport = JSON.parse(read('baseline/frontend/tests/fixtures/account-support-before-typescript.json'));
const accountDialogs = JSON.parse(read('baseline/frontend/tests/fixtures/account-dialogs-before-typescript.json'));
const accountsPage = JSON.parse(read('baseline/frontend/tests/fixtures/accounts-page-before-typescript.json'));
const userEditor = JSON.parse(read('baseline/frontend/tests/fixtures/user-editor-before-typescript.json'));
const accountComponents = JSON.parse(read('baseline/frontend/tests/fixtures/account-components-before-typescript.json'));
const accountPolicyEditors = JSON.parse(read('baseline/frontend/tests/fixtures/account-policy-editors-before-typescript.json'));
const createAccount = JSON.parse(read('baseline/frontend/tests/fixtures/create-account-before-typescript.json'));
const accountImportHelpers = JSON.parse(read('baseline/frontend/tests/fixtures/account-import-helpers-before-typescript.json'));
const accountDetails = JSON.parse(read('baseline/frontend/tests/fixtures/account-details-before-typescript.json'));
const accountRequestOptions = JSON.parse(read('baseline/frontend/tests/fixtures/account-request-options-before-typescript.json'));
const proxyPages = JSON.parse(read('baseline/frontend/tests/fixtures/proxies-before-typescript.json'));
const proxyImportHelpers = JSON.parse(read('baseline/frontend/tests/fixtures/proxy-import-helpers-before-typescript.json'));
const authentication = JSON.parse(read('baseline/frontend/tests/fixtures/authentication-before-typescript.json'));
const accountDetailPanels = JSON.parse(read('baseline/frontend/tests/fixtures/account-detail-panels-before-typescript.json'));
const usagePage = JSON.parse(read('baseline/frontend/tests/fixtures/usage-before-typescript.json'));
const onboardingPage = JSON.parse(read('baseline/frontend/tests/fixtures/onboarding-page-before-typescript.json')).filter(entry => entry.name !== 'NT');
const systemPage = JSON.parse(read('baseline/frontend/tests/fixtures/system-page-before-typescript.json'));
const dockerConsole = JSON.parse(read('baseline/frontend/tests/fixtures/docker-console-before-typescript.json'));
const keyUsagePage = JSON.parse(read('baseline/frontend/tests/fixtures/key-usage-before-typescript.json'));
const adminLogs = JSON.parse(read('baseline/frontend/tests/fixtures/admin-logs-before-typescript.json'));
const vendorsPage = JSON.parse(read('baseline/frontend/tests/fixtures/vendors-page-before-typescript.json'));
const modelPricing = JSON.parse(read('baseline/frontend/tests/fixtures/model-pricing-before-typescript.json'));
const alertsPage = JSON.parse(read('baseline/frontend/tests/fixtures/alerts-before-typescript.json'));
const extraAuditPage = JSON.parse(read('baseline/frontend/tests/fixtures/audit-before-typescript.json'));
const extraModerationLogsPage = JSON.parse(read('baseline/frontend/tests/fixtures/moderation-logs-before-typescript.json'));
const extraLogExportPage = JSON.parse(read('baseline/frontend/tests/fixtures/log-export-before-typescript.json'));
const extraVendorUsage = JSON.parse(read('baseline/frontend/tests/fixtures/vendor-usage-before-typescript.json'));
const consoleWidgets = JSON.parse(read('baseline/frontend/tests/fixtures/console-widgets-before-typescript.json'));
const consoleShell = JSON.parse(read('baseline/frontend/tests/fixtures/console-shell-before-typescript.json'));
const extraVendorDetail = JSON.parse(read('baseline/frontend/tests/fixtures/vendor-detail-before-typescript.json'));
const extraTemplatePages=JSON.parse(read('baseline/frontend/tests/fixtures/template-pages-before-typescript.json'));
const extraAdminPlans=JSON.parse(read('baseline/frontend/tests/fixtures/admin-plans-before-typescript.json'));
const extraSystemControlsPage=JSON.parse(read('baseline/frontend/tests/fixtures/system-controls-before-typescript.json'));
const extraHistoryPages=JSON.parse(read('baseline/frontend/tests/fixtures/history-pages-before-typescript.json'));
const extraCampaigns=JSON.parse(read('baseline/frontend/tests/fixtures/campaigns-before-typescript.json'));
const extraMetricsPage=JSON.parse(read('baseline/frontend/tests/fixtures/metrics-before-typescript.json'));
const extraLifecyclePages=JSON.parse(read('baseline/frontend/tests/fixtures/lifecycle-pages-before-typescript.json'));
const extraLicenseModels=JSON.parse(read('baseline/frontend/tests/fixtures/license-models-before-typescript.json'));
const extraSystemHelpers=JSON.parse(read('baseline/frontend/tests/fixtures/system-helpers-before-typescript.json'));
const extraHostChartPage=JSON.parse(read('baseline/frontend/tests/fixtures/host-chart-before-typescript.json'));
const extraHostMonitorPage=JSON.parse(read('baseline/frontend/tests/fixtures/host-monitor-before-typescript.json'));
const extraSystemMonitorPage=JSON.parse(read('baseline/frontend/tests/fixtures/system-monitor-before-typescript.json'));
const extraAdminKeyUsage=JSON.parse(read('baseline/frontend/tests/fixtures/admin-key-usage-before-typescript.json'));
const consoleShared=JSON.parse(read('baseline/frontend/tests/fixtures/console-shared-before-typescript.json'));
function migratedApi(source) {
  for (const { before, after } of dynamicResources.edits) source = source.replaceAll(before, after);
  for (const { before, after } of extendedResources.calls) source = source.replaceAll(before, after);
  for (const { before, after } of resources.calls) source = source.replaceAll(before, after);
  for (const old of Object.values(resources.wrappers)) source = source.replace(old, '');
  return source;
}
function migrated(source) {
  source = migratedApi(source);
  // Match exactly the top-level frozen declarations, as the production seams do.
  // A short declaration must not delete a same-text substring inside another page.
  const fixtures = [...sharedUi, ...pages, ...localeSettings, ...guardsOverlays, ...chartsKit, ...billingPage, ...groupsPage, ...usagePage, ...systemPage, ...onboardingPage, ...dockerConsole, ...keyUsagePage, ...adminLogs, ...vendorsPage, ...modelPricing, ...alertsPage, ...extraAuditPage, ...extraModerationLogsPage, ...extraLogExportPage, ...extraVendorUsage, ...extraVendorDetail, ...consoleShell, ...consoleShared, ...extraSystemMonitorPage, ...extraAdminKeyUsage, ...consoleWidgets, ...extraSystemHelpers, ...extraHostChartPage, ...extraHostMonitorPage, ...extraLifecyclePages, ...extraLicenseModels, ...extraHistoryPages, ...extraCampaigns, ...extraMetricsPage, ...extraTemplatePages, ...extraAdminPlans, ...extraSystemControlsPage, ...accountDetailPanels, ...authentication, ...proxyImportHelpers, ...proxyPages, ...accountRequestOptions, ...accountDetails, ...accountImportHelpers, ...createAccount, ...accountPolicyEditors, ...accountComponents, ...userEditor, ...accountsPage, ...accountDialogs, ...accountHelpers, ...accountSupport, ...adminOverview, ...clientsPage, ...overviewPage, ...checkoutPage, ...usersPage, ...plansPage, ...requestLogs];
  const frozen = new Set(fixtures.map(entry => entry.before));
  for (const declaration of parseAst(source).body.toReversed()) {
    if (frozen.has(source.slice(declaration.start, declaration.end))) {
      source = source.slice(0, declaration.start) + source.slice(declaration.end);
    }
  }
  return source;
}
const original = name => read(`baseline/frontend/source/parts/${name}`);
const active = name => overrides.parts.includes(name) ? read(`baseline/frontend/source/local-overrides/${name}`) : original(name);

// Frozen at the pre-refactor Git HEAD. Tests do not need .git in a container/archive.
const headOverrideHashes = {
  '298-ute.js': '23ac81d8c6328f7c60a3639756dc657b822eb2b9efdb63a7a53eebd3bcfa2a2e',
  '319-Mte.js': '3be7788c41c15574e46b9dedc61dcea44e2eb6c873d4b33f8389bb7506c977d5',
  '352-Pre.js': '87a7608949b818bfe8e0ed1cc0354df5d4a338aea55c64b50d915781bcf49b73',
  '356-Wre.js': 'c0354dde45d87123852676691a688db42cad1807f3c0f8ca567c309eb49adbbd',
  '359-Xv.js': '48f1db9857e8be506c1cac6edd960bdffa1e91cb848d4920b650dd339e54aa56',
  '362-hne.js': '56c72769603dcdb962893aef28ef92358c6b7ad241737615d9a32f2d082a273d',
  '364-$h.js': '9b1707ed79f3bf5f4d477296c93c1be1fe2cffe4d770aab4bc7567085010ff62',
  '376-Kne.js': '706c36338330b08865c3ca9116094e0557723eda87404d1bf0acf17e223abb8a',
  '603-cbe.js': 'b15b42f8b65a447c09e912b484dcbdd03911aa1f3137eb549e6539a10935e180',
  '604-dbe.js': 'd4c608c6ec43523652f9d62c7a226c44cf5ffa9b42e965db2b9d51162ed859da',
  '606-DI.js': '7bec8f95ef7572aececc7ca21c8bd3f6df263b859ae250bcf4172883e98decaf',
  '071-G9.js': '3c8c56f57dfcd6745fd840d859fb2d14492ba3970e8954951dd0d46b2ce7b607',
  '080-fK.js': 'bc3c7ca81031a365420a63e2ecaf444c2ea35452173502d87b44ca35452a9b0e',
  '608-_be.js': '6c503f7f01662db605226bc7eccb102baeb352c52d8055944a5d70c769c73ec2',
  '616-Mbe.js': 'da3b00e082eccd320d21b5b562596f4adac1a13a6e77c011e7719a4ab3660364',
  '276-fee.js': '0db65b4c7a7e4d8f96f50fc26ba1c50c264e52e7db58fa2b2146f71b2db6215a',
  '262-GZ.js': 'b71192402711fc7f4cbf06ddadf3bea01ff0c866b19102651317479a1a209e8e',
  '140-fJ.js': '288f3997b8f81768a5e3813f9dc0b8afa168daa32ec40b6e09a0df92989b696b',
};

test('original captured source and pre-existing business-page overrides remain unchanged', () => {
  for (const { file, sha256 } of baseline.parts) assert.equal(hash(original(file)), sha256, file);
  for (const [file, digest] of Object.entries(headOverrideHashes)) {
    const source = file === '080-fK.js' ? active(file).replaceAll('.access_token', '.accessToken') : active(file);
    assert.equal(hash(source), digest, `${file}: only authentication field spelling may change`);
  }
});

test('login and callback page migration changes only authentication boundary fields', () => {
  assert.equal(active('078-dK.js'), original('078-dK.js')
    .replace('t.get("verifiedToken")', 't.get("verified_token") ?? t.get("verifiedToken")'));
  assert.equal(active('079-hK.js'), original('079-hK.js')
    .replace('t.get("accessToken")', 't.get("access_token") ?? t.get("accessToken")')
    .replace('t.get("verifiedToken")', 't.get("verified_token") ?? t.get("verifiedToken")')
    .replace('verifiedToken=${u}', 'verified_token=${encodeURIComponent(u)}'));
});

test('Vite entry preserves document markup, fonts and CSS with the requested PNG favicon', () => {
  const cleanShell = source => source
    .replace(/\s*<script\b[^>]*>\s*<\/script>/g, '')
    .replace(/\s*<link rel="stylesheet" crossorigin href="\/assets\/index-BLD2d4ik\.css">/g, '')
    .replace('<html lang="en">', '<html lang="zh-CN">')
    .replace('<link rel="icon" type="image/png" sizes="256x256" href="/favicon.png?v=396314d285fa" />', '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
    .replace(/\s+/g, ' ').trim();
  assert.equal(cleanShell(read('index.html')), cleanShell(read('baseline/frontend/public/index.html')));
  assert.equal(hash(read('baseline/frontend/public/assets/index-BLD2d4ik.css')),
    '3d85531106e6d034478bc46329e858ad405f23736f7e369f302e81c1e28bfe6c');
  const wrapper = read('src/index.css').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  assert.match(wrapper, /@import "tailwindcss" source\(none\);/);
  assert.ok(!wrapper.includes('@reference') && !wrapper.includes('public/assets'));
  for (const layer of ['properties', 'theme', 'base', 'utilities', 'console']) {
    assert.ok(wrapper.includes(`@import "./styles/${layer}.css";`));
  }
  // test/css-first.test.mjs compares the full ordered preserved source and the
  // actual generated Tailwind declaration map, not merely an import string.
});

test('assembled app retains every existing business page and shared UI fragment', () => {
  const assembled = assemblePreservedConsole();
  let checked = 0;
  for (const [index, { file }] of baseline.parts.entries()) {
    if (index < 48
      || (index >= 145 && index <= 151)
      || (index >= 195 && index <= 243)
      || (index >= 377 && index <= 588)) continue;
    let source = migrated(active(file));
    if (index === 70) {
      const originalPart = active(file);
      source = migrated(originalPart.slice(0, originalPart.indexOf('function fA(e)')) + 'const' + originalPart.slice(originalPart.indexOf('    $9 = () =>')));
    }
    if (index === 152) source = migrated(active(file).slice(active(file).indexOf('const F4 =')));
    if (index === 194) source = source.slice(0, source.indexOf('var uY = 2,'));
    if (index === 244) source = migrated(active(file).slice(active(file).indexOf('const bZ = {')));
    if (index === 297) {
      assert.ok(assembled.includes(source.slice(0, source.indexOf('const Jee ='))), 'proxy-error page preceding icons');
      source = source.slice(source.indexOf('function cte(e)'));
    }
    if (index === 376) source = source.slice(0, source.indexOf('function I6(e)'));
    if (index === 589) source = source.slice(source.indexOf('function Uz(e)'));
    if (index === 617) source = source.slice(0, source.indexOf('}(function()') + 1);
    if (!source.trim()) {
      assert.ok([...sharedUi, ...pages, ...localeSettings, ...guardsOverlays, ...chartsKit, ...billingPage, ...requestLogs, ...plansPage, ...usersPage, ...checkoutPage, ...overviewPage, ...clientsPage, ...adminOverview, ...accountHelpers, ...accountSupport, ...accountDialogs, ...accountsPage, ...userEditor, ...accountComponents, ...accountPolicyEditors, ...createAccount, ...accountImportHelpers, ...accountDetails, ...accountRequestOptions, ...proxyPages, ...proxyImportHelpers, ...authentication, ...accountDetailPanels, ...usagePage, ...systemPage, ...onboardingPage, ...dockerConsole, ...keyUsagePage, ...adminLogs, ...vendorsPage, ...modelPricing, ...alertsPage, ...extraAuditPage, ...extraModerationLogsPage, ...extraLogExportPage, ...extraVendorUsage, ...extraVendorDetail, ...consoleShell, ...consoleShared, ...extraSystemMonitorPage, ...extraAdminKeyUsage, ...consoleWidgets, ...extraSystemHelpers, ...extraHostChartPage, ...extraHostMonitorPage, ...extraLifecyclePages, ...extraLicenseModels, ...extraHistoryPages, ...extraCampaigns, ...extraMetricsPage, ...extraTemplatePages, ...extraAdminPlans, ...extraSystemControlsPage, ...groupsPage].some(entry => (index === 70 ? 'const' + active(file).slice(active(file).indexOf('    $9 = () =>')) : migratedApi(active(file))).includes(entry.before)), `${file} must match an explicitly frozen UI/page extraction`);
      checked++;
      continue;
    }
    assert.ok(assembled.includes(source), `assembled source must preserve ${file}`);
    checked++;
  }
  assert.ok(checked > 290, `expected broad page coverage, got ${checked}`);
});

test('transport and named Redux slices replace the complete former JS implementations', () => {
  const assembled = assemblePreservedConsole();
  for (const removed of ['const tA =', 'async function l4()', 'async function o4(', 'Or = dy(', 'u4 = dy(', 'm9 = dy(', 'const F9 = dy(']) {
    assert.ok(!assembled.includes(removed), `old implementation must not execute: ${removed}`);
  }
  assert.ok(assembled.includes("from '/src/api/client.ts'"));
  assert.ok(assembled.includes("from '/src/store/preserved-console.ts'"));
  const part = active('047-o4.js');
  assert.ok(!assembled.includes('function l9()'));
  assert.ok(assembled.includes('status: l9, refresh: o9, offline: c9, online: u9'));
  assert.ok(assembled.includes("from '/src/api/resources.ts'"));
  assert.equal(assembled.includes(part.slice(part.indexOf('    p9 = {'))), false, 'translation implementation is now TypeScript');
  assert.ok(assembled.includes("from '/src/locale/locale.tsx'"));
});

test('existing six-role routing, guards, navigation and account/usage pages survive assembly', () => {
  const assembled = assemblePreservedConsole();
  for (const file of ['071-G9.js', '140-fJ.js', '262-GZ.js', '276-fee.js', '282-Dee.js',
    '608-_be.js', '612-Sbe.js', '613-kbe.js', '614-Nbe.js', '615-Pbe.js', '616-Mbe.js']) {
    assert.ok(assembled.includes(migrated(active(file))), `route/role/account fragment ${file}`);
  }
  for (const route of ['/auth', '/admin-login', '/clients', '/usage', '/logs', '/billing',
    '/admin/accounts', '/admin/vendors', '/admin/groups', '/admin/users', '/admin/system-monitor', '/admin/kibana']) {
    assert.ok(active('616-Mbe.js').includes(`path: "${route}"`), route);
  }
});
