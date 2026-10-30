import type {ModelPricingDraft} from './model-pricing-types.ts';
export const KT = ["low", "medium", "high", "xhigh", "max"];
export function S6() {
    return new Date().toISOString().slice(0, 10)
}
export const WT: ModelPricingDraft = {
    billing_expression: "",
    model_pattern: "",
    input_mtok: "0",
    output_mtok: "0",
    cache_read_mtok: "0",
    cache_write_mtok: "0",
    cache_write_1h_mtok: "0",
    effective_from: S6(),
    effort_enabled: !1,
    effort_levels: [],
    default_effort: null,
    inject_default_effort: !1
};
