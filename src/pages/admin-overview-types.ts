import type { DashboardFreshness } from './overview-types.ts';
export interface AdminOverviewKpis { totalCost?: number | null; avgMultiplier?: number | null; cacheHitRate?: number | null; total: number; successRate: number; blocked: number; activeAccounts: number; activeUsers: number; totalTokens: number }
export interface AdminOverviewPoint { t: string | number | null; label: string; v: number | string | null }
export interface AdminRankRow { label: string; v: number | string | null; id?: string; [field: string]: unknown }
export interface AdminOverviewTop { users?: AdminRankRow[] | null; models?: AdminRankRow[] | null; clients?: AdminRankRow[] | null; blocks?: AdminRankRow[] | null }
export interface AdminOverviewReport extends DashboardFreshness { since?: string | null; until?: string | null; kpis: AdminOverviewKpis; series: AdminOverviewPoint[]; top: AdminOverviewTop }
