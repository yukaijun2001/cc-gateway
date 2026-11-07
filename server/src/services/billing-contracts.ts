import type { Actor, BackendRecord, BackendRepository, BackendState } from './backend-contracts.js';
export type BillingRecord = BackendRecord;
export type BillingActor = Actor;
export type BillingState = BackendState;
export type BillingRepository = Pick<BackendRepository, 'read' | 'readCollections' | 'collection' | 'find' | 'transact' | 'historyWindow'>;
export type BillingFailure = (status: number, code: string, message: string, details?: unknown) => never;
export interface BillingOptions { env?: NodeJS.ProcessEnv; clock?: () => number; fail?: BillingFailure }
export interface DecimalOptions { code?: string; label?: string; min?: number; max?: number; scale?: number; nullable?: boolean; nonzero?: boolean; fail?: BillingFailure }
export interface IntegerOptions { code?: string; label?: string; min?: number; max?: number; nullable?: boolean; fail?: BillingFailure }
export interface ExpiryOptions { nullable?: boolean; future?: boolean; now?: number; fail?: BillingFailure }
export interface PreviewOverrides { overrideBalance?: number | null; overrideExpiry?: string | null }
export type PreviewKind = 'new_pool' | 'renew_pool' | 'upgrade_pool' | 'downgrade_pool' | 'new_quota' | 'merge_quota';
export interface PublicPreview {
  kind: PreviewKind; plan: BillingRecord; charge_cny: number; add_usd: number;
  new_expires_at: string | null; rate: number; summary: string;
  details: { label: string; value: unknown }[];
}
export interface SubscriptionInput {
  userId: unknown; plan: BillingRecord; balance: unknown; expiresAt: unknown; amount: unknown;
  status?: string; orderId?: unknown; source: string; timestamp: string; extra?: BillingRecord;
}
export interface SettlementInput {
  userId: unknown; plan: BillingRecord; kind: unknown; addUsd: unknown;
  newExpiresAt: unknown; amount: unknown; orderId?: unknown; source: string; timestamp: string;
}
export interface PaymentConfiguration { configured: boolean; endpoint: string; pid: string; key: string; baseUrl: string; missing: string[] }
