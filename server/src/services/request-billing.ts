import { previewBillingExpression } from "./billing-expression.js";
import { priceModelUsage } from "../domain/default-model-pricing.js";
import { BILLING_MODE_FACTOR, FABLE_5_2_MODEL, resolveBillingMode, type BillingModeUsage, type BillingModeEvidence } from '../domain/model-pricing-mode.js';
import { randomUUID } from "node:crypto";
const nowIso = () => new Date().toISOString();
const makeId = (_prefix: string) => randomUUID();

export interface TokenUsage extends BillingModeUsage {
  input_tokens?: unknown; output_tokens?: unknown; cache_read_input_tokens?: unknown;
  cache_creation_input_tokens?: unknown; cache_creation_1h_input_tokens?: unknown;
}
export interface PricingRow {
  id?: string; model_pattern?: string; enabled?: boolean; deleted_at?: string | null;
  effective_from?: string | null; created_at?: string | null; billing_expression?: string | null;
  input_mtok?: unknown; output_mtok?: unknown; cache_read_mtok?: unknown;
  cache_write_mtok?: unknown; cache_write_1h_mtok?: unknown;
}
export interface BillingRepository {
  collection(name: "modelPricing"): Promise<PricingRow[]>;
  find(name: "settings", predicate: (row: { key: string; value?: unknown }) => boolean): Promise<{ key: string; value?: unknown }[]>;
  get(name: "groups", id: string): Promise<{ cost_multiplier?: unknown } | null>;
  insert(name: "billingFailures", row: Record<string, unknown>): Promise<unknown>;
}
export interface SettlementInput {
  store: BillingRepository; traceId: string; model: string; usage: TokenUsage;
  payload?: Record<string, unknown>; userId?: string | null; clientId?: string | null; groupId?: string | null; at?: number;
  executionKind?: 'messages' | 'batch';
}
interface FailureInput { traceId: string; userId: string | null; clientId: string | null; model: string; usage: TokenUsage; prebill: number; error: unknown; payload?: Record<string, unknown>; executionKind?: 'messages' | 'batch'; }
const DEFAULT_PREBILL_USD = 0.025;

function round(value: unknown, scale = 6) {
  const factor = 10 ** scale;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

function decimal(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function usageCount(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

function globMatcher(pattern: string) {
  const escaped = String(pattern).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`);
}

/**
 * Exact model names win over wildcard rows; among equally specific rows the
 * newest effective date at or before the request wins. The shipped table
 * exposes one row per model/effective-date pair.
 */
export function selectModelPricing(rows: PricingRow[], model: string, at = Date.now()) {
  const candidates = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || row.deleted_at || row.enabled === false) continue;
    const pattern = String(row.model_pattern ?? "").trim();
    if (!pattern) continue;
    const exact = pattern === model;
    if (!exact && !(pattern.includes("*") && globMatcher(pattern).test(model))) continue;
    const effective = Date.parse(row.effective_from ?? "");
    if (!Number.isFinite(effective) || effective > at) continue;
    candidates.push({ row, exact, specificity: pattern.replace(/\*/g, "").length, effective, created: Date.parse(row.created_at ?? "") || 0 });
  }
  candidates.sort((left, right) =>
    Number(right.exact) - Number(left.exact) ||
    right.specificity - left.specificity ||
    right.effective - left.effective ||
    right.created - left.created ||
    String(right.row.id ?? "").localeCompare(String(left.row.id ?? "")));
  return candidates[0]?.row ?? null;
}

export function fixedPriceCost(pricing: PricingRow, usage: TokenUsage, modeFactor = 1) {
  const input = usageCount(usage.input_tokens);
  const output = usageCount(usage.output_tokens);
  const cacheRead = usageCount(usage.cache_read_input_tokens);
  const cacheWrite = usageCount(usage.cache_creation_input_tokens);
  const cacheWrite1h = Math.min(cacheWrite, usageCount(usage.cache_creation_1h_input_tokens));
  const inputMtok = decimal(pricing.input_mtok);
  const outputMtok = decimal(pricing.output_mtok);
  const cacheReadMtok = decimal(pricing.cache_read_mtok);
  const cacheWriteMtok = decimal(pricing.cache_write_mtok);
  const cacheWrite1hMtok = decimal(pricing.cache_write_1h_mtok) > 0
    ? decimal(pricing.cache_write_1h_mtok)
    : inputMtok * 2;
  return round(
    (input / 1_000_000 * inputMtok +
    output / 1_000_000 * outputMtok +
    cacheRead / 1_000_000 * cacheReadMtok +
    (cacheWrite - cacheWrite1h) / 1_000_000 * cacheWriteMtok +
    cacheWrite1h / 1_000_000 * cacheWrite1hMtok) * modeFactor,
    6,
  );
}

export function expressionCost(pricing: PricingRow, usage: TokenUsage, payload: Record<string, unknown> = {}) {
  const input = usageCount(usage.input_tokens);
  const output = usageCount(usage.output_tokens);
  const cacheRead = usageCount(usage.cache_read_input_tokens);
  const cacheWrite = usageCount(usage.cache_creation_input_tokens);
  const cacheWrite1h = Math.min(cacheWrite, usageCount(usage.cache_creation_1h_input_tokens));
  return previewBillingExpression({
    billing_expression: pricing.billing_expression,
    tokens: {
      p: input,
      c: output,
      cr: cacheRead,
      cc: cacheWrite,
      cc1h: cacheWrite1h,
      len: input + cacheRead + cacheWrite + cacheWrite1h,
    },
    request: {
      speed: payload.speed,
      service_tier: payload.service_tier,
      stream: payload.stream,
      output_config: payload.output_config,
      thinking: payload.thinking,
    },
  });
}

async function settingValue(store: BillingRepository, key: string) {
  const rows = await store.find("settings", (row) => row?.key === key);
  return rows[0]?.value;
}

async function groupMultiplier(store: BillingRepository, groupId: string | null) {
  if (!groupId || typeof store.get !== "function") return 1;
  const group = await store.get("groups", groupId).catch(() => null);
  const value = decimal(group?.cost_multiplier, 1);
  return Number.isFinite(value) && value >= 0 ? value : 1;
}

function failureRow({ traceId, userId, clientId, model, usage, prebill, error, payload, executionKind }: FailureInput) {
  const timestamp = nowIso();
  return {
    id: makeId("billing_failure_"),
    trace_id: traceId,
    user_id: userId ?? null,
    client_id: clientId ?? null,
    usage_snapshot: {
      model,
      input_tokens: usageCount(usage.input_tokens),
      output_tokens: usageCount(usage.output_tokens),
      cache_read_input_tokens: usageCount(usage.cache_read_input_tokens),
      cache_creation_input_tokens: usageCount(usage.cache_creation_input_tokens),
      cache_creation_1h_input_tokens: Math.min(usageCount(usage.cache_creation_input_tokens), usageCount(usage.cache_creation_1h_input_tokens)),
      ...(usage.speed == null ? {} : { upstream_speed: usage.speed }),
      ...(usage.service_tier == null ? {} : { upstream_service_tier: usage.service_tier }),
      ...(payload?.speed == null ? {} : { requested_speed: payload.speed }),
      ...(executionKind ? { execution_kind: executionKind } : {}),
    },
    prebill_usd: String(round(prebill, 6)),
    error: String(error).slice(0, 1000),
    created_at: timestamp,
    updated_at: timestamp,
  };
}

export async function settleRequestBilling({
  store,
  traceId,
  model,
  usage,
  payload = {},
  userId = null,
  clientId = null,
  groupId = null,
  at = Date.now(),
  executionKind = 'messages',
}: SettlementInput) {
  const pricingRows = await store.collection("modelPricing");
  const pricing = selectModelPricing(pricingRows, model, at);
  const setting = await settingValue(store, "prebill_usd");
  const configuredPrebill = setting === null || setting === undefined || String(setting).trim() === "" ? NaN : Number(setting);
  const prebill = Number.isFinite(configuredPrebill) ? Math.max(0, configuredPrebill) : DEFAULT_PREBILL_USD;
  let modeEvidence: BillingModeEvidence | undefined;
  try {
    if (model === FABLE_5_2_MODEL) modeEvidence = resolveBillingMode(usage, payload, executionKind);
  } catch (cause) {
    await store.insert('billingFailures', failureRow({ traceId, userId, clientId, model, usage, prebill, payload, executionKind, error: cause instanceof Error ? cause.message : 'Billing mode could not be verified' }));
    return { official_usd: 0, spend_usd: 0, billing_multiplier: 1, billing_failure: true };
  }
  const builtin = priceModelUsage(model, usage, modeEvidence?.billing_mode);
  if (!pricing) {
    if (builtin.matched) {
      const multiplier = await groupMultiplier(store, groupId);
      return {
        official_usd: builtin.official_usd,
        spend_usd: round(builtin.official_usd * multiplier, 6),
        billing_multiplier: multiplier,
        billing_failure: false,
        pricing_source: "builtin",
        ...modeEvidence,
      };
    }
    const failure = failureRow({ traceId, userId, clientId, model, usage, prebill, payload, executionKind, error: `No effective model pricing for ${model}` });
    await store.insert("billingFailures", failure);
    return { official_usd: 0, spend_usd: 0, billing_multiplier: 1, billing_failure: true };
  }
  try {
    // Caller-supplied speed/tier cannot choose a Fable price. Expressions see
    // confirmed upstream execution (or the explicit Standard default).
    const billingPayload = modeEvidence ? { ...payload, speed: modeEvidence.billing_mode === 'fast' ? 'fast' : 'standard', service_tier: modeEvidence.billing_mode === 'batch' ? 'batch' : 'standard' } : payload;
    let base = String(pricing.billing_expression ?? "").trim()
      ? expressionCost(pricing, usage, billingPayload).cost
      : fixedPriceCost(pricing, usage, modeEvidence ? BILLING_MODE_FACTOR[modeEvidence.billing_mode] : 1);
    // A stored row can be an all-zero placeholder created before prices were
    // configured. Prefer the shipped Anthropic table so the console does not
    // keep rendering $0 for a request that already has token usage.
    if ((!Number.isFinite(base) || base <= 0) && builtin.matched && builtin.official_usd > 0) base = builtin.official_usd;
    if (!Number.isFinite(base) || base < 0) throw new Error("Model pricing produced an invalid amount");
    const multiplier = await groupMultiplier(store, groupId);
    return {
      official_usd: round(base, 6),
      spend_usd: round(base * multiplier, 6),
      billing_multiplier: multiplier,
      billing_failure: false,
      ...modeEvidence,
    };
  } catch (cause) {
    const failure = failureRow({ traceId, userId, clientId, model, usage, prebill, payload, executionKind, error: cause instanceof Error ? cause.message : "Billing evaluation failed" });
    await store.insert("billingFailures", failure);
    return { official_usd: 0, spend_usd: 0, billing_multiplier: 1, billing_failure: true };
  }
}

export { DEFAULT_PREBILL_USD };
