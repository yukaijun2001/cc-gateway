import { Fragment, useState } from 'react';
import { useAuth } from '../store/preserved-console.ts';
import { useConsoleResource } from '../api/use-console-read.ts';
import { SegmentedControl } from '../components/console-controls.tsx';
import { ReportFreshness } from './overview-helpers.tsx';
import { ChartSkeleton, LoadError, SkeletonRegion } from '../components/skeleton.tsx';
import { AdminOverviewChart, AdminOverviewMetrics, AdminOverviewRankings, AdminOverviewRankingsSkeleton, adminOverviewGranularities, adminOverviewSlices } from './admin-overview-components.tsx';
import type { AdminOverviewReport } from './admin-overview-types.ts';
// Rendered height of AdminOverviewChart (260px plot + 26px legend), measured in the browser.
const CHART_HEIGHT = 286;
export function AdminOverviewRoute() {
  const user = useAuth(state => state.user);
  return <AdminOverviewPage key={`${user?.id}:${user?.role}:${user?.vendor_role}`} />;
}
export function AdminOverviewPage() {
  const [slice, setSlice] = useState('time');
  const [granularity, setGranularity] = useState('day');
  const { data: report, loading, error, reload } = useConsoleResource<AdminOverviewReport>(`/admin/overview?${new URLSearchParams({ slice, granularity })}`);
  return <div className="max-w-[1200px] mx-auto space-y-7">
    <header><h1 className="text-[26px] font-semibold tracking-tight">总览</h1><p className="text-[14px] text-[var(--mute)] mt-1">{'系统整体健康 · '}{granularity === 'hour' ? '近 24 小时' : '近 7 天'}{' · 按分钟更新'}</p></header>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 -mt-3">
      <ReportFreshness report={report} />
      {report?.since && report?.until && <p className="text-[12.5px] text-[var(--ink-3)] tabular-nums">{new Date(report.since).toLocaleString()}{' → '}{new Date(report.until).toLocaleString()}</p>}
      <button type="button" disabled={loading} onClick={() => void reload()} className="inline-flex items-center h-8 px-3 rounded-[9px] border border-[var(--input)] bg-[var(--surface)] text-[12.5px] font-semibold text-[var(--ink)] shadow-[var(--shadow-xs)] hover:bg-[var(--muted)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{loading ? '正在获取统计…' : error ? '重试统计' : '刷新统计'}</button>
    </div>
    {error && report && <div className="border border-[color-mix(in_oklab,var(--err)_18%,transparent)] bg-[var(--err-weak)] rounded-[10px] px-3 py-2 text-[13.5px] text-[var(--err)]">{error}</div>}
    {error && !report && !loading ? <LoadError title="统计加载失败" message={error} onRetry={() => void reload()} /> : <Fragment>
      {/* Until the first report arrives the real layout renders with skeleton values. */}
      {report ? <AdminOverviewMetrics kpis={report.kpis} /> : <SkeletonRegion label="正在加载统计"><AdminOverviewMetrics kpis={null} /></SkeletonRegion>}
      <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="text-[12px] text-[var(--ink-3)]">切片</span><SegmentedControl<string> value={slice} options={adminOverviewSlices} onChange={setSlice} /></div><div className="flex items-center gap-2"><span className="text-[12px] text-[var(--ink-3)]">粒度</span><SegmentedControl<string> value={granularity} options={adminOverviewGranularities} onChange={setGranularity} /></div></div>{report ? <AdminOverviewChart series={report.series} granularity={granularity} /> : <ChartSkeleton height={CHART_HEIGHT} />}</section>
      <section className="space-y-3"><h2 className="text-[14px] font-medium">榜单</h2>{report ? <AdminOverviewRankings top={report.top} /> : <AdminOverviewRankingsSkeleton />}</section>
    </Fragment>}
  </div>;
}
