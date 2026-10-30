import type { Plan } from './plan-types.ts';
/** Existing application order-preview/result payloads; no payment-provider integration changes. */
export interface CheckoutPlan extends Plan { currency?: string | null }
export interface CheckoutPreview {
  kind: string; rate?: number | null; charge_cny: number; add_usd: number;
  plan: {name: string; type: string; currency?: string | null; price: number};
  summary: string; details?: {label: string; value: string | number}[] | null;
  new_expires_at?: string | number | null;
  bonus_days?: number | null; refund_usd?: number | null; refund_cny?: number | null;
}
export interface SubscriptionOrder {
  payment_status: string; plan_name?: string | null; plan_type?: string | null; subtype?: string | null;
  amount?: string | number | null; currency?: string | null; balance?: string | number | null;
  expires_at?: string | number | null; paid_at?: string | number | null;
  out_trade_no: string; plan_id?: string | null;
}
export interface SubscribeResult { pay_url?: string | null }
export interface ActivationResult { ok?: boolean; order?: SubscriptionOrder | null }
