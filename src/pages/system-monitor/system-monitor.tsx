import * as p from 'react';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { HostMonitorDependencies, HostSeriesPoint } from '../host-monitor/host-monitor-types.ts';
import type { CacheBucket, CacheTop, CacheMonitorReport, TcpStats, TcpPeer, TcpView, TcpSeries, TcpSeriesPicker, ProbeResult, NetworkMonitorReport } from './system-monitor-types.ts';
import { monitoringResources } from '../../api/extended-resources.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { SegmentedControl, MetricGrid, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
export function createSystemMonitor({Chart}:HostMonitorDependencies) {
const SM_CACHE_RANGES = [{
    value: "1",
    label: "1小时"
}, {
    value: "3",
    label: "3小时"
}, {
    value: "6",
    label: "6小时"
}, {
    value: "12",
    label: "12小时"
}, {
    value: "24",
    label: "24小时"
}], SM_BUCKET_LABELS:Record<string,string> = {
    first: "会话首条",
    lt5m: "< 5 分钟",
    "5-10m": "5–10 分钟",
    "10-30m": "10–30 分钟",
    "30-60m": "30–60 分钟",
    gt60m: "> 60 分钟"
}, SM_STALE_BUCKETS = new Set(["5-10m", "10-30m", "30-60m", "gt60m"]);
function smRatio(e:number|null|undefined) {
    return e == null || !Number.isFinite(e) ? "—" : `${(e * 100).toFixed(1)}%`
}
function smCount(e:number) {
    return e.toLocaleString()
}
function smTokens(e:number) {
    return e >= 1e9 ? `${(e / 1e9).toFixed(2)}B` : e >= 1e6 ? `${(e / 1e6).toFixed(2)}M` : e >= 1e3 ? `${(e / 1e3).toFixed(1)}K` : String(e)
}
function smMoney(e:number) {
    return `$${e.toFixed(2)}`
}
const smMono = (e = "") => `text-[12.5px] tabular-nums ${e}`,
    SmCacheColumns:ConsoleColumn<CacheBucket>[] = [{
        key: "bucket",
        header: "距上次请求",
        render: e => <span className={"text-[13px]"}>{SM_BUCKET_LABELS[e.bucket]}</span>
    }, {
        key: "requests",
        header: "请求数",
        render: e => <span className={smMono()}>{smCount(e.requests)}</span>,
        className: "text-right"
    }, {
        key: "misses",
        header: "完全未命中",
        render: e => <span className={smMono()}>{smCount(e.fullMisses)}</span>,
        className: "text-right"
    }, {
        key: "missRate",
        header: "未命中率",
        render: e => <span className={smMono(SM_STALE_BUCKETS.has(e.bucket) && (e.fullMissRate ?? 0) >= .5 ? "text-[var(--err)]" : "")}>{smRatio(e.fullMissRate)}</span>,
        className: "text-right"
    }, {
        key: "readPct",
        header: "缓存读取占比",
        render: e => <span className={smMono()}>{smRatio(e.readPct)}</span>,
        className: "text-right"
    }, {
        key: "write1h",
        header: "1h 写入占比",
        render: e => <span className={smMono()}>{smRatio(e.write1hShare)}</span>,
        className: "text-right"
    }];
function smTopColumns(e:string): ConsoleColumn<CacheTop>[] {
    return [{
        key: "name",
        header: e,
        render: t => <div className={"flex flex-col"}>{<span className={"text-[13px]"}>{t.name ?? "（已删除）"}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{t.id}</span>}</div>
    }, {
        key: "requests",
        header: "请求数",
        render: t => <span className={smMono()}>{smCount(t.requests)}</span>,
        className: "text-right"
    }, {
        key: "misses",
        header: "≥5m 未命中",
        render: t => <span className={smMono()}>{smCount(t.staleMissRequests)}</span>,
        className: "text-right"
    }, {
        key: "write",
        header: "浪费写入 tokens",
        render: t => <span className={smMono()}>{smTokens(t.staleMissWriteTokens)}</span>,
        className: "text-right"
    }, {
        key: "cost",
        header: "未命中 cost",
        render: t => <span className={smMono()}>{smMoney(t.staleMissCost)}</span>,
        className: "text-right"
    }]
}
const SmTopClientColumns = smTopColumns("客户端"),
    SmTopAccountColumns = smTopColumns("账号"),
    SmCacheSeries = [{
        key: "stale",
        label: "间隔≥5m 未命中率",
        color: "var(--chart-red)"
    }, {
        key: "fresh",
        label: "间隔<5m 未命中率",
        color: "var(--chart-green)"
    }, {
        key: "write1h",
        label: "1h 写入占比",
        color: "var(--chart-blue)"
    }];
function SmCachePanel() {
    const [e, t] = p.useState("3"), [r, s] = p.useState<CacheMonitorReport|null>(null), [a, i] = p.useState<string|null>(null);
    const [cacheRevision, setCacheRevision] = p.useState(0), [cacheLoading, setCacheLoading] = p.useState(true);
    p.useEffect(() => {
        let m = !1;
        setCacheLoading(true);
        return monitoringResources.cache(e).then(x => {
            m || (s(x), i(null))
        }).catch(x => {
            m || i((x == null ? void 0 : x.message) ?? "加载失败")
        }).finally(() => { if (!m) setCacheLoading(false); }), () => {
            m = !0
        }
    }, [e, cacheRevision]);
    useConsoleHydration([`/admin/system-monitor/cache?hours=${e}`], ([value]) => { s(value as CacheMonitorReport); setCacheLoading(false); });
    useConsoleRefresh(() => setCacheRevision(value => value + 1));
    const o = !a && (r == null ? void 0 : r.hours) !== Number(e),
        u = p.useMemo(() => ((r == null ? void 0 : r.buckets) ?? []).map(m => ({
            ...m,
            id: m.bucket
        })), [r]),
        d = p.useMemo(() => ((r == null ? void 0 : r.hourly) ?? []).map(m => {
            const x:HostSeriesPoint = {
                t: new Date(m.hour).getTime()
            };
            return m.staleMissRate != null && (x.stale = m.staleMissRate * 100), m.freshMissRate != null && (x.fresh = m.freshMissRate * 100), m.write1hShare != null && (x.write1h = m.write1hShare * 100), x
        }), [r]),
        h = r == null ? void 0 : r.waste;
    if (!r) return <section className="space-y-4">{a && !cacheLoading ? <LoadError title="缓存监控加载失败" message={a} onRetry={() => setCacheRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在加载缓存监控" cards={4} columns={6} rows={6} chartHeight={220} />}</section>;
    return <section className={"space-y-4"}>{<div className={"flex items-start justify-between gap-4 flex-wrap"}>{<p className={"text-[13px] text-[var(--ink-3)] max-w-[760px]"}>{"按同一出站会话内距上一次请求的间隔分桶。「完全未命中」指上游缓存读取为 0 且有缓存写入。 间隔≥5 分钟的完全未命中通常是 5m TTL 过期所致。"}</p>}{<div className={"flex items-center gap-2 shrink-0"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"范围"}</span>}{<SegmentedControl<string> value={e} onChange={t} options={SM_CACHE_RANGES} />}</div>}</div>}{a && <div className={"border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--err)]"}>{a}</div>}{o && <div className={"text-[14px] text-[var(--mute)]"}>{"Loading…"}</div>}{h && <MetricGrid cols={4} items={[{
                label: "≥5m 完全未命中",
                value: smCount(h.staleMissRequests),
                sub: `近 ${r!.hours} 小时请求数`,
                tone: h.staleMissRequests > 0 ? "warn" : ""
            }, {
                label: "浪费写入 tokens",
                value: smTokens(h.staleMissWriteTokens),
                sub: `占全部写入 ${smRatio(h.totalWriteTokens > 0 ? h.staleMissWriteTokens / h.totalWriteTokens : null)}`
            }, {
                label: "未命中 cost",
                value: smMoney(h.staleMissCost),
                sub: `占全部 cost ${smRatio(h.totalCost > 0 ? h.staleMissCost / h.totalCost : null)}`,
                tone: h.totalCost > 0 && h.staleMissCost / h.totalCost >= .1 ? "err" : ""
            }, {
                label: "窗口总 cost",
                value: smMoney(h.totalCost),
                sub: `总写入 ${smTokens(h.totalWriteTokens)} tokens`
            }]} />}{u.length > 0 && <section className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<ConsoleTable rows={u} columns={SmCacheColumns} emptyLabel={"窗口内没有带会话的请求"} />}</section>}{d.length > 0 && <section className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"每小时未命中率"}</h3>}{<Chart data={d} seriesDefs={SmCacheSeries} formatY={m => `${m.toFixed(0)}%`} formatValue={m => `${m.toFixed(1)}%`} />}</section>}{r && <div className={"grid grid-cols-1 lg:grid-cols-2 gap-4"}>{<section className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] px-3.5 pt-3"}>{"Top 客户端（按未命中 cost）"}</h3>}{<ConsoleTable rows={r.topClients} columns={SmTopClientColumns} emptyLabel={"没有数据"} />}</section>}{<section className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] px-3.5 pt-3"}>{"Top 账号（按未命中 cost）"}</h3>}{<ConsoleTable rows={r.topAccounts} columns={SmTopAccountColumns} emptyLabel={"没有数据"} />}</section>}</div>}</section>
}
const SM_NETWORK_WINDOWS = [{
    value: "60",
    label: "1小时"
}, {
    value: "360",
    label: "6小时"
}, {
    value: "1440",
    label: "24小时"
}], SM_NETWORK_REFRESH_MS = 15e3, SM_MAX_PROBE_SERIES = 8, SM_SERIES_COLORS = ["var(--ok)", "var(--info)", "var(--warn)", "var(--err)", "var(--primary)", "var(--ink-2)", "var(--ink-3)", "var(--mute)"];
function smMs(e:number|null|undefined) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 100 ? `${e.toFixed(0)} ms` : `${e.toFixed(1)} ms`
}
function smPercent(e:number|null|undefined, t = 2) {
    return e == null || !Number.isFinite(e) ? "—" : `${(e * 100).toFixed(t)}%`
}
function smBits(e:number|null|undefined) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e9 ? `${(e / 1e9).toFixed(2)} Gbps` : e >= 1e6 ? `${(e / 1e6).toFixed(1)} Mbps` : e >= 1e3 ? `${(e / 1e3).toFixed(0)} Kbps` : `${e.toFixed(0)} bps`
}
function smClock(e:number) {
    return new Date(e).toLocaleTimeString()
}
function smDuration(e:number) {
    return e >= 6e4 ? `${Math.round(e / 6e4)} 分钟` : `${Math.round(e / 1e3)} 秒`
}
const smMonoCell = "text-[12.5px] tabular-nums";
function smPeerColumns(e:boolean): ConsoleColumn<TcpPeer>[] {
    const t:ConsoleColumn<TcpPeer>[] = [{
        key: "peer",
        header: "对端",
        render: r => <span className={"font-mono text-[12px] break-all"}>{r.peer}</span>
    }];
    return e && t.push({
        key: "egress",
        header: "出口",
        render: r => <ConsoleBadge tone={r.egress === "direct" ? "ok" : "warn"}>{r.egress === "unmatched" ? "未识别代理" : r.egress ?? "—"}</ConsoleBadge>
    }), t.push({
        key: "conns",
        header: "连接",
        render: r => <span className={smMonoCell}>{r.connections}</span>,
        className: "text-right"
    }, {
        key: "srtt",
        header: "srtt p50 / p95",
        render: r => <span className={smMonoCell}>{smMs(r.srttP50Ms)}{" / "}{smMs(r.srttP95Ms)}</span>,
        className: "text-right"
    }, {
        key: "minrtt",
        header: "minrtt p50",
        render: r => <span className={smMonoCell}>{smMs(r.minRttP50Ms)}</span>,
        className: "text-right"
    }, {
        key: "retrans",
        header: "重传率",
        render: r => <span className={`${smMonoCell} ${(r.retransRate ?? 0) >= .01 ? "text-[var(--err)]" : ""}`}>{smPercent(r.retransRate)}</span>,
        className: "text-right"
    }, {
        key: "rate",
        header: "delivery p50（非受限 / 全部）",
        render: r => <span className={smMonoCell}>{smBits(r.deliveryRateP50Bps)}{" / "}{smBits(r.deliveryRateAllP50Bps)}</span>,
        className: "text-right"
    }), t
}
const SmPeerColumns = smPeerColumns(!1),
    SmPeerEgressColumns = smPeerColumns(!0);
function smPeerStats(e:TcpStats) {
    return [{
        label: "连接数",
        value: String(e.connections),
        sub: `app_limited ${e.appLimitedConnections}`
    }, {
        label: "srtt p50 / p95",
        value: smMs(e.srttP50Ms),
        sub: `p95 ${smMs(e.srttP95Ms)} · max ${smMs(e.srttMaxMs)}`
    }, {
        label: "minrtt p50",
        value: smMs(e.minRttP50Ms),
        sub: "链路物理下限"
    }, {
        label: "重传率",
        value: smPercent(e.retransRate),
        sub: "Σbytes_retrans / Σbytes_sent",
        tone: (e.retransRate ?? 0) >= .01 ? "err" : (e.retransRate ?? 0) > .002 ? "warn" : ""
    }, {
        label: "delivery p50",
        value: smBits(e.deliveryRateP50Bps),
        sub: `含 app_limited ${smBits(e.deliveryRateAllP50Bps)}`
    }]
}
const SmRttSeries = [{
    key: "p50",
    label: "srtt p50",
    color: "var(--chart-blue)"
}, {
    key: "p95",
    label: "srtt p95",
    color: "var(--chart-amber)"
}, {
    key: "min",
    label: "minrtt p50",
    color: "var(--chart-green)"
}], SmRetransSeries = [{
    key: "retrans",
    label: "重传率",
    color: "var(--chart-red)"
}], SmRateSeries = [{
    key: "rate",
    label: "非 app_limited p50",
    color: "var(--chart-green)"
}, {
    key: "rateAll",
    label: "全部 p50",
    color: "var(--chart-label)"
}];
function smBuildSeries(e:TcpSeries[], t:TcpSeriesPicker) {
    const r:HostSeriesPoint[] = [], s:HostSeriesPoint[] = [], a:HostSeriesPoint[] = [];
    for (const i of e) {
        const o = t(i),
            u:HostSeriesPoint = {
                t: i.t
            },
            d:HostSeriesPoint = {
                t: i.t
            },
            h:HostSeriesPoint = {
                t: i.t
            };
        o?.srttP50Ms != null && (u.p50 = o.srttP50Ms), o?.srttP95Ms != null && (u.p95 = o.srttP95Ms), o?.minRttP50Ms != null && (u.min = o.minRttP50Ms), o?.retransRate != null && (d.retrans = o.retransRate * 100), o?.deliveryRateP50Bps != null && (h.rate = o.deliveryRateP50Bps / 1e6), o?.deliveryRateAllP50Bps != null && (h.rateAll = o.deliveryRateAllP50Bps / 1e6), r.push(u), s.push(d), a.push(h)
    }
    return {
        rtt: r,
        retrans: s,
        rate: a
    }
}
function SmCard({
    title: e,
    children: t
}: {title:ReactNode;children?:ReactNode}) {
    return <section className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] mb-2"}>{e}</h3>}{t}</section>
}
function SmNote({
    children: e,
    tone: t = "mute"
}: {children?:ReactNode;tone?:string}) {
    return <div className={`border bg-[var(--surface)] px-3 py-2 text-[13px] ${t === "err" ? "border-[var(--err)] text-[var(--err)]" : "border-[var(--rule)] text-[var(--ink-3)]"}`}>{e}</div>
}
function SmTcpSection({
    title: e,
    note: t,
    view: r,
    series: s,
    pick: a,
    columns: i
}: {title:ReactNode;note:ReactNode;view?:TcpView|null;series:TcpSeries[];pick:TcpSeriesPicker;columns:ConsoleColumn<TcpPeer>[]}) {
    const o = p.useMemo(() => smBuildSeries(s, a), [s, a]),
        u = p.useMemo(() => r != null && r.available ? r.peers.map(d => ({
            ...d,
            id: d.peer
        })) : [], [r]);
    return <section className={"space-y-3"}>{<div className={"flex items-baseline justify-between gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{e}</h2>}{(r == null ? void 0 : r.available) && <span className={"text-[12px] text-[var(--ink-3)]"}>{"采样于 "}{smClock(r!.sampledAtMs)}</span>}</div>}{<p className={"text-[13px] text-[var(--ink-3)]"}>{t}</p>}{!r && <SmNote>{"尚无采样数据，等待首轮采样完成。"}</SmNote>}{(r == null ? void 0 : r.available) === !1 && <SmNote tone={"err"}>{"不可用："}{r!.reason}</SmNote>}{(r == null ? void 0 : r.available) && <MetricGrid cols={5} items={smPeerStats(r!.overall)} />}{s.length > 0 && <div className={"grid grid-cols-1 lg:grid-cols-3 gap-4"}>{<SmCard title={"RTT"}>{<Chart data={o.rtt} seriesDefs={SmRttSeries} formatY={d => `${d.toFixed(0)}ms`} formatValue={smMs} />}</SmCard>}{<SmCard title={"重传率"}>{<Chart data={o.retrans} seriesDefs={SmRetransSeries} formatY={d => `${d.toFixed(2)}%`} formatValue={d => `${d.toFixed(2)}%`} />}</SmCard>}{<SmCard title={"delivery_rate p50"}>{<Chart data={o.rate} seriesDefs={SmRateSeries} formatY={d => `${d.toFixed(0)}M`} formatValue={d => smBits(d * 1e6)} />}</SmCard>}</div>}{u.length > 0 && <section className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<ConsoleTable rows={u} columns={i} emptyLabel={"没有连接"} />}</section>}</section>
}
const SmProbeColumns:ConsoleColumn<ProbeResult>[] = [{
    key: "egress",
    header: "出口",
    render: e => <span className={"text-[13px]"}>{e.egressLabel}</span>
}, {
    key: "status",
    header: "结果",
    render: e => e.ok ? <ConsoleBadge tone={"ok"}>{"HTTP "}{e.httpStatus}</ConsoleBadge> : <ConsoleBadge tone={"err"}>{"失败"}</ConsoleBadge>
}, {
    key: "dns",
    header: "DNS",
    render: e => <span className={smMonoCell}>{smMs(e.dnsMs)}</span>,
    className: "text-right"
}, {
    key: "connect",
    header: "TCP 建连",
    render: e => <span className={smMonoCell}>{smMs(e.connectMs)}</span>,
    className: "text-right"
}, {
    key: "tls",
    header: "TLS",
    render: e => <span className={smMonoCell}>{smMs(e.tlsMs)}</span>,
    className: "text-right"
}, {
    key: "ttfb",
    header: "首字节",
    render: e => <span className={smMonoCell}>{smMs(e.ttfbMs)}</span>,
    className: "text-right"
}, {
    key: "total",
    header: "总耗时",
    render: e => <span className={smMonoCell}>{smMs(e.totalMs)}</span>,
    className: "text-right"
}, {
    key: "error",
    header: "错误",
    render: e => <span className={"text-[12.5px] text-[var(--err)] break-all"}>{e.error ?? ""}</span>
}];
function SmProbeSection({
    data: e
}: {data:NetworkMonitorReport}) {
    const t = p.useMemo(() => e.probes.map(a => ({
            ...a,
            id: a.egressId
        })), [e]),
        r = p.useMemo(() => e.probes.slice(0, SM_MAX_PROBE_SERIES).map((a, i) => ({
            key: a.egressId,
            label: a.egressLabel,
            color: SM_SERIES_COLORS[i % SM_SERIES_COLORS.length]
        })), [e]),
        s = p.useMemo(() => e.probeSeries.map(a => {
            const i:HostSeriesPoint = {
                t: a.t
            };
            for (const o of a.results) o.totalMs != null && (i[o.egressId] = o.totalMs);
            return i
        }), [e]);
    return <section className={"space-y-3"}>{<div className={"flex items-baseline justify-between gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"主动探测"}</h2>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{"每 "}{smDuration(e.probeIntervalMs)}{" · "}{e.probeUrl}</span>}</div>}{<p className={"text-[13px] text-[var(--ink-3)]"}>{"每个出口发一个不带凭据的请求，上游很快返回 4xx，只量网络不量模型。经代理时 DNS、建连和 TLS 发生在代理 agent 内部，无法拆分，显示为 —，首字节与总耗时包含这些阶段。"}</p>}{t.length === 0 ? <SmNote>{"尚无探测结果，等待首轮探测完成。"}</SmNote> : <section className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<ConsoleTable rows={t} columns={SmProbeColumns} emptyLabel={"没有出口"} />}</section>}{s.length > 0 && r.length > 0 && <SmCard title={`总耗时趋势${e.probes.length > SM_MAX_PROBE_SERIES ? `（前 ${SM_MAX_PROBE_SERIES} 个出口）` : ""}`}>{<Chart data={s} seriesDefs={r} formatY={a => `${a.toFixed(0)}ms`} formatValue={smMs} />}</SmCard>}</section>
}
const smPickClient = (e:TcpSeries) => e.client,
    smPickUpstream = (e:TcpSeries) => e.upstream;
function SmNetworkPanel() {
    var o, u;
    const [e, t] = p.useState("60"), [r, s] = p.useState<NetworkMonitorReport|null>(null), [a, i] = p.useState<string|null>(null);
    const [networkRevision, setNetworkRevision] = p.useState(0), [networkLoading, setNetworkLoading] = p.useState(true);
    useConsoleHydration([`/admin/system-monitor/network?windowMinutes=${e}`], ([value]) => { s(value as NetworkMonitorReport); setNetworkLoading(false); });
    useConsoleRefresh(() => setNetworkRevision(value => value + 1));
    const initialNetwork = !r ? a && !networkLoading ? <LoadError title="网络链路加载失败" message={a} onRetry={() => setNetworkRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在加载网络链路" cards={4} columns={6} rows={6} chartHeight={220} /> : null;
    return p.useEffect(() => {
        let d = !1;
        const h = () => {
            setNetworkLoading(true);
            monitoringResources.network(e).then(x => {
                d || (s(x), i(null))
            }).catch(x => {
                d || i((x == null ? void 0 : x.message) ?? "加载失败")
            }).finally(() => { if (!d) setNetworkLoading(false); })
        };
        h();
        const m = setInterval(h, SM_NETWORK_REFRESH_MS);
        return () => {
            d = !0, clearInterval(m)
        }
    }, [e, networkRevision]), initialNetwork ?? <section className={"space-y-6"}>{<div className={"flex items-start justify-between gap-4 flex-wrap"}>{<p className={"text-[13px] text-[var(--ink-3)]"}>{r != null && r.enabled ? `TCP 每 ${smDuration(r.tcpIntervalMs)} 采样一次。` : ""}{"delivery_rate 分开给出非 app_limited 与全部样本：app_limited 的连接受应用自身节奏限制，只代表链路速率的下限。"}</p>}{<div className={"flex items-center gap-2 shrink-0"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"窗口"}</span>}{<SegmentedControl<string> value={e} onChange={t} options={SM_NETWORK_WINDOWS} />}</div>}</div>}{a && <SmNote tone={"err"}>{a}</SmNote>}{r && !r.enabled && <SmNote>{"网络链路监控未启用。需要在部署时叠加 docker-compose.system-monitor.yml 并设置 SYSTEM_MONITOR_ENABLED=true 才能采集数据。"}</SmNote>}{(r == null ? void 0 : r.enabled) && <Fragment>{<SmTcpSection title={"客户端 → 网关"} note={`宿主（或指定容器）netns 内本地端口 ${r!.clientPorts.join(", ")} 的已建立连接，按客户端地址聚合，由 tcp-stats-agent 采集。`} view={(o = r!.tcp) == null ? void 0 : o.client} series={r!.tcpSeries} pick={smPickClient} columns={SmPeerColumns} />}{<SmTcpSection title={"网关 → 上游"} note={"gateway 容器 netns 内去往公网或出站代理的连接，按 对端:端口 聚合并标注出口。经代理的连接 RTT 只到代理为止；绑定 TLS 指纹的账号由 tls-sidecar 出站，那部分连接不在这里。"} view={(u = r!.tcp) == null ? void 0 : u.upstream} series={r!.tcpSeries} pick={smPickUpstream} columns={SmPeerEgressColumns} />}{<SmProbeSection data={r!} />}</Fragment>}</section>
}
const SM_TABS = [{
    value: "cache",
    label: "缓存命中"
}, {
    value: "network",
    label: "网络链路"
}], SM_TAB_KEY = "cc.systemMonitor.tab";
function smReadTab() {
    try {
        const e = window.localStorage.getItem(SM_TAB_KEY);
        return SM_TABS.some(t => t.value === e) ? e! : "cache"
    } catch {
        return "cache"
    }
}
function SysMonPage() {
    const [e, t] = p.useState(smReadTab);
    return p.useEffect(() => {
        try {
            window.localStorage.setItem(SM_TAB_KEY, e)
        } catch { }
    }, [e]), <div className={"max-w-[1200px] mx-auto space-y-6"}>{<header>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"系统监控"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"上游缓存命中 · 客户端与上游 TCP 链路 · 出口探测"}</p>}</header>}{<SegmentedControl<string> value={e} onChange={t} options={SM_TABS} />}{e === "cache" ? <SmCachePanel /> : <SmNetworkPanel />}</div>
}
return {SM_CACHE_RANGES,smRatio,smCount,smTokens,smMoney,smMono,smTopColumns,SmTopClientColumns,SmCachePanel,SM_NETWORK_WINDOWS,smMs,smPercent,smBits,smClock,smDuration,smMonoCell,smPeerColumns,SmPeerColumns,smPeerStats,SmRttSeries,smBuildSeries,SmCard,SmNote,SmTcpSection,SmProbeColumns,SmProbeSection,smPickClient,SmNetworkPanel,SM_TABS,smReadTab,SysMonPage,SM_BUCKET_LABELS,SM_STALE_BUCKETS,SmCacheColumns,SmTopAccountColumns,SmCacheSeries,SM_NETWORK_REFRESH_MS,SM_MAX_PROBE_SERIES,SM_SERIES_COLORS,SmPeerEgressColumns,SmRetransSeries,SmRateSeries,smPickUpstream,SM_TAB_KEY};
}
