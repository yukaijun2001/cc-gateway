import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { ConsoleTable, MetricGrid } from '../components/console-controls.tsx';
import { StackedUsageChart } from '../components/console-interactive-charts.tsx';
import { SkeletonText } from '../components/skeleton.tsx';
import type { AdminOverviewKpis, AdminOverviewPoint, AdminOverviewTop, AdminRankRow } from './admin-overview-types.ts';
export function formatAdminMetric(value: unknown) { return Number(value ?? 0).toLocaleString(); }
export function AdminOverviewMetrics({ kpis }: { kpis: AdminOverviewKpis | null }) {
  // Before the first report the same tiles render with skeleton values, so the grid never moves.
  const pending = (width: string) => <SkeletonText width={width} />;
  const cost = !kpis ? pending('5.5em') : typeof kpis.totalCost === 'number' ? `$${kpis.totalCost.toFixed(4)}` : '—';
  const multiplier = !kpis ? pending('3em') : typeof kpis.avgMultiplier === 'number' ? `×${kpis.avgMultiplier.toFixed(3).replace(/\.?0+$/, '')}` : '—';
  const cache = !kpis ? pending('3.5em') : typeof kpis.cacheHitRate === 'number' ? `${(kpis.cacheHitRate * 100).toFixed(1)}%` : '—';
  return <div className="space-y-2.5"><MetricGrid cols={3} items={[{ label: '总请求', value: kpis ? formatAdminMetric(kpis.total) : pending('4em') }, { label: '成功率', value: kpis ? (kpis.successRate * 100).toFixed(1) + '%' : pending('3.5em') }, { label: '被拦截', value: kpis ? formatAdminMetric(kpis.blocked) : pending('2em'), tone: kpis && kpis.blocked > 0 ? 'warn' : '' }]} /><MetricGrid cols={3} items={[{ label: '活跃账号', value: kpis ? formatAdminMetric(kpis.activeAccounts) : pending('2em') }, { label: '活跃用户', value: kpis ? formatAdminMetric(kpis.activeUsers) : pending('2em') }, { label: '总 Token', value: kpis ? formatAdminMetric(kpis.totalTokens) : pending('6em') }]} /><MetricGrid cols={3} items={[{ label: '计费金额', value: cost }, { label: '平均倍率', value: multiplier }, { label: '缓存命中率', value: cache }]} /></div>;
}
export const adminSeriesColors = ['var(--chart-model)', 'var(--chart-blue)', 'var(--chart-green)', 'var(--chart-amber)', 'var(--chart-red)', 'var(--chart-purple)'];
export function adminSeriesColor(label: string) {
  let hash = 0;
  for (let index = 0; index < label.length; index++) hash = hash * 31 + label.charCodeAt(index) | 0;
  return adminSeriesColors[Math.abs(hash) % adminSeriesColors.length]!;
}
export function formatAdminBucket(value: string, granularity: string) {
  const date = new Date(value);
  if (isNaN(date.getTime())) return String(value).slice(5, 16);
  const pad = (part: number) => String(part).padStart(2, '0');
  return granularity === 'hour' ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:00` : `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function AdminOverviewChart({ series, granularity, height = 260 }: { series: AdminOverviewPoint[]; granularity: string; height?: number }) {
  const { xAxis, multiSeries } = useMemo(() => {
    const xAxis = [...new Set(series.map(point => String(point.t)))].sort(), values = new Map<string, Map<string, number>>();
    for (const point of series) {
      const time = String(point.t);
      if (!values.has(point.label)) values.set(point.label, new Map());
      values.get(point.label)!.set(time, Number(point.v) || 0);
    }
    const multiSeries = [...values.entries()].map(([label, points]) => ({ label, color: adminSeriesColor(label), points: xAxis.map(time => points.get(time) ?? 0) }));
    return { xAxis, multiSeries };
  }, [series]);
  return xAxis.length === 0 || multiSeries.length === 0 ? <div className="border border-[var(--rule)] p-8 text-center text-[13px] text-[var(--ink-3)] rounded-2xl shadow-[var(--shadow-xs)]">暂无数据</div> : <StackedUsageChart series={multiSeries} xLabels={xAxis} height={height} formatX={value => formatAdminBucket(value, granularity)} />;
}
export function AdminOverviewRankTable({ title, rows, emptyLabel }: { title: ReactNode; rows: AdminRankRow[]; emptyLabel?: string }) {
  const maximum = rows.reduce((value, row) => Math.max(value, Number(row.v) || 0), 0) || 1;
  const keyedRows = rows.map((row, index) => ({ ...row, id: `${row.label}-${index}` }));
  return <section className="border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]">
    <h3 className="text-[12px] text-[var(--ink-3)] mb-3">{title}</h3>
    <ConsoleTable rows={keyedRows} emptyLabel={emptyLabel} columns={[
      { key: 'label', header: '名称', render: row => <div className="flex items-center gap-2"><span className="truncate max-w-[240px]" title={row.label}>{row.label || '(空)'}</span><span className="inline-block h-[6px] bg-[var(--ink-2)] opacity-40" style={{ width: `${Math.max(4, Number(row.v) / maximum * 80)}px` }} /></div> },
      { key: 'v', header: '次数', className: 'text-right tabular-nums text-[var(--ink-2)]', render: row => Number(row.v).toLocaleString() },
    ]} />
  </section>;
}
export function AdminOverviewRankings({ top }: { top: AdminOverviewTop }) {
  return <div className="grid md:grid-cols-2 gap-4"><AdminOverviewRankTable title="Top 用户" rows={top.users ?? []} emptyLabel="无用户数据" /><AdminOverviewRankTable title="Top 模型" rows={top.models ?? []} emptyLabel="无模型数据" /><AdminOverviewRankTable title="Top 客户端" rows={top.clients ?? []} emptyLabel="无客户端数据" /><AdminOverviewRankTable title="Top 拦截原因" rows={top.blocks ?? []} emptyLabel="没有被拦截的请求" /></div>;
}
/** Rank tables with their real titles and headers over skeleton rows. */
export function AdminOverviewRankingsSkeleton() {
  return <div className="grid md:grid-cols-2 gap-4">{['Top 用户', 'Top 模型', 'Top 客户端', 'Top 拦截原因'].map(title => <section key={title} className="border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]">
    <h3 className="text-[12px] text-[var(--ink-3)] mb-3">{title}</h3>
    <ConsoleTable<{ id: string; label: string; v: number }> rows={[]} loading skeletonRows={5} columns={[{ key: 'label', header: '名称', render: () => null }, { key: 'v', header: '次数', className: 'text-right', render: () => null }]} />
  </section>)}</div>;
}
export const adminOverviewSlices = [{ value: 'time', label: '时间' }, { value: 'group', label: '账号组' }, { value: 'account', label: 'OAuth 账号' }, { value: 'user', label: '用户' }, { value: 'model', label: '模型' }];
export const adminOverviewGranularities = [{ value: 'day', label: '按天' }, { value: 'hour', label: '按小时' }];
