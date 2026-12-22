import { makeId, nowIso } from "./schema.js";
import { BILLING_MODE_FACTOR, FABLE_5_2_MODEL, type BillingMode } from './model-pricing-mode.js';

export interface DefaultPricingRow {
  model_pattern: string; input_mtok: number; output_mtok: number;
  cache_read_mtok: number; cache_write_mtok: number; cache_write_1h_mtok: number;
  effective_from: string; enabled: boolean; source: string;
  billing_expression?: string;
}
export interface DefaultPricingStore {
  collection(name: "modelPricing"): Promise<Array<{ deleted_at?: unknown; model_pattern?: unknown } | null>>;
  insert(name: "modelPricing", row: DefaultPricingRow & { id: string; created_at: string; updated_at: string }): Promise<unknown>;
}
export interface ModelUsage {
  input_tokens?: unknown; output_tokens?: unknown; cache_read_input_tokens?: unknown;
  cache_creation_input_tokens?: unknown; cache_creation_1h_input_tokens?: unknown;
}
const EFFECTIVE_FROM = "2026-10-29T00:00:00.000Z";

function price(pattern: string, input: number, output: number, cacheRead: number, cacheWrite: number, cacheWrite1h: number): DefaultPricingRow {
  return {
    model_pattern: pattern,
    input_mtok: input,
    output_mtok: output,
    cache_read_mtok: cacheRead,
    cache_write_mtok: cacheWrite,
    cache_write_1h_mtok: cacheWrite1h,
    effective_from: EFFECTIVE_FROM,
    enabled: true,
    source: "anthropic-public-pricing",
  };
}

/**
 * Standard Claude API prices, USD per million tokens.
 * Source: https://platform.claude.com/docs/en/about-claude/pricing
 * Haiku 5.5 uses its standard rate for prompts up to 100k tokens.
 */
export const DEFAULT_MODEL_PRICING = Object.freeze([
  {
    ...price(FABLE_5_2_MODEL, 8, 40, 0.2, 10, 16),
    effective_from: '2026-11-10T00:00:00.000Z',
    // cc includes cc1h: subtract the 1h subset before pricing 5m writes.
    billing_expression: 'v1: service_tier == "batch" && speed == "fast" ? -1 : service_tier == "batch" ? tier("batch", (p*8+c*40+cr*0.2+(cc-cc1h)*10+cc1h*16)*0.5) : speed == "fast" ? tier("fast", (p*8+c*40+cr*0.2+(cc-cc1h)*10+cc1h*16)*2) : tier("standard", p*8+c*40+cr*0.2+(cc-cc1h)*10+cc1h*16)',
  },
  price("claude-fable-5-1", 10, 50, 0.25, 12.5, 20),
  price("claude-mythos-5-1", 10, 50, 0.25, 12.5, 20),
  price("claude-fable-5", 10, 50, 1, 12.5, 20),
  price("claude-mythos-5", 10, 50, 1, 12.5, 20),
  { ...price("claude-opus-5-6", 4, 20, 0.2, 5, 8), effective_from: "2026-12-21T00:00:00.000Z" },
  price("claude-opus-5-5", 4, 20, 0.2, 5, 8),
  price("claude-opus-5", 5, 25, 0.5, 6.25, 10),
  price("claude-opus-4-8", 5, 25, 0.5, 6.25, 10),
  price("claude-opus-4-7", 5, 25, 0.5, 6.25, 10),
  price("claude-opus-4-6", 5, 25, 0.5, 6.25, 10),
  price("claude-opus-4-5*", 5, 25, 0.5, 6.25, 10),
  { ...price("claude-sonnet-5-6", 2, 10, 0.1, 2.5, 4), effective_from: "2026-12-21T00:00:00.000Z" },
  price("claude-sonnet-5-5", 2, 10, 0.1, 2.5, 4),
  price("claude-sonnet-5", 2, 10, 0.2, 2.5, 4),
  price("claude-sonnet-4-6", 3, 15, 0.3, 3.75, 6),
  price("claude-sonnet-4-5*", 3, 15, 0.3, 3.75, 6),
  price("claude-haiku-5-5", 0.1, 0.5, 0.01, 0.125, 0.2),
  price("claude-haiku-4-5*", 1, 5, 0.1, 1.25, 2),
]);

function roundUsd(value: unknown) {
  return Math.round((Number(value) + Number.EPSILON) * 1_000_000) / 1_000_000;
}

export function priceModelUsage(model: unknown, usage: ModelUsage = {}, mode: BillingMode = 'standard') {
  const pricing = DEFAULT_MODEL_PRICING.find((row) => {
    const pattern = row.model_pattern;
    if (pattern.endsWith("*")) return String(model || "").startsWith(pattern.slice(0, -1));
    return pattern === model;
  });
  if (!pricing) return { official_usd: 0, matched: false };
  const count = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
  };
  const input = count(usage.input_tokens);
  const output = count(usage.output_tokens);
  const cacheRead = count(usage.cache_read_input_tokens);
  const cacheWrite = count(usage.cache_creation_input_tokens);
  const cacheWrite1h = Math.min(cacheWrite, count(usage.cache_creation_1h_input_tokens));
  const official = (
    input * pricing.input_mtok +
    output * pricing.output_mtok +
    cacheRead * pricing.cache_read_mtok +
    (cacheWrite - cacheWrite1h) * pricing.cache_write_mtok +
    cacheWrite1h * pricing.cache_write_1h_mtok
  ) / 1_000_000;
  const factor = model === FABLE_5_2_MODEL ? BILLING_MODE_FACTOR[mode] : 1;
  return { official_usd: roundUsd(official * factor), matched: true, model_pattern: pricing.model_pattern };
}

export async function ensureDefaultModelPricing(store: DefaultPricingStore | null | undefined) {
  if (!store || typeof store.collection !== "function" || typeof store.insert !== "function") return { created: 0 };
  const rows = await store.collection("modelPricing");
  const existing = new Set((Array.isArray(rows) ? rows : []).filter((row): row is NonNullable<typeof row> => Boolean(row && !row.deleted_at)).map((row) => String(row.model_pattern || "")));
  let created = 0;
  for (const pricing of DEFAULT_MODEL_PRICING) {
    if (existing.has(pricing.model_pattern)) continue;
    const timestamp = nowIso();
    await store.insert("modelPricing", {
      id: makeId("price_"),
      ...pricing,
      created_at: timestamp,
      updated_at: timestamp,
    });
    created += 1;
  }
  return { created };
}
