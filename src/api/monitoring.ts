import type { CacheMonitorReport, NetworkMonitorReport } from '../pages/system-monitor/system-monitor-types.ts';
import type { HostMetricsReport, NetworkQualityReport, KibanaSessionResult } from '../pages/host-monitor/host-monitor-types.ts';
import type { MetricsReport } from '../pages/metrics/metric-types.ts';
import type { ModerationLogsResult } from '../pages/moderation-logs/moderation-log-types.ts';
import type { AuditResult } from '../pages/audit/audit-types.ts';
import type { AdminRequestLog, AdminRequestLogsResult } from '../pages/admin-logs/admin-log-types.ts';
import type { AdminOverviewReport } from '../pages/admin-overview-types.ts';
import type { SystemRuntimeInfo, SystemComponents, ReloadReport } from '../pages/system/system-types.ts';
import type { ResourceTransport, JsonValue, JsonObject, ResourceSegment } from './resource-transport.ts';

/** Monitoring endpoints; caller-owned DTO/query serialization is preserved. */
export function createMonitoringApi({ requestJson }: ResourceTransport) {
  return {
    lifecycle: <T=JsonValue>(range: { from: string; to: string }, signal: AbortSignal, preset?: string) => requestJson<T>(`/admin/account-lifecycle?${new URLSearchParams(preset && ['7d','30d'].includes(preset) ? {range:preset} : { from: range.from, to: range.to }).toString()}`, { signal }),
    overview: (query: ResourceSegment) => requestJson<AdminOverviewReport>(`/admin/overview?${query}`),
    requestLogs: (query: ResourceSegment) => requestJson<AdminRequestLogsResult>(`/admin/request-logs?${query}`),
    getRequestLogsByIdCreatedAtValue: (id1: ResourceSegment, query2: ResourceSegment) => requestJson<AdminRequestLog>(`/admin/request-logs/${id1}?created_at=${query2}`),
    clearRequestLogs: () => requestJson<{deleted:number}>("/admin/request-logs", { method: 'DELETE' }),
    moderationLogs: (query: ResourceSegment) => requestJson<ModerationLogsResult>(`/admin/moderation-logs?${query}`),
    keyUsage: <T=JsonValue>(query: ResourceSegment) => requestJson<T>(`/admin/usage/keys?${query}`),
    metrics: (query: ResourceSegment) => requestJson<MetricsReport>(`/admin/metrics?window=${query}`),
    audit: (query: ResourceSegment, refresh = false) => requestJson<AuditResult>(`/admin/audit?${query}`, refresh ? { cache: 'reload' } : undefined),
    clearAudit: () => requestJson<{ ok: true; deleted: number }>('/admin/audit', { method: 'DELETE', body: JSON.stringify({ confirm: true }) }),
    systemInfo: () => requestJson<SystemRuntimeInfo>("/admin/system/info"),
    systemComponents: () => requestJson<SystemComponents>("/admin/system/components"),
    reload: () => requestJson<ReloadReport>("/admin/system/reload", { method: 'POST' }),
    networkQuality: () => requestJson<NetworkQualityReport>("/admin/network-quality"),
    hostMetrics: (query: ResourceSegment) => requestJson<HostMetricsReport>(`/admin/host-metrics?intervalMs=${query}`),
    kibanaSession: () => requestJson<KibanaSessionResult>("/admin/kibana/session", { method: 'POST' }),
    cache: (query: ResourceSegment) => requestJson<CacheMonitorReport>(`/admin/system-monitor/cache?hours=${query}`),
    network: (query: ResourceSegment) => requestJson<NetworkMonitorReport>(`/admin/system-monitor/network?windowMinutes=${query}`),
  };
}
