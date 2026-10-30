import {replaceAccountSupport} from './account-support-seams.mjs';
import {replaceConsoleShared} from './console-shared-seams.mjs';
import { replaceAdminKeyUsage } from './admin-key-usage-seams.mjs';
import { replaceSystemMonitorPage } from './system-monitor-seams.mjs';
import { replaceHostMonitorPage } from './host-monitor-seams.mjs';
import { replaceHostChartPage } from './host-chart-seams.mjs';
import { replaceSystemHelpers } from './system-helpers-seams.mjs';
import { replaceLicenseModels } from './license-models-seams.mjs';
import { replaceLifecyclePages } from './lifecycle-pages-seams.mjs';
import { replaceMetricsPage } from './metrics-seams.mjs';
import { replaceCampaigns } from './campaigns-seams.mjs';
import { replaceHistoryPages } from './history-pages-seams.mjs';
import {replaceSystemControlsPage} from './system-controls-seams.mjs';
import { replaceAdminPlans } from './admin-plans-seams.mjs';
import { replaceTemplatePages } from './template-pages-seams.mjs';
import { replaceVendorDetail } from './vendor-detail-seams.mjs';
import { replaceVendorUsage } from './vendor-usage-seams.mjs';
import { replaceLogExportPage } from './log-export-seams.mjs';
import { replaceModerationLogsPage } from './moderation-logs-seams.mjs';
import { replaceAuditPage } from './audit-seams.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { replaceChartLibrary, replaceIconLibrary } from './preserved-library-seams.mjs';
import { replaceTerminal } from './console-library-seams.mjs';
import { resourceImports, replaceResourceApiCalls } from './resource-api-seams.mjs';
import { extendedResourceImports, replaceExtendedResourceApiCalls } from './extended-resource-seams.mjs';
import { replaceDynamicResourceApiCalls } from './dynamic-resource-seams.mjs';
import { replaceSharedUi } from './shared-ui-seams.mjs';
import { replacePages } from './page-seams.mjs';
import { replaceLocaleSettings } from './locale-settings-seams.mjs';
import { replaceGuardsOverlays } from './guards-overlays-seams.mjs';
import { replaceChartsKit } from './charts-kit-seams.mjs';
import { replaceBillingPage } from './billing-page-seams.mjs';
import { replaceGroupsPage } from './groups-page-seams.mjs';
import { replaceRequestLogs } from './request-logs-seams.mjs';
import { replacePlansPage } from './plans-seams.mjs';
import { replaceUsersPage } from './users-page-seams.mjs';
import { replaceCheckoutPage } from './checkout-seams.mjs';
import { replaceOverviewPage } from './overview-seams.mjs';
import { replaceClientsPage } from './clients-seams.mjs';
import { replaceAccountDialogs } from './account-dialogs-seams.mjs';
import { replaceAccountsPage } from './accounts-page-seams.mjs';
import { replaceUserEditor } from './user-editor-seams.mjs';
import { replaceAccountComponents } from './account-components-seams.mjs';
import { replaceAccountPolicyEditors } from './account-policy-editors-seams.mjs';
import { replaceCreateAccount } from './create-account-seams.mjs';
import { replaceAccountImportHelpers } from './account-import-helpers-seams.mjs';
import { replaceAccountDetails } from './account-details-seams.mjs';
import { replaceAccountRequestOptions } from './account-request-options-seams.mjs';
import { replaceProxyPages } from './proxies-seams.mjs';
import { replaceProxyImportHelpers } from './proxy-import-helpers-seams.mjs';
import { replaceAuthentication } from './authentication-seams.mjs';
import { replaceAccountDetailPanels } from './account-detail-panels-seams.mjs';
import { replaceAccountHelpers } from './account-helpers-seams.mjs';
import { replaceAdminOverview } from './admin-overview-seams.mjs';
import { replaceOnboarding } from './onboarding-seams.mjs';
import { replaceUsagePage } from './usage-seams.mjs';
import { replaceSystemPage } from './system-page-seams.mjs';
import { replaceDockerConsole } from './docker-console-seams.mjs';
import { replaceKeyUsage } from './key-usage-seams.mjs';
import { replaceAdminLogsPage } from './admin-logs-seams.mjs';
import { replaceVendors } from './vendors-seams.mjs';
import { replaceModelPricing } from './model-pricing-seams.mjs';
import { replaceConsoleWidgets } from './console-widgets-seams.mjs';
import { replaceConsoleShell } from './console-shell-seams.mjs';
import { replaceAlertsPage } from './alerts-seams.mjs';

const root = path.resolve(import.meta.dirname, '../../..');

/** Test-only reconstruction of the frozen baseline for differential migration checks. */
export function assemblePreservedConsole({ migrateResources = true, migrateExtendedResources = true, migrateDynamicResources = true, migrateSharedUi = true, migratePages = true, migrateLocaleSettings = true, migrateGuardsOverlays = true, migrateChartsKit = true, migrateBillingPage = true, migrateGroupsPage = true, migrateRequestLogs = true, migratePlansPage = true, migrateUsersPage = true, migrateCheckoutPage = true, migrateOverviewPage = true, migrateClientsPage = true, migrateAdminOverview = true, migrateAccountHelpers = true, migrateAccountDialogs = true, migrateAccountsPage = true, migrateUserEditor = true, migrateAccountComponents = true, migrateAccountPolicyEditors = true, migrateCreateAccount = true, migrateAccountImportHelpers = true, migrateAccountDetails = true, migrateAccountRequestOptions = true, migrateProxyPages = true, migrateProxyImportHelpers = true, migrateAuthentication = true, migrateAccountDetailPanels = true, migrateUsagePage = true, migrateSystemPage = true, migrateDockerConsole = true, migrateOnboardingPage = true, migrateKeyUsagePage = true, migrateAdminLogs = true, migrateVendorsPage = true, migrateModelPricing = true, migrateAuditPage = true, migrateModerationLogsPage = true, migrateLogExportPage = true, migrateVendorUsage = true, migrateVendorDetail = true, migrateAlertsPage = true, migrateTemplatePages = true, migrateAdminPlans = true, migrateSystemControlsPage = true, migrateHistoryPages = true, migrateCampaigns = true, migrateMetricsPage = true, migrateLifecyclePages = true, migrateLicenseModels = true, migrateConsoleShell = true, migrateSystemHelpers = true, migrateHostChartPage = true, migrateHostMonitorPage = true, migrateSystemMonitorPage = true, migrateAdminKeyUsage = true, migrateConsoleShared = true, migrateConsoleWidgets = true, migrateAccountSupport = true } = {}) {
  const partsDirectory = path.join(root, 'baseline/frontend/source/parts');
  const overridesDirectory = path.join(root, 'baseline/frontend/source/local-overrides');
  const manifest = JSON.parse(readFileSync(path.join(partsDirectory, 'slices.json'), 'utf8'));
  const overrides = JSON.parse(readFileSync(path.join(overridesDirectory, 'manifest.json'), 'utf8'));
  const imports = overrides.imports.replace('"/assets/tls-profile-yaml.js?v=1"', '"/src/pages/templates/tls-profile-yaml.ts"');
  const chunks = [imports, migrateResources ? resourceImports : '', migrateResources && migrateExtendedResources ? extendedResourceImports : '', `
import * as p from 'react';
import * as n from 'react/jsx-runtime';
import * as uy from 'react-dom';
import { useLocation as za, useNavigate as ai, useParams as hk,
  Navigate as Ma, Outlet as mc, Route as Lt, Routes as _q,
  Link as Hx, NavLink as t4, useSearchParams as Ud } from 'react-router-dom';
import { ExistingRouteTreeProvider as qq } from '/src/router.tsx';
import { ApiError as Ia, setAccessToken as io } from '/src/api/client.ts';
import { requestJson as Q, requestText as c4, useAuth as Or,
  useFeatures as u4, useSidebar as m9, useTheme as F9,
  hideAccountPolicy as yd, viewAccountPolicy as f9 } from '/src/store/preserved-console.ts';
const p7 = p;
function Ef() { return p; }
function Nu(e) { return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, 'default') ? e.default : e; }
`];
  for (const [index, part] of manifest.parts.entries()) {
    const original = readFileSync(path.join(partsDirectory, part.file));
    if (createHash('sha256').update(original).digest('hex') !== part.sha256) {
      throw new Error(`Preserved source baseline changed: ${part.file}`);
    }
    // npm supplies React, ReactDOM, router; Redux supplies the old stores.
    if (index >= 1 && index <= 46) continue;
    let source = overrides.parts.includes(part.file)
      ? readFileSync(path.join(overridesDirectory, part.file), 'utf8')
      : original.toString('utf8');
    if (index === 47) {
      const endpoints = source.slice(source.indexOf('function l9()'), source.indexOf('of && a4(of);'));
      const dictionaries = source.slice(source.indexOf('    p9 = {'));
      if (!endpoints || !dictionaries) throw new Error('Original request/store boundaries not found');
      source = (migrateResources ? '' : endpoints) + '\nfunction Bk() { return u4(e => e.enabled); }\nconst' + dictionaries;
    }
    if (index === 70) {
      const themeStart = source.indexOf('function fA(e)');
      const icons = source.indexOf('    $9 = () =>');
      if (themeStart === -1 || icons === -1) throw new Error('Original theme store boundary not found');
      source = source.slice(0, themeStart) + 'const' + source.slice(icons);
    }
    if (migrateResources && index === 188) {
      const start = source.indexOf('const Du = e =>');
      if (start === -1) throw new Error('Original Docker resource boundary not found');
      source = source.slice(0, start);
    }
    if (migrateResources && index === 189) {
      const end = source.indexOf('const ZV = new Set(');
      if (!source.startsWith('function QV(') || end === -1) throw new Error('Original blob cache boundary not found');
      source = source.slice(end);
    }
    if (index === 617) {
      const mount = source.indexOf('y7.createRoot(');
      if (mount === -1) throw new Error('Original React mount not found');
      const themeInit = source.indexOf('}(function()');
      if (themeInit === -1) throw new Error('Original theme initialization boundary not found');
      source = source.slice(0, themeInit + 1) + '\nexport { Lbe };\n';
    }
    chunks.push(`\n// Original page source: ${part.file}\n`, source);
  }
  const assembled = replaceTerminal(replaceIconLibrary(replaceChartLibrary(chunks.join('\n'))));
  const withResources = migrateResources ? replaceResourceApiCalls(assembled) : assembled;
  const withExtended = migrateResources && migrateExtendedResources ? replaceExtendedResourceApiCalls(withResources) : withResources;
  const withDynamic = migrateResources && migrateExtendedResources && migrateDynamicResources ? replaceDynamicResourceApiCalls(withExtended) : withExtended;
  const withSharedUi = migrateSharedUi ? replaceSharedUi(withDynamic) : withDynamic;
  const withPages = migratePages ? replacePages(withSharedUi) : withSharedUi;
  const withLocaleSettings = migrateLocaleSettings ? replaceLocaleSettings(withPages) : withPages;
  const withGuardsOverlays = migrateGuardsOverlays ? replaceGuardsOverlays(withLocaleSettings) : withLocaleSettings;
  const withChartsKit = migrateChartsKit ? replaceChartsKit(withGuardsOverlays) : withGuardsOverlays;
  const withBillingPage = migrateBillingPage ? replaceBillingPage(withChartsKit) : withChartsKit;
  const withGroupsPage = migrateGroupsPage ? replaceGroupsPage(withBillingPage) : withBillingPage;
  const withRequestLogs = migrateRequestLogs ? replaceRequestLogs(withGroupsPage) : withGroupsPage;
  const withPlansPage = migratePlansPage ? replacePlansPage(withRequestLogs) : withRequestLogs;
  const withUserEditor = migrateUserEditor ? replaceUserEditor(withPlansPage) : withPlansPage;
  const withUsersPage = migrateUsersPage ? replaceUsersPage(withUserEditor) : withUserEditor;
  const withCheckoutPage = migrateCheckoutPage ? replaceCheckoutPage(withUsersPage) : withUsersPage;
  const withOverviewPage = migrateOverviewPage ? replaceOverviewPage(withCheckoutPage) : withCheckoutPage;
  const withClientsPage = migrateClientsPage ? replaceClientsPage(withOverviewPage) : withOverviewPage;
  const withAdminOverview = migrateAdminOverview ? replaceAdminOverview(withClientsPage) : withClientsPage;
  const withAccountHelpers = migrateAccountHelpers ? replaceAccountHelpers(withAdminOverview) : withAdminOverview;
  const withAccountComponents = migrateAccountComponents ? replaceAccountComponents(withAccountHelpers) : withAccountHelpers;
  const withAccountRequestOptions = migrateAccountRequestOptions ? replaceAccountRequestOptions(withAccountComponents) : withAccountComponents;
  const withAccountPolicyEditors = migrateAccountPolicyEditors ? replaceAccountPolicyEditors(withAccountRequestOptions) : withAccountRequestOptions;
  const withAccountDialogs = migrateAccountDialogs ? replaceAccountDialogs(withAccountPolicyEditors) : withAccountPolicyEditors;
  const withAccountImportHelpers = migrateAccountImportHelpers ? replaceAccountImportHelpers(withAccountDialogs) : withAccountDialogs;
  const withProxyImportHelpers = migrateProxyImportHelpers ? replaceProxyImportHelpers(withAccountImportHelpers) : withAccountImportHelpers;
  const withProxyPages = migrateProxyPages ? replaceProxyPages(withProxyImportHelpers) : withProxyImportHelpers;
  const withAuthentication = migrateAuthentication ? replaceAuthentication(withProxyPages) : withProxyPages;
  const withAccountSupport = migrateAccountSupport ? replaceAccountSupport(withAuthentication) : withAuthentication;
  const withCreateAccount = migrateCreateAccount ? replaceCreateAccount(withAccountSupport) : withAccountSupport;
  const withAccountDetailPanelFinal = migrateAccountDetailPanels ? replaceAccountDetailPanels(withCreateAccount) : withCreateAccount;
  const withAccountDetails = migrateAccountDetails ? replaceAccountDetails(withAccountDetailPanelFinal) : withAccountDetailPanelFinal;
  const withAccountsPage = migrateAccountsPage ? replaceAccountsPage(withAccountDetails) : withAccountDetails;
  const withUsagePage = migrateUsagePage ? replaceUsagePage(withAccountsPage) : withAccountsPage;
  const withSystemControls = migrateSystemControlsPage ? replaceSystemControlsPage(withUsagePage) : withUsagePage;
  const withSystemPage = migrateSystemPage ? replaceSystemPage(withSystemControls) : withSystemControls;
  const withDockerConsole = migrateDockerConsole ? replaceDockerConsole(withSystemPage) : withSystemPage;
  const withOnboarding = migrateOnboardingPage ? replaceOnboarding(withDockerConsole) : withDockerConsole;
  const withKeyUsage = migrateKeyUsagePage ? replaceKeyUsage(withOnboarding) : withOnboarding;
  const withAdminLogs = migrateAdminLogs ? replaceAdminLogsPage(withKeyUsage) : withKeyUsage;
  const withVendors = migrateVendorsPage ? replaceVendors(withAdminLogs) : withAdminLogs;
  const withModelPricing = migrateModelPricing ? replaceModelPricing(withVendors) : withVendors;
  let remaining = migrateAlertsPage ? replaceAlertsPage(withModelPricing) : withModelPricing;
  remaining = migrateAuditPage ? replaceAuditPage(remaining) : remaining;
  remaining = migrateModerationLogsPage ? replaceModerationLogsPage(remaining) : remaining;
  remaining = migrateLogExportPage ? replaceLogExportPage(remaining) : remaining;
  remaining = migrateVendorUsage ? replaceVendorUsage(remaining) : remaining;
  remaining = migrateVendorDetail ? replaceVendorDetail(remaining) : remaining;
  remaining = migrateTemplatePages ? replaceTemplatePages(remaining) : remaining;
  remaining = migrateAdminPlans ? replaceAdminPlans(remaining) : remaining;
  remaining = migrateHistoryPages ? replaceHistoryPages(remaining) : remaining;
  remaining = migrateCampaigns ? replaceCampaigns(remaining) : remaining;
  remaining = migrateMetricsPage ? replaceMetricsPage(remaining) : remaining;
  remaining = migrateLifecyclePages ? replaceLifecyclePages(remaining) : remaining;
  remaining = migrateLicenseModels ? replaceLicenseModels(remaining) : remaining;
  remaining = migrateConsoleWidgets ? replaceConsoleWidgets(remaining) : remaining;
  remaining = migrateSystemHelpers ? replaceSystemHelpers(remaining) : remaining;
  remaining = migrateHostChartPage ? replaceHostChartPage(remaining) : remaining;
  remaining = migrateHostMonitorPage ? replaceHostMonitorPage(remaining) : remaining;
  remaining = migrateSystemMonitorPage ? replaceSystemMonitorPage(remaining) : remaining;
  remaining = migrateAdminKeyUsage ? replaceAdminKeyUsage(remaining) : remaining;
  remaining = migrateConsoleShared ? replaceConsoleShared(remaining) : remaining;
  return migrateConsoleShell ? replaceConsoleShell(remaining) : remaining;
}

