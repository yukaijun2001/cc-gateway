export interface WalletWindow { limit: number; used: number; windowStart?: string | null }
export interface PoolBalance {
  plan_name?: string | null;
  expires_at?: string | null;
  usable?: boolean | null;
  caps?: Record<string, WalletWindow | null> | null;
}
export interface QuotaBalance { plan_name?: string | null; balance: number; expires_at?: string | null }
export interface Wallet { pool: PoolBalance | null; quota: QuotaBalance | null; consumption_order?: string }
export interface DailyBillingUsage { day: string; spend_usd: number; topup_cny: number }
export interface BillingSubscription {
  id: string;
  plan_name?: string | null;
  plan_type: string;
  status: string;
  starts_at?: string | null;
  created_at?: string | null;
  expires_at?: string | null;
  price?: string | number | null;
  currency?: string | null;
  balance?: string | number | null;
}
export interface BillingPayment {
  id?: string;
  paid_at?: string | null;
  created_at?: string | null;
  out_trade_no?: string | null;
  amount: number;
  status: string;
  trade_no?: string | null;
}
export interface BillingResponse {
  activeSubscriptions?: BillingSubscription[] | null;
  activeSubscription?: BillingSubscription | null;
  balance: { currency: string };
  wallet: Wallet;
  dailyUsage?: DailyBillingUsage[] | null;
  subscriptionHistory: BillingSubscription[];
  payments: BillingPayment[];
}
