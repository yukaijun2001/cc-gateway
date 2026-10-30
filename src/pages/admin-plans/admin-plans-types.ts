import type {ComponentType} from 'react';
import type {Plan} from '../plan-types.ts';
export interface AdminPlan extends Plan {currency?: string;sort_order?: number;enabled: boolean}
export interface PlanDraft {
 name: string;type: string;subtype: string;price: string;currency: string;quota_amount: string;duration_days: number;
 max_concurrent: number;sort_order: number;description: string;features: string;enabled: boolean;recommended: boolean;
 limit_5h_usd: string;limit_1d_usd: string;limit_7d_usd: string;limit_30d_usd: string;
}
export interface AdminSubscription {id: string;user_id: string;username?: string | null;email?: string | null;plan_name?: string | null;plan_type: string;balance?: number | string | null;expires_at?: string | null;status: string}
export interface BalanceDraft {user_id: string;username: string;amount: string;note: string}
export interface SubscriptionGrant {user_id: string;plan_id: string;balance?: number;expires_at?: string;[key:string]: string | number | undefined}
export interface AdminPlansDependencies {Components: {Jte: ComponentType};At:{confirm(message: string,options?: {danger?: boolean;title?: string}): Promise<boolean>;alert(message: string): Promise<void>}}
