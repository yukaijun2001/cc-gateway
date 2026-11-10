export type BillingMode = 'standard' | 'fast' | 'batch';
export interface BillingModeUsage { speed?: unknown; service_tier?: unknown }
export interface BillingModeEvidence {
  billing_mode: BillingMode;
  billing_mode_source: 'upstream' | 'request_default';
}
export const FABLE_5_2_MODEL = 'claude-fable-5-2';
export const BILLING_MODE_FACTOR: Readonly<Record<BillingMode, number>> = Object.freeze({ standard: 1, fast: 2, batch: 0.5 });

/** executionKind comes from the server executor, never the caller's JSON. */
export function resolveBillingMode(usage: BillingModeUsage, payload: Record<string, unknown>, executionKind: 'messages' | 'batch'): BillingModeEvidence {
  const speed = usage.speed;
  if (speed != null && speed !== 'standard' && speed !== 'fast') throw new Error('Unrecognized upstream usage.speed');
  if (executionKind === 'batch') {
    if (usage.service_tier !== 'batch') throw new Error('Batch billing requires confirmed Batch result usage');
    if (speed === 'fast' || payload.speed === 'fast') throw new Error('Fast and Batch cannot be combined');
    return { billing_mode: 'batch', billing_mode_source: 'upstream' };
  }
  if (usage.service_tier === 'batch') throw new Error('Batch usage cannot settle a synchronous Messages execution');
  if (speed === 'standard' || speed === 'fast') return { billing_mode: speed, billing_mode_source: 'upstream' };
  if (payload.speed === 'fast') throw new Error('Fast requested but upstream usage.speed is missing; reconciliation required');
  // No Fast was requested or confirmed. This is a default-rate assumption,
  // explicitly distinguished from confirmed upstream Standard execution.
  return { billing_mode: 'standard', billing_mode_source: 'request_default' };
}

/** Whitelisted accounting evidence shared by request logs and usage records. */
export function billingEvidenceFields(input: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of ['billing_mode', 'billing_mode_source', 'upstream_speed', 'upstream_service_tier', 'requested_speed', 'cache_creation_1h_input_tokens', 'trace_id', 'billing_evaluation_failed']) {
    if (input[key] !== undefined) result[key] = input[key];
  }
  return result;
}
