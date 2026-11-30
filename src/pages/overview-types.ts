import type { Wallet } from './billing/billing-types.ts';
export interface ModelTrendPoint { bucket: string; model: string; count: number; tokens: number }
export interface DashboardBlock {
  id?: string | number | null;
  created_at: string;
  client_name?: string | null;
  request_model?: string | null;
  block_reason?: string | null;
  block_source?: string | null;
}
export interface DashboardFreshness { report_generated_at?: string | null; report_stale?: boolean }
export interface DashboardReport extends DashboardFreshness {
  window: string;
  bucket: string;
  since?: string;
  until?: string;
  trend?: { bucket: string; success: number; blocked: number; total: number }[];
  wallet: Wallet;
  kpis: { requestCount: number; successRate: number; blockedCount: number; tokenCount: number };
  modelTrend: ModelTrendPoint[];
  topClients: { name: string; count: number; tokens: number }[];
  topModels: { model: string; count: number; tokens: number }[];
  recentBlocks: DashboardBlock[];
}
