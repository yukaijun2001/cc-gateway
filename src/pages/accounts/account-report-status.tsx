import type { AccountReportMetadata } from '../../api/account-report-types.ts';

export function AccountReportStatus({ report }: { report?: AccountReportMetadata | null }) {
  if (!report || report.report_generated_at === undefined && !report.report_refreshing && !report.report_stale) return null;
  const generatedAt = report.report_generated_at ? new Date(report.report_generated_at) : null;
  const label = report.report_refreshing ? '统计更新中…' : report.report_stale ? '正在显示上次统计' : '统计已更新';
  return <p role="status" className="text-[12px] text-[var(--ink-3)]">{label}{generatedAt && !Number.isNaN(generatedAt.getTime()) ? ` · 统计时间 ${generatedAt.toLocaleString('zh-CN', { hour12: false })}` : ''}</p>;
}
