import type { ReactNode } from 'react';
import { buildStackedTrend } from './usage-trend.ts';
import type { DashboardFreshness, ModelTrendPoint } from './overview-types.ts';
export const dashboardWindows: Record<string, string> = { '24h': '近 24 小时', '7d': '近 7 天', '30d': '近 30 天' };
export const dashboardColors = ['var(--chart-model)', 'var(--chart-blue)', 'var(--chart-green)', 'var(--chart-amber)', 'var(--chart-purple)', 'var(--chart-red)'];
export function dashboardColor(index: number) { return dashboardColors[index % dashboardColors.length]!; }
export function formatDashboardBucket(value: string, bucket: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(5, 16);
  const pad = (part: number) => String(part).padStart(2, '0');
  return bucket === 'hour' ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:00` : `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function formatDashboardNumber(value: number) {
  const absolute = Math.abs(value);
  return absolute >= 1e6 ? `${(value / 1e6).toFixed(1).replace(/\.0$/, '')}M` : absolute >= 1e3 ? `${(value / 1e3).toFixed(1).replace(/\.0$/, '')}k` : String(Math.round(value));
}
export function buildModelTrend(rows: ModelTrendPoint[], kind: string, axis: string[] = []) {
  return buildStackedTrend(rows.map(row => ({ bucket: row.bucket, model: row.model, value: kind === 'count' ? row.count : row.tokens })), axis);
}
export interface RankedUsageItem { label: string; value: number }
export interface RankedUsageListProps { items: RankedUsageItem[]; emptyLabel?: ReactNode; formatValue?(value: number): ReactNode }
export function RankedUsageList({ items, emptyLabel = '近期没有数据。', formatValue }: RankedUsageListProps) {
  if (items.length === 0) return <div className="text-[13px] text-[var(--ink-3)] py-4">{emptyLabel}</div>;
  const maximum = Math.max(...items.map(item => item.value), 1);
  return <ul className="space-y-2 text-[13px]">{items.map(item => {
    const percent = Math.round(item.value / maximum * 100);
    return <li key={item.label} className="flex items-center gap-3"><span className="w-[40%] truncate text-[var(--ink-2)]">{item.label}</span><div className="flex-1 h-[6px] bg-[var(--rule-2)] rounded-[6px] overflow-hidden"><div className="h-full bg-[var(--ink)]" style={{ width: `${Math.max(percent, 2)}%` }} /></div><span className="w-14 tabular-nums text-right text-[var(--ink-3)]">{formatValue ? formatValue(item.value) : item.value.toLocaleString()}</span></li>;
  })}</ul>;
}
export function ReportFreshness({ report }: { report?: DashboardFreshness | null }) {
  return report?.report_generated_at ? <p role="status" className="text-[12.5px] text-[var(--ink-3)]">{'统计更新于 '}{new Date(report.report_generated_at).toLocaleString()}{report.report_stale ? ' · 正在显示上次统计，可稍后刷新' : ''}</p> : null;
}
