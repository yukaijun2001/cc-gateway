export interface ModelPricingCapabilities {
  effort_enabled: boolean;effort_levels: string[];default_effort: string | null;inject_default_effort: boolean;
}
export interface ModelPricing extends ModelPricingCapabilities {
  id: string;model_pattern: string;billing_expression?: string | null;source?: string;
  input_mtok: number | string;output_mtok: number | string;cache_read_mtok: number | string;
  cache_write_mtok: number | string;cache_write_1h_mtok: number | string;effective_from?: string | null;
}
export interface ModelPricingDraft extends ModelPricingCapabilities {
  billing_expression: string;model_pattern: string;input_mtok: string;output_mtok: string;
  cache_read_mtok: string;cache_write_mtok: string;cache_write_1h_mtok: string;effective_from: string;
}
export interface BillingFailure {
  id?: string;trace_id: string;usage_snapshot?: {model?: string | null} | null;prebill_usd: number | string;error: string;
}
export interface ModelPricingDependencies {At:{confirm(message: string,options?: {danger?: boolean}): Promise<boolean>;alert(message: string): Promise<void>}}
