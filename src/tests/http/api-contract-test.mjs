#!/usr/bin/env node
/**
 * Execute every endpoint in docs/backend-api-inventory.md against an isolated
 * local server.  The server is started with a temporary DATA_FILE and is
 * always terminated in finally, so this test never touches the normal runtime.
 *
 * Inventory provenance (reproducible):
 *   bundle   mirror/_pretty/index-CSkK2mlg.js
 *            sha256 4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3
 *   census   docs/census/api-calls-20261017.tsv
 *            grep -oE 'Q\([[:space:]]*"/([^"]*)"' mirror/_pretty/index-CSkK2mlg.js
 *   template-literal call sites (missed by the census regex) were read from the
 *   bundle directly, e.g. line 28756 return Q(\`${Du(e)}/sessions\`) with
 *   const Du = e => \`/admin/docker-console/${e}\\ at line 28746.
 *
 * Endpoints 236-263 are the 2026-10-17 delta.  Each carries expected_status
 * when the reconstruction deliberately answers with a non-2xx rejection (409
 * feature_unavailable, 503 dependency_unavailable, 404 not_found).  A test row
 * passes only when the status matches the inventory entry exactly and the
 * documented key fields are present.
 */
import { readFile, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { emptyState, defaultLog } from "../../backend/schema.mjs";
import { claudeUpstream } from "../support/claude-upstream.mjs";
import { accountRuntimeControllerFixture } from "../support/account-runtime-controller.mjs";

const upstream = await claudeUpstream();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "../..");
const PROJECT_ROOT = path.resolve(HERE, "../../..");
const INVENTORY_FILE = path.join(PROJECT_ROOT, "docs", "backend-api-inventory.md");
const SERVER_FILE = path.join(APP_ROOT, "server.mjs");
const HOST = "127.0.0.1";
const PORT = 32000 + Math.floor(Math.random() * 1000);
const DATA_FILE = path.join(tmpdir(), `claude-gateway-contract-${process.pid}-${Date.now()}.json`);
const BASE = `http://${HOST}:${PORT}`;
const now = () => new Date().toISOString();

const ctx = {
  token: null,
  adminIdentifier: "wt000",
  adminPassword: "00000000",
  vendorPassword: "00000000",
  userId: null,
  userEmail: `contract-${process.pid}@example.test`,
  username: `contract_user_${process.pid}`,
  clientId: null,
  clientIdDelete: null,
  // `/api/public/key-usage*` 用真实 client token 查自己的用量：服务端把 token
  // 做 sha256 后与 clients.token_hash 比对，空串只会得到 404 not_found。
  clientToken: null,
  groupId: null,
  groupIdDelete: null,
  defaultGroupId: null,
  planId: null,
  planIdDelete: null,
  planPoolId: null,
  subscriptionId: null,
  subscriptionIdDelete1: null,
  subscriptionIdDelete2: null,
  orderId: null,
  oauthId: null,
  oauthIdDelete: null,
  oauthBulkDeleteId: null,
  proxyId: null,
  proxyIdDelete: null,
  policyId: null,
  policyIdDelete: null,
  disguiseId: null,
  tlsId: null,
  vendorId: null,
  vendorIdDelete: null,
  pricingId: null,
  pricingIdDelete: null,
  campaignId: `campaign-contract-${process.pid}`,
  campaignIdDelete: null,
  alertRuleId: `alert-rule-contract-${process.pid}`,
  alertRuleIdDelete: null,
  alertRuleIdAck: null,
  alertChannelId: `alert-channel-contract-${process.pid}`,
  alertChannelIdDelete: null,
  alertDeliveryId: `alert-delivery-contract-${process.pid}`,
  queueId: null,
  queueIdDelete: null,
  queueIdConfig: null,
  queueIdBatchDelete: null,
  taskId: null,
  taskIdDelete: null,
  requestLogId: `request-log-contract-${process.pid}`,
  bulkRefreshRunId: null,
  bulkInferenceRunId: null,
  verificationCode: "000000",
  verifiedToken: "",
  verificationEmail: `magic-${process.pid}@example.test`,
  adminToken: null,
  userToken: null,
  archivedAccountId: `archived-missing-${process.pid}`,
  modelMappingId: `mapping-missing-${process.pid}`,
  dockerId: `docker-contract-${process.pid}`,
  nativeId: `native-contract-${process.pid}`,
  testRunId: null,
  reauthRunId: `reauth-missing-${process.pid}`,
  vendorUsageQueryId: null,
};
ctx.dockerHash = createHash("sha256").update(ctx.dockerId).digest("hex");
ctx.dockerSessionId = `account-${ctx.dockerHash.slice(0, 24)}`;
const runtimeController = await accountRuntimeControllerFixture(ctx.dockerId);

// Key-field assertions for the 2026-10-17 delta.  The status alone is not a
// contract: every row below also proves the documented field names exist.
const FIELD_CHECKS = {
  // 公开 Key 用量：字段名来自 bundle 的消费侧读取点（见 console-data.mjs 注释）。
  // 只要 200 而不校验键名，就会让“返回固定空壳”的实现蒙混过关。
  11: (b) => b.client && typeof b.client.name === "string" && typeof b.client.status === "string"
    && b.windows?.["5h"] && b.windows?.["7d"] && b.windows?.total
    && typeof b.windows["5h"].requests === "number"
    && typeof b.windows["5h"].tokens === "number"
    && typeof b.windows["5h"].cost === "number",
  // 前端用 `buckets[].t` 当横轴、按 model 分组累加 count/tokens/input_tokens 等。
  12: (b) => Array.isArray(b.buckets)
    && b.buckets.every((row) => typeof row.t === "string" && typeof row.model === "string"
      && typeof row.count === "number" && typeof row.tokens === "number"
      && typeof row.input_tokens === "number" && typeof row.output_tokens === "number"
      && typeof row.cache_read === "number" && typeof row.cache_write === "number"
      && typeof row.cost === "number"),
  // 前端翻页读 cursor.createdAt / cursor.id，不是 cursor_at / cursor_id。
  13: (b) => Array.isArray(b.items)
    && b.items.every((row) => typeof row.created_at === "string"
      && typeof row.request_model === "string" && typeof row.cost === "number")
    && (b.cursor === null || (b.cursor && typeof b.cursor.createdAt === "string" && "id" in b.cursor)),
  // The archived-account page consumes the paginated envelope directly:
  // `items` plus `pagination.total_rows/total_pages` (source/parts/291-Lee.js).
  // Older reconstruction notes expected the pre-page `total/available` shape.
  236: (b) => Array.isArray(b.items) && b.pagination && typeof b.pagination.page === "number" && typeof b.pagination.page_size === "number" && typeof b.pagination.total_rows === "number" && typeof b.pagination.total_pages === "number",
  238: (b) => Array.isArray(b.items),
  239: (b) => b.error === "feature_unavailable",
  242: (b) => b.available === true && b.docker_id === ctx.dockerId && b.container?.account_id_hash === ctx.dockerHash
    && b.sessions?.length === 1 && b.sessions[0].index === 0 && b.sessions[0].gatewaySessionId === ctx.dockerSessionId
    && b.sessions[0].alive === true && b.sessions[0].ready === true && b.sessions[0].generation === 1,
  243: (b) => b.ok === true && b.account_id_hash === ctx.dockerHash && b.running === true && b.restart_count === 1,
  244: (b) => b.ok === true && b.account_id_hash === ctx.dockerHash && b.running === false && b.state === "missing",
  245: (b) => b.ok === true && b.account_id_hash === ctx.dockerHash && b.running === true && b.ready === true && b.restart_count === 0,
  246: (b) => b.error === "docker_console_unsupported",
  247: (b) => Array.isArray(b) && b.length === runtimeController.entries.length && b.length === 4
    && b.every((entry, index) => entry.id === runtimeController.entries[index].id
      && entry.message === runtimeController.entries[index].message && entry.stream === "logs" && entry.session_id === ctx.dockerSessionId),
  248: (b) => b.id === "0" && b.message === runtimeController.entries[0].message && b.timestamp === runtimeController.entries[0].timestamp,
  141: (b) => ["new_pool", "renew_pool", "upgrade_pool", "downgrade_pool", "new_quota", "merge_quota"].includes(b.kind) && typeof b.summary === "string" && Array.isArray(b.details),
  142: (b) => typeof b.id === "string" && b.user_id === ctx.userId,
  155: (b) => Array.isArray(b),
  249: (b) => Array.isArray(b.failures),
  250: (b) => b.cost === 0.21 && b.tier === "standard",
  251: (b) => b.error === "not_found",
  252: (b) => Object.keys(b).length === 1 && b.run?.id === ctx.testRunId,
  253: (b) => b.run?.id === ctx.testRunId && Array.isArray(b.items) && typeof b.items_total === 'number',
  254: (b) => b.run?.id === ctx.testRunId && !['queued', 'running', 'cancelling'].includes(b.run.status),
  255: (b) => Array.isArray(b.rows) && typeof b.total === "number" && b.recorded === false,
  256: (b) => typeof b.level === "string" && typeof b.retention_days === "number",
  257: (b) => b.level === "warn" && b.retention_days === 7,
  258: (b) => typeof b.total === "number" && typeof b.by_level === "object",
  // Recorded target POST is queued without a result; completed GET aggregates
  // use strings for cost/tokens. Poll before asserting the completed DTO.
  259: (b) => b.task?.status === "queued" && b.task?.error === null && b.task?.started_at === null && !Object.hasOwn(b, 'result'),
  260: (b) => b.task?.status === "succeeded" && typeof b.result?.totals?.requests === "number" && typeof b.result?.totals?.tokens === "string" && typeof b.result?.totals?.cost === "string" && Array.isArray(b.result.days) && Array.isArray(b.result.accounts) && b.result.page_size === 100,
  261: (b) => Object.keys(b).length === 1 && typeof b.cancelled === 'boolean',
  262: (b) => b.openaiFeaturesEnabled === false,
  263: (b) => Array.isArray(b.ips) && b.ips.length === 0 && b.recorded === false,
};
const fieldFailed = [];

let child = null;
const methodCounts = Object.create(null);
const passed = [];
const failed = [];
const non2xx = [];
const checks = [];

function short(value, max = 500) {
  let text;
  try { text = JSON.stringify(value); } catch { text = String(value); }
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function endpointPath(ep) {
  let raw = String(ep.path || "");
  const isQueryPlaceholder = /[?&]\$\{[^}]*\}/.test(raw);
  if (isQueryPlaceholder) {
    raw = raw.replace(/[?&]\$\{[^}]*\}/g, (match) => match[0] === "?" ? "?limit=50" : "&limit=50");
  }
  const uses = (needle) => raw.includes(needle);
  let id = null;
  if (uses("subscription/order/")) id = ctx.orderId || `missing-order-${process.pid}`;
  else if (uses("/admin/plans/subscriptions/")) id = ep.id === 144 ? ctx.subscriptionIdDelete1 : ep.id === 158 ? ctx.subscriptionIdDelete2 : ctx.subscriptionId || `missing-subscription-${process.pid}`;
  else if (uses("/admin/plans/")) id = ep.id === 149 ? (ctx.planIdDelete || ctx.planId) : ctx.planId;
  else if (uses("/admin/invoices/model-pricing/")) id = (ep.id === 154) ? (ctx.pricingIdDelete || ctx.pricingId) : ctx.pricingId;
  else if (uses("/admin/docker-console/")) id = ctx.dockerId;
  else if (uses("/admin/archived-accounts/")) id = ctx.archivedAccountId;
  else if (uses("/admin/claude-openai-model-mappings/")) id = ctx.modelMappingId;
  else if (uses("/admin/outbound-proxies/test-runs/")) id = ctx.testRunId;
  else if (uses("/admin/vendor-usage/queries/")) id = ctx.vendorUsageQueryId || `query-missing-${process.pid}`;
  else if (uses("/admin/oauth-accounts/bulk-refresh/")) id = ctx.bulkRefreshRunId;
  else if (uses("/admin/oauth-accounts/bulk-inference-backend/")) id = ctx.bulkInferenceRunId;
  else if (uses("/admin/oauth-accounts/")) id = ep.id === 49 ? ctx.oauthIdDelete : ctx.oauthId;
  else if (uses("/admin/outbound-proxies/")) id = ep.id === 81 ? ctx.proxyIdDelete : ctx.proxyId;
  else if (uses("/admin/account-policy-templates/")) id = ep.id === 89 ? ctx.policyIdDelete : ctx.policyId;
  else if (uses("/admin/cc-disguise-templates/")) id = ctx.disguiseId;
  else if (uses("/admin/tls-profiles/")) id = ctx.tlsId;
  else if (uses("/admin/vendors/")) id = ep.id === 120 ? ctx.vendorIdDelete : ctx.vendorId;
  else if (uses("/admin/campaigns/")) id = ep.id === 164 ? ctx.campaignIdDelete : ctx.campaignId;
  else if (uses("/admin/alerts/rules/")) id = ep.id === 183 ? ctx.alertRuleIdDelete : ctx.alertRuleId;
  else if (uses("/admin/alerts/channels/")) id = ep.id === 187 ? ctx.alertChannelIdDelete : ctx.alertChannelId;
  else if (uses("/admin/alerts/deliveries/")) id = ctx.alertDeliveryId;
  else if (uses("/admin/sk-onboarding/queue/")) id = ep.id === 99 ? ctx.queueIdDelete : ep.id === 100 ? ctx.queueIdConfig : ctx.queueId;
  else if (uses("/admin/sk-onboarding/tasks/")) id = ctx.taskId;
  else if (uses("/admin/request-logs/")) id = ctx.requestLogId;
  else if (uses("/admin/users/")) id = ctx.userId;
  else if (uses("/admin/groups/clients/")) id = ctx.clientId;
  else if (uses("/admin/groups/")) id = (ep.id === 130 ? (ctx.groupIdDelete || ctx.groupId || ctx.defaultGroupId) : (ctx.defaultGroupId || ctx.groupId));
  else if (uses("/admin/clients/")) id = ctx.clientId;
  else if (uses("/clients/")) id = (ep.id === 24 ? ctx.clientIdDelete : ctx.clientId);

  raw = raw.replace(/\$\{[^}]*\}/g, (expression) => {
    if (expression.includes("encodeURIComponent(ct.join")) return encodeURIComponent(ctx.oauthId || "oauth-missing");
    if (expression.includes("encodeURIComponent(n)")) return encodeURIComponent(ctx.orderId || "order-missing");
    if (expression.includes("run_id")) return ctx.bulkRefreshRunId;
    if (id !== null) return encodeURIComponent(id);
    if (expression.includes("join")) return "active";
    if (expression.includes("toString")) return "limit=50";
    return "contract";
  });
  if (raw.includes("?")) raw = raw.replace(/\?&/, "?");
  const exact = {
    237: `/admin/archived-accounts/${ctx.archivedAccountId}`,
    240: `/admin/claude-openai-model-mappings/${ctx.modelMappingId}`,
    241: `/admin/claude-openai-model-mappings/${ctx.modelMappingId}`,
    242: `/admin/docker-console/${ctx.dockerId}/sessions`,
    243: `/admin/docker-console/${ctx.dockerId}/sessions/0/restart`,
    244: `/admin/docker-console/${ctx.dockerId}/sessions/0/remove`,
    245: `/admin/docker-console/${ctx.dockerId}/container/restart`,
    246: `/admin/docker-console/${ctx.dockerId}/ws-ticket`,
    247: `/admin/docker-console/${ctx.dockerId}/logs/logs?session=${ctx.dockerSessionId}`,
    248: `/admin/docker-console/${ctx.dockerId}/logs/logs/0?session=${ctx.dockerSessionId}`,
    251: `/admin/oauth-accounts/${ctx.oauthId}/reauthorize/${ctx.reauthRunId}`,
    253: `/admin/outbound-proxies/test-runs/${ctx.testRunId}?limit=1`,
    254: `/admin/outbound-proxies/test-runs/${ctx.testRunId}/cancel`,
    260: `/admin/vendor-usage/queries/${ctx.vendorUsageQueryId}?page=1&account_page=1`,
    261: `/admin/vendor-usage/queries/${ctx.vendorUsageQueryId}`,
    263: `/clients/${ctx.clientId}/ips?days=30`,
    25: `/clients/${ctx.clientId}/disable`,
    49: `/admin/oauth-accounts/${ctx.oauthIdDelete || ctx.oauthId}`,
    50: `/admin/oauth-accounts/${ctx.oauthId}/inference-backend`,
    51: `/admin/oauth-accounts/${ctx.oauthId}/disguise-template`,
    52: `/admin/oauth-accounts/${ctx.oauthId}/cc-template`,
    59: `/admin/outbound-proxies/${ctx.proxyId}/test`,
    66: `/admin/oauth-accounts/bulk-refresh/${ctx.bulkRefreshRunId}`,
    67: `/admin/oauth-accounts/bulk-inference-backend/${ctx.bulkInferenceRunId}`,
    73: `/admin/oauth-accounts/bulk-refresh/${ctx.bulkRefreshRunId}`,
    75: `/admin/oauth-accounts/bulk-inference-backend/${ctx.bulkInferenceRunId}`,
    76: `/admin/oauth-accounts/bulk-inference-backend/${ctx.bulkInferenceRunId}`,
    82: `/admin/outbound-proxies/${ctx.proxyId}/test`,
    98: `/admin/sk-onboarding/queue/delete`,
    96: `/admin/sk-onboarding/queue/${ctx.queueId}/prebind`,
    99: `/admin/sk-onboarding/queue/${ctx.queueIdDelete || ctx.queueId}`,
    100: `/admin/sk-onboarding/queue/${ctx.queueIdConfig || ctx.queueId}/config`,
    101: `/admin/sk-onboarding/tasks/${ctx.taskId}`,
    120: `/admin/vendors/${ctx.vendorIdDelete || ctx.vendorId}`,
    122: `/admin/vendors/${ctx.vendorId}`,
    134: `/admin/groups/clients/${ctx.clientId}`,
    141: `/admin/users/${ctx.userId}/subscriptions/preview`,
    142: `/admin/users/${ctx.userId}/subscriptions`,
    143: `/admin/plans/subscriptions/${ctx.subscriptionId}`,
    144: `/admin/plans/subscriptions/${ctx.subscriptionIdDelete1 || ctx.subscriptionId}`,
    150: `/admin/plans/${ctx.planId}`,
    157: `/admin/plans/subscriptions/grant`,
    158: `/admin/plans/subscriptions/${ctx.subscriptionIdDelete2 || ctx.subscriptionIdDelete1 || ctx.subscriptionId}`,
    159: `/admin/users/${ctx.userId}/balance/adjust`,
    161: `/admin/campaigns/${ctx.campaignId}/stats`,
    162: `/admin/campaigns/${ctx.campaignId}`,
    164: `/admin/campaigns/${ctx.campaignIdDelete || ctx.campaignId}`,
    181: `/admin/alerts/rules/${ctx.alertRuleId}`,
    183: `/admin/alerts/rules/${ctx.alertRuleIdDelete || ctx.alertRuleId}`,
    184: `/admin/alerts/channels/${ctx.alertChannelId}`,
    186: `/admin/alerts/channels/${ctx.alertChannelId}/test`,
    187: `/admin/alerts/channels/${ctx.alertChannelIdDelete || ctx.alertChannelId}`,
    188: `/admin/alerts/rules/${ctx.alertRuleIdAck || ctx.alertRuleId}/ack`,
    189: `/admin/alerts/deliveries/${ctx.alertDeliveryId}/retry`,
  };
  if (exact[ep.id]) raw = exact[ep.id];
  return raw;
}

function valueFor(field, ep) {
  const key = String(field).replace(/\?$/, "");
  const lower = key.toLowerCase();
  const route = String(ep.path);
  if (lower === "email") {
    if (ep.id === 2 || ep.id === 3) return ctx.verificationEmail;
    if (ep.id === 117) return `vendor-create-${process.pid}@example.test`;
    if (ep.id === 118) return `vendor-update-${process.pid}@example.test`;
    return ctx.userEmail;
  }
  if (lower === "username") return ep.id === 117 ? `contract_vendor_create_${process.pid}` : ep.id === 118 ? `contract_vendor_${process.pid}` : ctx.username;
  if (lower === "identifier") return ctx.adminIdentifier;
  if (lower === "password") {
    if (route.includes("/admin/vendors")) return ctx.vendorPassword;
    return ctx.adminPassword;
  }
  if (lower === "code") return ctx.verificationCode;
  if (lower === "verifiedtoken") return ctx.verifiedToken;
  if (lower === "invite_code") return "";
  if (lower === "name") return `Contract ${ep.id}`;
  if (lower === "plan_id") return ctx.planId;
  if (lower === "pay_type") return "alipay";
  if (lower === "groupid" || lower === "group_id") return ctx.groupId || ctx.defaultGroupId;
  if (lower === "owner_user_id" || lower === "user_id") return ctx.userId;
  if (lower === "account_ids") return ep.id === 71 ? (ctx.oauthBulkDeleteId ? [ctx.oauthBulkDeleteId] : []) : (ctx.oauthId ? [ctx.oauthId] : []);
  if (lower === "account_id") return ctx.oauthId;
  if (lower === "proxy_ids") return ctx.proxyId ? [ctx.proxyId] : [];
  if (lower === "vendor_ids") return ctx.vendorId ? [ctx.vendorId] : [];
  if (lower === "ids") {
    if (route.includes("outbound-proxies") || route.includes("proxy")) return ctx.proxyId ? [ctx.proxyId] : [];
    if (route.includes("sk-onboarding")) return [ctx.queueId];
    if (route.includes("alert")) return [ctx.alertRuleId];
    return ep.id === 71 ? (ctx.oauthBulkDeleteId ? [ctx.oauthBulkDeleteId] : []) : (ctx.oauthId ? [ctx.oauthId] : []);
  }
  if (lower === "updates") return { status: "active" };
  if (lower === "status") return "active";
  if (lower === "force") return false;
  if (lower === "inference_backend" || lower === "target_backend") return "docker";
  if (lower === "provider") return "anthropic";
  if (lower === "oauth_flow") return "offline";
  // 公开用量查询引用的是客户端令牌本身，不是 OAuth 材料。
  if (lower === "token" && route.includes("/public/key-usage")) return ctx.clientToken ?? "";
  if (lower === "setup_token" || lower === "refresh_token" || lower === "access_token" || lower === "api_key") return "";
  if (lower === "simulate_fingerprint") return false;
  if (lower === "template_id" || lower === "cc_template_id") return ctx.disguiseId;
  if (lower === "session_key_count") return 0;
  if (lower === "session_keys") return [];
  if (lower === "task_id") return ctx.taskId;
  if (lower === "text") return ep.id === 84 ? "http://127.0.0.1:9" : "";
  if (lower === "mode") return "standard";
  if (lower === "enabled" || lower === "vendor_assignable") return true;
  if (lower === "rules" || lower === "category_rules") return {};
  if (lower === "account_action") return "archive";
  if (lower === "proxy_assign_once" || lower === "rebind_proxy" || lower === "clear_api_key") return false;
  if (lower === "role") return "user";
  if (lower === "permissions") return [];
  if (lower === "balance" || lower === "amount") return 1;
  if (lower === "note") return "contract test";
  if (lower.endsWith("_mtok")) return 1;
  if (lower === "effective_from") return now();
  if (lower === "effort_levels") return [];
  if (lower === "default_effort") return "";
  if (lower === "inject_default_effort" || lower === "effort_enabled") return false;
  if (lower === "date") return now().slice(0, 10);
  if (lower === "start_hour" || lower === "end_hour") return 0;
  if (lower === "kind") return ep.id === 121 ? "summary" : "usage";
  if (lower === "generation") return "test";
  if (lower === "api_base_url") return "http://127.0.0.1";
  if (lower === "endpoint") return "/v1/moderations";
  if (lower === "model") return "offline-model";
  if (lower === "policy_mode") return "category_rules";
  if (lower === "contextual_relaxation_enabled") return true;
  if (lower === "record_derived_requests" || lower === "record_moderation_requests" || lower === "record_message_requests") return true;
  if (lower === "value") {
    if (route.includes("auth_enabled_methods")) return JSON.stringify(["magic_code"]);
    if (route.includes("enabled") || route.includes("force_cache") || route.includes("normalize")) return "true";
    if (route.includes("policy") || route.includes("stream")) return "passthrough";
    if (route.includes("model")) return "offline-model";
    return "1";
  }
  if (lower === "workers") return 2;
  if (lower === "email") return ctx.userEmail;
  return "";
}

function requestBody(ep) {
  const fields = ep?.request?.body?.fields;
  const body = {};
  if (Array.isArray(fields)) {
    for (const raw of fields) {
      const field = String(raw);
      if (!field || field.startsWith("...") || field === "unknown/ignored") continue;
      const key = field.replace(/\?$/, "");
      body[key] = valueFor(field, ep);
    }
  }
  const p = String(ep.path);
  // Complete-registration follows the send-code/verify-code pair above, so
  // it must use the same email bound to the one-time verification token.
  if (ep.id === 4) Object.assign(body, { email: ctx.verificationEmail, username: `register_${process.pid}`, verifiedToken: ctx.verifiedToken, invite_code: "" });
  if (ep.id === 14) body.username = `profile_${process.pid}`;
  // OAuth authorization codes are bound to the state returned by auth-url.
  // The production endpoint deliberately rejects a code without that suffix;
  // keep the contract fixture on the same wire format as the captured client.
  if (ep.id === 40) Object.assign(body,{code:`contract-reauthorize#${ctx.reauthorizeState}`,pending_state:ctx.reauthorizeState});
  if (ep.id === 53) Object.assign(body,{session_key_count:2});
  if (ep.id === 54) {
    delete body.setup_token;
    body.oauth_flow = "login";
  }
  if (ep.id === 55) Object.assign(body,{code:`contract-new#${ctx.authorizationState}`,pending_state:ctx.authorizationState});
  if (ep.id === 56) Object.assign(body,{refresh_token:'contract-rt-import'});
  if (ep.id === 58) Object.assign(body,{session_keys:['sk-ant-sid-contract'],inference_backend:'docker'});
  if (ep.id === 6) Object.assign(body, { email: `password-${process.pid}@example.test`, username: `password_${process.pid}`, password: ctx.adminPassword, invite_code: "" });
  if (ep.id === 32 || ep.id === 33) body.plan_id = ctx.planId;
  if (ep.id === 148) Object.assign(body, { name: `Contract created plan ${process.pid}`, type: "quota", price: 0, currency: "CNY", quota_amount: 2, duration_days: null, max_concurrent: 1, enabled: true });
  if (ep.id === 185) Object.assign(body, {
    name: `Contract endpoint 185 channel ${process.pid}`,
    type: "webhook",
    preset: "custom",
    enabled: true,
    url: "http://127.0.0.1:9/endpoint-185",
    headers: {},
    body_template: JSON.stringify({ text: "{{alert_title}}" }),
  });
  if (ep.id === 81) body.ids = ctx.proxyIdDelete ? [ctx.proxyIdDelete] : [];
  if (ep.id === 98) body.ids = ctx.queueId ? [ctx.queueId] : [];
  if (ep.id === 141 || ep.id === 142) Object.assign(body, { plan_id: ctx.planId, balance: 1 });
  if (ep.id === 157) Object.assign(body, { user_id: ctx.userId, plan_id: ctx.planId, balance: 1 });
  if (ep.id === 34) body.out_trade_no = ctx.orderId;
  if (ep.id === 95) Object.assign(body, { session_keys: [], task_id: ctx.taskId });
  if (ep.id === 193) Object.assign(body, { url: "http://127.0.0.1:3100", index: "offline" });
  if (p.includes("/admin/system/gateway/workers")) body.workers = 2;
  if (p === "/admin/oauth-accounts/bulk-system-rewrite") Object.assign(body,{mode:"replace",enabled:true,rules:JSON.stringify({find:"fixture",replace:"saved"})});
  if (p.includes("/admin/settings/inbound-moderation")) Object.assign(body, { enabled: false, api_base_url: "http://127.0.0.1", model: "offline-model", endpoint: "/v1/moderations", policy_mode: "category_rules", contextual_relaxation_enabled: true, category_rules: {}, api_key: "", clear_api_key: false });
  if (ep.id === 257) Object.assign(body, { level: "warn", retention_days: 7 });
  // Verbatim expression/token example from the captured pricing form,
  // source/parts/330-Jte.js. Empty expressions cannot exercise the preview.
  if (ep.id === 250) Object.assign(body, {
    billing_expression: 'v1:len <= 100000 ? tier("standard", p*2+c*10) : tier("long", p*4+c*20)',
    tokens: { p: 100000, c: 1000, len: 100000, cr: 0, cc: 0, cc1h: 0 },
    // The form serializes P.request as undefined for this token-only input.
    // Do not retain the generic inventory fixture's empty string.
    request: undefined,
  });
  if (ep.id === 259) Object.assign(body, { granularity: "day", since: "2026-10-01", until: "2026-10-17", owner_user_id: null });
  if (ep.id === 239 || ep.id === 240) Object.assign(body, { claude_model: "claude-offline", openai_model: "gpt-offline" });
  if (p.includes("/admin/settings/request-log-categories")) Object.assign(body, { record_derived_requests: true, record_moderation_requests: true, record_message_requests: true });
  return body;
}

function parseInventory(markdown) {
  const match = markdown.match(/```json\s*([\s\S]*?)\s*```/);
  if (!match) throw new Error(`No JSON inventory block in ${INVENTORY_FILE}`);
  const inventory = JSON.parse(match[1]);
  // 235 endpoints from the 2026-10-09 census plus the 28 method/path pairs the
  // 2026-10-17 bundle added.  The count is exact on purpose: an endpoint that
  // silently disappears from the inventory would otherwise stop being tested.
  if (!Array.isArray(inventory.endpoints) || inventory.endpoints.length !== 263) {
    throw new Error(`Expected 263 endpoints, found ${inventory.endpoints?.length}`);
  }
  return inventory.endpoints;
}

async function waitForHealth() {
  const deadline = Date.now() + 15000;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch (error) { lastError = error; }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Server did not become healthy: ${lastError?.message || "timeout"}`);
}

async function startServer(overrides = {}) {
  child = spawn(process.execPath, [SERVER_FILE], {
    cwd: APP_ROOT,
    env: {
      ...process.env,
      ...upstream.env,
      ...runtimeController.env,
      STORAGE_BACKEND: "json",
      DATABASE_URL: "",
      REDIS_URL: "",
      HTTP_ACCESS_LOG_FILE: "",
      HOST,
      PORT: String(PORT),
      DATA_FILE,
      NODE_ENV: "test",
      OFFLINE_ADMIN_IDENTIFIER: ctx.adminIdentifier,
      OFFLINE_ADMIN_PASSWORD: ctx.adminPassword,
      OFFLINE_ADMIN_ROLE: "admin",
      ...overrides,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  await waitForHealth().catch((error) => { error.message += stderr ? `\n${stderr}` : ""; throw error; });
}

async function seedDataFile() {
  const state = emptyState();
  for (const [id, inference_backend] of [[ctx.dockerId, "docker"], [ctx.nativeId, "native"]]) {
    state.oauthAccounts.push({ id, name: id, provider: "anthropic", auth_kind: "oauth", inference_backend,
      status: "disabled", schedulable: false, created_at: now(), updated_at: now() });
  }
  state.logs.push(defaultLog({
    id: ctx.requestLogId,
    trace_id: `trace-${process.pid}`,
    user_id: "offline-admin",
    request_model: "contract-model",
    status_code: 200,
    status: "success",
    total_tokens: 3,
  }));
  await writeFile(DATA_FILE, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

async function stopServer() {
  if (!child || child.killed) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} resolve(); }, 3000);
    child.once("exit", () => { clearTimeout(timer); resolve(); });
    try { child.kill("SIGTERM"); } catch { clearTimeout(timer); resolve(); }
  });
  child = null;
}

async function call(method, pathname, body = undefined, useToken = true) {
  const headers = { accept: "application/json" };
  if (body !== undefined && method !== "GET" && method !== "HEAD") {
    headers["content-type"] = "application/json";
  }
  if (useToken && ctx.token) headers.authorization = `Bearer ${ctx.token}`;
  const response = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body === undefined || method === "GET" || method === "HEAD" ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  let parsed = text;
  try { parsed = text ? JSON.parse(text) : null; } catch {}
  const setCookie = response.headers.get("set-cookie");
  return { status: response.status, body: parsed, headers: response.headers, setCookie };
}

async function login() {
  const result = await call("POST", "/api/auth/admin-login", { identifier: ctx.adminIdentifier, password: ctx.adminPassword }, false);
  if (result.status < 200 || result.status >= 300 || !result.body?.accessToken) throw new Error(`admin login failed: ${result.status} ${short(result.body)}`);
  ctx.token = result.body.accessToken;
  return result;
}

function rememberId(target, body) {
  if (!body || typeof body !== "object") return null;
  return body.id || body.item?.id || body.account?.id || body.proxy?.id || body.vendor?.id || body.plan?.id || body.order?.id || body.rule?.id || body.channel?.id || body.delivery?.id || null;
}

async function createEntity(method, pathname, body, selector = rememberId) {
  const result = await call(method, pathname, body);
  const id = selector(null, result.body);
  if (!id || result.status < 200 || result.status >= 300) {
    throw new Error(`fixture create failed: ${method} ${pathname} -> ${result.status} ${short(result.body)}`);
  }
  return { result, id };
}

async function setup() {
  await login();
  let r;
  if (!ctx.userId) {
    r = await call("POST", "/api/auth/register-password", { email: ctx.userEmail, username: ctx.username, password: ctx.adminPassword });
    ctx.userId = r.body?.user?.id || r.body?.id || ctx.userId;
    ctx.userToken = r.body?.accessToken || null;
  }
  r = await call("POST", "/api/clients", { name: `Contract client ${process.pid}` });
  ctx.clientId = rememberId(null, r.body) || ctx.clientId;
  ctx.clientToken = r.body?.token || ctx.clientToken;
  r = await call("POST", "/api/clients", { name: `Contract delete client ${process.pid}` });
  ctx.clientIdDelete = rememberId(null, r.body) || ctx.clientIdDelete;
  r = await call("GET", "/api/groups");
  ctx.defaultGroupId = r.body?.items?.[0]?.id || r.body?.[0]?.id || null;
  r = await call("POST", "/api/admin/groups", { name: `Contract group ${process.pid}`, description: "contract test", cost_multiplier: 1 });
  ctx.groupId = rememberId(null, r.body) || ctx.groupId || ctx.defaultGroupId;
  r = await call("POST", "/api/admin/groups", { name: `Contract delete group ${process.pid}`, description: "contract test", cost_multiplier: 1 });
  ctx.groupIdDelete = rememberId(null, r.body) || ctx.groupIdDelete;
  const plan = await createEntity("POST", "/api/admin/plans", { name: `Contract free quota ${process.pid}`, type: "quota", price: 0, currency: "CNY", quota_amount: 5, duration_days: null, max_concurrent: 1, enabled: true });
  ctx.planId = plan.id;
  const deletePlan = await createEntity("POST", "/api/admin/plans", { name: `Contract removable plan ${process.pid}`, type: "quota", price: 0, currency: "CNY", quota_amount: 1, duration_days: null, max_concurrent: 1, enabled: true });
  ctx.planIdDelete = deletePlan.id;
  const poolPlan = await createEntity("POST", "/api/admin/plans", { name: `Contract pool plan ${process.pid}`, type: "pool", subtype: "monthly", price: 0, currency: "CNY", duration_days: 30, max_concurrent: 1, enabled: true });
  ctx.planPoolId = poolPlan.id;
  const fixtureUserIds = [];
  for (const suffix of ["patch", "delete-one", "delete-two"]) {
    const createdUser = await call("POST", "/api/auth/register-password", { email: `contract-${suffix}-${process.pid}@example.test`, username: `contract_${suffix}_${process.pid}`, password: ctx.adminPassword });
    const id = createdUser.body?.user?.id || createdUser.body?.id;
    if (createdUser.status < 200 || createdUser.status >= 300 || !id) throw new Error(`subscription fixture user failed: ${createdUser.status} ${short(createdUser.body)}`);
    fixtureUserIds.push(id);
  }
  const patchSubscription = await createEntity("POST", `/api/admin/users/${fixtureUserIds[0]}/subscriptions`, { plan_id: ctx.planId, balance: 3 });
  const deleteSubscriptionOne = await createEntity("POST", `/api/admin/users/${fixtureUserIds[1]}/subscriptions`, { plan_id: ctx.planId, balance: 3 });
  const deleteSubscriptionTwo = await createEntity("POST", `/api/admin/users/${fixtureUserIds[2]}/subscriptions`, { plan_id: ctx.planId, balance: 3 });
  ctx.subscriptionId = patchSubscription.id;
  ctx.subscriptionIdDelete1 = deleteSubscriptionOne.id;
  ctx.subscriptionIdDelete2 = deleteSubscriptionTwo.id;
  const freeOrder = await call("POST", "/api/subscription/subscribe", { plan_id: ctx.planId, pay_type: "alipay" });
  if (freeOrder.status !== 201 || !freeOrder.body?.order?.out_trade_no) throw new Error(`subscription order fixture failed: ${freeOrder.status} ${short(freeOrder.body)}`);
  ctx.orderId = freeOrder.body.order.out_trade_no;
  const campaign = await createEntity("POST", "/api/admin/campaigns", { name: `Contract campaign ${process.pid}`, status: "active", codes_per_user: 1 });
  ctx.campaignId = campaign.id;
  const campaignDelete = await createEntity("POST", "/api/admin/campaigns", { name: `Contract delete campaign ${process.pid}`, status: "active", codes_per_user: 1 });
  ctx.campaignIdDelete = campaignDelete.id;
  r = await call("POST", "/api/admin/oauth-accounts/import-token", { access_token: "contract-primary-token", refresh_token: "contract-primary-refresh", name: `Contract OAuth ${process.pid}`, provider: "anthropic", auth_kind: "oauth", status: "active" });
  ctx.oauthId = rememberId(null, r.body) || ctx.oauthId;
  r = await call("POST", "/api/admin/oauth-accounts/import-token", { access_token: "contract-delete-token", refresh_token: "contract-delete-refresh", name: `Contract delete OAuth ${process.pid}`, provider: "anthropic", auth_kind: "oauth", status: "active" });
  ctx.oauthIdDelete = rememberId(null, r.body) || ctx.oauthIdDelete;
  r = await call("POST", "/api/admin/oauth-accounts/import-token", { access_token: "contract-bulk-delete-token", refresh_token: "contract-bulk-delete-refresh", name: `Contract bulk-delete OAuth ${process.pid}`, provider: "anthropic", auth_kind: "oauth", status: "active" });
  ctx.oauthBulkDeleteId = rememberId(null, r.body) || ctx.oauthBulkDeleteId;
  r = await call("POST", "/api/admin/outbound-proxies", { name: `Contract proxy ${process.pid}`, url: "http://127.0.0.1:9", status: "active" });
  ctx.proxyId = rememberId(null, r.body) || ctx.proxyId;
  r = await call("POST", "/api/admin/outbound-proxies", { name: `Contract delete proxy ${process.pid}`, url: "http://127.0.0.1:10", status: "active" });
  ctx.proxyIdDelete = rememberId(null, r.body) || ctx.proxyIdDelete;
  r = await call("POST", "/api/admin/account-policy-templates", { name: `Contract policy ${process.pid}`, description: null, group_ids: [], policy: { account_type: "max", max_rpm: 60 }, account_options: {} });
  ctx.policyId = rememberId(null, r.body) || ctx.policyId;
  r = await call("POST", "/api/admin/account-policy-templates", { name: `Contract delete policy ${process.pid}`, description: null, group_ids: [], policy: { account_type: "max", max_rpm: 60 }, account_options: {} });
  ctx.policyIdDelete = rememberId(null, r.body) || ctx.policyIdDelete;
  r = await call("POST", "/api/admin/cc-disguise-templates", { name: `Contract disguise ${process.pid}`, config: {}, is_default: false });
  ctx.disguiseId = rememberId(null, r.body) || ctx.disguiseId;
  r = await call("POST", "/api/admin/tls-profiles", { name: `Contract TLS ${process.pid}`, config: {}, is_default: false });
  ctx.tlsId = rememberId(null, r.body) || ctx.tlsId;
  r = await call("POST", "/api/admin/vendors", { username: `contract_vendor_${process.pid}`, email: `vendor-${process.pid}@example.test`, password: ctx.vendorPassword });
  ctx.vendorId = rememberId(null, r.body) || ctx.vendorId;
  r = await call("POST", "/api/admin/vendors", { username: `contract_delete_vendor_${process.pid}`, email: `vendor-delete-${process.pid}@example.test`, password: ctx.vendorPassword });
  ctx.vendorIdDelete = rememberId(null, r.body) || ctx.vendorIdDelete;
  r = await call("POST", "/api/admin/invoices/model-pricing", { model_pattern: `contract-${process.pid}-*`, input_mtok: 1, output_mtok: 1, cache_read_mtok: 1, cache_write_mtok: 1, effective_from: now() });
  ctx.pricingId = rememberId(null, r.body) || `pricing-contract-${process.pid}`;
  r = await call("POST", "/api/admin/invoices/model-pricing", { model_pattern: `contract-delete-${process.pid}-*`, input_mtok: 1, output_mtok: 1, cache_read_mtok: 1, cache_write_mtok: 1, effective_from: now() });
  ctx.pricingIdDelete = rememberId(null, r.body) || `pricing-delete-contract-${process.pid}`;
  const rule = await createEntity("POST", "/api/admin/alerts/rules", { name: `Contract rule ${process.pid}`, enabled: true });
  ctx.alertRuleId = rule.id;
  const ruleDelete = await createEntity("POST", "/api/admin/alerts/rules", { name: `Contract delete rule ${process.pid}`, enabled: true });
  ctx.alertRuleIdDelete = ruleDelete.id;
  const ruleAck = await createEntity("POST", "/api/admin/alerts/rules", { name: `Contract ack rule ${process.pid}`, enabled: true });
  ctx.alertRuleIdAck = ruleAck.id;
  const channel = await createEntity("POST", "/api/admin/alerts/channels", {
    name: `Contract channel ${process.pid}`,
    type: "webhook",
    preset: "custom",
    enabled: true,
    url: "http://127.0.0.1:9/webhook",
    headers: {},
    body_template: JSON.stringify({ text: "{{alert_title}}" }),
  });
  ctx.alertChannelId = channel.id;
  const channelDelete = await createEntity("POST", "/api/admin/alerts/channels", {
    name: `Contract delete channel ${process.pid}`,
    type: "webhook",
    preset: "custom",
    enabled: true,
    url: "http://127.0.0.1:9/delete-webhook",
    headers: {},
    body_template: JSON.stringify({ text: "{{alert_title}}" }),
  });
  ctx.alertChannelIdDelete = channelDelete.id;
  const delivery = await createEntity("POST", "/api/admin/alerts/deliveries", { name: `Contract delivery ${process.pid}`, channel_id: ctx.alertChannelId, rule_id: ctx.alertRuleId, status: "failed" });
  ctx.alertDeliveryId = delivery.id;
  const task = await createEntity("POST", "/api/admin/sk-onboarding/tasks", { name: `Contract onboarding task ${process.pid}`, enabled: true });
  ctx.taskId = task.id;
  const queueRows = await call("POST", "/api/admin/sk-onboarding/queue", { session_keys: [`contract-primary-${process.pid}`, `contract-delete-${process.pid}`, `contract-config-${process.pid}`], task_id: ctx.taskId });
  if (queueRows.status < 200 || queueRows.status >= 300) throw new Error(`fixture create failed: onboarding queue -> ${queueRows.status} ${short(queueRows.body)}`);
  const queueList = await call("GET", "/api/admin/sk-onboarding/queue?page_size=100");
  const queueItems = Array.isArray(queueList.body?.items) ? queueList.body.items : [];
  ctx.queueId = queueItems[0]?.id || null;
  ctx.queueIdDelete = queueItems[1]?.id || null;
  ctx.queueIdConfig = queueItems[2]?.id || null;
  if (!ctx.queueId || !ctx.queueIdDelete || !ctx.queueIdConfig) throw new Error(`fixture create failed: queue IDs ${short(queueList.body)}`);
  const bulkRefresh = await call("POST", "/api/admin/oauth-accounts/bulk-refresh", { account_ids: [ctx.oauthId], include_disabled: false, force: false });
  ctx.bulkRefreshRunId = bulkRefresh.body?.run_id || ctx.bulkRefreshRunId;
  const bulkInference = await call("POST", "/api/admin/oauth-accounts/bulk-inference-backend", { account_ids: [ctx.oauthId], target_backend: "docker" });
  ctx.bulkInferenceRunId = bulkInference.body?.run_id || ctx.bulkInferenceRunId;
  if (!ctx.userId) ctx.userId = `offline-user-${process.pid}`;
  if (!ctx.clientId) ctx.clientId = `client-contract-${process.pid}`;
  if (!ctx.clientIdDelete) ctx.clientIdDelete = `client-delete-contract-${process.pid}`;
  if (!ctx.groupId) ctx.groupId = ctx.defaultGroupId || `group-contract-${process.pid}`;
  if (!ctx.planId) throw new Error("billing fixtures must create a real plan");
  if (!ctx.oauthId) ctx.oauthId = `oauth-contract-${process.pid}`;
  if (!ctx.proxyId) ctx.proxyId = `proxy-contract-${process.pid}`;
  if (!ctx.policyId) ctx.policyId = `policy-contract-${process.pid}`;
  if (!ctx.disguiseId) ctx.disguiseId = `disguise-contract-${process.pid}`;
  if (!ctx.tlsId) ctx.tlsId = `tls-contract-${process.pid}`;
  if (!ctx.vendorId) ctx.vendorId = `vendor-contract-${process.pid}`;
  if (!ctx.bulkRefreshRunId) ctx.bulkRefreshRunId = "offline-refresh";
  if (!ctx.bulkInferenceRunId) ctx.bulkInferenceRunId = "offline-inference";
}

async function stateCheck(label, method, pathname, body, predicate) {
  const result = await call(method, pathname, body);
  const ok = result.status >= 200 && result.status < 300 && (!predicate || predicate(result.body));
  checks.push({ label, status: result.status, ok, body: short(result.body) });
  if (!ok) failed.push({ id: `check:${label}`, method, path: pathname, status: result.status, body: short(result.body) });
  return result;
}

function recordCheck(label, ok, detail) {
  checks.push({ label, ok, status: detail.status ?? "local", body: short(detail) });
  if (!ok) failed.push({ id: `check:${label}`, method: "-", path: "-", status: detail.status ?? "ERR", body: short(detail) });
}

async function exactCheck(label, method, pathname, expectedStatus, predicate) {
  const result = await call(method, pathname);
  recordCheck(label, result.status === expectedStatus && predicate(result.body), result);
}

async function verifyRuntimeBoundary() {
  const base = `/api/admin/docker-console/${ctx.dockerId}`;
  const accountPath = `/v1/accounts/${ctx.dockerHash}`;
  const operations = runtimeController.calls.filter(row => row.path.startsWith(accountPath));
  const expected = [
    ["GET", accountPath], ["POST", `${accountPath}/restart`], ["POST", `${accountPath}/remove`],
    ["POST", `${accountPath}/restart`], ["GET", `${accountPath}/logs`], ["GET", `${accountPath}/logs`],
  ];
  recordCheck("runtime controller authenticated operation chain", operations.length === expected.length
    && operations.every((row, index) => row.method === expected[index][0] && row.path === expected[index][1]
      && row.authenticated && !row.authorizationPresent), { operations });
  recordCheck("runtime controller log query forwarding", operations[4]?.query.tail === "1000"
    && operations[5]?.query.tail === "1000" && operations[5]?.query.cursor === "0"
    && !Object.hasOwn(operations[4]?.query || {}, "session"), { queries: operations.slice(4).map(row => row.query) });
  const beforeRejectedRequests = runtimeController.calls.length;
  await exactCheck("runtime unknown account rejected", "GET", "/api/admin/docker-console/missing-contract-account/sessions", 404, b => b.error === "Account not found");
  await exactCheck("runtime native account rejected", "GET", `/api/admin/docker-console/${ctx.nativeId}/sessions`, 409, b => b.error === "runtime_not_docker");
  await exactCheck("runtime wrong session index rejected", "POST", `${base}/sessions/99/restart`, 404, b => b.error === "session_not_found");
  await exactCheck("runtime foreign log session rejected", "GET", `${base}/logs/logs?session=account-other`, 400, b => b.error === "session_required");
  await exactCheck("runtime unsupported log stream rejected", "GET", `${base}/logs/wire?session=${ctx.dockerSessionId}`, 409, b => b.error === "log_stream_unsupported");
  await exactCheck("runtime unknown log stream rejected", "GET", `${base}/logs/unknown?session=${ctx.dockerSessionId}`, 404, b => b.error === "log_stream_not_found");
  if (!ctx.userToken) throw new Error("Non-admin runtime boundary requires a real fixture user token");
  const adminToken = ctx.token;
  try {
    ctx.token = ctx.userToken;
    await exactCheck("runtime non-admin rejected", "POST", `${base}/container/restart`, 403, b => b.error === "forbidden");
  } finally { ctx.token = adminToken; }
  recordCheck("runtime rejected operations never reach controller", runtimeController.calls.length === beforeRejectedRequests,
    { before: beforeRejectedRequests, after: runtimeController.calls.length });
  await exactCheck("runtime missing log entry rejected", "GET", `${base}/logs/logs/999?session=${ctx.dockerSessionId}`, 404, b => b.error === "log_entry_not_found");
  const beforeUnavailable = runtimeController.calls.length;
  await stopServer();
  await startServer({ ACCOUNT_RUNTIME_CONTROLLER_URL: "", ACCOUNT_RUNTIME_CONTROL_TOKEN: "", ACCOUNT_RUNTIME_CONTROL_TOKEN_FILE: `${DATA_FILE}.missing-token` });
  for (const [method, suffix] of [["GET", "sessions"], ["POST", "sessions/0/restart"], ["POST", "sessions/0/remove"], ["POST", "container/restart"], ["GET", `logs/logs?session=${ctx.dockerSessionId}`]]) {
    await exactCheck(`runtime missing dependency ${method} ${suffix}`, method, `${base}/${suffix}`, 503, b => b.error === "account_runtime_unavailable");
  }
  recordCheck("runtime absent dependency never calls controller", runtimeController.calls.length === beforeUnavailable,
    { before: beforeUnavailable, after: runtimeController.calls.length });
}

async function verifyWrites() {
  await stateCheck("client create/read", "GET", `/api/clients/${encodeURIComponent(ctx.clientId)}`, undefined, (b) => b && String(b.name || "").includes("Contract client"));
  await stateCheck("group create/read", "GET", `/api/admin/groups/${encodeURIComponent(ctx.groupId)}`, undefined, (b) => b && b.id === ctx.groupId);
  await stateCheck("oauth create/read", "GET", `/api/admin/oauth-accounts/${encodeURIComponent(ctx.oauthId)}`, undefined, (b) => b && (b.id === ctx.oauthId || b.account?.id === ctx.oauthId));
  await stateCheck("proxy create/read", "GET", `/api/admin/outbound-proxies/${encodeURIComponent(ctx.proxyId)}`, undefined, (b) => b && b.id === ctx.proxyId);
  await stateCheck("policy create/read", "GET", `/api/admin/account-policy-templates/${encodeURIComponent(ctx.policyId)}`, undefined, (b) => b && b.id === ctx.policyId);
  await stateCheck("disguise create/read", "GET", `/api/admin/cc-disguise-templates/${encodeURIComponent(ctx.disguiseId)}`, undefined, (b) => b && b.id === ctx.disguiseId);
  await stateCheck("tls create/read", "GET", `/api/admin/tls-profiles/${encodeURIComponent(ctx.tlsId)}`, undefined, (b) => b && b.id === ctx.tlsId);
  await stateCheck("settings write/read", "PUT", "/api/admin/settings/contract_test_key", { value: "contract-value" }, (b) => b && b.key === "contract_test_key" && b.value === "contract-value");
  await stateCheck("workers write/read", "POST", "/api/admin/system/gateway/workers", { workers: 2 }, (b) => b && b.workers === 2);
  await stateCheck("workers persisted", "GET", "/api/admin/system/gateway/workers", undefined, (b) => b && b.workers === 2);
  // Shape guard for the accounts page: index-CSkK2mlg.js:45879/45883 read
  // E.pool.available_accounts and E.own.available_accounts, and a flat payload
  // throws "Cannot read properties of undefined (reading 'available_accounts')",
  // which unmounts every route that renders through /admin/accounts.
  await stateCheck("pool-summary nested contract", "GET", "/api/admin/oauth-accounts/pool-summary", undefined, (b) => Boolean(b) && typeof b.global?.concurrent === "number" && typeof b.global?.available_accounts === "number" && typeof b.own?.concurrent === "number" && typeof b.own?.available_accounts === "number" && typeof b.pool?.available_accounts === "number" && typeof b.can_view_pool_accounts === "boolean");
}

async function runEndpoint(ep) {
  const method = String(ep.method || "GET").toUpperCase();
  methodCounts[method] = (methodCounts[method] || 0) + 1;
  if (ep.id === 252) {
    let latest = await call('GET', '/api/admin/outbound-proxies/test-runs/latest');
    if (latest.body?.run?.id && ['queued', 'running', 'cancelling'].includes(latest.body.run.status)) {
      await call('POST', `/api/admin/outbound-proxies/test-runs/${latest.body.run.id}/cancel`, {});
      for (let attempt = 0; attempt < 100; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 25));
        latest = await call('GET', `/api/admin/outbound-proxies/test-runs/${latest.body.run.id}?limit=1`);
        if (!['queued', 'running', 'cancelling'].includes(latest.body?.run?.status)) break;
      }
    }
    if (latest.body?.run?.id) ctx.testRunId = latest.body.run.id;
    else {
      const started = await call('POST', '/api/admin/outbound-proxies/test-runs', { scope: 'selected', proxy_ids: [], mode: 'connectivity', concurrency: 1 });
      if (started.status !== 202 || !started.body?.run?.id) throw Error(`proxy task fixture failed: ${started.status} ${short(started.body)}`);
      ctx.testRunId = started.body.run.id;
    }
  }
  const pathname = endpointPath(ep);
  const requestPath = pathname.startsWith("/api/") ? pathname : `/api${pathname}`;
  const body = method === "GET" || method === "HEAD" || method === "DELETE" ? undefined : requestBody(ep);
  let result;
  try {
    result = await call(method, requestPath, body);
    if (ep.id === 260) {
      for (let attempt = 0; attempt < 100 && ['queued', 'running'].includes(result.body?.task?.status); attempt++) {
        await new Promise(resolve => setTimeout(resolve, 25));
        result = await call(method, requestPath, body);
      }
    }
  } catch (error) {
    const row = { id: ep.id, method, path: ep.path, resolved: requestPath, status: "ERR", body: error.message };
    failed.push(row);
    return row;
  }
  const row = { id: ep.id, method, path: ep.path, resolved: requestPath, status: result.status, body: short(result.body) };
  const expectedStatus = Number(ep.expected_status ?? 0);
  const statusOk = expectedStatus ? result.status === expectedStatus : result.status >= 200 && result.status < 300;
  if (statusOk) passed.push(row);
  else {
    non2xx.push(row);
    const expectedCredentialDisabled = ep.id === 57 && result.status === 404 && result.body?.error === 'feature_disabled';
    if (!expectedCredentialDisabled) failed.push({ ...row, body: `${row.body} (expected ${expectedStatus || "2xx"})` });
  }
  if (ep.id === 2 && result.body?.code) ctx.verificationCode = String(result.body.code);
  if ([39,54].includes(ep.id) && result.body?.state) {
    ctx[ep.id===39?'reauthorizeState':'authorizationState']=result.body.state;
    upstream.challenges.set(result.body.state,new URL(result.body.url).searchParams.get('code_challenge'));
  }
  if (ep.id === 3 && result.body?.verifiedToken) ctx.verifiedToken = result.body.verifiedToken;
  if (ep.id === 4 && result.body?.user?.id) ctx.userId = result.body.user.id;
  if (ep.id === 5 || ep.id === 10) {
    if (result.body?.accessToken) ctx.token = result.body.accessToken;
  }
  if (ep.id === 7) await login();
  const fieldCheck = FIELD_CHECKS[ep.id];
  if (fieldCheck) {
    let ok = false;
    try { ok = fieldCheck(result.body ?? {}) === true; } catch { ok = false; }
    checks.push({ ok, label: `fields(${ep.id} ${method} ${ep.path})`, status: result.status, body: short(result.body) });
    if (!ok) fieldFailed.push({ id: ep.id, method, path: ep.path, status: result.status, body: short(result.body) });
  }
  if (ep.id === 259 && result.body?.task?.id) ctx.vendorUsageQueryId = result.body.task.id;
  return row;
}

function printReport(endpoints) {
  console.log("\n=== API CONTRACT TEST ===");
  console.log(`inventory=${endpoints.length} base=${BASE} data=${DATA_FILE}`);
  console.log(`methods=${Object.entries(methodCounts).map(([k, v]) => `${k}:${v}`).join(" ")}`);
  console.log(`passed=${passed.length} failed=${failed.length} non2xx=${non2xx.length} state_checks=${checks.filter((x) => x.ok).length}/${checks.length}`);
  console.log(`expected_negative=${non2xx.filter((row) => !failed.some((failure) => failure.id === row.id)).length} field_failed=${fieldFailed.length}`);
  console.log("\nPASS (expected status):");
  for (const row of passed) console.log(`  [${row.id}] ${row.method} ${row.path} -> ${row.status}`);
  console.log("\nEXPECTED NEGATIVE CHECKS:");
  for (const row of non2xx.filter((row) => !failed.some((failure) => failure.id === row.id))) console.log(`  [${row.id}] ${row.method} ${row.path} -> ${row.status} ${row.body}`);
  console.log("\nFAIL / NON-2XX:");
  if (!failed.length) console.log("  (none)");
  for (const row of failed) console.log(`  [${row.id}] ${row.method} ${row.path} -> ${row.status} ${row.body || ""}${row.resolved ? ` [${row.resolved}]` : ""}`);
  console.log("\nFIELD CONTRACT FAILURES:");
  if (!fieldFailed.length) console.log("  (none)");
  for (const row of fieldFailed) console.log(`  [${row.id}] ${row.method} ${row.path} -> ${row.status} ${row.body}`);
  console.log("\nSTATE CHECKS:");
  for (const row of checks) console.log(`  ${row.ok ? "PASS" : "FAIL"} ${row.label} -> ${row.status} ${row.body}`);
}

let exitCode = 0;
let endpoints = [];
try {
  endpoints = parseInventory(await readFile(INVENTORY_FILE, "utf8"));
  await seedDataFile();
  await startServer();
  // The first three public auth calls establish the one-time token consumed by
  // complete-register (endpoint 4).  Prepare the rest of the fixture only
  // after that token-bound transition has completed.
  for (const endpoint of endpoints.filter((item) => item.id <= 3)) await runEndpoint(endpoint);
  await setup();
  await verifyWrites();
  for (const endpoint of endpoints.filter((item) => item.id > 3)) await runEndpoint(endpoint);
  await verifyRuntimeBoundary();
  exitCode = failed.length || fieldFailed.length ? 1 : 0;
} catch (error) {
  exitCode = 1;
  failed.push({ id: "harness", method: "-", path: "-", status: "ERR", body: error.stack || error.message });
} finally {
  await stopServer();
  await upstream.close();
  await runtimeController.close();
  for (const filename of [DATA_FILE, `${DATA_FILE}.bak`, `${DATA_FILE}.lock`]) {
    try { if (existsSync(filename)) await unlink(filename); } catch {}
  }
  printReport(endpoints);
}
process.exitCode = exitCode;
