import type { ModerationRecord, CategoryRule, ModerationConfig, ModerationStore, ModerationRunOptions } from './moderation-contracts.js';
const record = (value: unknown) => value as ModerationRecord;
const failure = (value: unknown) => value as { message?: unknown } | null | undefined;
type ConfigError = Error & {code: string; status: number};
import { makeId, nowIso } from "./schema.js";
import { kafkaPublishEvent, openSecret, sealSecret } from "./integrations.js";
import { transportRequest } from "./proxy-transport.js";

export const MODERATION_CATEGORIES = Object.freeze([
  "harassment",
  "harassment/threatening",
  "hate",
  "hate/threatening",
  "illicit",
  "illicit/violent",
  "self-harm",
  "self-harm/intent",
  "self-harm/instructions",
  "sexual",
  "sexual/minors",
  "violence",
  "violence/graphic",
]);

// The shipped setting calls this "历史工具与搜索结果仅执行高风险分类".  The
// provider's slash-qualified threat/instruction/minor/graphic classes are the
// high-risk subset; ordinary broad classes remain governed for user text.
export const CONTEXTUAL_HIGH_RISK_CATEGORIES = Object.freeze(new Set([
  "harassment/threatening",
  "hate/threatening",
  "illicit/violent",
  "self-harm/intent",
  "self-harm/instructions",
  "sexual/minors",
  "violence/graphic",
]));

export const DEFAULT_CATEGORY_RULES = Object.freeze(Object.fromEntries(
  MODERATION_CATEGORIES.map((category) => [category, { action: category === "violence" ? "log" : "block", threshold: null }]),
));

export const DEFAULT_INBOUND_MODERATION = Object.freeze({
  enabled: false,
  api_base_url: "https://api.openai.com",
  endpoint: "/v1/moderations",
  model: "omni-moderation-latest",
  has_api_key: false,
  api_key_mask: null,
  policy_mode: "category_rules",
  contextual_relaxation_enabled: true,
  category_rules: DEFAULT_CATEGORY_RULES,
  updated_at: null,
});

const SECRET_KEYS = new Set(["api_key", "api_key_enc"]);

function clone<T>(value: T): T {
  return value === undefined ? value : structuredClone(value);
}

function bool(value: unknown, fallback = false) {
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

function validHttpUrl(value: unknown) {
  try {
    const parsed = new URL(String(value));
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function maskSecret(value: unknown) {
  const text = String(value || "");
  if (!text) return null;
  if (text.length <= 8) return "••••••••";
  return `${text.slice(0, 3)}••••${text.slice(-3)}`;
}

function normalizeRules(value: unknown) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? record(value) : {};
  const rules: Record<string, CategoryRule> = {};
  for (const category of MODERATION_CATEGORIES) {
    const input = source[category] && typeof source[category] === "object" ? record(source[category]) : {};
    const threshold = input.threshold === null || input.threshold === "" || input.threshold === undefined ? null : Number(input.threshold);
    rules[category] = {
      action: input.action === "log" ? "log" : "block",
      threshold: threshold === null || !Number.isFinite(threshold) ? null : Math.min(1, Math.max(0, threshold)),
    };
  }
  return rules;
}

export function normalizeInboundModeration(value: unknown = {}): ModerationConfig {
  const source = value && typeof value === "object" && !Array.isArray(value) ? record(value) : {};
  const apiKey = typeof source.api_key === "string" ? source.api_key.trim() : "";
  const apiKeyEnc = typeof source.api_key_enc === "string" && source.api_key_enc.startsWith("v1.") ? source.api_key_enc : null;
  const existingSecret = apiKeyEnc ? openSecret(apiKeyEnc) : null;
  const effectiveSecret = apiKey || existingSecret || "";
  return {
    enabled: bool(source.enabled, DEFAULT_INBOUND_MODERATION.enabled),
    api_base_url: String(source.api_base_url ?? DEFAULT_INBOUND_MODERATION.api_base_url).trim(),
    endpoint: String(source.endpoint ?? DEFAULT_INBOUND_MODERATION.endpoint).trim() || DEFAULT_INBOUND_MODERATION.endpoint,
    model: String(source.model ?? DEFAULT_INBOUND_MODERATION.model).trim() || DEFAULT_INBOUND_MODERATION.model,
    api_key_enc: apiKey ? (sealSecret(apiKey) || null) : apiKeyEnc,
    has_api_key: Boolean(effectiveSecret),
    api_key_mask: maskSecret(effectiveSecret),
    policy_mode: source.policy_mode === "provider_flagged" ? "provider_flagged" : "category_rules",
    contextual_relaxation_enabled: bool(source.contextual_relaxation_enabled, DEFAULT_INBOUND_MODERATION.contextual_relaxation_enabled),
    category_rules: normalizeRules(source.category_rules),
    updated_at: source.updated_at || null,
  };
}

export function publicInboundModeration(value: unknown = {}) {
  const normalized = normalizeInboundModeration(value);
  const { api_key_enc: _apiKeyEnc, api_key: _apiKey, ...safe } = normalized;
  return safe;
}

export function validateInboundPatch(body: unknown = {}, old: unknown = {}) {
  const input = body && typeof body === "object" && !Array.isArray(body) ? record(body) : {};
  const current = normalizeInboundModeration(old);
  const next = normalizeInboundModeration({ ...current, ...input });
  if (!validHttpUrl(next.api_base_url)) {
    const error = new Error("API Base URL must be an http or https URL") as ConfigError;
    error.code = "invalid_api_base_url";
    error.status = 400;
    throw error;
  }
  if (!/^\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]*$/.test(next.endpoint)) {
    const error = new Error("审核端点必须是绝对路径") as ConfigError;
    error.code = "invalid_moderation_endpoint";
    error.status = 400;
    throw error;
  }
  if (next.enabled && !next.has_api_key) {
    const error = new Error("启用进入请求审核前请先配置 API Key") as ConfigError;
    error.code = "moderation_api_key_required";
    error.status = 400;
    throw error;
  }
  if (!["category_rules", "provider_flagged"].includes(next.policy_mode)) {
    const error = new Error("无效的审核分类策略") as ConfigError;
    error.code = "invalid_policy_mode";
    error.status = 400;
    throw error;
  }
  return next;
}

export function moderationTextParts(payload: unknown = {}) {
  const parts: Array<{text: string; context: string}> = [];
  const messages = Array.isArray((payload as ModerationRecord | null | undefined)?.messages) ? record(payload).messages as unknown[] : [];
  const walk = (value: unknown, context = "user"): void => {
    if (typeof value === "string") {
      if (value.trim()) parts.push({ text: value, context });
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, context);
      return;
    }
    if (!value || typeof value !== "object") return;
    const node = record(value);
    const type = String(node.type || "");
    if (type === "text" && typeof node.text === "string") walk(node.text, context);
    else if (["tool_result", "search_result", "web_search_result"].includes(type)) walk(node.content ?? node.text ?? node.result, type);
    else if (node.content !== undefined && ["user", "tool_result", "search_result"].includes(context)) walk(node.content, context);
  };
  for (const message of messages) {
    if ((message as ModerationRecord | null)?.role !== "user") continue;
    walk(record(message).content, "user");
  }
  return parts;
}

function resultCategories(result: ModerationRecord = {}) {
  const categories = result.categories && typeof result.categories === "object" ? record(result.categories) : {};
  const scores = result.category_scores && typeof result.category_scores === "object" ? record(result.category_scores) : {};
  const flagged: Array<{category: string; flagged: boolean; score: number | null}> = [];
  for (const category of MODERATION_CATEGORIES) {
    const value = categories[category];
    const score = Number(scores[category]);
    if (value === true || Number.isFinite(score)) flagged.push({ category, flagged: value === true, score: Number.isFinite(score) ? score : null });
  }
  return flagged;
}

async function persistModeration(store: ModerationStore | null | undefined, row: ModerationRecord) {
  if (!store) return;
  try {
    if (typeof store.insert === "function") {
      await store.insert("moderationLogs", row);
      return;
    }
    if (typeof store.transact === "function") await store.transact((state) => {
      if (!Array.isArray(state.moderationLogs)) state.moderationLogs = [];
      state.moderationLogs.push(clone(row));
    });
  } catch {
    // Observability must never turn a user request into a second failure.
  }
}

function safeUpstreamResult(body: {results?: unknown[]} | null | undefined) {
  if (!Array.isArray(body?.results) || body.results.length !== 1) return null;
  const result = body.results[0] as ModerationRecord | null | undefined;
  if (!result || typeof result !== "object") return null;
  const categories = result.categories && typeof result.categories === "object" ? record(result.categories) : {};
  const scores = result.category_scores && typeof result.category_scores === "object" ? record(result.category_scores) : {};
  return {
    flagged: result.flagged === true,
    categories: Object.fromEntries(MODERATION_CATEGORIES.filter((key) => Object.hasOwn(categories, key)).map((key) => [key, Boolean(categories[key])])),
    category_scores: Object.fromEntries(MODERATION_CATEGORIES.filter((key) => Number.isFinite(Number(scores[key]))).map((key) => [key, Number(scores[key])])),
  };
}

/** Execute one OpenAI-compatible moderation request and persist safe metadata. */
export async function runInboundModeration({ store, config, payload, traceId, client, model, timeoutMs = 5000, fetchImpl = null, recordLogs = true }: ModerationRunOptions = {}) {
  const normalized = normalizeInboundModeration(config);
  const parts = moderationTextParts(payload);
  const contextualOnly = parts.length > 0 && parts.every((part) => part.context !== "user");
  const base = {
    id: makeId("moderation_"),
    trace_id: traceId || makeId("trace_"),
    created_at: nowIso(),
    client_id: client?.id || null,
    client_name: client?.name || null,
    model: normalized.model || model || null,
    decision: "error",
    flagged: false,
    matched_categories: [],
    categories: [],
    policy_reason: null,
    latency_ms: 0,
    upstream_status: null,
    cache_hit: false,
    error_code: null,
  };
  if (!normalized.enabled) return { ok: true, skipped: true, decision: "allow", flagged: false, matched_categories: [] };
  if (!parts.length) return { ok: true, skipped: true, decision: "allow", flagged: false, matched_categories: [] };
  const secret = normalized.api_key_enc ? openSecret(normalized.api_key_enc) : null;
  if (!secret || !validHttpUrl(normalized.api_base_url)) {
    const row = { ...base, error_code: "moderation_unavailable", policy_reason: "configuration_missing" };
    if (recordLogs) await persistModeration(store, row);
    await kafkaPublishEvent("moderation", row).catch(() => undefined);
    return { ok: false, blocked: true, status: 503, code: "moderation_unavailable", error: "审核上游未配置", row };
  }
  const endpoint = new URL(normalized.endpoint, `${normalized.api_base_url.replace(/\/$/, "")}/`).toString();
  const started = Date.now();
  let response;
  let body: {results?: unknown[]} | null;
  try {
    const request = { method: "POST", headers: { accept: "application/json", "content-type": "application/json", authorization: `Bearer ${secret}` }, body: JSON.stringify({ model: normalized.model, input: parts.map((part) => part.text).join("\n") }) };
    response = fetchImpl ? await fetchImpl(endpoint, { ...request, signal: AbortSignal.timeout(timeoutMs) }) : await transportRequest(endpoint, request, timeoutMs);
    const text = await response.text();
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  } catch (cause) {
    const code = /timeout|abort/i.test(String(failure(cause)?.message || cause)) ? "upstream_timeout" : "moderation_unavailable";
    const row = { ...base, latency_ms: Date.now() - started, error_code: code };
    if (recordLogs) await persistModeration(store, row);
    await kafkaPublishEvent("moderation", row).catch(() => undefined);
    return { ok: false, blocked: true, status: code === "upstream_timeout" ? 504 : 503, code, error: "审核上游不可用", row };
  }
  if (!response?.ok) {
    const row = { ...base, latency_ms: Date.now() - started, upstream_status: response?.status ?? null, error_code: "upstream_http_error" };
    if (recordLogs) await persistModeration(store, row);
    await kafkaPublishEvent("moderation", row).catch(() => undefined);
    return { ok: false, blocked: true, status: 503, code: "upstream_http_error", error: "审核上游返回错误", row };
  }
  const safe = safeUpstreamResult(body);
  if (!safe) {
    const cardinality = Array.isArray(body?.results) && body.results.length !== 1;
    const row = { ...base, latency_ms: Date.now() - started, upstream_status: response.status, error_code: cardinality ? "invalid_result_cardinality" : "invalid_upstream_response" };
    if (recordLogs) await persistModeration(store, row);
    await kafkaPublishEvent("moderation", row).catch(() => undefined);
    return { ok: false, blocked: true, status: 503, code: row.error_code, error: "审核上游响应无效", row };
  }
  const entries = resultCategories({ categories: safe.categories, category_scores: safe.category_scores });
  const rules = normalized.category_rules || DEFAULT_CATEGORY_RULES;
  const matched = entries.filter(({ category, flagged, score }) => {
    if (contextualOnly && normalized.contextual_relaxation_enabled && !CONTEXTUAL_HIGH_RISK_CATEGORIES.has(category)) return false;
    const rule = rules[category] || DEFAULT_CATEGORY_RULES[category];
    if (rule?.action !== "block") return false;
    return rule.threshold === null ? flagged : Number.isFinite(score) && (score as number) >= Number(rule.threshold);
  }).map((entry) => entry.category);
  const blocked = normalized.policy_mode === "provider_flagged" ? safe.flagged : matched.length > 0;
  const decision = blocked ? "block" : "allow";
  const row = {
    ...base,
    decision,
    flagged: safe.flagged,
    matched_categories: matched,
    categories: entries.map((entry) => entry.category),
    policy_reason: blocked ? (normalized.policy_mode === "provider_flagged" ? "provider_flagged" : "category_rule") : null,
    context: contextualOnly ? "tool_or_search" : "user",
    latency_ms: Date.now() - started,
    upstream_status: response.status,
    error_code: null,
  };
  if (recordLogs) await persistModeration(store, row);
  await kafkaPublishEvent("moderation", row).catch(() => undefined);
  return { ok: true, blocked, status: blocked ? 403 : 200, decision, flagged: safe.flagged, matched_categories: matched, row };
}

export function moderationSecretFields(value: unknown = {}): ModerationRecord {
  return Object.fromEntries(Object.entries(value || {}).filter(([key]) => !SECRET_KEYS.has(key)));
}

