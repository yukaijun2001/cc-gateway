import type { Wallet } from './billing/billing-types.ts';
/** Existing catalog/subscription views, unchanged at the HTTP boundary. */
export interface Plan {
  id: string; name: string; type: string; price: string; recommended?: boolean; subtype?: string | null;
  quota_amount?: string | null; description?: string | null; features?: string[] | null;
  duration_days?: number | null; max_concurrent?: number | null;
  limit_5h_usd?: number | string | null; limit_1d_usd?: number | string | null;
  limit_7d_usd?: number | string | null; limit_30d_usd?: number | string | null;
}
export interface PlanSubscription {plan_name?: string | null; plan_type: string; status: string}
export interface PendingPlanOrder {plan_name: string; amount: number | string; plan_id: string; out_trade_no: string}
export interface PendingPlanOrders {pending?: PendingPlanOrder[] | null}
export interface PlanDashboard {wallet?: Wallet | null}
