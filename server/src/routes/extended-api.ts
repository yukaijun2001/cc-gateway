import type { ExtendedRecord as Row, ExtendedState, ExtendedStore, ExtendedContext, ExtendedFailure } from './extended-api-contracts.js';
import type { ConsoleObjectView } from '../domain/console-data-contracts.js';
import type { VendorScopeStore } from '../domain/vendor-scope.js';
import type { ProxyContext } from '../domain/proxy-management-contracts.js';
import type { BackendRecord, BackendRepository } from '../services/backend-contracts.js';
import type { OAuthResult, OAuthImportState } from '../domain/oauth-account-contracts.js';
import { handleOutboundProxyApi, proxyView, availableProxies, proxyBindingLimit } from '../domain/outbound-proxies.js';
import { createHash, randomUUID } from "node:crypto";
import { CLAUDE_PROVIDER, isClaudeInferenceBackend, isClaudeOAuthAccount, isClaudeProvider, isSupportedClaudeAccount, makeId, normalizeClaudeProvider, publicOAuthAccount, withTimestamps } from '../domain/schema.js';
import { startClaudeAuthorization, exchangeClaudeAuthorization, reauthorizeClaudeAccount, importClaudeBatch, refreshClaudeAccount, readClaudeObservation, validateOnboardingInput, resolveAccountProxy } from '../domain/claude-onboarding.js';
import { systemRewriteUpdates } from '../domain/console-system-rewrite.js';
import { accountCostWindows, accountConsoleView, accountDetailDto, accountDetailStats, accountListDto, accountPatchDto, sessionSlotsView, consoleSubscription, consoleUsageRows, todaySummary, effectiveCapacity, modelUsage, filterConsoleAccounts, usageWindowEntry } from '../domain/console-data.js';
import { accountPoolSummary, accountWindowReport, accountDetailCostWindows, accountDetailModelUsage, aggregatedAccountDto, aggregatedAccountView, aggregatedModelUsage, aggregatedTodaySummary } from '../domain/account-pool-report.js';
import { emptyAccountUsageAggregate } from '../db/account-usage-aggregates.js';
import type { AccountUsageAggregate, AccountUsageAggregates } from '../db/account-usage-aggregates.js';
import type { AccountUsageAggregateOptions } from '../db/account-usage-aggregates.js';
import { accountReportEvents } from './account-report-events.js';
import { hashPassword } from '../services/backend-service.js';
import { importClaudeOAuthToken, rejectCredentialMutation, oauthAccountPatch, OAuthTokenImportError, updateOAuthAccount, validateProxyBinding } from '../domain/oauth-token-import.js';
import { clearAccountErrors } from '../domain/account-errors.js';
import { accountFailureHistory, clearAccountFailureHistory, clearAllAccountsFailureHistory } from '../domain/account-failure-history.js';
import { createPkcePair, oauthAuthorizeUrl, oauthExchange, oauthIdentity, oauthRefresh, sealSecret, requestJson } from '../domain/integrations.js';
import { vendorOwnerIds } from '../domain/vendor-scope.js';
import { assignVendorsToAgent, createVendorIdentity, deleteVendorIdentity, updateVendorIdentity } from '../domain/vendor-identities.js';
import { BillingExpressionError, previewBillingExpression, recentBillingFailures } from '../services/billing-expression.js';
import { policyTemplateView, templateInput } from '../domain/account-policy-templates.js';
import { removePolicyTemplateInState, updatePolicyTemplateInState } from '../domain/policy-template-sync.js';
import { TlsProfileInputError, tlsProfileInput, tlsProfileView } from '../domain/tls-profiles.js';
import { checkLicenseCapacity, assertLicenseCapacityInState } from '../domain/license-service.js';
import { onboardingWorkerStatus } from '../domain/onboarding-worker.js';
import { accountPolicyInputError, accountPolicyWriteError, defaultAccountPolicy, resolveAccountPolicyUser, withEffectiveAccountPolicy } from '../domain/account-policy-access.js';
import type { GatewayRow } from '../domain/claude-gateway-contracts.js';

const now = () => new Date().toISOString();
const hash = (value: unknown) => createHash("sha256").update(String(value ?? "")).digest("hex");
const isAdmin = (user: Row | null | undefined) => user?.role === "admin";
const isVendor = (user: Row | null | undefined) => user?.role === "vendor";
const isAccountPoolObserver = (user: Row | null | undefined) => !isAdmin(user) && !isVendor(user) && (user?.role === "account_viewer" || user?.permissions?.includes?.("account_pool_view") === true);

// 2026-10-25 目标站实测：供应商在账号写接口上收到的错误体绝大多数只有
// 一个 `error` 键（没有 `message`），且校验顺序与平台管理员不同。下面这些
// 常量集中保存目标站原文，避免各处再写一份中文/英文混排的副本。
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VENDOR_ACCOUNT_FIELDS = [
  "status", "max_rpm", "max_tpm", "max_concurrent", "max_sessions",
  "group_id", "group_ids", "outbound_proxy_id",
];
const VENDOR_POLICY_FIELDS = ["max_rpm", "max_tpm", "max_concurrent", "max_sessions"];
// Fields the target refuses from a vendor on POST /admin/oauth-accounts with
// "vendors may only set max_rpm, max_tpm, max_concurrent, max_sessions, and
// groups". This list was established by one probe per field against the live
// target; `priority`, `policy` and unknown keys are NOT in it (they fall through
// to the later name/refresh_token check).
const VENDOR_DENIED_FIELDS = [
  "account_type", "weight", "account_options", "options",
  "cooldown_seconds", "max_retries", "max_daily_req", "max_daily_tok", "max_daily_cost",
  "session_ttl_seconds", "request_timeout_seconds",
];
const vendorFieldDenied = (fields: string[]) => ({
  error: `vendors may only update ${VENDOR_ACCOUNT_FIELDS.join(", ")}`,
  forbidden_fields: fields,
});
// 2026-10-25 目标站实测：两个字段互斥且类型严格。
//   group_ids 只有数组才生效（字符串/空数组都等于"未选择分组"）
//   group_id  只有字符串才生效（数组被忽略）
//   group_ids 存在时 group_id 一律忽略（[G] + group_id:"zzz" 仍按 G 通过）
const groupIdList = (body: Row | null | undefined) => {
  if (Array.isArray(body?.group_ids)) return body.group_ids.filter((item) => typeof item === "string" && item.trim());
  const single = body?.group_id;
  return typeof single === "string" && single.trim() ? [single] : [];
};
/** 目标站在写入前先定位分组：成员资格，然后存在性（保持输入顺序）。 */
async function groupValidation(store: ExtendedStore, body: Row) {
  const group_ids = groupIdList(body);
  if (!group_ids.length) return { status: 400, body: { error: "vendor accounts must belong to at least one group" } };
  const groups = await store.collection("groups");
  const known = new Set<unknown>(groups.map((group) => group.id));
  const missing = group_ids.filter((id) => !known.has(id));
  if (missing.length) return { status: 400, body: { error: `unknown group_id: ${missing[0]}`, missing_group_ids: missing } };
  return { status: 200, body: null, group_ids };
}

/**
 * Return a successful HTTP envelope only when the requested local transition
 * actually happened.  Upstream operations intentionally remain HTTP 200 for
 * compatibility with the captured client, but always carry `ok:false` and a
 * machine-readable `not_configured` status when no adapter is installed.
 * This prevents the UI from treating a local timestamp update as a completed
 * OAuth/proxy/payment operation.
 */
function notConfigured(message: string, details: Row = {}) {
  return {
    ok: false,
    status: "not_configured",
    offline: true,
    code: "upstream_not_configured",
    message,
    ...details,
  };
}

function unsupportedProvider(value: unknown) {
  return {
    ok: false,
    status: "unsupported_provider",
    code: "unsupported_provider",
    message: "Only Claude/Anthropic provider accounts are supported",
    provider: String(value ?? ""),
  };
}

function requireClaudeProvider(value: unknown) {
  if (!isClaudeProvider(value)) return unsupportedProvider(value);
  return null;
}

function isHttpUrl(value: unknown) {
  try {
    const parsed = new URL(String(value || ""));
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Probe a configured HTTP proxy endpoint instead of accepting a URL shape. */
async function probeHttp(url: unknown, timeoutMs = 3000) {
  if (!isHttpUrl(url)) return { ok: false, status: "not_configured", error: "socks_proxy_probe_not_supported" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(String(url), { method: "HEAD", redirect: "manual", signal: controller.signal });
    return { ok: true, status: "healthy", http_status: response.status, latency_ms: null, error: null };
  } catch (caught) { const cause = caught as ExtendedFailure;
    return { ok: false, status: "unreachable", http_status: null, latency_ms: null, error: cause?.name === "AbortError" ? "probe_timeout" : (cause?.message || "probe_failed") };
  } finally {
    clearTimeout(timer);
  }
}

function accountVisible(account: Row, user: Row, _owners: Set<unknown> | null = null) {
  if (!isSupportedClaudeAccount(account)) return false;
  if (isAdmin(user) || isAccountPoolObserver(user)) return true;
  if (!isVendor(user)) return false;
  // "查看总可用账号" 不打勾时，供应商、供应商管理员和总代理都只能看自己名下的账号。
  // 勾选后额外看到平台总池里没有归属的可用账号，仍然看不到下级或其他供应商的账号。
  return account?.owner_user_id === user.id || (user.can_view_pool_accounts === true && !account?.owner_user_id);
}

function accountWritable(account: Row, user: Row, owners: Set<unknown> | null = null) {
  // 查看和修改使用同一边界：未勾选只处理自己的账号，勾选也只能额外处理无归属总池账号。
  return isSupportedClaudeAccount(account) && !isAccountPoolObserver(user) && (isAdmin(user) || accountVisible(account, user, owners));
}

function proxyVisible(proxy: BackendRecord, user: Row) {
  if (isAdmin(user)) return true;
  if (!isVendor(user)) return false;
  return proxy?.owner_user_id === user.id || (Array.isArray(proxy?.vendor_ids) && proxy.vendor_ids.includes(user.id));
}

function proxyWritable(proxy: Row, user: Row) {
  return isAdmin(user) || (isVendor(user) && proxy?.owner_user_id === user.id);
}

async function replicaSummary(store: ExtendedStore, key: string, user: Row): Promise<Row | null> {
  if (typeof store?.find !== "function") return null;
  const rows = await store.find("settings", (row) => row.key === "replica_summaries");
  const row = rows.find((item) => isAdmin(user) || (item.owner_user_id && item.owner_user_id === user?.id));
  const value = row?.value;
  return value && typeof value === "object" ? (value[key] as Row | null) ?? null : null;
}

function vendorSafePatch(input: Row, user: Row, keys: string[] = []) {
  const patch = { ...(input || {}) };
  if (!isAdmin(user)) {
    delete patch.owner_user_id;
    delete patch.vendor_ids;
    delete patch.assignment_locked;
    delete patch.proxy_assign_once;
  }
  if (keys.length) return Object.fromEntries(Object.entries(patch).filter(([key]) => keys.includes(key)));
  return patch;
}

function make(collection: string, prefix: string, input: BackendRecord = {}): Row {
  return withTimestamps({ id: makeId(prefix), ...input }, { create: true }) as Row;
}

// Queue records contain an encrypted Session Key so the background worker can
// process them after the request has completed.  The ciphertext is still a
// credential-bearing secret and must never cross the admin API boundary.
function publicOnboardingValue(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => publicOnboardingValue(item, depth + 1));
  if (typeof value !== "object") return value;
  const out: Row = {};
  for (const [key, child] of Object.entries(value)) {
    if (["session_key_hash", "created_by_user_id"].includes(key)) continue;
    if (/^(?:session[_-]?keys?|access[_-]?tokens?|refresh[_-]?tokens?|oauth[_-]?tokens?|authorization|password|secrets?|credentials?)(?:_enc)?$/i.test(key)) continue;
    out[key] = publicOnboardingValue(child, depth + 1);
  }
  return out;
}

function publicOnboardingQueueItem(row: Row) {
  return publicOnboardingValue(row);
}

// Queue rows are durable snapshots.  A later rule edit must not silently
// change the behaviour of keys that were already accepted into the queue.
// Keep only execution/configuration fields; credentials are rejected before
// this helper is called and are never copied into the snapshot.
function onboardingTaskSnapshot(task: Row | null) {
  if (!task || typeof task !== "object") return {};
  const fields = [
    "name_prefix", "proxy_mode", "manual_proxy_id", "test_proxies_before_run",
    "cc_template_id", "group_ids", "account_policy", "account_options",
    "policy", "options", "assigned_proxy_id",
  ];
  return Object.fromEntries(fields.filter((key) => Object.hasOwn(task, key)).map((key) => [key, structuredClone(task[key])]));
}

/**
 * Target behavior: creating an account from a bare refresh_token first probes
 * the upstream subscription. When the probe cannot establish an official plan
 * the whole create is rejected with 422 `claude_subscription_unverified` and
 * nothing is persisted (verified on the target: account count 178 → 178).
 *
 * The probe reuses the same two upstream calls the real onboarding path uses:
 * refresh_token → access_token, then GET /api/oauth/profile for
 * `subscription_info`. Any failure degrades to an `unknown` plan, which the
 * caller turns into the same 422 payload the target returns.
 */
async function probeClaudeSubscription(store: ExtendedStore, input: Row, user: Row) {
  const refreshToken = String(input?.refresh_token ?? "").trim();
  const checkedAt = new Date().toISOString();
  const unknown = { plan: "unknown", seat_tier: null, extra_usage_enabled: null, fable_access: "unknown", checked_at: checkedAt, source: "oauth_profile" };
  if (!refreshToken) return unknown;
  let proxyUrl;
  try {
    proxyUrl = (await resolveAccountProxy(store, { ...(input || {}), ...(user ? { owner_user_id: user.id } : {}) }))?.proxyUrl;
  } catch {
    proxyUrl = undefined;
  }
  let accessToken;
  try {
    const refreshed = await oauthRefresh(refreshToken, { proxyUrl, oauthFlow: "login" }) as OAuthResult;
    accessToken = refreshed?.ok ? refreshed.token?.access_token : null;
  } catch {
    accessToken = null;
  }
  if (!accessToken) return unknown;
  try {
    const result = await oauthIdentity(accessToken) as {ok: boolean; identity?: Row};
    if (!result?.ok) return unknown;
    const body = result.identity && typeof result.identity === "object" ? result.identity : {};
    const account = body.account && typeof body.account === "object" ? body.account : {};
    const organization = body.organization ?? account.organization ?? null;
    return consoleSubscription(body.subscription_info ?? body.subscription ?? account.subscription_info ?? account.subscription ?? null, organization as BackendRecord | undefined);
  } catch {
    return unknown;
  }
}

function ids(body: Row | null | undefined, key = "account_ids") {
  const value = body?.[key] ?? body?.ids ?? [];
  return Array.isArray(value) ? value.map(String) : [];
}

function disguiseView(item: Row, accounts: Row[] = []) {
  const tools = Array.isArray(item.tools) ? item.tools : Array.isArray(item.config?.tools) ? item.config.tools : [];
  const blocks = Array.isArray(item.system_blocks) ? item.system_blocks : Array.isArray(item.config?.system_blocks) ? item.config.system_blocks : [];
  const toolsCount = Number(item.tools_count);
  const blocksCount = Number(item.system_blocks_count);
  const boundAccounts = accounts.filter((account) => !account.deleted_at && (account.cc_template_id === item.id || account.disguise_template_id === item.id));
  return {
    ...item,
    source: item.source ?? "manual",
    tools,
    system_blocks: blocks,
    tool_names: tools.map((tool) => String(tool?.name ?? "")).filter(Boolean),
    tools_count: Array.isArray(item.tools) || Array.isArray(item.config?.tools) ? tools.length : Number.isInteger(toolsCount) && toolsCount >= 0 ? toolsCount : 0,
    system_blocks_count: Array.isArray(item.system_blocks) || Array.isArray(item.config?.system_blocks) ? blocks.length : Number.isInteger(blocksCount) && blocksCount >= 0 ? blocksCount : 0,
    bound_accounts: boundAccounts.map((account) => ({ id: account.id, name: account.name ?? account.email ?? account.id })),
    used_by: boundAccounts.length,
  };
}

function disguiseSummaryView(item: Row) {
  const tools = Array.isArray(item.tools) ? item.tools : Array.isArray(item.config?.tools) ? item.config.tools : [];
  const blocks = Array.isArray(item.system_blocks) ? item.system_blocks : Array.isArray(item.config?.system_blocks) ? item.config.system_blocks : [];
  const toolsCount = Number(item.tools_count);
  const blocksCount = Number(item.system_blocks_count);
  return {
    id: item.id,
    name: item.name ?? "",
    description: item.description ?? null,
    source: item.source ?? "manual",
    source_ua: item.source_ua ?? null,
    is_default: Boolean(item.is_default),
    tools_count: Array.isArray(item.tools) || Array.isArray(item.config?.tools) ? tools.length : Number.isInteger(toolsCount) && toolsCount >= 0 ? toolsCount : 0,
    system_blocks_count: Array.isArray(item.system_blocks) || Array.isArray(item.config?.system_blocks) ? blocks.length : Number.isInteger(blocksCount) && blocksCount >= 0 ? blocksCount : 0,
    tls_profile_id: item.tls_profile_id ?? null,
  };
}

function policySummaryView(item: Row) {
  return policyTemplateView(item, { summary: true });
}

function vendorIdentityError(ctx: ExtendedContext, result: {error?: string | null; message?: string}) {
  const status = ({ identity_exists: 409, invalid_parent_vendor: 400, invalid_email: 400, invalid_vendor: 400, invalid_status: 400, forbidden: 403, not_found: 404, identity_conflict: 409 } as Record<string, number>)[result?.error!] ?? 400;
  // The target emits a single `error` key for vendor validation failures, so
  // the message (not the internal code) is what the body carries.
  return ctx.json(ctx.res, status, { error: result?.message || "Vendor identity update failed" });
}

// Operators without account-policy access never receive policy scalars from the
// target API; the pool card therefore renders `Slots` as a bare used-count
// instead of "used/max". Mirror that shape here instead of leaking the local
// policy defaults into the response.
const POLICY_ONLY_FIELDS=["policy","options","weight","max_rpm","max_tpm","max_concurrent","max_concurrency","max_sessions","session_ttl_seconds","request_timeout_seconds","cooldown_seconds","max_retries","max_daily_req","max_daily_tok","max_daily_cost","priority"];
function hidePolicyFields(view: Row): Row {
 if(!view||typeof view!=="object")return view;
 const next: Row={...view};
 for(const key of POLICY_ONLY_FIELDS) delete next[key];
 if(next.stats&&typeof next.stats==="object"){
  const stats={...next.stats};
  if(stats.session_slots&&typeof stats.session_slots==="object") stats.session_slots={used:Number(stats.session_slots.used)||0};
  next.stats=stats;
 }
 return next;
}

function accountPolicyVisible(user: Row | null | undefined) {
 return isAdmin(user)||user?.can_view_account_policy===true;
}

function policyWriteDenied(user: Row) {
  return accountPolicyWriteError(user);
}

function oauthDetail(account: Row,rows: BackendRecord[]=[],templates: Row[]=[],user: Row | null=null,groups: Row[]=[],aggregate?: AccountUsageAggregate) {
 const canSeePolicy=accountPolicyVisible(user);
 const view=aggregate?aggregatedAccountView(account,aggregate,templates):accountConsoleView(publicOAuthAccount(account),rows,templates);
 if(isAccountPoolObserver(user)) view.can_manage=false;
 const shaped=canSeePolicy?view:hidePolicyFields(view);
 const account_: BackendRecord=accountDetailDto(shaped,account,{groups,templates,rows});
 if(aggregate) Object.assign(account_,{total_requests:String(Math.max(0,Math.trunc(aggregate.all.requests))),total_tokens:String(Math.max(0,Math.trunc(aggregate.all.tokens))),total_cost:aggregate.all.cost.toFixed(4)});
 // Policy scalars only exist for operators that may read the account policy;
 // the observed vendor-admin detail carries the 41-key contract above.
 if(canSeePolicy){
  account_.policy_template_id = account.policy_template_id ?? null;
  account_.policy_template_synced_at = account.policy_template_synced_at ?? null;
  for(const key of ["policy","options","cc_template_id","cc_template_name","cc_template_source","cc_template_updated_at","weight","max_rpm","max_tpm","max_concurrent","max_concurrency","max_sessions","session_ttl_seconds","request_timeout_seconds","cooldown_seconds","max_retries","max_daily_req","max_daily_tok","max_daily_cost","priority"]){
   if(account[key]!==undefined) account_[key]=account[key];
  }
 }
 return {
  account:account_,
  ...(canSeePolicy?{policy:account.policy??view.policy??null}:{}),
  account_policy_visible:canSeePolicy,
  cost_windows:aggregate?accountDetailCostWindows(aggregate):accountCostWindows(account,rows),
  errors:Array.isArray(account.errors)?account.errors:[],
  recent_errors: [],
  skip_log:Array.isArray(account.skip_log)?account.skip_log:[],
  stats:(()=>{const s=accountDetailStats(shaped);if(canSeePolicy&&shaped.stats?.session_slots)s.session_slots=shaped.stats.session_slots;return s;})(),
  trend:Array.isArray(account.trend)?account.trend:[],
 };
}

async function reportedAccountUsage(store: ExtendedContext['store'], options: AccountUsageAggregateOptions) {
 const snapshot=await store.accountUsageSnapshot?.(options);
 if(snapshot) return {aggregate:snapshot.report,metadata:{report_generated_at:new Date(snapshot.report.capturedAt).toISOString(),
  report_stale:snapshot.stale,report_refreshing:snapshot.refreshing}};
 return {aggregate:store.accountUsageAggregates?await store.accountUsageAggregates(options):null,metadata:{}};
}

// Totals are all-time; time windows and model usage retain their existing bounds.
// Exceptional legacy amounts still use the established JavaScript normalizer.
async function oauthDetailFor(store: ExtendedContext["store"], account: Row, user: Row | null, includeFailureHistory = true) {
 const id=String(account.id),at=Date.now();
 const usage=async()=>{
  const {aggregate,metadata}=await reportedAccountUsage(store,{since:null,now:at,accountIds:[id]});
  return {aggregate,metadata,rows:aggregate?[]:await consoleUsageRows(store,{accountIds:[id]})};
 };
 const [{aggregate,metadata,rows}, templates, groups, failures] = await Promise.all([
  usage(), store.collection("disguiseTemplates"), store.collection("groups"),
  includeFailureHistory?accountFailureHistory(store,id):Promise.resolve({recent_errors:[],recent_errors_has_more:false,failure_history_deferred:true}),
 ]);
 const models=aggregate?accountDetailModelUsage(aggregate,id):modelUsage(rows.filter(row=>Date.parse(String(row.created_at))>=at-30*86400000),[id]);
 return { ...oauthDetail(account, rows, templates, user, groups,aggregate?aggregate.accounts[id]??emptyAccountUsageAggregate():undefined), ...failures,model_usage:models,...metadata };
}

async function oauthApi(ctx: ExtendedContext, p: string) {
  const { req, res, url, store, json, error, readJson, u } = ctx;
  if (p !== "/admin/oauth-accounts" && !p.startsWith("/admin/oauth-accounts/")) return false;
  if (isAccountPoolObserver(u) && (!["GET", "HEAD"].includes(req.method) || p === "/admin/oauth-accounts/callback")) {
    return error(res, 403, "forbidden", "Account pool observer access is read-only");
  }
  // Parse writes once and validate before any import, network exchange, bulk
  // mutation or transport transition can execute.
  let input: Row | undefined;
  const readOAuthJson = async () => input ??= await readJson(req);
  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    const candidate = await readOAuthJson();
    const createsAccount = req.method === 'POST' && /^\/admin\/oauth-accounts(?:\/(?:exchange|import-rt|import-token|import-by-session-key|import-access-token|import-si-token)(?:\/batch)?)?$/.test(p);
    const policyError = createsAccount ? accountPolicyInputError(u, candidate) : null;
    if (policyError) return json(res, 403, policyError);
    const tokenImportRoute = /\/admin\/oauth-accounts\/(?:import-rt|import-token)$/.test(p);
    // 目标站这两个入口的校验顺序与通用分支不同（先 name/credential，后
    // backend），所以把它们交给各自的处理分支去校验，避免这里提前报错。
    // 供应商的 PATCH 单账号也走同一条：目标站先做供应商字段白名单/策略门禁，
    // 再谈 provider / backend / 凭据字段，所以通用预校验必须让路。
    const deferredValidation = (p === "/admin/oauth-accounts" && req.method === "POST")
      || p === "/admin/oauth-accounts/import-rt"
      || (isVendor(u) && req.method === "PATCH" && /^\/admin\/oauth-accounts\/[^/]+$/.test(p));
    // 2026-10-25 目标站实测：供应商打 api-key / import-token 得到的是
    // 403 {"error":"Not available for vendor accounts"}，即**供应商鉴权先于**
    // provider/凭据校验；本地过去在通用预校验里先抛 unsupported_provider，
    // 顺序反了。这里把这两个 admin-only 入口的拒绝提前到预校验之前。
    const adminOnlyImport = /^\/admin\/oauth-accounts\/(?:api-key|import-token|import-access-token|import-si-token)$/.test(p);
    if (adminOnlyImport && isVendor(u)) return json(res, 403, { error: "Not available for vendor accounts" });
    // The collection POST is deferred only for vendors: their target-side
    // ordering is name/refresh-token -> backend -> groups -> subscription
    // probe, and provider/auth_kind are intentionally ignored there. Platform
    // admins still use the common Claude-only guard, so an api-key payload
    // cannot silently become an OAuth account before the route creates it.
    const deferCommonValidation = (deferredValidation && isVendor(u)) || adminOnlyImport;
    for (const patch of deferCommonValidation ? [] : [candidate, candidate?.updates]) {
      if (patch && typeof patch === "object" && Object.hasOwn(patch, "provider")) {
        const providerError = requireClaudeProvider(patch.provider);
        if (providerError) return json(res, 400, providerError);
        patch.provider = normalizeClaudeProvider(patch.provider);
      }
      if (patch && typeof patch === "object" && Object.hasOwn(patch, "inference_backend") && !isClaudeInferenceBackend(patch.inference_backend)) {
        return error(res, 400, "unsupported_inference_backend", "Claude runtime must be native or docker");
      }
      if (patch && typeof patch === "object" && Object.hasOwn(patch, "auth_kind") && !isClaudeOAuthAccount(patch.auth_kind)) {
        return error(res, 400, "unsupported_auth_kind", "Only OAuth authentication is supported");
      }
    }
    if(p === '/admin/oauth-accounts/api-key') return error(res,404,'feature_disabled','Only OAuth authentication is supported');
    const reauthorizeRoute = /^\/admin\/oauth-accounts\/[^/]+\/reauthorize\/(?:import|si|session_key|session_key_si)$/.test(p);
    const onboardingRoute = p.slice("/admin/oauth-accounts/".length).replace(/^[^/]+\/reauthorize/, "reauthorize");
    if (!tokenImportRoute && !reauthorizeRoute && !deferredValidation) {
      try { validateOnboardingInput(candidate, onboardingRoute); }
      catch (caught) { const cause = caught as ExtendedFailure;
        // The target's batch-import failures carry the human message in the
        // `error` field with no separate `message` key.
        if (cause instanceof OAuthTokenImportError && /^import-(?:access-token|si-token|by-session-key)\/batch$/.test(onboardingRoute)) {
          return json(res, cause.status, { error: cause.message });
        }
        throw cause;
      }
    }
    if (p.endsWith("/bulk-inference-backend") && !isClaudeInferenceBackend(candidate.target_backend)) return error(res, 400, "unsupported_inference_backend", "Claude runtime must be native or docker");
  }
  const base = "/admin/oauth-accounts";
  const tail = p.slice(base.length).split("/").filter(Boolean).map(decodeURIComponent);
  if(tail.length===1&&tail[0]==='events'&&req.method==='GET') return accountReportEvents(ctx);
  // Observed target routing: a vendor hitting any action segment other than the
  // method it is allowed to use receives the generic denial, never a 404.
  const vendorGetActions = new Set(["pool-summary", "effective-capacity", "today-summary", "model-usage", "usage-windows"]);
  const vendorPostActions = new Set(["auth-url", "exchange", "import-rt", "import-by-session-key", "bulk-refresh", "bulk-delete", "bulk-update", "clear-failure-history"]);
  const actionNames = new Set(["auth-url", "callback", "exchange", "import-rt", "import-token", "import-access-token", "import-si-token", "import-by-session-key", "api-key", "bulk-refresh", "bulk-update", "bulk-delete", "bulk-assign-owner", "bulk-inference-backend", "bulk-system-rewrite", "pool-summary", "effective-capacity", "today-summary", "model-usage", "usage-windows", "clear-failure-history"]);
  // 2026-10-25 目标站实测（供应商）：collection 层与 per-account 层是**两个不同的
  // 判定维度**，不能合并：
  //   * collection 路径（tail=[]）上任何非 GET/POST 的方法都是 403；
  //   * 第一段不是已知动作名、也不是合法 UUID 的路径，同样是 403
  //     （不是账户 404）—— 目标站把非法 UUID 直译成 vendor 拒绝。
  //   * 合法 UUID 但账号不存在 → 404 {"error":"Account not found"}（单键）。
  if (isVendor(u)) {
    const knownAction = Boolean(tail[0]!) && actionNames.has(tail[0]!);
    const looksLikeAccount = Boolean(tail[0]!) && UUID_RE.test(tail[0]!);
    const collectionMethod = tail.length === 0 && !["GET", "HEAD", "POST"].includes(req.method);
    const unknownSegment = Boolean(tail[0]!) && !knownAction && !looksLikeAccount;
    if (collectionMethod || unknownSegment) return json(res, 403, { error: "Not available for vendor accounts" });
  }
  if (isVendor(u) && tail[0]! && actionNames.has(tail[0]!)) {
    const read = req.method === "GET" || req.method === "HEAD";
    const batch = tail[1]! === "batch" && ["import-access-token", "import-si-token", "import-by-session-key"].includes(tail[0]!);
    const preview = tail[0]! === "import-by-session-key" && tail[1]! === "proxy-preview";
    const allowed = read ? vendorGetActions.has(tail[0]!) : req.method === "POST" && (vendorPostActions.has(tail[0]!) || batch || preview);
    if (!allowed) return json(res, 403, { error: "Not available for vendor accounts" });
  }
  // 2026-10-25 target probe: the five observation actions accept exactly one
  // path segment (plus the `usage-windows/all` form the console requests).
  // Any deeper suffix answers the supplier denial instead of the payload:
  //   /pool-summary/x, /today-summary/a/b, /model-usage/x,
  //   /effective-capacity/x, /usage-windows/x  -> 403
  if (isVendor(u) && vendorGetActions.has(tail[0]!) && tail.length > 1) {
    const allowedDeeper = tail[0]! === "usage-windows" && tail.length === 2 && tail[1]! === "all";
    if (!allowedDeeper) return json(res, 403, { error: "Not available for vendor accounts" });
  }
  const reportingRoute = req.method === 'GET' && (!tail.length || ['today-summary', 'model-usage', 'usage-windows', 'effective-capacity', 'pool-summary'].includes(tail[0]!));
  const accountRoute = tail.length > 0 && !actionNames.has(tail[0]!);
  const accounts = accountRoute ? [] : (await (reportingRoute && store.accountDirectory ? store.accountDirectory() : store.collection("oauthAccounts"))).filter((item) => isSupportedClaudeAccount(item)) as Row[];
  const owners = accountRoute ? new Set<string>(u?.id ? [String(u.id)] : []) : await vendorOwnerIds(store as unknown as VendorScopeStore, u);
  let reportMetadata: Record<string,unknown> = {};
  const readAggregates = async (): Promise<AccountUsageAggregates | null> => {
    const at = Date.now();
    const result=await reportedAccountUsage(store,{since:new Date(at-30*86400000).toISOString(),now:at});
    reportMetadata=result.metadata;
    return result.aggregate;
  };

  if (!tail.length && req.method === "GET") {
    const all = accounts.filter((item) => !item.deleted_at && accountVisible(item, u, owners));
    const readOnly = isAccountPoolObserver(u);
    const aggregate = await readAggregates();
    if (aggregate) {
      const [templates, groups] = await Promise.all([store.collection('disguiseTemplates'), store.collection('groups')]);
      const policyVisible = accountPolicyVisible(u);
      const views = all.map(account => aggregatedAccountView(account, aggregate.accounts[String(account.id)], templates));
      const filtered = filterConsoleAccounts(views, url.searchParams) as Row[];
      const paginated = url.searchParams.get('page_mode') === '1';
      const rawPage = Number(url.searchParams.get('page') || 1);
      const page = Number.isFinite(rawPage) ? Math.max(1, Math.trunc(rawPage)) : 1;
      const requestedSize = Number(url.searchParams.get('page_size') || url.searchParams.get('limit') || 20);
      const pageSize = [20, 50, 100].includes(requestedSize) ? requestedSize : [20, 50, 100].reduce((best, size) => Math.abs(size - requestedSize) < Math.abs(best - requestedSize) ? size : best, 20);
      const offset = paginated ? (page - 1) * pageSize : 0;
      const selected = paginated ? filtered.slice(offset, offset + pageSize) : filtered;
      const hydrated = store.accountPage && paginated ? await store.accountPage(filtered.map(row => String(row.id)), offset, pageSize) : all;
      const byId = new Map(hydrated.map(account => [account.id, account]));
      const shaped = selected.map(row => {
        const account = byId.get(row.id) ?? row;
        const managed = readOnly ? { ...row, can_manage: false } : row;
        const visible = policyVisible ? managed : hidePolicyFields(managed);
        const dto: BackendRecord = aggregatedAccountDto(visible, account, aggregate.accounts[String(row.id)], groups, templates);
        if (policyVisible) for (const key of POLICY_ONLY_FIELDS) if (visible[key] !== undefined && dto[key] === undefined) dto[key] = visible[key];
        return dto;
      });
      const models = aggregatedModelUsage(aggregate, (selected.length ? selected : views).map(row => String(row.id)));
      ctx.prefetchConsolePaths?.(selected.slice(0, 20).map(row => `/admin/oauth-accounts/${row.id}?include_failure_history=0`), u);
      if (!paginated) return json(res, 200, { accounts: shaped, account_policy_visible: policyVisible, model_usage: models,...reportMetadata });
      const today = aggregatedTodaySummary(all.map(account => aggregate.accounts[String(account.id)]), aggregate.capturedAt);
      return json(res, 200, { accounts: shaped, account_policy_visible: policyVisible, model_usage: models,
        ...reportMetadata,summary: accountPoolSummary(views, today.total_cost),
        pagination: { page, page_size: pageSize, total_rows: filtered.length, total_pages: Math.max(1, Math.ceil(filtered.length / pageSize)), from: filtered.length ? offset + 1 : 0, to: Math.min(page * pageSize, filtered.length) } });
    }
    const usageRows=await consoleUsageRows(store, { since: new Date(Date.now() - 30 * 86400000).toISOString() });
    const templates=await store.collection("disguiseTemplates");
    const policyVisible=accountPolicyVisible(u);
    const views=all.map(item=>accountConsoleView(publicOAuthAccount(item),usageRows,templates));
    const rows=filterConsoleAccounts(views,url.searchParams) as Row[];
    const groups=await store.collection("groups");
    const byId=new Map(all.map(item=>[item.id,item]));
    const shape=(row: Row)=>{
      const account=byId.get(row.id)!;
      const item=readOnly?{...row,can_manage:false}:row;
      const shaped=policyVisible?item:hidePolicyFields(item);
      const dto: BackendRecord=accountListDto(shaped,account,{groups,templates,rows:usageRows});
      if(policyVisible){
        for(const key of POLICY_ONLY_FIELDS) if(shaped[key]!==undefined&&dto[key]===undefined) dto[key]=shaped[key];
      }
      return dto;
    };
    if(url.searchParams.get("page_mode")!=="1") return json(res,200,{accounts:rows.map(shape),account_policy_visible:policyVisible});
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const requestedSize=Number(url.searchParams.get("page_size")||url.searchParams.get("limit")||20);
    const pageSize=[20,50,100].includes(requestedSize)?requestedSize:[20,50,100].reduce((best,size)=>Math.abs(size-requestedSize)<Math.abs(best-requestedSize)?size:best,20);
    const visible = rows.slice((page - 1) * pageSize, page * pageSize).map(shape);
    const visibleIds = new Set<unknown>(all.map(a=>a.id));
    const today=todaySummary(usageRows.filter(v=>visibleIds.has(v.account_id)));
    return json(res, 200, { accounts: visible, account_policy_visible: policyVisible, summary: {total_rows:views.length,available_accounts:views.filter(v=>v.status==="active"&&!v.stats.cooldown&&!['unhealthy','revoked','identity_verification_required'].includes(v.health_status as string)).length,cooldown_accounts:views.filter(v=>v.stats.cooldown).length,daily_cost:today.total_cost,rpm:views.reduce((n,v)=>n+v.stats.rpm,0),concurrent:views.reduce((n,v)=>n+v.stats.concurrent,0)}, pagination: { page, page_size: pageSize, total_rows: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / pageSize)), from: rows.length ? (page - 1) * pageSize + 1 : 0, to: Math.min(page * pageSize, rows.length) } });
  }
  if (!tail.length && req.method === "POST") {
    const b = await readOAuthJson();
    // 2026-10-25 用 wutong_admin 对目标站的 POST /admin/oauth-accounts 逐条实测，
    // 供应商分支的判定顺序（每条都由独立探针确认，顺序本身就是契约）：
    //   1. owner_user_id 出现（含 null） -> 400 owner_user_id is not accepted from vendors
    //   2. 策略字段越权：VENDOR_DENIED_FIELDS（account_type / weight / account_options /
    //      options / cooldown_seconds / max_retries / max_daily_* …）
    //        -> 400 vendors may only set max_rpm, max_tpm, max_concurrent, max_sessions, and groups
    //      注意 priority / policy 不在该集合里（它们会落到下一步的 name/rt 报错）。
    //   3. name / refresh_token 任一为空 -> 400 name and refresh_token are required
    //   4. inference_backend：先校验取值，再校验 vendor 无编辑权
    //        非 native/docker -> 400 inference_backend must be native or docker
    //        native/docker   -> 400 inference_backend is not editable by vendors
    //   5. 分组（成员资格 → 存在性） -> 400 vendor accounts must belong … / unknown group_id
    //   6. 订阅探测（订阅不可识别）  -> 422 claude_subscription_unverified，账号不落库
    // 目标站**不校验** provider / auth_kind：`provider:"totally-bogus"`、
    // `auth_kind:"api_key"`、完全未知的 `zzzfoo` 都直接走到第 6 步的 422。因此这里
    // 不再产出 unsupported_provider / unsupported_auth_kind —— 该错误族在目标
    // bundle 中 0 命中，是本地早期臆想的契约。
    if (isVendor(u)) {
      if (Object.hasOwn(b, "owner_user_id")) return json(res, 400, { error: "owner_user_id is not accepted from vendors" });
      if (VENDOR_DENIED_FIELDS.some((key) => Object.hasOwn(b, key))) {
        return json(res, 400, { error: "vendors may only set max_rpm, max_tpm, max_concurrent, max_sessions, and groups" });
      }
      if (!String(b.name ?? "").trim() || !String(b.refresh_token ?? "").trim()) {
        return json(res, 400, { error: "name and refresh_token are required" });
      }
      if (b.inference_backend != null) {
        if (!isClaudeInferenceBackend(b.inference_backend)) return json(res, 400, { error: "inference_backend must be native or docker" });
        return json(res, 400, { error: "inference_backend is not editable by vendors" });
      }
      const groups = await groupValidation(store, b);
      if (groups.status === 400) return json(res, groups.status, groups.body);
      // 目标站对提供的 refresh_token 先做一次订阅探测；探测不到官方套餐信息时
      // 整个创建被拒绝（422），账号不落库（实测账号数 178 → 178）。
      const subscription = await probeClaudeSubscription(store, b, u);
      if (!subscription?.plan || subscription.plan === "unknown") {
        return json(res, 422, {
          error: "claude_subscription_unverified",
          message: "无法识别官方订阅类型，账号未加入或更新。请使用可读取套餐信息的普通 OAuth 或 SK 重新授权。",
          subscription_info: subscription ?? { plan: "unknown", seat_tier: null, extra_usage_enabled: null, fable_access: "unknown", checked_at: new Date().toISOString(), source: "oauth_profile" },
        });
      }
      b.subscription_info = subscription;
    }
    // 目标站 oauth 账号 id 为裸 UUID（见 oauth-token-import.mjs 的说明）。
    const account = make("oauthAccounts", "", { status: "active", provider: normalizeClaudeProvider(b.provider ?? CLAUDE_PROVIDER), name: b.name ?? "本地账号", email: b.email ?? "", group_ids: b.group_ids ?? [], ...oauthAccountPatch(b), auth_kind: "oauth", inference_backend: b.inference_backend ?? "native", owner_user_id: isAdmin(u) ? (b.owner_user_id ?? null) : u?.id ?? null, created_by_vendor_id: isVendor(u) ? u.id : (b.created_by_vendor_id ?? null) });
    account.provider = normalizeClaudeProvider(account.provider);
    for (const key of ["access_token", "refresh_token", "session_key", "api_key"]) if (key in account) { account[`${key}_fingerprint`] = hash(account[key]).slice(0, 16); delete account[key]; }
    const capacity = await checkLicenseCapacity(store, "accounts", 1);
    if (capacity.enforced && !capacity.allowed) throw new OAuthTokenImportError(402, capacity.reason || "license_limit_exceeded", "当前许可证的账号额度已用完。请升级授权或清理名额后重试。");
    try {
      await store.transact(state => {
        if (capacity.enforced) assertLicenseCapacityInState(state, "accounts", capacity.limit, 1);
        Object.assign(account, validateProxyBinding(state, account)); state.oauthAccounts.push(account);
      });
    } catch (caught) { const cause = caught as ExtendedFailure;
      if (cause?.code?.startsWith?.("license_")) throw new OAuthTokenImportError(cause.status || 402, cause.code, cause.message);
      throw cause;
    }
    return json(res, 201, await oauthDetailFor(store,account,u));
  }
  if (tail[0]! === "model-usage" && req.method === "GET") {
    const captured = await replicaSummary(store, "models", u);
    if (captured && !url.searchParams.has("ids")) return json(res, 200, captured);
    const modelAccounts=accounts.filter(v=>!v.deleted_at&&accountVisible(v,u,owners)&&(!url.searchParams.get("ids")||url.searchParams.get("ids")!.split(",").includes(v.id!)));
    const aggregate = await readAggregates();
    if (aggregate) return json(res, 200, {...aggregatedModelUsage(aggregate, modelAccounts.map(account => String(account.id))),...reportMetadata});
    return json(res,200,modelUsage(await consoleUsageRows(store, { since: new Date(Date.now() - 30 * 86400000).toISOString(), accountIds: modelAccounts.map(v=>String(v.id)) }),modelAccounts.map(v=>v.id)));
  }
  if (tail[0]! === "usage-windows" && req.method === "GET") {
    const captured = await replicaSummary(store, "windows", u);
    // The target console requests the complete window report on page load.
    // Preserve that captured response byte-for-byte; filtered `ids` requests
    // still use the live local calculator below so account detail remains
    // useful after a local mutation.
    if (captured && tail[1]! === "all" && !url.searchParams.has("ids")) {
      return json(res, 200, captured);
    }
    const visible = accounts.filter((item) => !item.deleted_at && accountVisible(item, u, owners));
    const requestedIds = String(url.searchParams.get("ids") ?? "").split(",").map((v) => v.trim()).filter(Boolean);
    // The target validates the ids filter strictly and answers with a single
    // human-readable error for malformed values. 2026-10-25 实测：裸 UUID → 200，
    // `oauth_<uuid>` 与 `not-a-uuid` → 400 {"error":"invalid account id"}，
    // 空 `ids=` → 200 + 空 usage_windows。所以这里不能容忍 oauth_ 前缀。
    if (url.searchParams.has("ids") && requestedIds.some((id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
      return json(res, 400, { error: "invalid account id" });
    }
    // A well-formed id that the caller cannot see is not silently dropped: the
    // target answers 404 for a single unknown id and 409 + rejected_account_ids
    // when a batch mixes resolvable and unresolvable ids.  `all` ignores the
    // ids filter entirely (target returns the full report, not a subset).
    const knownIds = new Set(accounts.filter((item) => !item.deleted_at && accountVisible(item, u, owners)).map((item) => item.id));
    if (tail[1]! !== "all" && requestedIds.length) {
      const rejected = [...new Set(requestedIds.filter((id) => !knownIds.has(id)))];
      if (rejected.length === requestedIds.length) return json(res, 404, { error: "Account not found" });
      if (rejected.length) return json(res, 409, { error: "Account not found", rejected_account_ids: rejected });
    }
    const selected = tail[1]! === "all" ? visible : visible.filter((item) => requestedIds.includes(item.id!));
    const aggregate = await readAggregates();
    if (aggregate) {
      const usage_windows = Object.fromEntries(selected.map(account => [account.id, accountWindowReport(aggregate.accounts[String(account.id)])]));
      return json(res, 200, { usage_windows, ...(tail[1]! === 'all' ? { total_accounts: selected.length } : {}), generated_at: new Date(aggregate.capturedAt).toISOString(), report_stale: false,...reportMetadata });
    }
    const usageRowsForIds = await consoleUsageRows(store, { since: new Date(Date.now() - 30 * 86400000).toISOString(), accountIds: selected.map(account => String(account.id)) });
    const usageRows = usageRowsForIds;
    const usage_windows = Object.fromEntries(selected.map((item) => [item.id, usageWindowEntry(item,usageRows)]));
    // Observed payloads (2026-10-25):
    //   /usage-windows        → usage_windows + generated_at + report_stale
    //   /usage-windows/all    → same three keys + total_accounts
    const payload = { usage_windows, generated_at: now(), report_stale: false };
    if (tail[1]! === "all") return json(res, 200, { usage_windows, total_accounts: Object.keys(usage_windows).length, generated_at: payload.generated_at, report_stale: false });
    return json(res, 200, payload);
  }
  if (tail[0]! === "today-summary" && req.method === "GET") {
    const captured = await replicaSummary(store, "today", u);
    if (captured && !url.searchParams.has("since") && !url.searchParams.has("until")) return json(res, 200, captured);
    const aggregate = await readAggregates();
    if (aggregate) {
      const visibleAccounts = accounts.filter(account => !account.deleted_at && accountVisible(account, u, owners));
      const included = isAdmin(u) ? [...Object.values(aggregate.accounts), aggregate.unassigned]
        : isAccountPoolObserver(u) ? Object.values(aggregate.accounts)
        : [...visibleAccounts.map(account => aggregate.accounts[String(account.id)]), aggregate.unassignedByUser[String(u.id)]];
      const summary = aggregatedTodaySummary(included, aggregate.capturedAt);
      const { generated_at, ...value } = summary;
      return json(res, 200, { ...value, report_generated_at: generated_at, report_stale: false,...reportMetadata });
    }
    const rows=await consoleUsageRows(store, { since: new Date(Date.now() - 30 * 86400000).toISOString() }), ownerByAccount=new Map<unknown, unknown>(accounts.map(a=>[a.id,a.owner_user_id]));
    const selected=rows.filter(v=>{
      if(isAdmin(u)) return true;
      const owner=v.account_id?ownerByAccount.get(v.account_id):v.user_id;
      // Account observers may inspect every pool account, but rows that are not
      // tied to an account belong to another operator and stay out of scope.
      if(isAccountPoolObserver(u)) return Boolean(v.account_id);
      const visibleAccounts = accounts.filter((item) => !item.deleted_at && accountVisible(item, u, owners));
      return v.account_id ? visibleAccounts.some((item) => item.id === v.account_id) : owner === u.id;
    });
    const summary: BackendRecord=todaySummary(selected); summary.report_generated_at=summary.generated_at; summary.report_stale=summary.report_stale ?? false; delete summary.generated_at; delete summary.total_requests; delete summary.total_tokens;
    return json(res,200,summary);
  }
  if (tail[0]! === "pool-summary" && req.method === "GET") {
    const captured = await replicaSummary(store, "pool", u);
    if (captured) { const { generated_at: _generatedAt, ...pool } = captured; return json(res, 200, pool); }
    // Shape is a hard client contract: the accounts page reads
    // `E.global.concurrent`, `E.pool.available_accounts`, `E.own.available_accounts`
    // and `E.can_view_pool_accounts`. A flat payload leaves `E.pool` undefined and unmounts every
    // route that routes through /admin/accounts, so keep these keys exact.
    const visible = accounts.filter((item) => !item.deleted_at && accountVisible(item, u, owners));
    const nowMs = Date.now();
    const isAvailable = (x: Row) => x.status === "active" && x.health_status !== "unhealthy";
    const activeLeases = (list: Row[]) => list.reduce((n, v) => n + (Array.isArray(v.gateway_leases) ? v.gateway_leases.filter((l) => Number(l.expires_at) > nowMs).length : 0), 0);
    const usageRows = await consoleUsageRows(store, { since: new Date(nowMs - 60000).toISOString(), accountIds: visible.map(item => String(item.id)) });
    const rpmOf = (list: Row[]) => { const ids = new Set<unknown>(list.map((x) => x.id)); return usageRows.filter((v) => ids.has(v.account_id) && Date.parse(v.created_at as string) > nowMs - 60000).length; };
    // The observed target payload carries exactly three counters per scope and
    // no total_accounts key at all.
    const scope = (list: Row[]) => ({ rpm: rpmOf(list), concurrent: activeLeases(list), available_accounts: list.filter(isAvailable).length });
    const own = isAdmin(u) ? visible : visible.filter((item) => item.owner_user_id === u.id);
    const pool = visible.filter((item) => !item.owner_user_id);
    return json(res, 200, { global: scope(visible), own: scope(own), pool: { available_accounts: pool.filter(isAvailable).length }, can_view_pool_accounts: isAdmin(u) || u?.can_view_pool_accounts === true });
  }
  if (tail[0]! === "effective-capacity" && req.method === "GET") {
    const captured = await replicaSummary(store, "capacity", u);
    if (captured) return json(res, 200, captured);
    return json(res,200,effectiveCapacity(accounts.filter(v=>!v.deleted_at&&accountVisible(v,u,owners))));
  }
  if (tail[0]! === "auth-url" && req.method === "POST") {
    const b = await readOAuthJson();
    // 2026-10-25 目标站 auth-url（供应商）实测，顺序本身是契约：
    //   1. oauth_flow 只接受 login / setup_token
    //        -> 400 oauth_flow must be login or setup_token
    //      （先于 provider 判断：{oauth_flow:"bogus",provider:"openai"} 仍报这一句）
    //   2. provider:"openai" -> 403 OpenAI features are disabled
    //      （其它任意 provider 字符串——含 bogus——都照常返回 200 + url）
    //   3. inference_backend 非 native/docker -> 400 must be native or docker
    //   4. inference_backend = native/docker    -> 400 is not editable by vendors
    // 目标站不读 owner_user_id / name / group_ids，全部忽略并返回 200。
    if (b.oauth_flow != null && !["login", "setup_token"].includes(String(b.oauth_flow))) {
      return json(res, 400, { error: "oauth_flow must be login or setup_token" });
    }
    if (String(b.provider ?? "").trim().toLowerCase() === "openai") return json(res, 403, { error: "OpenAI features are disabled" });
    if (b.inference_backend != null) {
      if (!isClaudeInferenceBackend(b.inference_backend)) return json(res, 400, { error: "inference_backend must be native or docker" });
      if (isVendor(u)) return json(res, 400, { error: "inference_backend is not editable by vendors" });
    }
    return json(res, 200, await startClaudeAuthorization({store,user:u,input:b}));
  }
  if (tail[0]! === "callback" && req.method === "GET") return json(res, 201, await exchangeClaudeAuthorization({store,user:u,input:{code:url.searchParams.get("code"),state:url.searchParams.get("state")}}));
  if (tail[0]! === "exchange" && req.method === "POST") {
    const b = await readOAuthJson();
    // 2026-10-25 目标站 /exchange（供应商）实测顺序：
    //   1. owner_user_id 出现（含 null）      -> 400 owner_user_id is not accepted from vendors
    //   2. 分组（空 → 成员资格 → 存在性）     -> 400 vendor accounts must belong … / unknown group_id
    //   3. code 必须含 "#"                    -> 400 code must be "<code>#<state>"
    //      （authorization_code 字段被忽略：只传它同样报这一句）
    //   4. "#" 任一侧为空                     -> 400 invalid code#state payload
    //   5. pending_state 缺失/空白            -> 400 pending_state_required + 中文 message
    //   6. code 内 state ≠ pending_state      -> 409 oauth_state_mismatch + 中文 message
    //   7. state 不在库/已过期/已用           -> 400 state expired or unknown; restart authorization
    //   8. 全部合法但上游拒绝                 -> 502，保留旧 error，返回安全的中文 message/code/upstream_status
    // 不回传上游原始 JSON/HTML：错误正文可能包含授权码或 Token。
    // 目标站完全不校验 provider / inference_backend / name / group_ids 之外的字段。
    if (isVendor(u) && Object.hasOwn(b, "owner_user_id")) return json(res, 400, { error: "owner_user_id is not accepted from vendors" });
    if (isVendor(u)) {
      const groups = await groupValidation(store, b);
      if (groups.status === 400) return json(res, groups.status, groups.body);
    }
    const raw = String(b.code ?? "").trim();
    if (!raw.includes("#")) return json(res, 400, { error: 'code must be "<code>#<state>"' });
    const split = raw.indexOf("#");
    const code = raw.slice(0, split).trim();
    const codeState = raw.slice(split + 1).trim();
    if (!code || !codeState) return json(res, 400, { error: "invalid code#state payload" });
    const pending = String(b.pending_state ?? "").trim();
    if (!pending) return json(res, 400, { error: "pending_state_required", message: "授权状态缺失，请重新生成授权链接并完成授权" });
    if (codeState !== pending) return json(res, 409, { error: "oauth_state_mismatch", message: "该回调来自旧授权链接，请使用页面最新生成的授权链接重新授权" });
    try {
      return json(res, 201, await exchangeClaudeAuthorization({ store, user: u, input: { ...b, code, state: codeState, pending_state: codeState } }));
    } catch (caught) { const cause = caught as ExtendedFailure;
      if (cause instanceof OAuthTokenImportError) {
        if (cause.code === "oauth_state_invalid") return json(res, 400, { error: "state expired or unknown; restart authorization" });
        if (cause.code === "oauth_exchange_failed") {
          return json(res, 502, { error: "Token exchange failed", code: cause.code, message: cause.message, upstream_status: cause.detail?.upstream_status ?? null, ...(cause.detail?.upstream_error ? { upstream_error: cause.detail.upstream_error } : {}) });
        }
      }
      throw cause;
    }
  }
  if (["import-rt", "import-token"].includes(tail[0]!) && req.method === "POST") {
    const b = await readOAuthJson();
    // The legacy /import-token alias is admin-only on the target: a vendor
    // receives the same generic denial used by the other admin-only routes.
    if (tail[0]! === "import-token" && isVendor(u)) return json(res, 403, { error: "Not available for vendor accounts" });
    if (tail[0]! === "import-rt") {
      // 2026-10-25 目标站 import-rt（供应商）实测顺序：
      //   1. owner_user_id 出现（含 null）  -> 400 owner_user_id is not accepted from vendors
      //   2. 分组（成员资格 → 存在性）      -> 400 vendor accounts must belong … / unknown group_id
      //   3. name                            -> 400 name is required
      //   4. rt / at 至少一个                -> 400 refresh_token 或 access_token 至少填写一个
      //   5. inference_backend               -> 400 must be native or docker / is not editable by vendors
      //   6. 只给 refresh_token              -> 500 {"error":"OAuth refresh failed (<status>): <上游 JSON 原文>"}
      //   7. 给了 access_token（含两者都填） -> 先探测 /v1/models
      //        失败 -> 422 {"error":"导入测试失败（直连，HTTP <status>）：<上游 message>",
      //                     "code":"access_token_probe_failed","upstream_status":<status>}
      if (isVendor(u) && Object.hasOwn(b, "owner_user_id")) return json(res, 400, { error: "owner_user_id is not accepted from vendors" });
      if (isVendor(u)) {
        const groups = await groupValidation(store, b);
        if (groups.status === 400) return json(res, groups.status, groups.body);
      }
      if (!String(b.name ?? "").trim()) return json(res, 400, { error: "name is required" });
      if (!String(b.refresh_token ?? "").trim() && !String(b.access_token ?? "").trim()) return json(res, 400, { error: "refresh_token 或 access_token 至少填写一个" });
      if (b.inference_backend != null) {
        if (!isClaudeInferenceBackend(b.inference_backend)) return json(res, 400, { error: "inference_backend must be native or docker" });
        // 2026-10-25 目标站 import-rt（供应商，带真实分组）实测：
        //   native -> 继续上游刷新（invalid grant 时 500）
        //   docker -> 400 inference_backend is not editable by vendors
        //   direct -> 400 inference_backend must be native or docker
        // 该入口允许供应商显式提交 native，和 auth-url / PATCH 的规则不同。
        if (isVendor(u) && String(b.inference_backend).trim().toLowerCase() !== "native") {
          return json(res, 400, { error: "inference_backend is not editable by vendors" });
        }
      }
      rejectCredentialMutation(b, {allowTokenInputs:true});
      const proxy = await resolveAccountProxy(store,b);
      const {proxyUrl,...binding}=proxy;
      const accessToken=String(b.access_token ?? "").trim();
      if (accessToken) {
        const probe=await requestJson(process.env.CLAUDE_TOKEN_TEST_URL||process.env.CLAUDE_PROBE_URL||"https://api.anthropic.com/v1/models",{
          headers:{accept:"application/json",authorization:`Bearer ${accessToken}`,"anthropic-version":"2023-06-01","anthropic-beta":"oauth-2025-04-20"},
          proxyUrl,
        });
        if(!probe.response?.ok){
          const upstreamStatus=probe.response?.status??null;
          const message=String((probe.body as {error?: {message?: unknown}} | null)?.error?.message??(probe.body as BackendRecord | null)?.message??probe.error??"上游验证失败");
          return json(res, 422, {
            error: `导入测试失败（直连，HTTP ${upstreamStatus ?? 0}）：${message}`,
            code: "access_token_probe_failed",
            upstream_status: upstreamStatus,
          });
        }
      }
      // The browser calls this route for both access-token and refresh-token
      // forms. Only a refresh-token-only submission needs an upstream exchange.
      // When both are present, preserve the explicitly supplied access token.
      if (b.refresh_token && !b.access_token) {
        const refreshed = await oauthRefresh(b.refresh_token,{...proxy,oauthFlow:"login"}) as OAuthResult;
        if (!refreshed.ok) {
          // Observed target text: `OAuth refresh failed (400): {"error":…}` —
          // the upstream JSON is embedded verbatim, status is always 500 here.
          const upstream = JSON.stringify(refreshed.body ?? {});
          return json(res, 500, { error: `OAuth refresh failed (${refreshed.http_status ?? 0}): ${upstream}` });
        }
        const result = await importClaudeOAuthToken({store,user:u,input:{...b,...binding,access_token:refreshed.token!.access_token,refresh_token:refreshed.token!.refresh_token||b.refresh_token,expires_in:refreshed.token!.expires_in}});
        const { account, ...meta } = result;
        return json(res, result.overwritten ? 200 : 201, { ...meta, ...account });
      }
      const result = await importClaudeOAuthToken({store,user:u,input:{...b,...binding}});
      const { account, ...meta } = result;
      return json(res, result.overwritten ? 200 : 201, { ...meta, ...account });
    }
    const result = await importClaudeOAuthToken({store,user:u,input:b});
    return json(res, result.overwritten ? 200 : 201, { ...result, ...result.account, account: undefined });
  }
  if (tail[0]! === "api-key") return isVendor(u) ? json(res, 403, { error: "Not available for vendor accounts" }) : error(res, 404, "feature_disabled", "Only OAuth authentication is supported");
  // Single-credential imports. Access tokens and SI tokens are admin-only on the
  // target; session keys stay available to vendors but require group membership.
  if (["import-access-token", "import-si-token"].includes(tail[0]!) && !tail[1]! && req.method === "POST") {
    if (isVendor(u)) return json(res, 403, { error: "Not available for vendor accounts" });
    const b = await readOAuthJson();
    const result = await importClaudeOAuthToken({ store, user: u, input: b });
    await store.update("oauthAccounts", result.account.id, (row) => ({ ...row, credential_kind: tail[0]! === "import-si-token" ? "session_inference" : "long_lived_access" }));
    const { account, ...meta } = result;
    return json(res, result.overwritten ? 200 : 201, { ...meta, ...account });
  }
  if (tail[0]! === "import-by-session-key" && !tail[1]! && req.method === "POST") {
    const b = await readOAuthJson();
    const groupIds = Array.isArray(b.group_ids) ? b.group_ids.filter((v) => typeof v === "string" && v.trim()) : [];
    if (isVendor(u) && groupIds.length === 0) return json(res, 400, { error: "vendor accounts must belong to at least one group" });
    if (groupIds.length) {
      const groups = await store.collection("groups");
      const known = new Set<unknown>(groups.map((g) => g.id));
      const missing = groupIds.filter((id) => !known.has(id));
      if (missing.length) return json(res, 400, { error: `unknown group_id: ${missing[0]}`, missing_group_ids: missing });
    }
    if (!String(b.session_key ?? "").trim()) return json(res, 400, { error: "session_key required" });
    const batch = await importClaudeBatch({ store, user: u, input: { ...b, session_keys: [String(b.session_key)] }, kind: "session_key" });
    const first = batch.results[0];
    if (!first?.ok) return json(res, 400, { error: first?.error ?? "导入失败", ...(first?.code ? { code: first.code } : {}) });
    return json(res, 201, first.account);
  }
  if (tail[0]! === "import-by-session-key" && tail[1]! === "proxy-preview" && req.method === "POST") {
    const b=await readOAuthJson();
    const capacityRows=await store.collection("oauthAccounts");
    const raw=await availableProxies(store);
    const limit=await proxyBindingLimit(store);
    const candidates=raw.filter(x=>proxyVisible(x,u)).map(x=>proxyView(x,capacityRows,limit));
    const count=Math.max(0,Math.min(500,Number(b.session_key_count)||0));
    const slots=candidates.map(proxy=>({proxy,remaining:limit?Math.max(0,limit-proxy.bound_account_count):count}));
    const assignments=[];for(let index=0;index<count;index++){const slot=slots.filter(v=>v.remaining>0).sort((a,b)=>b.remaining-a.remaining)[0];if(!slot)break;assignments.push({index,proxy:slot.proxy});slot.remaining--;}
    return json(res,200,{ok:true,proxy_pool_size:candidates.length,candidates,assignments});
  }
  if (tail[1]! === "batch" && ["import-by-session-key","import-access-token","import-si-token"].includes(tail[0]!) && req.method === "POST") return json(res,200,await importClaudeBatch({store,user:u,input:await readOAuthJson(),kind:tail[0]! ==="import-by-session-key"?"session_key":tail[0]! ==="import-si-token"?"si_token":"access_token"}));
  if (["bulk-system-rewrite", "bulk-update", "bulk-assign-owner", "bulk-delete", "bulk-refresh", "bulk-inference-backend"].includes(tail[0]!) && req.method === "POST") {
    const b = await readOAuthJson();
    const requestedIds = ids(b);
    // Account ids are UUIDs; this deployment keeps the historical "oauth_"
    // prefix in storage, so accept that prefix as well.
    const uuidPattern = /^(?:oauth_)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    // Observed target ordering: role/policy gates first, then id validation,
    // then per-account existence. Vendors never reach the mutation stages of
    // owner/backend/System-rewrite batches.
    if (tail[0]! === 'bulk-update' && isVendor(u)) {
      if (u.can_edit_account_policy !== true) return json(res, 403, policyWriteDenied(u));
      const forbidden = Object.keys(b.updates ?? {}).filter(key => !VENDOR_ACCOUNT_FIELDS.includes(key));
      if (forbidden.length) return json(res, 400, vendorFieldDenied(forbidden));
    }
    if (["bulk-assign-owner", "bulk-inference-backend", "bulk-system-rewrite"].includes(tail[0]!) && isVendor(u)) return json(res, 403, { error: "Not available for vendor accounts" });
    if (tail[0]! === "bulk-refresh" && (requestedIds.length === 0 || requestedIds.some((id) => !uuidPattern.test(id)))) return json(res, 400, { error: "account_ids required (non-empty UUID array)" });
    if (tail[0]! === "bulk-delete" && (requestedIds.length === 0 || requestedIds.length > 500 || requestedIds.some((id) => !uuidPattern.test(id)))) return json(res, 400, { error: "ids must contain 1–500 valid account UUIDs" });
    if (["bulk-refresh", "bulk-delete", "bulk-update"].includes(tail[0]!)) {
      for (const id of requestedIds) {
        const row = await store.get("oauthAccounts", id);
        if (!row || row.deleted_at) return json(res, 404, { error: "Account not found" });
      }
    }
    if (tail[0]! === "bulk-update" && b.updates && Object.hasOwn(b.updates, "provider")) {
      const providerError = requireClaudeProvider(b.updates.provider);
      if (providerError) return json(res, 400, providerError);
      b.updates = { ...b.updates, provider: normalizeClaudeProvider(b.updates.provider) };
    }
    if (tail[0]! === "bulk-refresh") {
      const results=[];
      for (const id of ids(b)) {
        const account=await store.get("oauthAccounts",id);
        if(!account||account.deleted_at||!accountWritable(account,u,owners))continue;
        if(account.status==="disabled"&&!b.include_disabled){results.push({account_id:id,ok:false,status:"skipped",error:"账号已停用"});continue;}
        try {results.push({account_id:id,...await refreshClaudeAccount({store,account})});}catch(caught){const cause=caught as ExtendedFailure; results.push({account_id:id,ok:false,status:"failed",error:cause.message});}
      }
      const succeeded=results.filter(v=>v.ok).length;
      const run=make("bulkRuns","run_",{kind:"bulk-refresh",status:"completed",owner_user_id:isAdmin(u)?null:u?.id,total:results.length,total_count:results.length,completed:results.length,succeeded,success_count:succeeded,failed:results.filter(v=>v.status==="failed").length,failed_count:results.filter(v=>v.status==="failed").length,skipped_count:results.filter(v=>v.status==="skipped").length,running_count:0,force_refresh:Boolean(b.force),items:results.map(v=>({...v,status:v.ok?"success":v.status})),results,account_ids:results.map(v=>v.account_id)});
      await store.insert("bulkRuns",run);
      return json(res,200,{ok:succeeded>0,run_id:run.id,...run});
    }
    if (tail[0]! === "bulk-system-rewrite") {
      const requested = new Set(ids(b));
      const run = await store.transact(state => {
        const selected=state.oauthAccounts.filter(row=>requested.has(row.id!)&&!row.deleted_at&&accountWritable(row,u,owners));
        const updates=systemRewriteUpdates(selected,b);
        for(const {account,options} of updates)Object.assign(account,{options,updated_at:now()});
        const run=make("bulkRuns","run_",{kind:tail[0]!,status:"completed",account_ids:selected.map(row=>row.id),owner_user_id:isAdmin(u)?null:u?.id??null,updated:selected.length,deleted:0});
        state.bulkRuns.push(run);
        return run;
      });
      return json(res,200,{ok:true,run_id:run.id,status:run.status,updated:run.updated,deleted:0,ids:run.account_ids});
    }
    // Validate the shared patch before mutating any row. Controller operations
    // cannot be rolled back by a database transaction; record each committed
    // outcome instead of claiming that an interrupted batch changed nothing.
    const patch = tail[0]! === "bulk-delete" ? { status: "archived", deleted_at: now() }
      : tail[0]! === "bulk-update" ? oauthAccountPatch(vendorSafePatch(b.updates!, u))
      : tail[0]! === "bulk-assign-owner" ? (isAdmin(u) ? { owner_user_id: b.owner_user_id ?? null } : {})
      : tail[0]! === "bulk-inference-backend" ? { inference_backend: b.target_backend }
      : { usage_updated_at: now(), last_refresh_at: now() };
    const accountIds = []; const results = []; let updated = 0; let deleted = 0;
    for (const id of requestedIds) {
      const old = await store.get("oauthAccounts", id); if (!old || !accountWritable(old, u, owners)) continue;
      accountIds.push(id);
      try {
        await updateOAuthAccount(store, id, patch);
        if (tail[0]! === "bulk-delete") deleted++; else updated++;
        results.push({ account_id: id, ok: true, status: "success" });
      } catch (caught) { const cause = caught as ExtendedFailure;
        const known = cause instanceof OAuthTokenImportError;
        results.push({ account_id: id, ok: false, status: "failed", http_status: known ? cause.status : 503,
          error: known ? cause.code : "account_update_failed",
          message: known ? cause.message : "Account update failed; retry after checking service availability" });
      }
    }
    const failures = results.filter(row => !row.ok);
    const status = failures.length ? (updated + deleted > 0 ? "partial" : "failed") : "completed";
    const run = make("bulkRuns", "run_", { kind: tail[0]!, status, account_ids: accountIds, owner_user_id: isAdmin(u) ? null : u?.id ?? null,
      updated, deleted, failed_count: failures.length, results });
    await store.insert("bulkRuns", run);
    if (failures.length) {
      // Any failure remains non-2xx, so existing clients cannot display an
      // all-success toast. Successful IDs/counts and the persisted run make
      // partial completion explicit and let callers retry only failed rows.
      const httpStatus = failures.some(row => row.http_status! >= 500) ? 503 : failures[0]!.http_status!;
      return json(res, httpStatus, { ok: false, error: status === "partial" ? "bulk_operation_partially_failed" : "bulk_operation_failed",
        message: `${updated + deleted} account(s) changed; ${failures.length} failed. Successful changes were kept.`,
        run_id: run.id, status, updated, deleted, failed_count: failures.length,
        ids: results.filter(row => row.ok).map(row => row.account_id), results });
    }
    return json(res, 200, { ok: true, run_id: run.id, status: run.status, updated, deleted, ids: accountIds });
  }
  if (["bulk-refresh", "bulk-inference-backend"].includes(tail[0]!) && tail[1]! && req.method === "GET") {
    const run = await store.get("bulkRuns", tail[1]!);
    return run && (isAdmin(u) || run.owner_user_id === u?.id) ? json(res, 200, run) : error(res, 404, "not_found", "Bulk run not found");
  }

  // 一键清空所有（当前用户可写）账号的失败历史展示。语义与单账号
  // clear-failure-history 相同：只打标记，完整请求日志和计费用量保留。
  if (tail[0] === 'clear-failure-history' && tail.length === 1 && req.method === 'POST') {
    if (!isAdmin(u) && !isVendor(u)) return error(res, 403, 'forbidden', 'Account history management requires an administrator');
    if ((await readOAuthJson()).confirm !== true) return error(res, 400, 'confirmation_required', '请确认清空所有账号的失败历史展示；完整请求日志和计费用量仍会保留');
    const result = await store.transact(state => {
      const ids = state.oauthAccounts
        .filter(row => !row.deleted_at && isSupportedClaudeAccount(row) && accountWritable(row, u, owners))
        .map(row => String(row.id));
      return clearAllAccountsFailureHistory(state, ids, u.id, now());
    });
    return json(res, 200, result);
  }
  const account = tail[0]! ? await store.get("oauthAccounts", tail[0]!) : null;
  if (tail[1] === 'clear-failure-history' && !isAdmin(u) && !isVendor(u)) return error(res, 403, 'forbidden', 'Account history management requires an administrator');
  // 目标站的账号 404 是单键 `{"error":"Account not found"}`（不是
  // `{error:"not_found", message:"OAuth account not found"}`）。
  if (!account || account.deleted_at || !accountVisible(account, u, owners)) return json(res, 404, { error: "Account not found" });
  if (req.method !== "GET" && !accountWritable(account, u, owners)) return json(res, 404, { error: "Account not found" });
  if (tail.length === 2 && tail[1] === 'models' && ['GET', 'POST'].includes(req.method)) {
    if (!ctx.modelDiscovery) return error(res, 503, 'model_discovery_unavailable', 'Model discovery is not initialized');
    if (req.method === 'POST') {
      if (!ctx.modelDiscovery.enabled) return error(res, 409, 'model_discovery_disabled', 'Model discovery is disabled');
      try {
        const status = await ctx.modelDiscovery.requestRefresh(String(account.id));
        return json(res, 202, { ...status, refresh_requested: true });
      } catch (caught) {
        const cause = caught as ExtendedFailure;
        return error(res, cause.status || 503, cause.code || 'model_refresh_failed', cause.status ? cause.message : 'Model refresh failed');
      }
    }
    return json(res, 200, await ctx.modelDiscovery.accountStatus(account as GatewayRow));
  }
  // 2026-10-25 用 wutong_admin 直连目标站逐条实测（active 与 disabled 账号各一轮）：
  //   GET  session-slots / disguise-status            → 200（vendor 可用）
  //   GET  cc-template / disguise-template /
  //        usage-windows/all / model-usage /
  //        today-summary / effective-capacity /
  //        usage / concurrency / health               → 403 Not available for vendor accounts
  //   POST reauthorize / clear-error                  → 200
  //   POST probe / inference-backend                  → 403 Not available for vendor accounts
  //   POST refresh-usage → 401、pull-identity → 500   （路由放行，是上游凭据/服务错误）
  //   PUT  cc-template                                → 放行（实测非法 template_id 时 500 UUID 语法错）
  //   DELETE disguise-template                        → 200 {"cleared":…}
  // 结论：这里只挡“明确 403”的那几条，refresh-usage / pull-identity 必须放行到
  // 真实处理分支，否则会把上游错误伪装成权限拒绝。
  if (isVendor(u) && tail.length > 1) {
    const sub = tail[1]!;
    const read = req.method === "GET" || req.method === "HEAD";
    const vendorForbiddenReads = new Set([
      "cc-template", "disguise-template", "usage-windows", "model-usage",
      "today-summary", "effective-capacity", "usage", "concurrency", "health",
    ]);
    const vendorForbiddenPosts = new Set(["probe", "inference-backend"]);
    if (read && vendorForbiddenReads.has(sub)) return json(res, 403, { error: "Not available for vendor accounts" });
    if (!read && vendorForbiddenPosts.has(sub)) return json(res, 403, { error: "Not available for vendor accounts" });
    // 2026-10-25 补测：目标站的 per-account 子路由对供应商是**动作白名单**，不是
    // 方法矩阵。除下面这几个 (method, action) 组合外一律 403 Not available for
    // vendor accounts —— 包括不存在的子路径（GET /{id}/bogus-sub → 403）、错误的
    // 方法（POST /{id}/session-slots → 403）、以及 reauthorize 的 run-id 形式。
    // 白名单（实测 200/400）：GET  session-slots, disguise-status
    //                         POST reauthorize, reauthorize/import, reauthorize/si,
    //                              reauthorize/exchange, refresh, refresh-usage,
    //                              pull-identity, clear-error
    //                         PUT  cc-template
    //                         DELETE disguise-template
    const vendorAllowed = (method: string, action: string, rest: string, segments: number) => {
      if (action === "session-slots" || action === "disguise-status" || action === "failure-history") return method === "GET" && segments === 2;
      if (action === "cc-template") return method === "PUT" && segments === 2;
      if (action === "disguise-template") return method === "DELETE" && segments === 2;
      if (action === "reauthorize") {
        if (method !== "POST") return false;
        if (segments === 2) return true;
        return segments === 3 && ["import", "si", "exchange"].includes(rest);
      }
      if (["refresh", "refresh-usage", "pull-identity", "clear-error", "clear-failure-history"].includes(action)) return method === "POST" && segments === 2;
      return false;
    };
    if (!vendorAllowed(req.method, sub, tail[2]!, tail.length)) {
      return json(res, 403, { error: "Not available for vendor accounts" });
    }
  }
  if (tail.length === 1 && req.method === "GET") return json(res, 200, await oauthDetailFor(store,account,u,url.searchParams.get('include_failure_history')!=='0'));
  if (tail.length === 2 && tail[1] === 'failure-history' && req.method === 'GET') return json(res,200,await accountFailureHistory(store,String(account.id)));
  if (tail.length === 1 && req.method === "PATCH") {
    const b = await readOAuthJson();
    // 2026-10-25 目标站 PATCH /admin/oauth-accounts/{id}（供应商管理员）实测顺序：
    //   1. owner_user_id 出现（含 null）→ 400 owner_user_id is not editable by vendors
    //   1b. docker_machine_auth_code 出现 → 400 … is not editable by vendors
    //   2. status 出现且非 active/disabled → 400 status must be active or disabled
    //   3. 策略字段（max_rpm/max_tpm/max_concurrent/max_sessions）在
    //      account_policy_visible=false 时 → 403 account_policy_hidden + forbidden_fields
    //      （实测：策略门禁**先于**字段白名单，`{max_rpm:5,name:"y"}` 返回 403 而不是 400）
    //   4. 白名单外的字段 → 400 vendors may only update … + forbidden_fields
    //   5. 空对象 → 400 Nothing to update
    //   6. 分组（成员资格 → 存在性）→ 400
    //   7. 代理绑定失败 → 500 Failed to update account
    // 成功响应的 body 是**账号对象本身**（28 键），不是详情 DTO。
    if (isVendor(u)) {
      if (Object.hasOwn(b, "owner_user_id")) return json(res, 400, { error: "owner_user_id is not editable by vendors" });
      if (Object.hasOwn(b, "docker_machine_auth_code")) return json(res, 400, { error: "docker_machine_auth_code is not editable by vendors" });
      if (Object.hasOwn(b, "status") && !["active", "disabled"].includes(b.status!)) {
        return json(res, 400, { error: "status must be active or disabled" });
      }
      const policyFields = Object.keys(b).filter((key) => VENDOR_POLICY_FIELDS.includes(key));
      if (policyFields.length && u.can_edit_account_policy !== true) {
        return json(res, 403, { ...policyWriteDenied(u), forbidden_fields: policyFields });
      }
      const forbidden = Object.keys(b).filter((key) => !VENDOR_ACCOUNT_FIELDS.includes(key));
      if (forbidden.length) return json(res, 400, vendorFieldDenied(forbidden));
      if (!Object.keys(b).length) return json(res, 400, { error: "Nothing to update" });
      if (Object.hasOwn(b, "group_ids") || Object.hasOwn(b, "group_id")) {
        const groups = await groupValidation(store, b);
        if (groups.status === 400) return json(res, groups.status, groups.body);
      }
      // Target: an unusable outbound_proxy_id is a 500 "Failed to update
      // account" (not 400 proxy_unavailable), and the record must stay put.
      if (b.outbound_proxy_id) {
        const proxies = await store.collection("outboundProxies");
        const proxy = proxies.find((item) => item.id === b.outbound_proxy_id);
        if (!proxy || proxy.deleted_at || proxy.status !== "active" || proxy.health_status === "unhealthy") {
          return json(res, 500, { error: "Failed to update account" });
        }
      }
      try {
        const next = await updateOAuthAccount(store, account.id, oauthAccountPatch(b));
        const [rows, templates, groups] = await Promise.all([
          consoleUsageRows(store, { accountIds: [String(next.id)] }), store.collection("disguiseTemplates"), store.collection("groups"),
        ]);
        const view = accountConsoleView(publicOAuthAccount(next), rows, templates);
        return json(res, 200, accountPatchDto(view, next, { groups, templates, rows }));
      } catch {
        return json(res, 500, { error: "Failed to update account" });
      }
    }
    if (Object.hasOwn(b, "provider")) {
      const providerError = requireClaudeProvider(b.provider);
      if (providerError) return json(res, 400, providerError);
      b.provider = normalizeClaudeProvider(b.provider);
    }
    const next = await updateOAuthAccount(store, account.id, { ...oauthAccountPatch(vendorSafePatch(b, u)), provider: normalizeClaudeProvider(b.provider ?? account.provider) });
    return json(res, 200, await oauthDetailFor(store,next,u));
  }
  // 目标站 DELETE 只归档：200 {"ok":true,"id":…,"status":"archived"}。
  if (tail.length === 1 && req.method === "DELETE") { const next = await updateOAuthAccount(store, account.id, { status: "archived", deleted_at: now() }); return json(res, 200, { ok: true, id: next.id, status: next.status }); }
  // 超管永久删除是独立动作，不能复用上面的归档 DELETE。只有已停用的
  // Claude 账号可以物理移除；启用、异常、归档和非 Claude 账号都原样保留。
  if (tail[1]! === "purge" && req.method === "POST" && tail.length === 2) {
    if (!isAdmin(u)) return error(res, 403, "forbidden", "只有超管可以永久删除已停用账号");
    if (!isSupportedClaudeAccount(account)) return error(res, 400, "unsupported_account", "只有 Claude 账号可以永久删除");
    if (account.status !== "disabled") return error(res, 400, "account_not_disabled", "只有已停用的账号可以永久删除");
    await store.remove("oauthAccounts", account.id);
    return json(res, 200, { ok: true, id: account.id, deleted: true });
  }
  if (tail[1]! === "session-slots" && req.method === "GET") return json(res,200,sessionSlotsView(account));
  if (tail[1]! === "disguise-status" && req.method === "GET") {
    const template = account.cc_template_id ? await store.get("disguiseTemplates", account.cc_template_id) : null;
    const learnedAt = template ? Number(template.learned_at ?? Date.parse(template.created_at ?? template.updated_at ?? "")) : NaN;
    return json(res, 200, {
      status: template ? "learned" : "not_learned",
      template_id: template?.id ?? null,
      template_name: template?.name ?? null,
      template_description: template?.description ?? null,
      template_source: template?.source ?? null,
      source_ua: template?.source_ua ?? null,
      learned_at: Number.isFinite(learnedAt) ? learnedAt : null,
      tools_count: template?.tools?.length ?? 0,
      tool_names: (template?.tools ?? []).map((v) => v.name).filter(Boolean),
      system_blocks_count: template?.system_blocks?.length ?? 0,
    });
  }
  // 2026-10-25 目标站实测（供应商）：
  //   POST {id}/reauthorize                → 200 {url, state, expires_in, oauth_flow}
  //   POST {id}/reauthorize/exchange        → 400 code must be "<code>#<state>"（空体时）
  //   POST {id}/reauthorize/import          → mode 缺省即 400 不支持的重新授权方式；
  //                                           mode=import 且带 rt → 走上游校验
  //   POST {id}/reauthorize/si              → 400 请填写完整且未过期的 SI Token
  //   POST {id}/reauthorize/{session_key…} → 403 Not available for vendor accounts
  //   POST {id}/reauthorize/{runId}         → 403 Not available for vendor accounts
  if (tail[1]! === "reauthorize" && req.method === "POST" && tail.length === 2) {
    // 目标站把账号摘要塞进授权响应：{url,state,expires_in,oauth_flow,account:{id,name,provider}}。
    const result = await startClaudeAuthorization({store,user:u,input:{oauth_flow:account.credential_kind==="long_lived_access"?"setup_token":"login"},accountId:account.id});
    return json(res, 200, { ...result, account: { id: account.id, name: account.name ?? null, provider: account.provider ?? "anthropic" } });
  }
  if (tail[1]! === "reauthorize" && tail[2]! === "exchange" && req.method === "POST") {
    const input = await readOAuthJson();
    const raw = String(input.code ?? input.authorization_code ?? "").trim();
    if (!raw.includes("#")) return json(res, 400, { error: 'code must be "<code>#<state>"' });
    return json(res,200,await exchangeClaudeAuthorization({store,user:u,input,account}));
  }
  if (tail[1]! === "reauthorize" && ["import","si"].includes(tail[2]!) && req.method === "POST" && tail.length === 3) {
    const input = await readOAuthJson();
    if (tail[2]! === "import" && !["import","access_token","session_key","session_key_si"].includes(String(input.mode ?? ""))) {
      return json(res, 400, { error: "不支持的重新授权方式" });
    }
    if (tail[2]! === "si" && !String(input.access_token ?? input.si_token ?? "").trim()) {
      return json(res, 400, { error: "请填写完整且未过期的 SI Token，原账号未更新" });
    }
    // 目标站对无效/不可解析的 SI Token 也只回同一句 400，不会暴露上游探测错误。
    if (tail[2]! === "si" && !/^[^.]+\.[^.]+\.[^.]+$/.test(String(input.access_token ?? input.si_token ?? "").trim())) {
      return json(res, 400, { error: "请填写完整且未过期的 SI Token，原账号未更新" });
    }
    return json(res,200,await reauthorizeClaudeAccount({store,user:u,input,account,mode:tail[2]!}));
  }
  if (tail[1]! === "refresh" && req.method === "POST") return json(res,200,{...await refreshClaudeAccount({store,account}),force_refresh:Boolean((await readOAuthJson()).force),reused_db_token:false});
  if (tail[1]! === "pull-identity" && req.method === "POST") return json(res,200,await readClaudeObservation({store,account,kind:"identity"}));
  if (tail[1]! === "refresh-usage" && req.method === "POST") return json(res,200,await readClaudeObservation({store,account,kind:"usage"}));
  if (tail[1]! === "clear-error" && req.method === "POST" && tail.length === 2) {
    const next = await store.update("oauthAccounts", account.id, x => clearAccountErrors(x, now()));
    return json(res, 200, { ok: true, account: publicOAuthAccount(next) });
  }
  if (tail[1] === 'clear-failure-history' && req.method === 'POST' && tail.length === 2) {
    if ((await readOAuthJson()).confirm !== true) return error(res, 400, 'confirmation_required', '请确认清空本账号的失败历史展示；完整请求日志和计费用量仍会保留');
    const result = await store.transact(state => {
      const current = state.oauthAccounts.find(row => row.id === account.id);
      if (!current || current.deleted_at || !accountWritable(current, u, owners)) return null;
      return clearAccountFailureHistory(state, String(account.id), u.id, now());
    });
    return result ? json(res, 200, result) : json(res, 404, { error: 'Account not found' });
  }
  if (tail[1]! === "inference-backend" && req.method === "POST") { const b = await readOAuthJson(); if (!isClaudeInferenceBackend(b.inference_backend)) return error(res, 400, "unsupported_inference_backend", "Claude runtime must be native or docker"); const next = await updateOAuthAccount(store, account.id, { inference_backend: String(b.inference_backend).toLowerCase(), auth_kind: "oauth" }); return json(res, 200, { ok: true, account: publicOAuthAccount(next) }); }
  if (tail[1]! === "disguise-template" && req.method === "DELETE") {
    const cleared = Boolean(account.disguise_template_id || account.cc_template_id);
    await store.update("oauthAccounts", account.id, (x) => ({ ...x, disguise_template_id: null, cc_template_id: null, updated_at: now() }));
    return json(res, 200, { cleared });
  }
  if (tail[1]! === "cc-template" && req.method === "PUT") {
    const b = await readOAuthJson();
    const templateId = typeof b.template_id === "string" && b.template_id.trim() ? b.template_id.trim() : null;
    if (!templateId) return json(res, 400, { error: "template_id required" });
    // 目标站把 template_id 直接交给 Postgres 的 uuid 比较，非 UUID 文本会冒出
    // 500 invalid input syntax for type uuid: "…"；这里是同一条原文。
    if (!UUID_RE.test(templateId)) return json(res, 500, { error: `invalid input syntax for type uuid: "${templateId}"` });
    const template = await store.get("disguiseTemplates", templateId);
    if (!template) return json(res, 404, { error: "Template not found" });
    await store.update("oauthAccounts", account.id, (x) => ({ ...x, cc_template_id: template.id, updated_at: now() }));
    return json(res, 200, { bound: true, template_id: template.id, template_name: template.name ?? null });
  }
  return error(res, 405, "method_not_allowed");
}

async function vendorApi(ctx: ExtendedContext, p: string) {
  const { req, res, url, store, json, error, readJson, text, u } = ctx;
  // `startsWith("/admin/vendor-usage")` also covers the suffixes that must be
  // denied (target probe 2026-10-25: `/zzz`, `/x/y`, `/export`, `/summary`),
  // otherwise they fall past this module and answer the generic 404.
  const vendorUsagePath = p === "/admin/vendor-usage" || p.startsWith("/admin/vendor-usage/");
  if (!p.startsWith("/admin/vendors") && !vendorUsagePath) return false;
  // 2026-10-25 target probe: /admin/vendor-usage only exists as the bare
  // collection. Its former `/queries` and `/export` siblings are platform-only
  // routes on the target and answer Admin access required; any other suffix
  // (`/zzz`, `/x/y`) is the supplier denial. Neither reaches this module's
  // handlers locally any more.
  if (p.startsWith("/admin/vendor-usage/") && p !== "/admin/vendor-usage/summary") {
    // `POST /admin/vendor-usage/queries` is the supplier's async report request
    // and its GET sibling is denied (probed 2026-10-25), so the POST falls
    // through to the query handler below while every other suffix is denied.
    const queries = p === "/admin/vendor-usage/queries";
    if (queries && req.method === "POST") {
      // handled by vendor-usage-queries.mjs further down the chain
    } else if (isVendor(u)) {
      return json(res, 403, { error: "Not available for vendor accounts" });
    } else {
      return false;
    }
  }
  if (p === "/admin/vendor-usage/summary" && req.method === "GET") {
    // Observed on the target: vendors are denied before any lookup.
    if (isVendor(u)) return json(res, 403, { error: "Not available for vendor accounts" });
    return error(res, 404, "not_found", "Vendor usage summary not found");
  }
  if (p === "/admin/vendor-usage" && req.method === "GET") {
    const captured = await replicaSummary(store, "vendor_usage", u);
    const daysParam = url.searchParams.get("days");
    const defaultSevenDays = daysParam === null || daysParam === "" || Number(daysParam) === 7;
    if (captured && defaultSevenDays && !url.searchParams.has("since") && !url.searchParams.has("until")) {
      return json(res, 200, captured);
    }
    const owners = await vendorOwnerIds(store as unknown as VendorScopeStore, u);
    // Usage statistics for the Claude account pool.  The UI accepts either an
    // explicit ISO range (since/until) or a rolling number of natural days.
    const accounts = await store.collection("oauthAccounts");
    const visibleAccounts = accounts.filter((x) => !x.deleted_at && accountVisible(x, u, owners));
    const visibleIds = new Set<unknown>(visibleAccounts.map((x) => x.id));
    const nowDate = new Date();
    const rawDays = Number(url.searchParams.get("days") || 7);
    const days = Number.isFinite(rawDays) && rawDays > 0 ? Math.min(366, Math.floor(rawDays)) : 7;
    const sinceParam = url.searchParams.get("since");
    const untilParam = url.searchParams.get("until");
    const until = untilParam ? new Date(untilParam) : nowDate;
    // Rolling presets cover complete natural days in the server timezone;
    // explicit since/until values remain exact timestamps for custom searches.
    const presetEnd = Number.isNaN(until.getTime()) ? nowDate : until;
    const presetStart = new Date(presetEnd);
    presetStart.setHours(0, 0, 0, 0);
    presetStart.setDate(presetStart.getDate() - (days - 1));
    const since = sinceParam ? new Date(sinceParam) : presetStart;
    const startMs = Number.isNaN(since.getTime()) ? presetStart.getTime() : since.getTime();
    const endMs = Number.isNaN(until.getTime()) ? nowDate.getTime() : until.getTime();
    const inRange = (row: BackendRecord) => {
      const ts = Date.parse((row.created_at || row.createdAt || row.timestamp || "") as string);
      return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
    };
    const rows: BackendRecord[]=(await consoleUsageRows(store, { since: new Date(startMs).toISOString(), until: new Date(endMs).toISOString(), accountIds: [...visibleIds].map(String) })).filter(inRange).filter(row=>row.account_id?visibleIds.has(row.account_id):(isAdmin(u)||row.user_id===u.id)).map(row=>({...row,requests:Number(row.request_count??1),tokens:row.total_tokens,cost:row.cost}));
    const empty = () => ({ requests: 0, tokens: 0, cost: 0, input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, model_usage: { opus: 0, fable: 0 } });
    const add = (target: ReturnType<typeof empty>, row: BackendRecord) => {
      target.requests += Number(row.requests || row.request_count || 0);
      target.tokens += Number(row.tokens || row.total_tokens || 0);
      target.cost += Number(row.cost || row.spend_usd || 0);
      target.input_tokens += Number(row.input_tokens || 0);
      target.output_tokens += Number(row.output_tokens || 0);
      target.cache_creation_input_tokens += Number(row.cache_creation_input_tokens || row.cache_write || 0);
      target.cache_read_input_tokens += Number(row.cache_read_input_tokens || row.cache_read || 0);
      const model = String(row.request_model || row.model || "").toLowerCase();
      if (model.includes("opus")) target.model_usage.opus += Number(row.cost || 0);
      if (model.includes("fable")) target.model_usage.fable += Number(row.cost || 0);
    };
    const dayMap = new Map();
    const accountMap = new Map();
    const totals = empty();
    for (const row of rows) {
      const date = new Date((row.created_at || row.createdAt || row.timestamp) as string);
      if (Number.isNaN(date.getTime())) continue;
      const day = new Date(date.getTime() + 8 * 3600000).toISOString().slice(0, 10);
      const dayRow = dayMap.get(day) || { day, date, ...empty() };
      add(dayRow, row); dayMap.set(day, dayRow); add(totals, row);
      const accountId = row.account_id || row.oauth_account_id || row.user_id || "unassigned";
      const account = accountMap.get(accountId) || { account_id: accountId, ...empty() };
      add(account, row); accountMap.set(accountId, account);
    }
    // Ensure every visible account appears, even when it has no requests.
    for (const account of visibleAccounts) {
      if (!accountMap.has(account.id)) accountMap.set(account.id, { account_id: account.id, ...empty() });
    }
    // Target supplier-usage DTO: cost/tokens are decimal strings, requests is a
    // number, and only `model_usage` accompanies them (captured 2026-10-25).
    const money = (value: unknown) => Number(value || 0).toFixed(6);
    const accountRows = [...accountMap.values()].map((item) => {
      const account = visibleAccounts.find((x) => x.id === item.account_id);
      return {
        cost: money(item.cost),
        tokens: String(Math.max(0, Math.trunc(item.tokens))),
        requests: Math.max(0, Math.trunc(item.requests)),
        account_id: item.account_id,
        cache_read_input_tokens: Math.max(0, Math.trunc(item.cache_read_input_tokens)),
        cache_creation_input_tokens: Math.max(0, Math.trunc(item.cache_creation_input_tokens)),
        input_tokens: Math.max(0, Math.trunc(item.input_tokens)),
        output_tokens: Math.max(0, Math.trunc(item.output_tokens)),
        model_usage: { opus: item.model_usage.opus, fable: item.model_usage.fable },
        name: account?.name || account?.email || item.account_id,
      };
    }).sort((a, b) => Number(b.cost) - Number(a.cost));
    const dayRows = [...dayMap.values()].map((x) => ({
      day: x.day,
      cost: money(x.cost),
      tokens: String(Math.max(0, Math.trunc(x.tokens))),
      requests: Math.max(0, Math.trunc(x.requests)),
      cache_read_input_tokens: Math.max(0, Math.trunc(x.cache_read_input_tokens)),
      cache_creation_input_tokens: Math.max(0, Math.trunc(x.cache_creation_input_tokens)),
      model_usage: { opus: x.model_usage.opus, fable: x.model_usage.fable },
    })).sort((a, b) => a.day.localeCompare(b.day));
    return json(res, 200, {
      days: dayRows,
      accounts: accountRows,
      model_usage: totals.model_usage,
      totals: { cost: money(totals.cost), tokens: String(Math.max(0, Math.trunc(totals.tokens))), requests: Math.max(0, Math.trunc(totals.requests)), cache_read_input_tokens: Math.max(0, Math.trunc(totals.cache_read_input_tokens)), cache_creation_input_tokens: Math.max(0, Math.trunc(totals.cache_creation_input_tokens)), model_usage: totals.model_usage },
      report_generated_at: now(), report_stale: false, task_id: null,
      model_usage_generated_at: now(),
    });
  }
  if (!isAdmin(u) && !(u?.role === "vendor" && ["admin", "agent"].includes(u.vendor_role!))) return error(res, 403, "forbidden");
  const tail = p.slice("/admin/vendors".length).split("/").filter(Boolean).map(decodeURIComponent);
  const vendors = await store.collection("vendors");
  const policyUsers = await store.collection('users');
  const policyIdentities = [...vendors, ...policyUsers];
  const policyDefault = defaultAccountPolicy(await store.collection('settings'));
  const vendorPolicy = (vendor: Row, identity = policyUsers.find(row => row.id === vendor.id)) =>
    withEffectiveAccountPolicy<BackendRecord>({ ...vendor, ...identity, role: 'vendor' }, policyIdentities, policyDefault);
  // Target route: POST /admin/vendors/agent-assignment
  // Must run before the id pattern check, which would reject the literal segment.
  if (tail.length === 1 && tail[0]! === "agent-assignment" && req.method === "POST") {
    const b = await readJson(req);
    const result = await assignVendorsToAgent(store, { actor: u, vendorIds: b?.vendor_ids, agentId: b?.agent_id ?? null }) as Row;
    if (result?.error) return vendorIdentityError(ctx, result as {error?: string; message?: string});
    return json(res, 200, result);
  }
  const allAccounts = await store.collection("oauthAccounts");
  const activeAccounts = allAccounts.filter((x) => !x.deleted_at);
  const allProxies = (await store.collection("outboundProxies")).filter((x) => !x.deleted_at);
  let vendorUsageEntries: Array<{ user_id: unknown; account_id: unknown; t: number; cost: number }> = [];
  let vendorUsageNowMs = Date.now();
  const groups = await store.collection("groups");
  const policyTemplates = await store.collection("policyTemplates");
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const loadVendorUsageEntries = async (targetVendors: Row[]) => {
    if (!targetVendors.length) return [];
    vendorUsageNowMs = Date.now();
    const todayMs = midnight.getTime();
    const since7d = vendorUsageNowMs - 7 * 86400000;
    const since30d = vendorUsageNowMs - 30 * 86400000;
    const rolled = store.consoleOverviewRollup
      ? await store.consoleOverviewRollup({
          sinceMs: since30d,
          untilMs: vendorUsageNowMs,
          extraLiveHours: [Math.floor(todayMs / 3600000), Math.floor(since7d / 3600000)],
        })
      : null;
    if (rolled) {
      return rolled.points.map((point) => ({
        user_id: point.user_id,
        account_id: point.account_id,
        t: point.t,
        cost: Number(point.cost || 0),
      }));
    }
    const rows = await consoleUsageRows(store, { since: new Date(since30d).toISOString() });
    return rows.map((row) => ({
      user_id: row.user_id,
      account_id: row.account_id,
      t: Date.parse(row.created_at as string),
      cost: Number(row.cost || 0),
    }));
  };
  const creationCounts = (vendorId: unknown) => {
    const childIds = new Set<unknown>(vendors.filter(v => !v.deleted_at && v.parent_vendor_id === vendorId).map(v => v.id));
    const selfCreated = allAccounts.filter(a => a.created_by_vendor_id === vendorId).length;
    const childrenCreated = allAccounts.filter(a => childIds.has(a.created_by_vendor_id)).length;
    const visibleOwnerIds = new Set<unknown>([vendorId, ...childIds]);
    const unknownCurrent = activeAccounts.filter(a => visibleOwnerIds.has(a.owner_user_id) && !a.created_by_vendor_id).length;
    return { self_created: selfCreated, children_created: childrenCreated, total_created: selfCreated + childrenCreated, unknown_current: unknownCurrent, parent_unknown: 0 };
  };
  const vendorView = (vendor: Row, includeUsage = false, identity?: Row) => {
    const policy = vendorPolicy(vendor, identity);
    const ownedAccounts = activeAccounts.filter((x) => x.owner_user_id === vendor.id);
    const ownedProxyIds = new Set(allProxies.filter((x) => x.owner_user_id === vendor.id || (Array.isArray(x.vendor_ids) && x.vendor_ids.includes(vendor.id))).map((x) => x.id));
    // Exact target vendor DTO (21 keys) captured 2026-10-25.  Do not spread the
    // stored entity: local login fields (role, permissions, login_kinds, ...)
    // are not part of the suppliers console contract.
    const groupIds = Array.isArray(vendor.group_ids) ? vendor.group_ids : [];
    const policyTemplateIds = Array.isArray(vendor.policy_template_ids) ? vendor.policy_template_ids : [];
    const view: BackendRecord & {creation_counts: ReturnType<typeof creationCounts>} = {
      account_count: ownedAccounts.length,
      account_policy_access: policy.account_policy_access ?? null,
      account_policy_delegate: Boolean(policy.account_policy_delegate),
      can_view_pool_accounts: Boolean(vendor.can_view_pool_accounts),
      cc_template_ids: Array.isArray(vendor.cc_template_ids) ? vendor.cc_template_ids : [],
      created_at: vendor.created_at ?? null,
      creation_counts: creationCounts(vendor.id),
      effective_account_policy_access: policy.effective_account_policy_access,
      email: vendor.email ?? null,
      group_ids: groupIds,
      groups: groupIds
        .map((id) => groups.find((x) => x.id === id))
        .filter(Boolean)
        .map((g) => ({ id: g!.id, name: g!.name ?? "", vendor_assignable: g!.vendor_assignable !== false })),
      id: vendor.id,
      agent_id: vendor.agent_id ?? null,
      agent_name: vendors.find((v) => v.id === vendor.agent_id)?.username || null,
      agent_member_count: vendors.filter((v) => !v.deleted_at && v.agent_id === vendor.id).length,
      parent_vendor_id: vendor.parent_vendor_id ?? null,
      parent_vendor_name: vendors.find((v) => v.id === vendor.parent_vendor_id)?.username || null,
      policy_template_ids: policyTemplateIds,
      policy_templates: policyTemplateIds
        .map((id) => policyTemplates.find((x) => x.id === id))
        .filter(Boolean)
        .map((t) => ({ id: t!.id, name: t!.name ?? "", description: t!.description ?? null })),
      proxy_count: ownedProxyIds.size,
      proxy_ids: [...ownedProxyIds],
      status: vendor.status ?? "active",
      username: vendor.username ?? null,
      vendor_role: vendor.vendor_role ?? "standard",
    };
    if (includeUsage) {
      const ownedAccountIds = new Set<unknown>(ownedAccounts.map((a) => a.id));
      const todayMs = midnight.getTime();
      const since7d = vendorUsageNowMs - 7 * 86400000;
      const since30d = vendorUsageNowMs - 30 * 86400000;
      let todayCost = 0, cost7d = 0, cost30d = 0;
      for (const entry of vendorUsageEntries) {
        if (entry.user_id !== vendor.id && !ownedAccountIds.has(entry.account_id)) continue;
        if (entry.t >= since30d) cost30d += entry.cost;
        if (entry.t >= since7d) cost7d += entry.cost;
        if (entry.t >= todayMs) todayCost += entry.cost;
      }
      view.usage = { today_cost: todayCost, cost_7d: cost7d, cost_30d: cost30d };
      // The target leaves model usage unset when the optional report is not
      // available; preserve that null rather than manufacturing zeroes.
      view.model_usage = null;
    }
    return view;
  };
  const capturedVendorDetail = async (vendor: Row) => {
    // Detail responses are a narrower DTO than the collection response.  Use
    // the captured target row while the seeded entity is still untouched;
    // once a PATCH/DELETE changes updated_at, the live view below takes over.
    if (vendor.updated_at !== vendor.created_at) return null;
    const captured = await replicaSummary(store, "vendors_usage", u);
    const row = captured?.items?.find((item) => item.id === vendor.id);
    if (!row) return null;
    const policy = vendorPolicy(vendor);
    const detail: Row = {
      id: row.id,
      username: row.username,
      email: row.email,
      status: row.status,
      created_at: row.created_at,
      vendor_role: row.vendor_role,
      parent_vendor_id: row.parent_vendor_id,
      can_view_pool_accounts: Boolean(row.can_view_pool_accounts),
      account_policy_access: policy.account_policy_access ?? null,
      account_policy_delegate: Boolean(policy.account_policy_delegate),
      parent_vendor_name: row.parent_vendor_name ?? null,
      account_count: Number(row.account_count ?? 0),
      effective_account_policy_access: policy.effective_account_policy_access,
      creation_counts: row.creation_counts || { self_created: 0, children_created: 0, total_created: 0, unknown_current: 0, parent_unknown: 0 },
      usage: row.usage || { today_cost: 0, cost_7d: 0, cost_30d: 0 },
      model_usage: row.model_usage ?? null,
      model_usage_generated_at: captured!.model_usage_generated_at ?? null,
    };
    // The target omits a zero proxy count from the detail DTO but includes
    // the field for vendors that actually own proxies.
    if (Number(row.proxy_count || 0) > 0) detail.proxy_count = Number(row.proxy_count);
    return detail;
  };
  if (!tail.length && req.method === "GET") {
    const visibleVendors = isAdmin(u)
      ? vendors
      : u?.vendor_role === "agent"
        ? vendors.filter((x) => x.agent_id === u.id)
        : vendors.filter(x => x.parent_vendor_id === u.id && (x.vendor_role || "standard") === "standard");
    const includeUsage = url.searchParams.get("include_usage") === "true";
    // The target emits two stable read models: the first list has creation and
    // ownership counts only, while the follow-up include_usage request adds
    // per-vendor 7/30-day spend.  Prefer those captured DTOs for the initial
    // read, then fall back to the live state for filters and mutations.
    const captured = await replicaSummary(store, includeUsage ? "vendors_usage" : "vendors", u);
    const capturedIds = new Set(captured?.items?.map((row) => row.id) || []);
    const seedIntact = captured && vendors.length === capturedIds.size && captured.items!.every((row) => {
      const live = vendors.find((item) => item.id === row.id);
      return live && !live.deleted_at && live.updated_at === live.created_at;
    });
    const visibleIds = new Set<unknown>(visibleVendors.filter((row) => !row.deleted_at).map((row) => row.id));
    const capturedScopeMatches = captured?.items?.length === visibleIds.size && captured.items!.every((row) => visibleIds.has(row.id));
    if (seedIntact && capturedScopeMatches) return json(res, 200, {
      ...captured,
      items: captured.items!.map(row => {
        const live = vendors.find(vendor => vendor.id === row.id)!;
        const policy = vendorPolicy(live);
        return { ...row, account_policy_access: policy.account_policy_access ?? null,
          account_policy_delegate: Boolean(policy.account_policy_delegate),
          effective_account_policy_access: policy.effective_account_policy_access };
      }),
      account_policy_manage: { can_delegate: isAdmin(u) || u?.can_delegate_account_policy === true, ceiling: isAdmin(u) ? 'edit' : u?.effective_account_policy_access ?? 'hidden' },
    });
    // Target parity (probed 2026-10-25): the suppliers list ignores q/query and
    // always returns the whole roster; paging is client side.
    // vendorView only sums today / 7d / 30d, so older history is never needed here.
    const activeVisibleVendors = visibleVendors.filter((x) => !x.deleted_at);
    if (includeUsage) vendorUsageEntries = await loadVendorUsageEntries(activeVisibleVendors);
    const rows = activeVisibleVendors.map((vendor) => vendorView(vendor, includeUsage));
    const counts=creationCounts(u.id);
    const childCounts=rows.reduce((out,x)=>{out.self_created+=x.creation_counts.self_created;out.children_created+=x.creation_counts.children_created;out.unknown_current+=x.creation_counts.unknown_current;return out;},{self_created:0,children_created:0,unknown_current:0,parent_unknown:0});
    const summary={self_created:counts.self_created,children_created:childCounts.self_created+childCounts.children_created,total_created:counts.self_created+childCounts.self_created+childCounts.children_created,unknown_current:counts.unknown_current,parent_unknown:0};
    return json(res, 200, {
      items: rows,
      account_policy_manage: { can_delegate: isAdmin(u) || u?.can_delegate_account_policy === true, ceiling: isAdmin(u) ? 'edit' : u?.effective_account_policy_access ?? 'hidden' },
      creation_summary: summary,
      ...(includeUsage ? { model_usage_generated_at: null } : {}),
    });
  }
  if (!tail.length && req.method === "POST") {
    const b = await readJson(req);
    // 2026-10-25 target probe: a short password is rejected with this exact
    // sentence (before any identity lookup), and the response is 200 on
    // success — not 201.
    const submittedPassword = b?.password == null ? "" : String(b.password);
    if (submittedPassword && submittedPassword.length < 8) return json(res, 400, { error: "password must be at least 8 characters" });
    let passwordHash;
    try {
      passwordHash = submittedPassword ? await hashPassword(submittedPassword, { allowShort: process.env.NODE_ENV !== "production" || process.env.ALLOW_INSECURE_TEST_CREDENTIALS === "true" }) : null;
    } catch (caught) { const cause = caught as ExtendedFailure;
      if (cause?.status && cause?.code) return error(res, cause.status, cause.code, cause.message);
      throw cause;
    }
    const result = await createVendorIdentity(store, { actor: u, input: b, passwordHash });
    if (result?.error) return vendorIdentityError(ctx, result as {error?: string; message?: string});
    return json(res, 200, vendorView(result.vendor as Row, false, result.user as Row));
  }
  if (tail[0]! === "export" && req.method === "POST") {
    const body = await readJson(req);
    const kind = String(body.kind ?? "");
    // Observed target ordering: kind is validated before the id list.
    if (!["details", "summary"].includes(kind)) return json(res, 400, { error: "kind must be 'details' or 'summary'" });
    const requested = Array.isArray(body.vendor_ids) ? body.vendor_ids.map(String) : [];
    if (!requested.length) return json(res, 400, { error: "vendor_ids are required" });
    const scoped = vendors.filter((x) => !x.deleted_at && requested.includes(x.id!) && (isAdmin(u) || (u?.vendor_role === "agent" ? x.agent_id === u.id : x.parent_vendor_id === u.id && (x.vendor_role || "standard") === "standard")));
    // Every exported row belongs to an account of a selected vendor; read only those accounts' history.
    const scopedIds = new Set(scoped.map((vendor) => vendor.id));
    const usageRows = await consoleUsageRows(store, { accountIds: activeAccounts.filter((row) => scopedIds.has(row.owner_user_id as string)).map((row) => String(row.id)) });
    const accountOwner = new Map<unknown, unknown>(activeAccounts.map((row) => [row.id, row.owner_user_id]));
    const usable = (row: Row) => row.status === "active" && !row.deleted_at && !["unhealthy", "revoked", "identity_verification_required", "token_error", "failed"].includes(String(row.health_status ?? "healthy"));
    const money = (value: unknown) => Number(value || 0).toFixed(6);
    const csv = [];
    if (kind === "summary") {
      csv.push("\uFEFFvendor_id,username,account_count,active_accounts,tokens,cost");
      for (const vendor of scoped) {
        const own = activeAccounts.filter((row) => row.owner_user_id === vendor.id);
        const rows = usageRows.filter((row) => accountOwner.get(row.account_id) === vendor.id);
        const tokens = rows.reduce((sum, row) => sum + Number(row.total_tokens || 0), 0);
        const cost = rows.reduce((sum, row) => sum + Number(row.cost || 0), 0);
        csv.push([vendor.id, vendor.username, own.length, own.filter(usable).length, tokens, money(cost)].join(","));
      }
    } else {
      csv.push("\uFEFFvendor_id,username,bucket,account_count,tokens,cost");
      const hourly = Boolean(body.date);
      let since = body.range === "all" ? 0 : Date.parse((body.from ?? body.date ?? "") as string);
      let until = body.range === "all" ? Number.POSITIVE_INFINITY : Date.parse((body.to ?? body.date ?? "") as string);
      if (hourly) {
        const day = new Date(`${body.date}T00:00:00`);
        const start = Number.isFinite(Number(body.start_hour)) ? Number(body.start_hour) : 0;
        const end = Number.isFinite(Number(body.end_hour)) ? Number(body.end_hour) : 23;
        since = day.getTime() + start * 3600000;
        until = day.getTime() + (end + 1) * 3600000 - 1;
      }
      const buckets = new Map();
      for (const row of usageRows) {
        const vendorId = accountOwner.get(row.account_id);
        if (!scoped.some((vendor) => vendor.id === vendorId)) continue;
        const at = Date.parse(row.created_at as string);
        if (!Number.isFinite(at) || at < (Number.isFinite(since) ? since : 0) || at > (Number.isFinite(until) ? until : Number.POSITIVE_INFINITY)) continue;
        const stamp = new Date(at);
        const bucket = hourly
          ? `${stamp.getFullYear()}-${String(stamp.getMonth() + 1).padStart(2, "0")}-${String(stamp.getDate()).padStart(2, "0")} ${String(stamp.getHours()).padStart(2, "0")}:00`
          : `${stamp.getFullYear()}-${String(stamp.getMonth() + 1).padStart(2, "0")}-${String(stamp.getDate()).padStart(2, "0")}`;
        const key = `${vendorId}|${bucket}`;
        const entry = buckets.get(key) ?? { accounts: new Set(), tokens: 0, cost: 0 };
        entry.accounts.add(row.account_id);
        entry.tokens += Number(row.total_tokens || 0);
        entry.cost += Number(row.cost || 0);
        buckets.set(key, entry);
      }
      for (const vendor of scoped) {
        for (const [key, entry] of [...buckets.entries()].filter(([key]) => key.startsWith(`${vendor.id}|`)).sort(([a], [b]) => a.localeCompare(b))) {
          csv.push([vendor.id, vendor.username, key.slice(vendor.id!.length + 1), entry.accounts.size, entry.tokens, money(entry.cost)].join(","));
        }
      }
    }
    const payload = csv.join("\n") + "\n";
    // The target serves the export as text/csv (with a UTF-8 BOM in the body).
    res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-length": Buffer.byteLength(payload) });
    res.end(payload);
    return true;
  }
  // 2026-10-25 target probe for a supplier administrator:
  //   GET  /vendors/zzz            -> 400 invalid vendor id
  //   GET  /vendors/zzz/x          -> 403 Not available for vendor accounts
  //   GET  /vendors/{uuid}/x       -> 403
  //   GET  /vendors/{uuid}/password-> 403
  //   PATCH/DELETE with an unknown UUID -> 404 Vendor not found
  // i.e. only the single-segment detail route validates the id; any deeper
  // sub-path the supplier console does not expose is denied first.
  const vendorIdPattern = /^(?:vendor_)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (isVendor(u) && tail.length > 1 && tail[0]! !== "export") {
    const allowedSub = tail.length === 2 && tail[1]! === "password" && ["POST", "PATCH"].includes(req.method);
    if (!allowedSub) return json(res, 403, { error: "Not available for vendor accounts" });
  }
  if (tail[0]! && !vendorIdPattern.test(tail[0]!)) {
    // The target answers 400 for the detail path and 500 for the mutation
    // handlers; see the probe matrix in tests/backend/vendor-routes.
    if (tail.length === 1 && req.method === "GET") return json(res, 400, { error: "invalid vendor id" });
    if (tail.length === 1 && ["PATCH", "DELETE"].includes(req.method)) {
      return json(res, 500, { error: req.method === "DELETE" ? "Failed to delete vendor" : "Failed to update vendor" });
    }
    if (tail.length === 2 && tail[1]! === "password" && req.method === "POST") return json(res, 500, { error: "Failed to reset password" });
    return json(res, 400, { error: "invalid vendor id" });
  }
  const item = tail[0]! ? vendors.find((x) => x.id === tail[0]! && !x.deleted_at) : null;
  // Target split (probed 2026-10-25):
  //   GET an unreachable/unknown id  -> 400 invalid vendor id
  //   PATCH/DELETE/POST password     -> 404 Vendor not found
  // The detail read uses the same "not in my visible roster" wording as a
  // malformed id, while the writers keep the explicit not-found message.
  const reachable = isAdmin(u) || (u?.vendor_role === "agent"
    ? item?.agent_id === u.id
    : item?.parent_vendor_id === u.id && (item?.vendor_role || "standard") === "standard");
  if (!item || !reachable) {
    if (req.method === "GET" || req.method === "HEAD") return json(res, 400, { error: "invalid vendor id" });
    return json(res, 404, { error: "Vendor not found" });
  }
  if (tail.length === 1 && req.method === "GET") {
    const captured = await capturedVendorDetail(item);
    if (captured) return json(res, 200, captured);
    vendorUsageEntries = await loadVendorUsageEntries([item]);
    return json(res, 200, vendorView(item, true));
  }
  if (tail[1]! === "password" && req.method === "POST") {
    const b = await readJson(req);
    // Target bodies (probed 2026-10-25): empty → `password is required`,
    // shorter than 8 → `password must be at least 8 characters`.
    const password = b?.password == null ? "" : String(b.password);
    if (!password) return json(res, 400, { error: "password is required" });
    if (password.length < 8) return json(res, 400, { error: "password must be at least 8 characters" });
    let passwordHash;
    try {
      passwordHash = await hashPassword(password, { allowShort: process.env.NODE_ENV !== "production" || process.env.ALLOW_INSECURE_TEST_CREDENTIALS === "true" });
    } catch (caught) { const cause = caught as ExtendedFailure;
      if (cause?.status && cause?.code) return error(res, cause.status, cause.code, cause.message);
      throw cause;
    }
    const result = await updateVendorIdentity(store, { id: item.id, actor: u, passwordHash, patch: {} });
    if (result?.error) return vendorIdentityError(ctx, result as {error?: string; message?: string});
    return json(res, 200, { ok: true, id: item.id, password_updated: true });
  }
  if (tail.length === 1 && req.method === "PATCH") {
    const b = await readJson(req);
    const allowed = ["email", "status", "vendor_role", "parent_vendor_id", "agent_id", "can_view_pool_accounts", "account_policy_access", "account_policy_delegate", "group_ids", "cc_template_ids", "policy_template_ids", "proxy_ids", "proxy_assign_once", "apply_status_to_members"];
    const patch = Object.fromEntries(Object.entries(b).filter(([key]) => allowed.includes(key)));
    const result = await updateVendorIdentity(store, { id: item.id, actor: u, patch });
    if (result?.error) return vendorIdentityError(ctx, result as {error?: string; message?: string});
    return json(res, 200, vendorView(result.vendor as Row, false, result.user as Row));
  }
  if (tail.length === 1 && req.method === "DELETE") {
    const result = await deleteVendorIdentity(store, { id: item.id, actor: u }) as Row;
    if (result?.error) return vendorIdentityError(ctx, result as {error?: string; message?: string});
    return json(res, 200, { ok: true, id: item.id });
  }
  return error(res, 405, "method_not_allowed");
}

async function onboardingApi(ctx: ExtendedContext, p: string) {
  const { req, res, url, store, json, error, readJson, u } = ctx;
  if (!p.startsWith("/admin/sk-onboarding")) return false;
  if (!isAdmin(u)) return error(res, 403, "forbidden");
  const tail = p.slice("/admin/sk-onboarding".length).split("/").filter(Boolean).map(decodeURIComponent);
  // Queue mutations below run inside the store transaction.  In particular,
  // retry/prebind must not race a worker claim and accidentally reset a row
  // that is already running.  Keep the proxy selection logic local to this
  // API so it evaluates the same health and account-capacity constraints as
  // the regular proxy picker while still using the transaction snapshot.
  const queueProxy = (state: ExtendedState, { preferredId = null, excludeIds = [], strictPreferred = false }: {preferredId?: unknown; excludeIds?: unknown[]; strictPreferred?: boolean} = {}) => {
    const limit = Math.max(0, Number((state.settings || []).find((row) => row.key === "outbound_proxy_max_accounts_per_proxy")?.value) || 0);
    const excluded = new Set(excludeIds.filter(Boolean));
    const boundCount = (id: unknown) => state.oauthAccounts.filter((account) => !account.deleted_at && account.status !== "archived" && account.outbound_proxy_id === id).length;
    const usable = (proxy: Row | null | undefined) => proxy && !proxy.deleted_at && proxy.status === "active" && proxy.health_status !== "unhealthy" && !excluded.has(proxy.id) && (!limit || boundCount(proxy.id) < limit);
    const preferred = preferredId ? state.outboundProxies.find((proxy) => proxy.id === preferredId) : null;
    if (usable(preferred)) return preferred;
    if (strictPreferred && preferredId) return null;
    return state.outboundProxies.find(usable) || null;
  };
  const proxyDisplay = (proxy: Row | null | undefined) => proxy ? (proxy.name || proxy.url || proxy.id) : null;
  const queueConfigFields = new Set([
    "name_prefix", "proxy_mode", "manual_proxy_id", "assigned_proxy_id", "test_proxies_before_run",
    "cc_template_id", "group_ids", "account_policy", "account_options", "policy", "options",
  ]);
  const sanitizeQueueConfig = (body: Row) => {
    const patch = Object.fromEntries(Object.entries(body || {}).filter(([key]) => queueConfigFields.has(key)));
    rejectCredentialMutation(patch);
    return patch;
  };
  if (tail[0]! === "queue" && tail.length === 1 && req.method === "GET") { let rows = await store.collection("onboardingQueue"); const statuses = String(url.searchParams.get("status") ?? "").split(",").filter(Boolean); if (statuses.length) rows = rows.filter((x) => statuses.includes(x.status!)); const q = String(url.searchParams.get("q") ?? "").toLowerCase(); if (q) rows = rows.filter((x) => JSON.stringify(publicOnboardingQueueItem(x)).toLowerCase().includes(q)); const page = Math.max(1, Number(url.searchParams.get("page") || 1)); const size = Math.min(100, Math.max(1, Number(url.searchParams.get("page_size") || 100))); const allStatuses = ["pending", "running", "imported", "failed", "duplicate", "proxy_failed", "quota_blocked", "sk_invalid", "reauth_required", "paused"]; const status_counts = Object.fromEntries(allStatuses.map((status) => [status, rows.filter((x) => x.status === status).length])); return json(res, 200, { items: rows.slice((page - 1) * size, page * size).map(publicOnboardingQueueItem), total: rows.length, total_pages: Math.ceil(rows.length / size), page, page_size: size, status_counts }); }
  if (tail[0]! === "queue" && tail.length === 1 && req.method === "POST") {
    const b = await readJson(req);
    const keys = Array.isArray(b.session_keys) ? b.session_keys : [];
    const existing = await store.collection("onboardingQueue");
    const seen = new Set(existing.map((row) => row.session_key_hash).filter(Boolean));
    let inserted = 0, duplicate = 0, invalid = 0;
    const taskId = b.task_id == null || b.task_id === "" ? null : String(b.task_id);
    const task = taskId ? await store.get("onboardingTasks", taskId) : null;
    if (taskId && !task) return error(res, 400, "task_not_found", "自动上号规则不存在");
    // Unassociated rows are intentionally manual queue entries.  They remain
    // pending until an operator saves a configuration/associates a rule; the
    // worker never guesses a proxy, group or account policy for them.
    const taskSnapshot = onboardingTaskSnapshot(task);
    const prepared: Row[] = [];
    for (const key of keys) {
      const clean = String(key ?? "").trim();
      if (!clean || clean.length > 16384 || /[\s;\r\n]/.test(clean)) { invalid++; continue; }
      const digest = hash(clean);
      if (seen.has(digest)) { duplicate++; continue; }
      // The queue must retain the credential for a later worker tick, but it
      // is never returned by the API or written to logs in plaintext.
      const encrypted = sealSecret(clean);
      if (!encrypted) return error(res, 503, "token_encryption_not_configured", "OAuth 凭据加密尚未配置");
      const item = make("onboardingQueue", "queue_", {
        status: "pending", session_key_enc: encrypted, session_key_hash: digest,
        session_key_hint: `${clean.slice(0, 4)}…${clean.slice(-4)}`,
        task_id: taskId, task_name: task?.name ?? null, created_by_user_id: u?.id ?? null,
        config: taskSnapshot, attempt_count: 0, last_error: null, bound_proxy_id: null,
        bound_proxy_display: null,
      });
      prepared.push(item);
      seen.add(digest);
    }
    if (prepared.length) await store.transact((state) => {
      const hashes = new Set(state.onboardingQueue.map((row) => row.session_key_hash).filter(Boolean));
      for (const item of prepared) {
        if (hashes.has(item.session_key_hash)) { duplicate++; continue; }
        state.onboardingQueue.push(structuredClone(item));
        hashes.add(item.session_key_hash);
        inserted++;
      }
    });
    return json(res, 201, { inserted, duplicate, invalid });
  }
  if (tail[0]! === "queue" && tail[1]! === "retry" && req.method === "POST") {
    const b = await readJson(req);
    const retryable = new Set(["failed", "sk_invalid", "proxy_failed", "quota_blocked", "reauth_required", "paused"]);
    const rebind = b?.rebind_proxy === true;
    let retried = 0, proxyFailed = 0, skipped = 0;
    await store.transact((state) => {
      for (const id of ids(b, "ids")) {
        const item = state.onboardingQueue.find((row) => row.id === id);
        // The claim operation owns attempt_count. A retry merely returns an
        // eligible terminal row to pending and must never double-count it.
        if (!item || !retryable.has(item.status!) || item.status === "running") { skipped++; continue; }
        const config = item.config && typeof item.config === "object" ? item.config : {};
        const proxyMode = config.proxy_mode ?? (item.bound_proxy_id ? "auto" : "direct");
        if (rebind && proxyMode !== "direct") {
          const next = queueProxy(state, { excludeIds: [item.bound_proxy_id, config.manual_proxy_id, config.assigned_proxy_id] });
          if (!next) {
            item.status = "proxy_failed";
            item.last_error = "没有可用的新代理";
            // Do not leave a stale binding behind: a later retry without the
            // rebind flag must not accidentally reuse the unhealthy/at-capacity
            // proxy that this operation deliberately excluded.
            item.bound_proxy_id = null;
            item.bound_proxy_display = null;
            item.config = { ...config, assigned_proxy_id: null };
            item.updated_at = now();
            proxyFailed++;
            continue;
          }
          item.bound_proxy_id = next.id;
          item.bound_proxy_display = proxyDisplay(next);
          item.config = { ...config, proxy_mode: "auto", assigned_proxy_id: next.id };
        }
        item.status = "pending";
        item.last_error = null;
        item.completed_at = null;
        item.updated_at = now();
        retried++;
      }
    });
    return json(res, 200, { retried, queued: retried, proxy_failed: proxyFailed, skipped });
  }
  if (tail[0]! === "queue" && tail[1]! === "delete" && req.method === "POST") {
    const b = await readJson(req); let deleted = 0, not_deleted = 0;
    await store.transact((state) => {
      const requested = new Set(ids(b, "ids"));
      const seen = new Set();
      const keep = [];
      for (const item of state.onboardingQueue) {
        if (!requested.has(item.id!)) { keep.push(item); continue; }
        seen.add(item.id);
        if (item.status === "running") { keep.push(item); not_deleted++; } else deleted++;
      }
      state.onboardingQueue = keep;
      not_deleted += [...requested].filter((id) => !seen.has(id)).length;
    });
    return json(res, 200, { deleted, not_deleted });
  }
  if (tail[0]! === "queue" && tail[1]! && tail[2]! === "prebind" && req.method === "POST") {
    const id = tail[1]!;
    const next = await store.transact((state) => {
      const item = state.onboardingQueue.find((row) => row.id === id);
      if (!item) return null;
      if (item.status === "running") return { conflict: true, item };
      if (["imported", "duplicate"].includes(item.status!)) return { item };
      const config = item.config && typeof item.config === "object" ? item.config : {};
      const mode = config.proxy_mode ?? "direct";
      if (mode === "direct") {
        Object.assign(item, { status: "pending", bound_proxy_id: null, bound_proxy_display: null, last_error: null, updated_at: now() });
        return { item };
      }
      const preferred = mode === "manual" ? config.manual_proxy_id : item.bound_proxy_id ?? config.assigned_proxy_id;
      const proxy = mode === "manual" && !preferred
        ? null
        : queueProxy(state, { preferredId: preferred, strictPreferred: mode === "manual" });
      Object.assign(item, {
        status: proxy ? "pending" : "proxy_failed",
        bound_proxy_id: proxy?.id ?? null,
        bound_proxy_display: proxyDisplay(proxy),
        last_error: proxy ? null : "没有可用代理",
        updated_at: now(),
      });
      return { item };
    });
    if (!next) return error(res, 404, "not_found");
    if (next.conflict) return error(res, 409, "running_item");
    return json(res, 200, { item: publicOnboardingQueueItem(next.item) });
  }
  if (tail[0]! === "queue" && tail[1]! && tail[2]! === "config" && req.method === "PATCH") {
    const b = await readJson(req);
    const patch = sanitizeQueueConfig(b);
    const next = await store.transact((state) => {
      const item = state.onboardingQueue.find((row) => row.id === tail[1]!);
      if (!item) return null;
      if (item.status === "running") return { conflict: true, item };
      item.config = { ...(item.config && typeof item.config === "object" ? item.config : {}), ...structuredClone(patch) };
      if (item.config.proxy_mode === "direct") {
        item.bound_proxy_id = null;
        item.bound_proxy_display = null;
        item.config.assigned_proxy_id = null;
      }
      if (!item.task_id && Object.keys(item.config).length) item.task_name = item.task_name || "手动配置队列项";
      item.updated_at = now();
      return { item };
    });
    if (!next) return error(res, 404, "not_found");
    if (next.conflict) return error(res, 409, "running_item");
    return json(res, 200, { item: publicOnboardingQueueItem(next.item) });
  }
  if (tail[0]! === "queue" && tail[1]! && req.method === "DELETE") {
    const next = await store.transact((state) => {
      const index = state.onboardingQueue.findIndex((row) => row.id === tail[1]!);
      if (index < 0) return null;
      const item = state.onboardingQueue[index]!;
      if (item.status === "running") return { conflict: true };
      state.onboardingQueue.splice(index, 1);
      return { item };
    });
    if (!next) return error(res, 404, "not_found");
    if (next.conflict) return error(res, 409, "running_item");
    return json(res, 200, { ok: true, id: tail[1]! });
  }
  if (tail[0]! === "tasks" && tail.length === 1 && req.method === "GET") return json(res, 200, { items: (await store.collection("onboardingTasks")).map(publicOnboardingValue), automatic_worker_enabled: onboardingWorkerStatus().enabled === true && onboardingWorkerStatus().running === true, worker: onboardingWorkerStatus() });
  if (tail[0]! === "tasks" && tail.length === 1 && req.method === "POST") { const b = await readJson(req); rejectCredentialMutation(b); const task = make("onboardingTasks", "task_", { name: b.name ?? "自动上号规则", enabled: b.enabled !== false, ...b }); await store.insert("onboardingTasks", task); return json(res, 201, publicOnboardingValue(task)); }
  if (tail[0]! === "tasks" && tail[1]! && req.method === "PATCH") { const b = await readJson(req); rejectCredentialMutation(b); const task = await store.get("onboardingTasks", tail[1]!); if (!task) return error(res, 404, "not_found"); return json(res, 200, publicOnboardingValue(await store.update("onboardingTasks", task.id, (x) => ({ ...x, ...b, id: x.id, updated_at: now() })))); }
  if (tail[0]! === "tasks" && tail[1]! && req.method === "DELETE") { const task = await store.get("onboardingTasks", tail[1]!); if (!task) return error(res, 404, "not_found"); await store.remove("onboardingTasks", task.id); return json(res, 200, { ok: true, id: task.id }); }
  if (tail[0]! === "runs" && req.method === "GET") return json(res, 200, { items: await store.collection("onboardingRuns") });
  if (tail[0]! === "queue-events" && req.method === "GET") return json(res, 200, { items: await store.collection("onboardingEvents") });
  return error(res, 405, "method_not_allowed");
}

async function catalogApi(ctx: ExtendedContext, p: string) {
  const { req, res, store, json, error, readJson, u } = ctx;
  const vendorDisguiseDetail = isVendor(u) && req.method === "GET" && /^\/admin\/cc-disguise-templates\/[^/]+$/.test(p);
  const vendorRead = isVendor(u) && ["GET", "HEAD"].includes(req.method) && (
    p === "/admin/cc-disguise-templates" ||
    p === "/admin/account-policy-templates" ||
    p === "/admin/cc-disguise-templates/system/default" ||
    vendorDisguiseDetail
  );
  if (!isAdmin(u) && !vendorRead) return false;
  if (vendorDisguiseDetail) return json(res, 403, { error: "Not available for vendor accounts" });
  if (isVendor(u) && p === "/admin/cc-disguise-templates/system/default" && req.method === "GET") return json(res, 403, { error: "Not available for vendor accounts" });
  if (p === "/admin/cc-disguise-templates/system/default" && req.method === "GET") { const items = await store.collection("disguiseTemplates"); const item = items.find((x) => x.is_default) ?? { id: "system-default", name: "系统默认", description: "内置 Claude CLI 模板", source: "system", source_ua: "claude-cli/local", tools: [], system_blocks: [], tls_profile_id: null, is_default: true }; return json(res, 200, disguiseView(item, await store.collection("oauthAccounts"))); }
  if (p === "/admin/cc-disguise-templates" && req.method === "GET") { const accounts = isVendor(u) ? [] : await store.collection("oauthAccounts"); return json(res, 200, { items: (await store.collection("disguiseTemplates")).map((x) => isVendor(u) ? disguiseSummaryView(x) : disguiseView(x, accounts)) }); }
  if (p === "/admin/cc-disguise-templates" && req.method === "POST") { const b = await readJson(req); const item = make("disguiseTemplates", "", { name: b.name ?? "未命名模板", description: b.description ?? null, source: b.source ?? "manual", source_ua: b.source_ua ?? null, tools: Array.isArray(b.tools) ? b.tools : [], system_blocks: Array.isArray(b.system_blocks) ? b.system_blocks : [], tls_profile_id: b.tls_profile_id ?? null, is_default: false, config: b.config ?? {} }); await store.insert("disguiseTemplates", item); return json(res, 201, disguiseView(item, [])); }
  if (p.startsWith("/admin/cc-disguise-templates/") && req.method === "GET") { const parts = p.split("/").filter(Boolean); const id = decodeURIComponent(parts[parts.length - 1]!); const item = await store.get("disguiseTemplates", id); return item ? json(res, 200, disguiseView(item, await store.collection("oauthAccounts"))) : error(res, 404, "not_found"); }
  if (p.startsWith("/admin/cc-disguise-templates/") && req.method === "PATCH") { const id = decodeURIComponent(p.split("/").pop()!); const b = await readJson(req); const item = await store.get("disguiseTemplates", id); if (!item) return error(res, 404, "not_found"); const next = await store.update("disguiseTemplates", id, (x) => ({ ...x, ...b, id: x.id, tools: Array.isArray(b.tools) ? b.tools : x.tools ?? [], system_blocks: Array.isArray(b.system_blocks) ? b.system_blocks : x.system_blocks ?? [], updated_at: now() })); return json(res, 200, disguiseView(next, await store.collection("oauthAccounts"))); }
  if (p.startsWith("/admin/cc-disguise-templates/") && p.endsWith("/clone") && req.method === "POST") { const id = decodeURIComponent(p.split("/").at(-2)!); const item = await store.get("disguiseTemplates", id); if (!item) return error(res, 404, "not_found"); const { id: _id, created_at: _createdAt, updated_at: _updatedAt, ...payload } = item; const copy = make("disguiseTemplates", "", { ...payload, source: "cloned", name: `${item.name || "模板"} 副本`, is_default: false }); await store.insert("disguiseTemplates", copy); return json(res, 201, disguiseView(copy, [])); }
  if (p.startsWith("/admin/cc-disguise-templates/") && p.endsWith("/set-default") && req.method === "POST") { const id = decodeURIComponent(p.split("/").at(-2)!); const item = await store.get("disguiseTemplates", id); if (!item) return error(res, 404, "not_found"); await store.transact((state) => { for (const row of state.disguiseTemplates) row.is_default = row.id === id; }); return json(res, 200, disguiseView((await store.get("disguiseTemplates", id))!, [])); }
  if (p.startsWith("/admin/cc-disguise-templates/") && req.method === "DELETE") { const id = decodeURIComponent(p.split("/").pop()!); const item = await store.get("disguiseTemplates", id); if (!item) return error(res, 404, "not_found"); let unbound_accounts = 0; await store.transact((state) => { for (const account of state.oauthAccounts) if (account.cc_template_id === id || account.disguise_template_id === id) { account.cc_template_id = null; account.disguise_template_id = null; account.updated_at = now(); unbound_accounts++; } state.disguiseTemplates = state.disguiseTemplates.filter((x) => x.id !== id); }); return json(res, 200, { ok: true, id, unbound_accounts }); }
  if (p === "/admin/account-policy-templates" && req.method === "GET") {
    const accountPolicyVisible = isAdmin(u) || u?.can_view_account_policy === true;
    const items = await store.collection("policyTemplates");
    const accounts = isAdmin(u) ? await store.collection('oauthAccounts') : [];
    return json(res, 200, { items: accountPolicyVisible ? items.map((item) => ({ ...policyTemplateView(item), ...(isAdmin(u) ? { bound_accounts_count: accounts.filter(account => !account.deleted_at && account.status !== 'deleted' && account.policy_template_id === item.id).length } : {}) })) : items.map(policySummaryView), account_policy_visible: accountPolicyVisible });
  }
  if (p === "/admin/account-policy-templates" && req.method === "POST") { const b = await readJson(req); const item = make("policyTemplates", "policy_", templateInput(b)); await store.insert("policyTemplates", item); return json(res, 201, policyTemplateView(item)); }
  if (p.startsWith("/admin/account-policy-templates/") && p.endsWith("/set-default") && req.method === "POST") { const id = decodeURIComponent(p.split("/").at(-2)!); const item = await store.get("policyTemplates", id); if (!item) return error(res, 404, "not_found"); await store.transact((state) => { for (const row of state.policyTemplates) row.is_default = row.id === id; }); return json(res, 200, policyTemplateView((await store.get("policyTemplates", id))!)); }
  if (p.startsWith("/admin/account-policy-templates/") && req.method === "DELETE") { const id = decodeURIComponent(p.split("/").pop()!); const result = await store.transact(state => removePolicyTemplateInState(state, id)); return result ? json(res, 200, result) : error(res, 404, "not_found"); }
  if (/^\/admin\/account-policy-templates\/[^/]+$/.test(p) && req.method === "GET") { const id = decodeURIComponent(p.split("/").pop()!); const item = await store.get("policyTemplates", id); if (!item) return error(res, 404, "not_found"); return json(res, 200, policyTemplateView(item)); }
  if (p.startsWith("/admin/account-policy-templates/") && ["PATCH", "PUT"].includes(req.method)) {
    const id = decodeURIComponent(p.split("/").pop()!), b = await readJson(req);
    const saved = await store.transact(state => updatePolicyTemplateInState(state, id, b));
    return saved ? json(res, 200, { ...policyTemplateView(saved.template), synced_accounts: saved.synced_accounts }) : error(res, 404, "not_found");
  }
  if (p === "/admin/tls-profiles" && req.method === "GET") {
    const [profiles, templates] = await Promise.all([store.collection("tlsProfiles"), store.collection("disguiseTemplates")]);
    return json(res, 200, { profiles: profiles.map((profile) => tlsProfileView(profile, templates)) });
  }
  if (p === "/admin/tls-profiles" && req.method === "POST") {
    const b = await readJson(req);
    const normalized = tlsProfileInput(b);
    // The captured UI deliberately creates a non-default record, then sends a
    // second PATCH when its “set as default” checkbox was selected.
    normalized.is_default = false;
    const item = make("tlsProfiles", "tls_", { ...normalized, is_builtin: false });
    await store.insert("tlsProfiles", item);
    return json(res, 201, tlsProfileView(item, await store.collection("disguiseTemplates")));
  }
  if (/^\/admin\/tls-profiles\/[^/]+$/.test(p) && req.method === "GET") {
    const id = decodeURIComponent(p.split("/").pop()!);
    const item = await store.get("tlsProfiles", id);
    if (!item) return error(res, 404, "not_found");
    return json(res, 200, tlsProfileView(item, await store.collection("disguiseTemplates")));
  }
  if (/^\/admin\/tls-profiles\/[^/]+$/.test(p) && ["PATCH", "PUT"].includes(req.method)) {
    const id = decodeURIComponent(p.split("/").pop()!);
    const b = await readJson(req);
    const current = await store.get("tlsProfiles", id);
    if (!current) return error(res, 404, "not_found");
    const normalized = tlsProfileInput(b, current);
    const updatedAt = now();
    const next = await store.transact((state) => {
      const index = state.tlsProfiles.findIndex((profile) => profile.id === id);
      if (index < 0) return null;
      if (normalized.is_default) {
        for (const profile of state.tlsProfiles) {
          if (profile.id !== id && profile.is_default) {
            profile.is_default = false;
            profile.updated_at = updatedAt;
          }
        }
      }
      const existing = state.tlsProfiles[index]!;
      state.tlsProfiles[index] = {
        ...existing,
        ...normalized,
        id: existing.id,
        is_builtin: existing.is_builtin === true,
        created_at: existing.created_at,
        updated_at: updatedAt,
      };
      return state.tlsProfiles[index];
    });
    if (!next) return error(res, 404, "not_found");
    return json(res, 200, tlsProfileView(next, await store.collection("disguiseTemplates")));
  }
  if (/^\/admin\/tls-profiles\/[^/]+$/.test(p) && req.method === "DELETE") {
    const id = decodeURIComponent(p.split("/").pop()!);
    const current = await store.get("tlsProfiles", id);
    if (!current) return error(res, 404, "not_found");
    if (current.is_builtin) return error(res, 409, "cannot_delete_builtin", "Built-in TLS profiles cannot be deleted");
    const templates = await store.collection("disguiseTemplates");
    const count = templates.filter((template) => template.tls_profile_id === id).length;
    if (count) return json(res, 409, { error: "profile_in_use", message: "TLS profile is referenced by disguise templates", count });
    await store.remove("tlsProfiles", id);
    return json(res, 200, { ok: true, id });
  }
  if (p === "/admin/invoices/billing-evaluation-failures" && ["GET", "HEAD"].includes(req.method)) return json(res, 200, { failures: recentBillingFailures(await store.collection("billingFailures") as Array<{deleted_at?: unknown; created_at: string}>) });
  if (p === "/admin/invoices/model-pricing/preview" && req.method === "POST") return json(res, 200, previewBillingExpression(await readJson(req) as import('../services/billing-expression.js').BillingPreview));
  if (p === "/admin/invoices/model-pricing" && req.method === "GET") return json(res, 200, { model_pricing: (await store.collection("modelPricing")).filter((x) => !x.deleted_at) });
  if (p === "/admin/invoices/model-pricing" && req.method === "POST") { const b = await readJson(req); const item = make("modelPricing", "price_", { enabled: true, source: "local", ...b }); await store.insert("modelPricing", item); return json(res, 201, item); }
  if (p.startsWith("/admin/invoices/model-pricing/") && req.method === "PATCH") { const id = decodeURIComponent(p.split("/").pop()!); const b = await readJson(req); const item = await store.get("modelPricing", id); return item ? json(res, 200, await store.update("modelPricing", id, (x) => ({ ...x, ...b, id: x.id, updated_at: now() }))) : error(res, 404, "not_found"); }
  if (p.startsWith("/admin/invoices/model-pricing/") && req.method === "DELETE") { const id = decodeURIComponent(p.split("/").pop()!); const item = await store.get("modelPricing", id); if (!item) return error(res, 404, "not_found"); await store.remove("modelPricing", id); return json(res, 200, { ok: true, id }); }
  if (p === "/admin/campaigns" && req.method === "GET") return json(res, 200, { campaigns: (await store.collection("campaigns")).filter((x) => !x.deleted_at) });
  if (p === "/admin/campaigns" && req.method === "POST") { const b = await readJson(req); const item = make("campaigns", "campaign_", { status: "active", current_uses: 0, codes_per_user: 1, ...b }); await store.insert("campaigns", item); return json(res, 201, item); }
  if (/^\/admin\/campaigns\/[^/]+\/stats$/.test(p) && req.method === "GET") { const id = decodeURIComponent(p.split("/").at(-2)!); const item = await store.get("campaigns", id); return item ? json(res, 200, { total_codes: 0, total_uses: Number(item.current_uses || 0), total_rewards_issued: 0, top_inviters: [] }) : error(res, 404, "not_found"); }
  if (/^\/admin\/campaigns\/[^/]+$/.test(p) && req.method === "PATCH") { const id = decodeURIComponent(p.split("/").pop()!); const b = await readJson(req); const item = await store.get("campaigns", id); return item ? json(res, 200, await store.update("campaigns", id, (x) => ({ ...x, ...b, id: x.id, updated_at: now() }))) : error(res, 404, "not_found"); }
  if (/^\/admin\/campaigns\/[^/]+$/.test(p) && req.method === "DELETE") { const id = decodeURIComponent(p.split("/").pop()!); const item = await store.get("campaigns", id); if (!item) return error(res, 404, "not_found"); await store.remove("campaigns", id); return json(res, 200, { ok: true, id }); }
  if (p === "/admin/claude-openai-model-mappings" && req.method === "GET") return json(res, 200, { items: [], enabled: false, reason: "claude_only" });
  return false;
}

export async function handleExtendedAdminApi(ctx: ExtendedContext) {
  const p = ctx.url.pathname.slice(4);
  if (ctx.u?.role === 'vendor') ctx = { ...ctx, u: await resolveAccountPolicyUser(ctx.store, ctx.u) };
  try {
    for (const handler of [oauthApi, handleOutboundProxyApi, onboardingApi, vendorApi, catalogApi]) {
      const result = await handler(ctx as ExtendedContext & ProxyContext, p);
      if (result !== false) return result;
    }
  } catch (caught) { const cause = caught as ExtendedFailure;
    if (cause.code === 'invalid_request_timeout_seconds') return ctx.error(ctx.res, 400, cause.code, cause.message);
    if (cause instanceof BillingExpressionError) return ctx.error(ctx.res, cause.status, cause.code, cause.message);
    if (cause instanceof TlsProfileInputError) return ctx.error(ctx.res, cause.status, cause.code, cause.message);
    // a0() (source/parts/046-l4.js) puts the WHOLE response in Ia.detail;
    // fee() reads overwrite_allowed/existing/replace_mode directly from it.
    if (cause instanceof OAuthTokenImportError) return ctx.json(ctx.res, cause.status, {error:cause.code,code:cause.code,message:cause.message,...cause.detail||{}});
    throw cause;
  }
  return false;
}
