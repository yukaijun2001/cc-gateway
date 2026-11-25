import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConsoleResource } from '../api/use-console-read.ts';
import { ConsoleBadge, ConsoleTable, MetricGrid, SegmentedControl } from '../components/console-controls.tsx';
import { StackedUsageChart } from '../components/console-interactive-charts.tsx';
import { ChartSkeleton, LoadError, Skeleton, SkeletonRegion, SkeletonText } from '../components/skeleton.tsx';
import { WalletSummary } from './billing/wallet.tsx';
import { expiryDays, walletDate, walletMoney } from './billing/wallet-formatters.ts';
import { buildModelTrend, dashboardWindows, formatDashboardBucket, formatDashboardNumber, RankedUsageList, ReportFreshness } from './overview-helpers.tsx';
import type { DashboardReport } from './overview-types.ts';

function formatRange(since?: string, until?: string) {
  if (!since || !until) return '';
  const shift = (value: string) => new Date(Date.parse(value) + 8 * 3600000).toISOString();
  const text = (value: string) => `${shift(value).slice(5, 10)} ${shift(value).slice(11, 16)}`;
  return `${text(since)} – ${text(until)}`;
}

/** One line once a plan exists; the full banner only when there is nothing yet. */
function WalletStrip({ wallet, onManage, onSubscribe }: { wallet: DashboardReport['wallet']; onManage(): void; onSubscribe(): void }) {
  const { pool, quota } = wallet;
  const remaining = pool ? expiryDays(pool.expires_at) : null;
  if (!pool || remaining !== null && remaining < 0 || pool.usable === false) return <WalletSummary wallet={wallet} compact={true} onSubscribe={onSubscribe} onRecharge={onSubscribe} />;
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border border-[var(--rule)] bg-[var(--surface)] rounded-2xl px-4 py-2.5 text-[13px] shadow-[var(--shadow-xs)]">
    <span className="font-semibold text-[var(--ink)]">{pool.plan_name}</span>
    {pool.expires_at && <span className="text-[var(--ink-3)]">{'到期 '}{walletDate(pool.expires_at)}{remaining !== null && remaining <= 3 ? ` · 剩 ${remaining} 天` : ''}</span>}
    {quota && <span className="text-[var(--ink-3)]">{'余额 '}<span className="tabular-nums text-[var(--ink-2)]">{walletMoney(quota.balance)}</span></span>}
    <button type="button" onClick={onManage} className="ml-auto text-[var(--accent)] hover:underline">管理 →</button>
  </div>;
}

export function OverviewPage() {
  const navigate = useNavigate();
  const [window, setWindow] = useState('24h');
  const { data: report, loading, error, reload } = useConsoleResource<DashboardReport>(`/me/dashboard?window=${window}`);
  const [clientMetric, setClientMetric] = useState('count');
  const [modelMetric, setModelMetric] = useState('count');
  const [trendMetric, setTrendMetric] = useState('count');
  const trendData = useMemo(() => report ? buildModelTrend(report.modelTrend, trendMetric, (report.trend ?? []).map(point => point.bucket)) : null, [report, trendMetric]);
  if (!report) {
    // First load mirrors the real page; a failure with nothing to show becomes an error with retry.
    const header = <header className="flex items-start justify-between gap-4">
      <div><h1 className="text-[26px] font-semibold tracking-tight">总览</h1><p className="text-[14px] text-[var(--mute)] mt-1">{dashboardWindows[window] ?? window}{'使用情况'}</p></div>
      <SegmentedControl<string> value={window} onChange={setWindow} options={[{ value: '24h', label: '24h' }, { value: '7d', label: '7d' }, { value: '30d', label: '30d' }]} />
    </header>;
    if (error && !loading) return <div className="max-w-[1280px] mx-auto space-y-7">{header}<LoadError title="统计加载失败" message={error} onRetry={() => void reload()} /></div>;
    return <SkeletonRegion label="正在加载总览" className="max-w-[1280px] mx-auto space-y-7">
      {header}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 -mt-3"><span className="inline-flex items-center h-8 px-3 rounded-[9px] border border-[var(--input)] bg-[var(--surface)] text-[12.5px] font-semibold text-[var(--ink)] opacity-50">正在获取统计…</span></div>
      <div className="border border-[var(--rule)] bg-[var(--surface)] rounded p-4"><div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:gap-5 items-stretch"><Skeleton className="min-h-[177px] rounded-2xl" /><span className="hidden md:block w-6" /><Skeleton className="min-h-[177px] rounded-2xl" /></div></div>
      <MetricGrid items={['请求数', '成功率', '被拦截', 'Token 消耗'].map(label => ({ label, value: <SkeletonText width="3.5em" /> }))} />
      {['模型趋势'].map(title => <section key={title} className="border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]">
        <div className="flex items-baseline justify-between mb-3"><h2 className="text-[14px] font-medium">{title}</h2><span className="text-[12.5px] text-[var(--ink-3)]"><SkeletonText width="7em" /></span></div>
        <ChartSkeleton height={246} />
      </section>)}
      <div className="grid md:grid-cols-2 gap-6">{['Top 客户端', 'Top 模型'].map(title => <section key={title}>
        <div className="flex items-center justify-between mb-3"><h2 className="text-[14px] font-medium">{title}</h2><SegmentedControl<string> value="count" onChange={() => undefined} options={[{ value: 'count', label: '请求数' }, { value: 'tokens', label: 'Token' }]} /></div>
        <ul className="space-y-2 text-[13px]">{[100, 72, 51, 34, 20].map(width => <li key={width} className="flex items-center gap-3"><span className="w-[40%]"><SkeletonText width="70%" /></span><div className="flex-1 h-[6px] bg-[var(--rule-2)] rounded-[6px] overflow-hidden"><Skeleton className="h-full" style={{ width: `${width}%` }} /></div><span className="w-14 text-right"><SkeletonText width="2.5em" /></span></li>)}</ul>
      </section>)}</div>
      <section><h2 className="text-[14px] font-medium mb-2">最近被拦截</h2><ConsoleTable<{ id: string }> rows={[]} loading skeletonRows={3} columns={['时间', '客户端', '模型', '原因', '来源'].map(header => ({ key: header, header, render: () => null }))} /></section>
    </SkeletonRegion>;
  }
  const windowLabel = dashboardWindows[report.window];
  return <div className="max-w-[1280px] mx-auto space-y-7">
    <header className="flex items-start justify-between gap-4">
      <div><h1 className="text-[26px] font-semibold tracking-tight">总览</h1><p className="text-[14px] text-[var(--mute)] mt-1">{windowLabel}{'使用情况'}{' · '}{formatRange(report.since, report.until)}{' · UTC+8'}</p></div>
      <SegmentedControl<string> value={window} onChange={setWindow} options={[{ value: '24h', label: '24h' }, { value: '7d', label: '7d' }, { value: '30d', label: '30d' }]} />
    </header>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 -mt-3">
      <ReportFreshness report={report} />
      {error && <p role="alert" className="text-[12.5px] text-[var(--ink-3)]">{error}{' · 正在显示上次统计'}</p>}
      <button type="button" disabled={loading} onClick={() => void reload()} className="inline-flex items-center h-8 px-3 rounded-[9px] border border-[var(--input)] bg-[var(--surface)] text-[12.5px] font-semibold text-[var(--ink)] shadow-[var(--shadow-xs)] hover:bg-[var(--muted)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors">{loading ? '正在获取统计…' : error ? '重试统计' : '刷新统计'}</button>
    </div>
    <WalletStrip wallet={report.wallet} onManage={() => navigate('/plans')} onSubscribe={() => navigate('/plans')} />
    <MetricGrid items={[{ label: '请求数', value: report.kpis.requestCount.toLocaleString() }, { label: '成功率', value: (report.kpis.successRate * 100).toFixed(1) + '%' }, { label: '被拦截', value: report.kpis.blockedCount.toLocaleString() }, { label: 'Token 消耗', value: formatDashboardNumber(report.kpis.tokenCount) }]} />
    <section className="border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]">
      <div className="flex items-center justify-between gap-3 mb-3"><div className="flex items-baseline gap-2"><h2 className="text-[14px] font-medium">模型趋势</h2><span className="text-[12.5px] text-[var(--ink-3)]">{report.bucket === 'hour' ? '每小时' : '每天'}</span></div><SegmentedControl<string> value={trendMetric} onChange={setTrendMetric} options={[{ value: 'count', label: '请求数' }, { value: 'tokens', label: 'Token' }]} /></div>
      {trendData && trendData.series.length > 0 ? <StackedUsageChart series={trendData.series} xLabels={trendData.xAxis} height={220} formatX={value => formatDashboardBucket(value, report.bucket)} formatValue={value => formatDashboardNumber(value)} /> : <div className="h-[220px] flex items-center justify-center text-[13px] text-[var(--ink-3)]">暂无数据</div>}
    </section>
    <div className="grid md:grid-cols-2 gap-6">
      <section>
        <div className="flex items-center justify-between mb-3"><h2 className="text-[14px] font-medium">Top 客户端</h2><SegmentedControl<string> value={clientMetric} onChange={setClientMetric} options={[{ value: 'count', label: '请求数' }, { value: 'tokens', label: 'Token' }]} /></div>
        <RankedUsageList items={report.topClients.map(client => ({ label: client.name, value: clientMetric === 'count' ? client.count : client.tokens }))} formatValue={value => clientMetric === 'tokens' ? formatDashboardNumber(value) : value.toLocaleString()} emptyLabel={`${windowLabel}没有请求。`} />
      </section>
      <section>
        <div className="flex items-center justify-between mb-3"><h2 className="text-[14px] font-medium">Top 模型</h2><SegmentedControl<string> value={modelMetric} onChange={setModelMetric} options={[{ value: 'count', label: '请求数' }, { value: 'tokens', label: 'Token' }]} /></div>
        <RankedUsageList items={report.topModels.map(model => ({ label: model.model, value: modelMetric === 'count' ? model.count : model.tokens }))} formatValue={value => modelMetric === 'tokens' ? formatDashboardNumber(value) : value.toLocaleString()} emptyLabel={`${windowLabel}没有识别到模型。`} />
      </section>
    </div>
    <section>
      <h2 className="text-[14px] font-medium mb-2">最近被拦截</h2>
      <ConsoleTable columns={[
        { key: 'created_at', header: '时间', render: row => new Date(row.created_at).toLocaleString() },
        { key: 'client_name', header: '客户端', render: row => row.client_name },
        { key: 'request_model', header: '模型', render: row => row.request_model ?? '-' },
        { key: 'block_reason', header: '原因', render: row => row.block_reason ? <ConsoleBadge tone="warn">{row.block_reason}</ConsoleBadge> : '-' },
        { key: 'block_source', header: '来源', render: row => row.block_source === 'gw' ? '网关' : row.block_source === 'up' ? '上游' : row.block_source === 'client' ? '调用方' : '-' },
      ]} rows={report.recentBlocks} emptyLabel={`${windowLabel}没有被拦截的请求。`} />
    </section>
    {loading && <div className="text-[12.5px] text-[var(--ink-3)]">刷新中…</div>}
  </div>;
}
