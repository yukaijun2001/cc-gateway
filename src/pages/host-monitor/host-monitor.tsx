import * as p from 'react';
import {useConsoleHydration} from '../../api/use-console-read.ts';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { HostNumber, HostSeriesPoint, HostAlert, HostPressure, HostSnapshot, HostDisk, HostContainer, HostMetricsReport, PingResult, TraceHop, TraceRoute, NetworkQualityReport, HostMonitorDependencies } from './host-monitor-types.ts';
import { monitoringResources } from '../../api/extended-resources.ts';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { SegmentedControl, MetricGrid, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
export function createHostMonitor({Chart}:HostMonitorDependencies) {
const Rye = 15e3,
    Iye = 3600 * 1e3,
    bI = ["var(--chart-green)", "var(--chart-blue)", "var(--chart-amber)", "var(--chart-red)", "var(--chart-fable)", "var(--chart-purple)"],
    Fye: Record<string,string> = {
        ok: "ok",
        degraded: "warn",
        down: "err"
    },
    $ye: Record<string,string> = {
        ok: "正常",
        degraded: "劣化",
        down: "不通"
    };
function Hye(e:number) {
    return new Date(e).toLocaleTimeString()
}
function yu(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(1)} ms`
}
function ok(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(0)}%`
}
function CI(e:number) {
    const t = Math.round(e / 6e4);
    return t >= 60 ? `${(t/60).toFixed(t%60===0?0:1)} 小时` : t >= 1 ? `${t} 分钟` : `${Math.round(e/1e3)} 秒`
}
function Uye(e:TraceHop) {
    return e.rttsMs.length > 0 ? Math.min(...e.rttsMs) : null
}
const zye: ConsoleColumn<PingResult>[] = [{
    key: "target",
    header: "目标",
    render: e => <div className={"flex flex-col"}>{<span className={"text-[13px]"}>{e.label}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{e.address}</span>}</div>
}, {
    key: "quality",
    header: "状态",
    render: e => <ConsoleBadge tone={Fye[e.quality]}>{$ye[e.quality]}</ConsoleBadge>
}, {
    key: "loss",
    header: "丢包",
    render: e => <span className={`text-[12.5px] tabular-nums ${e.lossPercent>0?"text-[var(--err)]":""}`}>{ok(e.lossPercent)}{<span className={"text-[var(--ink-3)]"}>{" ("}{e.packetsReceived}{"/"}{e.packetsSent}{")"}</span>}</span>,
    className: "text-right"
}, {
    key: "avg",
    header: "平均 RTT",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{yu(e.rttAvgMs)}</span>,
    className: "text-right"
}, {
    key: "minmax",
    header: "最小 / 最大",
    render: e => <span className={"text-[12.5px] tabular-nums text-[var(--ink-3)]"}>{yu(e.rttMinMs)}{" / "}{yu(e.rttMaxMs)}</span>,
    className: "text-right"
}, {
    key: "jitter",
    header: "抖动",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{yu(e.rttMdevMs)}</span>,
    className: "text-right"
}];
function Gye({
    result: e
}: {result:TraceRoute}) {
    return <div className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-baseline justify-between gap-3 mb-2"}>{<div className={"flex items-baseline gap-2"}>{<span className={"text-[14px]"}>{e.label}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{e.address}</span>}</div>}{<div className={"flex items-center gap-2 shrink-0"}>{e.ok ? <ConsoleBadge tone={e.reached ? "ok" : "warn"}>{e.reached ? "可达" : "未抵达"}</ConsoleBadge> : <ConsoleBadge tone={"err"}>{"失败"}</ConsoleBadge>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{Hye(e.ranAtMs)}</span>}</div>}</div>}{e.error && <div className={"text-[12.5px] text-[var(--err)] mb-2"}>{e.error}</div>}{e.hops.length > 0 && <ol className={"space-y-[1px]"}>{e.hops.map(t => {
                const r = Uye(t);
                return <li className={"flex items-baseline gap-2 text-[12.5px] leading-5"} key={t.hop}>{<span className={"w-6 shrink-0 text-right tabular-nums text-[var(--ink-3)]"}>{t.hop}</span>}{<span className={`flex-1 break-all ${t.timedOut?"text-[var(--ink-3)]":""}`}>{t.timedOut ? "* * *（无响应）" : t.hosts.join(", ") || "—"}{t.annotations.length > 0 && <span className={"text-[var(--err)]"}>{" "}{t.annotations.join(" ")}</span>}</span>}{<span className={"shrink-0 tabular-nums text-[var(--ink-3)]"}>{r == null ? "" : yu(r)}</span>}</li>
            })}</ol>}</div>
}
function qye() {
    const [e, t] = p.useState<NetworkQualityReport|null>(null), [r, s] = p.useState<string|null>(null);
    const [networkRevision, setNetworkRevision] = p.useState(0), [networkLoading, setNetworkLoading] = p.useState(true);
    p.useEffect(() => {
        let g = !1;
        const B = () => {
            setNetworkLoading(true);
            monitoringResources.networkQuality().then(b => {
                g || (t(b), s(null))
            }).catch(b => {
                g || s((b == null ? void 0 : b.message) ?? "加载失败")
            }).finally(() => { if (!g) setNetworkLoading(false); })
        };
        B();
        const _ = setInterval(B, Rye);
        return () => {
            g = !0, clearInterval(_)
        }
    }, [networkRevision]);
    useConsoleHydration(['/admin/network-quality'], ([value]) => { t(value as NetworkQualityReport); setNetworkLoading(false); });
    const i = (e == null ? void 0 : e.ping) ?? null,
        a = p.useMemo(() => ((i == null ? void 0 : i.results) ?? []).map((g, B) => ({
            address: g.address,
            label: g.label,
            color: bI[B % bI.length]
        })), [i]),
        o = p.useMemo(() => {
            const g = (e == null ? void 0 : e.pingSeries) ?? [],
                B = g.length > 0 ? g[g.length - 1]!.sampledAtMs : 0;
            return g.filter(_ => B - _.sampledAtMs <= Iye)
        }, [e]),
        u = p.useMemo(() => a.map(g => ({
            key: g.address,
            label: g.label,
            color: g.color
        })), [a]),
        d = p.useMemo(() => o.map(g => {
            const B: HostSeriesPoint = {
                t: g.sampledAtMs
            };
            for (const _ of a) {
                const b = g.results.find(y => y.address === _.address);
                (b == null ? void 0 : b.rttAvgMs) != null && (B[_.address] = b!.rttAvgMs)
            }
            return B
        }), [o, a]),
        h = p.useMemo(() => o.map(g => {
            const B: HostSeriesPoint = {
                t: g.sampledAtMs
            };
            for (const _ of a) {
                const b = g.results.find(y => y.address === _.address);
                B[_.address] = (b == null ? void 0 : b.lossPercent) ?? 0
            }
            return B
        }), [o, a]),
        m = p.useMemo(() => ((i == null ? void 0 : i.results) ?? []).map(g => ({
            ...g,
            id: g.address
        })), [i]),
        x = p.useMemo(() => {
            const g = (i == null ? void 0 : i.results) ?? [];
            if (g.length === 0) return null;
            const B = g.filter(y => y.quality === "ok").length,
                _ = Math.max(...g.map(y => y.lossPercent)),
                b = g.map(y => y.rttAvgMs).filter(y => y != null);
            return {
                healthy: B,
                total: g.length,
                worstLoss: _,
                bestRtt: b.length > 0 ? Math.min(...b) : null,
                worstRtt: b.length > 0 ? Math.max(...b) : null
            }
        }, [i]);
    if (!e) return <section className="space-y-4"><h2 className="text-[18px] font-semibold">网络质量</h2>{r && !networkLoading ? <LoadError message={r} onRetry={() => setNetworkRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在加载网络质量" cards={4} columns={6} rows={4} chartHeight={180} />}</section>;
    return <section className={"space-y-4"}>{<div className={"flex items-baseline justify-between gap-4"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"网络质量"}</h2>}{(e == null ? void 0 : e.available) && <span className={"text-[12px] text-[var(--ink-3)]"}>{"ping "}{CI(e!.pingIntervalMs)}{" · traceroute "}{CI(e!.tracerouteIntervalMs)}</span>}</div>}{r && <div className={"border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--err)]"}>{r}</div>}{e && !e.available && <div className={"border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink-3)]"}>{"网络质量监控未启用。它与上方宿主机指标共用同一个开关：部署时叠加 docker-compose.host-monitor.yml 并设置 HOST_METRICS_ENABLED=true 即可开始探测。"}</div>}{(e == null ? void 0 : e.available) && !i && <div className={"border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink-3)]"}>{"尚无探测数据，等待首轮采样完成。"}</div>}{x && <MetricGrid cols={4} items={[{
                label: "目标可达",
                value: `${x.healthy}/${x.total}`,
                sub: "状态为「正常」的目标数",
                tone: x.healthy === x.total ? "ok" : x.healthy === 0 ? "err" : "warn"
            }, {
                label: "最差丢包",
                value: ok(x.worstLoss),
                sub: "全部目标中的最高丢包率",
                tone: x.worstLoss >= 5 ? "err" : x.worstLoss > 0 ? "warn" : ""
            }, {
                label: "最快 RTT",
                value: yu(x.bestRtt),
                sub: "平均延迟最低的目标"
            }, {
                label: "最慢 RTT",
                value: yu(x.worstRtt),
                sub: "平均延迟最高的目标",
                tone: (x.worstRtt ?? 0) >= 200 ? "warn" : ""
            }]} />}{m.length > 0 && <ConsoleTable rows={m} columns={zye} emptyLabel={"没有探测目标"} />}{d.length > 0 && <div className={"grid grid-cols-1 lg:grid-cols-2 gap-4"}>{<section className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"RTT 趋势"}</h3>}{<Chart data={d} seriesDefs={u} formatY={g => `${g.toFixed(0)}ms`} formatValue={g => yu(g)} />}</section>}{<section className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"丢包率趋势"}</h3>}{<Chart data={h} seriesDefs={u} formatY={g => `${g.toFixed(0)}%`} formatValue={g => ok(g)} />}</section>}</div>}{((e == null ? void 0 : e.traceroutes.length) ?? 0) > 0 && <div className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"路由路径"}</h3>}{<div className={"grid grid-cols-1 lg:grid-cols-2 gap-4"}>{e!.traceroutes.map(g => <TraceRouteView result={g} key={g.address} />)}</div>}</div>}</section>
}
function Ns(e: HostNumber, t = 1) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(t)}%`
}
function ms(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1024 ** 4 ? `${(e/1024**4).toFixed(2)} TB` : e >= 1024 ** 3 ? `${(e/1024**3).toFixed(2)} GB` : e >= 1024 ** 2 ? `${(e/1024**2).toFixed(1)} MB` : e >= 1024 ? `${(e/1024).toFixed(1)} KB` : `${e.toFixed(0)} B`
}
function $l(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : `${ms(e)}/s`
}
function ga(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e6 ? `${(e/1e6).toFixed(2)}M` : e >= 1e3 ? `${(e/1e3).toFixed(1)}k` : e >= 100 ? e.toFixed(0) : e >= 10 ? e.toFixed(1) : e.toFixed(2)
}
function Gs(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : `${ga(e)}/s`
}
function Hd(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : e >= 1e3 ? `${(e/1e3).toFixed(2)} s` : e >= 10 ? `${e.toFixed(0)} ms` : `${e.toFixed(2)} ms`
}
function js(e: HostNumber) {
    return e == null || !Number.isFinite(e) ? "—" : Math.round(e).toLocaleString()
}
function Kye(e: HostNumber) {
    if (e == null || !Number.isFinite(e) || e <= 0) return "—";
    const t = Math.floor(e / 86400),
        r = Math.floor(e % 86400 / 3600),
        s = Math.floor(e % 3600 / 60);
    return t > 0 ? `${t} 天 ${r} 小时` : r > 0 ? `${r} 小时 ${s} 分` : `${s} 分钟`
}
function Un(e:HostNumber, t:number, r:number) {
    return e == null || !Number.isFinite(e) ? "" : e >= r ? "err" : e >= t ? "warn" : ""
}
function Ds({
    title: e,
    hint: t,
    children: r
}: {title:ReactNode;hint?:ReactNode;children?:ReactNode}) {
    return <section className={"border border-[var(--rule)] bg-[var(--surface)] p-3.5 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-baseline justify-between gap-3 mb-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{e}</h3>}{t && <span className={"text-[12px] text-[var(--ink-3)]"}>{t}</span>}</div>}{r}</section>
}
function dg({
    children: e
}: {children?:ReactNode}) {
    return <div className={"grid grid-cols-1 lg:grid-cols-2 gap-4"}>{e}</div>
}
function cb({
    children: e
}: {children?:ReactNode}) {
    return <p className={"text-[12.5px] text-[var(--ink-3)] leading-relaxed"}>{e}</p>
}
const ny = (e:number) => `${e.toFixed(0)}%`,
    sy = (e:number) => Ns(e),
    Lx = (e:number) => ms(e),
    iy = (e:number) => $l(e),
    go = (e:number) => ga(e),
    Rx = (e:number) => ga(e),
    Ix = (e:number) => Gs(e),
    Wye = (e:number) => `${ga(e)}ms`,
    Jye = (e:number) => Hd(e),
    Os = (e:HostSeriesPoint[]) => e;
function Vye({
    alerts: e
}: {alerts:HostAlert[]}) {
    return e.length === 0 ? null : <div className={"space-y-1.5"}>{e.map(t => <div className={`border px-3 py-2 text-[13px] ${t.tone==="err"?"border-[var(--err)] text-[var(--err)]":"border-[var(--warn)] text-[var(--warn)]"} bg-[var(--surface)]`} key={t.key}>{t.text}</div>)}</div>
}
function Uw(e:HostPressure|null|undefined) {
    var t;
    return ((t = e == null ? void 0 : e.some) == null ? void 0 : t.avg10) ?? null
}
function Yye({
    host: e,
    series: t
}: {host:HostSnapshot;series:HostSeriesPoint[]}) {
    var g;
    const {
        cpu: r,
        memory: s,
        diskIo: i,
        network: a,
        pressure: o,
        tcp: u,
        system: d
    } = e, h = Uw(o == null ? void 0 : o.cpu), m = Uw(o == null ? void 0 : o.io), x = Uw(o == null ? void 0 : o.memory);
    return <div className={"space-y-4"}>{<MetricGrid cols={4} items={[{
                label: "CPU",
                value: Ns(r == null ? void 0 : r.usagePercent),
                sub: r ? `负载 ${r.loadAvg1.toFixed(2)} / ${r.loadAvg5.toFixed(2)} / ${r.loadAvg15.toFixed(2)} · ${r.coreCount} 核` : " ",
                tone: Un(r == null ? void 0 : r.usagePercent, 80, 95)
            }, {
                label: "内存",
                value: Ns(s == null ? void 0 : s.usagePercent),
                sub: s ? `${ms(s.usedBytes)} / ${ms(s.totalBytes)}` : " ",
                tone: Un(s == null ? void 0 : s.usagePercent, 85, 95)
            }, {
                label: "Swap",
                value: s != null && s.swap ? Ns(s.swap.usagePercent) : "未启用",
                sub: s != null && s.swap ? `${ms(s.swap.usedBytes)} / ${ms(s.swap.totalBytes)}` : "宿主没有配置 swap 分区",
                tone: Un((g = s == null ? void 0 : s.swap) == null ? void 0 : g.usagePercent, 20, 60)
            }, {
                label: "开机时长",
                value: Kye(d == null ? void 0 : d.uptimeSeconds),
                sub: "数字很小说明宿主刚重启过"
            }]} />}{<MetricGrid cols={4} items={[{
                label: "磁盘饱和度",
                value: Ns(i == null ? void 0 : i.utilPercent),
                sub: `队列 ${ga(i==null?void 0:i.queueDepth)} · 读写延迟 ${Hd(i==null?void 0:i.readLatencyMs)} / ${Hd(i==null?void 0:i.writeLatencyMs)}`,
                tone: Un(i == null ? void 0 : i.utilPercent, 70, 90)
            }, {
                label: "磁盘吞吐",
                value: $l(i == null ? void 0 : i.readBytesPerSec),
                sub: `写 ${$l(i==null?void 0:i.writeBytesPerSec)} · IOPS ${ga(i==null?void 0:i.readIops)} / ${ga(i==null?void 0:i.writeIops)}`
            }, {
                label: "网络",
                value: $l(a == null ? void 0 : a.rxBytesPerSec),
                sub: `发送 ${$l(a==null?void 0:a.txBytesPerSec)} · 丢包 ${Gs(((a==null?void 0:a.rxDroppedPerSec)??0)+((a==null?void 0:a.txDroppedPerSec)??0))}`,
                tone: ((a == null ? void 0 : a.rxDroppedPerSec) ?? 0) + ((a == null ? void 0 : a.txDroppedPerSec) ?? 0) > 0 ? "warn" : ""
            }, {
                label: "TCP 连接",
                value: js(u == null ? void 0 : u.currEstab),
                sub: `重传 ${Ns(u==null?void 0:u.retransPercent,2)} · 溢出 ${Gs(((u==null?void 0:u.listenOverflowsPerSec)??0)+((u==null?void 0:u.listenDropsPerSec)??0))}`,
                tone: Un(u == null ? void 0 : u.retransPercent, 2, 5)
            }]} />}{o ? <MetricGrid cols={4} items={[{
                label: "PSI · CPU",
                value: Ns(h),
                sub: "最近 10 秒有任务在等 CPU 的时间占比",
                tone: Un(h, 20, 50)
            }, {
                label: "PSI · IO",
                value: Ns(m),
                sub: "等磁盘的时间占比，比 iowait 更直接",
                tone: Un(m, 20, 50)
            }, {
                label: "PSI · 内存",
                value: Ns(x),
                sub: "等内存回收的时间占比",
                tone: Un(x, 10, 30)
            }, {
                label: "运行 / 阻塞进程",
                value: `${js(d==null?void 0:d.procsRunning)} / ${js(d==null?void 0:d.procsBlocked)}`,
                sub: "阻塞数即 D 状态，基本等价于卡在 IO 上",
                tone: Un(d == null ? void 0 : d.procsBlocked, 3, 10)
            }]} /> : <HostNote>{"宿主内核未提供 PSI（需要 4.20+ 且开启 CONFIG_PSI），压力指标不可用。"}</HostNote>}{<HostGrid>{<HostSection title={"CPU / 内存趋势"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "cpu",
                        label: "CPU %",
                        color: "var(--chart-green)"
                    }, {
                        key: "mem",
                        label: "内存 %",
                        color: "var(--chart-amber)"
                    }, {
                        key: "swap",
                        label: "Swap %",
                        color: "var(--chart-red)"
                    }]} formatY={ny} formatValue={sy} />}</HostSection>}{<HostSection title={"资源压力（PSI some avg10）"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "psiCpu",
                        label: "CPU",
                        color: "var(--chart-green)"
                    }, {
                        key: "psiIo",
                        label: "IO",
                        color: "var(--chart-blue)"
                    }, {
                        key: "psiMem",
                        label: "内存",
                        color: "var(--chart-red)"
                    }]} formatY={ny} formatValue={sy} />}</HostSection>}{<HostSection title={"网络吞吐趋势"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "netRx",
                        label: "接收",
                        color: "var(--chart-green)"
                    }, {
                        key: "netTx",
                        label: "发送",
                        color: "var(--chart-red)"
                    }]} formatY={Lx} formatValue={iy} />}</HostSection>}{<HostSection title={"磁盘 IO 趋势"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "diskRead",
                        label: "读",
                        color: "var(--chart-green)"
                    }, {
                        key: "diskWrite",
                        label: "写",
                        color: "var(--chart-red)"
                    }]} formatY={Lx} formatValue={iy} />}</HostSection>}</HostGrid>}</div>
}
function Xye({
    perCore: e
}: {perCore:number[]}) {
    return e.length === 0 ? null : <div className={"grid gap-1.5 grid-cols-4 sm:grid-cols-6 lg:grid-cols-8"}>{e.map((t, r) => {
            const s = t >= 90 ? "var(--err)" : t >= 70 ? "var(--warn)" : "var(--ok)";
            return <div className={"border border-[var(--rule)] bg-[var(--surface)] px-2 py-1.5"} key={r}>{<div className={"flex items-baseline justify-between"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"cpu"}{r}</span>}{<span className={"text-[12.5px] tabular-nums"} style={{
                            color: s
                        }}>{t.toFixed(0)}{"%"}</span>}</div>}{<div className={"mt-1 h-[3px] bg-[var(--rule)] overflow-hidden"}>{<div style={{
                            width: `${Math.min(100,Math.max(0,t))}%`,
                            background: s,
                            height: "100%"
                        }} />}</div>}</div>
        })}</div>
}
function Qye({
    host: e,
    series: t
}: {host:HostSnapshot;series:HostSeriesPoint[]}) {
    const {
        cpu: r,
        system: s
    } = e, i = r == null ? void 0 : r.breakdown;
    return <div className={"space-y-4"}>{<MetricGrid cols={4} items={[{
                label: "用户态",
                value: Ns(i == null ? void 0 : i.userPercent),
                sub: "业务代码自己在跑"
            }, {
                label: "内核态",
                value: Ns(i == null ? void 0 : i.systemPercent),
                sub: `软硬中断另计 ${Ns(i==null?void 0:i.irqPercent)}`
            }, {
                label: "IO 等待",
                value: Ns(i == null ? void 0 : i.iowaitPercent),
                sub: "整体使用率把它算作空闲，所以磁盘卡住时 CPU 看着很闲",
                tone: Un(i == null ? void 0 : i.iowaitPercent, 10, 30)
            }, {
                label: "Steal",
                value: Ns(i == null ? void 0 : i.stealPercent),
                sub: "被同物理机的邻居抢走的时间片",
                tone: Un(i == null ? void 0 : i.stealPercent, 2, 10)
            }]} />}{<MetricGrid cols={4} items={[{
                label: "负载 1 / 5 / 15",
                value: r ? `${r.loadAvg1.toFixed(2)}` : "—",
                sub: r ? `${r.loadAvg5.toFixed(2)} / ${r.loadAvg15.toFixed(2)} · ${r.coreCount} 核` : " ",
                tone: Un(r ? r.loadAvg1 / Math.max(1, r.coreCount) : null, 1, 2)
            }, {
                label: "可运行进程",
                value: js(s == null ? void 0 : s.procsRunning),
                sub: "持续大于核心数即 CPU 排队",
                tone: Un(s && r ? s.procsRunning / Math.max(1, r.coreCount) : null, 1, 2)
            }, {
                label: "阻塞进程",
                value: js(s == null ? void 0 : s.procsBlocked),
                sub: "D 状态：卡在不可中断的 IO 上",
                tone: Un(s == null ? void 0 : s.procsBlocked, 3, 10)
            }, {
                label: "上下文切换",
                value: Gs(s == null ? void 0 : s.contextSwitchesPerSec),
                sub: "突增通常意味着锁竞争或过度并发"
            }]} />}{r && r.perCorePercent.length > 0 && <section className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"每核心使用率"}</h3>}{<CpuCores perCore={r.perCorePercent} />}{<HostNote>{"cluster worker 分配不均时，单核打满会被「"}{r.coreCount}{" 核平均」抹平，只有这里看得出来。"}</HostNote>}</section>}{<HostGrid>{<HostSection title={"CPU 状态分解"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "cpuUser",
                        label: "用户态",
                        color: "var(--chart-green)"
                    }, {
                        key: "cpuSys",
                        label: "内核态",
                        color: "var(--chart-blue)"
                    }, {
                        key: "cpuWait",
                        label: "IO 等待",
                        color: "var(--chart-amber)"
                    }, {
                        key: "cpuSteal",
                        label: "Steal",
                        color: "var(--chart-red)"
                    }]} formatY={ny} formatValue={sy} />}</HostSection>}{<HostSection title={"CPU 压力与负载"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "psiCpu",
                        label: "PSI CPU %",
                        color: "var(--chart-red)"
                    }, {
                        key: "load1",
                        label: "负载 1min",
                        color: "var(--chart-blue)"
                    }]} formatY={go} formatValue={Rx} />}</HostSection>}{<HostSection title={"进程队列"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "procRun",
                        label: "可运行",
                        color: "var(--chart-green)"
                    }, {
                        key: "procBlock",
                        label: "阻塞 (D)",
                        color: "var(--chart-red)"
                    }]} formatY={go} formatValue={Rx} />}</HostSection>}{<HostSection title={"上下文切换"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "ctxt",
                        label: "切换/秒",
                        color: "var(--chart-blue)"
                    }]} formatY={go} formatValue={Ix} />}</HostSection>}</HostGrid>}</div>
}
function Zye({
    host: e,
    series: t
}: {host:HostSnapshot;series:HostSeriesPoint[]}) {
    var a;
    const {
        memory: r,
        vm: s
    } = e, i = r ? r.cachedBytes + r.buffersBytes + r.sReclaimableBytes : null;
    return <div className={"space-y-4"}>{<MetricGrid cols={4} items={[{
                label: "匿名页",
                value: ms(r == null ? void 0 : r.anonBytes),
                sub: "进程真正持有、回收不掉的部分"
            }, {
                label: "页缓存",
                value: ms(i),
                sub: r ? `Cached ${ms(r.cachedBytes)} · Buffers ${ms(r.buffersBytes)} · 可回收 slab ${ms(r.sReclaimableBytes)}` : " "
            }, {
                label: "共享内存",
                value: ms(r == null ? void 0 : r.shmemBytes),
                sub: "tmpfs 与 shm，算在 Cached 里但回收不掉"
            }, {
                label: "空闲",
                value: ms(r == null ? void 0 : r.freeBytes),
                sub: `可用（含可回收）${ms(r==null?void 0:r.availableBytes)}`
            }]} />}{<MetricGrid cols={4} items={[{
                label: "Swap 使用",
                value: r != null && r.swap ? ms(r.swap.usedBytes) : "未启用",
                sub: r != null && r.swap ? `共 ${ms(r.swap.totalBytes)}（${Ns(r.swap.usagePercent)}）` : "宿主没有配置 swap 分区",
                tone: Un((a = r == null ? void 0 : r.swap) == null ? void 0 : a.usagePercent, 20, 60)
            }, {
                label: "换入 / 换出",
                value: Gs(s == null ? void 0 : s.swapInPagesPerSec),
                sub: `换出 ${Gs(s==null?void 0:s.swapOutPagesPerSec)} 页/秒`,
                tone: Un(s == null ? void 0 : s.swapOutPagesPerSec, 50, 500)
            }, {
                label: "主缺页",
                value: Gs(s == null ? void 0 : s.majorFaultsPerSec),
                sub: "需要读磁盘才能补上的缺页，持续非零即内存不够",
                tone: Un(s == null ? void 0 : s.majorFaultsPerSec, 10, 100)
            }, {
                label: "OOM kill",
                value: js(s == null ? void 0 : s.oomKillTotal),
                sub: s && s.oomKillDelta > 0 ? `本次采样新增 ${s.oomKillDelta} 次` : "开机以来累计次数",
                tone: ((s == null ? void 0 : s.oomKillDelta) ?? 0) > 0 ? "err" : ((s == null ? void 0 : s.oomKillTotal) ?? 0) > 0 ? "warn" : ""
            }]} />}{<MetricGrid cols={2} items={[{
                label: "脏页",
                value: ms(r == null ? void 0 : r.dirtyBytes),
                sub: "已修改但还没落盘的数据，堆积说明写回跟不上"
            }, {
                label: "回写中",
                value: ms(r == null ? void 0 : r.writebackBytes),
                sub: "正在落盘的数据量"
            }]} />}{<HostGrid>{<HostSection title={"内存构成趋势"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "memAnon",
                        label: "匿名页",
                        color: "var(--chart-red)"
                    }, {
                        key: "memCache",
                        label: "页缓存",
                        color: "var(--chart-blue)"
                    }]} formatY={Lx} formatValue={o => ms(o)} />}</HostSection>}{<HostSection title={"内存压力与使用率"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "mem",
                        label: "使用率",
                        color: "var(--chart-amber)"
                    }, {
                        key: "swap",
                        label: "Swap",
                        color: "var(--chart-red)"
                    }, {
                        key: "psiMem",
                        label: "PSI 内存",
                        color: "var(--chart-blue)"
                    }]} formatY={ny} formatValue={sy} />}</HostSection>}{<HostSection title={"换页速率"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "swapIn",
                        label: "换入",
                        color: "var(--chart-green)"
                    }, {
                        key: "swapOut",
                        label: "换出",
                        color: "var(--chart-red)"
                    }]} formatY={go} formatValue={Ix} />}</HostSection>}{<HostSection title={"主缺页"} hint={"持续非零 = 在读磁盘换页"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "majFault",
                        label: "主缺页/秒",
                        color: "var(--chart-amber)"
                    }]} formatY={go} formatValue={Ix} />}</HostSection>}</HostGrid>}</div>
}
const ebe: ConsoleColumn<HostDisk>[] = [{
    key: "name",
    header: "设备",
    render: e => <span className={"font-mono text-[12px]"}>{e.name}</span>
}, {
    key: "util",
    header: "饱和度",
    render: e => <span className={"text-[12.5px] tabular-nums"} style={{
            color: e.utilPercent >= 90 ? "var(--err)" : e.utilPercent >= 70 ? "var(--warn)" : void 0
        }}>{Ns(e.utilPercent)}</span>,
    className: "text-right"
}, {
    key: "throughput",
    header: "读 / 写",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{$l(e.readBytesPerSec)}{" / "}{$l(e.writeBytesPerSec)}</span>,
    className: "text-right"
}, {
    key: "iops",
    header: "IOPS 读 / 写",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{ga(e.readIops)}{" / "}{ga(e.writeIops)}</span>,
    className: "text-right"
}, {
    key: "latency",
    header: "延迟 读 / 写",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{Hd(e.readLatencyMs)}{" / "}{Hd(e.writeLatencyMs)}</span>,
    className: "text-right"
}, {
    key: "queue",
    header: "队列深度",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{ga(e.queueDepth)}</span>,
    className: "text-right"
}];
function tbe({
    host: e,
    series: t
}: {host:HostSnapshot;series:HostSeriesPoint[]}) {
    const {
        diskIo: r
    } = e, s = ((r == null ? void 0 : r.devices) ?? []).map(i => ({
        ...i,
        id: i.name
    }));
    return <div className={"space-y-4"}>{<MetricGrid cols={4} items={[{
                label: "饱和度",
                value: Ns(r == null ? void 0 : r.utilPercent),
                sub: "最忙的一块盘处于「有 IO 在处理」的时间占比",
                tone: Un(r == null ? void 0 : r.utilPercent, 70, 90)
            }, {
                label: "队列深度",
                value: ga(r == null ? void 0 : r.queueDepth),
                sub: "平均排队的请求数，持续 > 1 说明来不及处理",
                tone: Un(r == null ? void 0 : r.queueDepth, 2, 8)
            }, {
                label: "IOPS 读 / 写",
                value: ga(r == null ? void 0 : r.readIops),
                sub: `写 ${ga(r==null?void 0:r.writeIops)} 次/秒`
            }, {
                label: "平均延迟 读 / 写",
                value: Hd(r == null ? void 0 : r.readLatencyMs),
                sub: `写 ${Hd(r==null?void 0:r.writeLatencyMs)}`,
                tone: Un(Math.max((r == null ? void 0 : r.readLatencyMs) ?? 0, (r == null ? void 0 : r.writeLatencyMs) ?? 0), 20, 100)
            }]} />}{<HostNote>{"只看 MB/s 判断不了磁盘是否吃紧：小随机 IO 打满盘时吞吐可能很低，而饱和度已经接近 100%。"}</HostNote>}{s.length > 0 && <section className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"分设备明细"}</h3>}{<ConsoleTable rows={s} columns={ebe} emptyLabel={"没有发现整盘设备"} />}</section>}{<HostGrid>{<HostSection title={"吞吐"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "diskRead",
                        label: "读",
                        color: "var(--chart-green)"
                    }, {
                        key: "diskWrite",
                        label: "写",
                        color: "var(--chart-red)"
                    }]} formatY={Lx} formatValue={iy} />}</HostSection>}{<HostSection title={"IOPS"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "diskRIops",
                        label: "读",
                        color: "var(--chart-green)"
                    }, {
                        key: "diskWIops",
                        label: "写",
                        color: "var(--chart-red)"
                    }]} formatY={go} formatValue={Ix} />}</HostSection>}{<HostSection title={"平均延迟"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "diskRLat",
                        label: "读",
                        color: "var(--chart-green)"
                    }, {
                        key: "diskWLat",
                        label: "写",
                        color: "var(--chart-red)"
                    }]} formatY={Wye} formatValue={Jye} />}</HostSection>}{<HostSection title={"饱和度与压力"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "diskUtil",
                        label: "util %",
                        color: "var(--chart-amber)"
                    }, {
                        key: "psiIo",
                        label: "PSI IO %",
                        color: "var(--chart-red)"
                    }, {
                        key: "diskQueue",
                        label: "队列深度",
                        color: "var(--chart-blue)"
                    }]} formatY={go} formatValue={Rx} />}</HostSection>}</HostGrid>}</div>
}
function rbe({
    host: e,
    series: t
}: {host:HostSnapshot;series:HostSeriesPoint[]}) {
    const {
        network: r,
        tcp: s,
        sockets: i
    } = e, a = ((r == null ? void 0 : r.rxErrorsTotal) ?? 0) + ((r == null ? void 0 : r.txErrorsTotal) ?? 0), o = ((r == null ? void 0 : r.rxDroppedTotal) ?? 0) + ((r == null ? void 0 : r.txDroppedTotal) ?? 0);
    return <div className={"space-y-4"}>{<MetricGrid cols={4} items={[{
                label: "接收",
                value: $l(r == null ? void 0 : r.rxBytesPerSec),
                sub: `${Gs(r==null?void 0:r.rxPacketsPerSec)} 包`
            }, {
                label: "发送",
                value: $l(r == null ? void 0 : r.txBytesPerSec),
                sub: `${Gs(r==null?void 0:r.txPacketsPerSec)} 包`
            }, {
                label: "错误",
                value: Gs(((r == null ? void 0 : r.rxErrorsPerSec) ?? 0) + ((r == null ? void 0 : r.txErrorsPerSec) ?? 0)),
                sub: `累计 ${js(a)}`,
                tone: ((r == null ? void 0 : r.rxErrorsPerSec) ?? 0) + ((r == null ? void 0 : r.txErrorsPerSec) ?? 0) > 0 ? "err" : ""
            }, {
                label: "丢弃",
                value: Gs(((r == null ? void 0 : r.rxDroppedPerSec) ?? 0) + ((r == null ? void 0 : r.txDroppedPerSec) ?? 0)),
                sub: `累计 ${js(o)}`,
                tone: ((r == null ? void 0 : r.rxDroppedPerSec) ?? 0) + ((r == null ? void 0 : r.txDroppedPerSec) ?? 0) > 0 ? "warn" : ""
            }]} />}{<MetricGrid cols={4} items={[{
                label: "TCP 在线连接",
                value: js(s == null ? void 0 : s.currEstab),
                sub: "CurrEstab"
            }, {
                label: "重传比例",
                value: Ns(s == null ? void 0 : s.retransPercent, 2),
                sub: `${Gs(s==null?void 0:s.retransSegsPerSec)} 段 · 累计 ${js(s==null?void 0:s.retransSegsTotal)}`,
                tone: Un(s == null ? void 0 : s.retransPercent, 2, 5)
            }, {
                label: "accept 队列溢出",
                value: Gs(((s == null ? void 0 : s.listenOverflowsPerSec) ?? 0) + ((s == null ? void 0 : s.listenDropsPerSec) ?? 0)),
                sub: `累计溢出 ${js(s==null?void 0:s.listenOverflowsTotal)} · 丢弃 ${js(s==null?void 0:s.listenDropsTotal)}`,
                tone: ((s == null ? void 0 : s.listenOverflowsPerSec) ?? 0) + ((s == null ? void 0 : s.listenDropsPerSec) ?? 0) > 0 ? "err" : ""
            }, {
                label: "SYN 重传",
                value: Gs(s == null ? void 0 : s.synRetransPerSec),
                sub: "握手包重传，出站链路劣化的先兆",
                tone: Un(s == null ? void 0 : s.synRetransPerSec, 1, 10)
            }]} />}{<MetricGrid cols={4} items={[{
                label: "新建连接 主动 / 被动",
                value: Gs(s == null ? void 0 : s.activeOpensPerSec),
                sub: `被动 ${Gs(s==null?void 0:s.passiveOpensPerSec)}（主动=出站，被动=入站）`
            }, {
                label: "连接失败",
                value: Gs(s == null ? void 0 : s.attemptFailsPerSec),
                sub: `复位 ${Gs(s==null?void 0:s.estabResetsPerSec)} · 发出 RST ${Gs(s==null?void 0:s.outRstsPerSec)}`,
                tone: Un(s == null ? void 0 : s.attemptFailsPerSec, 1, 10)
            }, {
                label: "TIME_WAIT",
                value: js(i == null ? void 0 : i.tcpTimeWait),
                sub: `inuse ${js(i==null?void 0:i.tcpInUse)} · orphan ${js(i==null?void 0:i.tcpOrphan)} · alloc ${js(i==null?void 0:i.tcpAlloc)}`,
                tone: Un(i == null ? void 0 : i.tcpTimeWait, 2e4, 5e4)
            }, {
                label: "文件描述符",
                value: js(i == null ? void 0 : i.fdAllocated),
                sub: i && i.fdMax > 0 ? `上限 ${js(i.fdMax)} · socket 共 ${js(i.socketsUsed)}` : `socket 共 ${js(i==null?void 0:i.socketsUsed)}`
            }]} />}{<HostNote>{"这些计数取自宿主 PID 1 的 network namespace，覆盖 nginx 入站和全部容器的出站， 不只是网关自身。accept 队列溢出意味着 listen backlog 满了、新连接被内核直接丢弃。"}</HostNote>}{<HostGrid>{<HostSection title={"吞吐"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "netRx",
                        label: "接收",
                        color: "var(--chart-green)"
                    }, {
                        key: "netTx",
                        label: "发送",
                        color: "var(--chart-red)"
                    }]} formatY={Lx} formatValue={iy} />}</HostSection>}{<HostSection title={"网卡错误与丢弃"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "netErr",
                        label: "错误",
                        color: "var(--chart-red)"
                    }, {
                        key: "netDrop",
                        label: "丢弃",
                        color: "var(--chart-amber)"
                    }]} formatY={go} formatValue={Ix} />}</HostSection>}{<HostSection title={"TCP 连接数"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "tcpEstab",
                        label: "在线连接",
                        color: "var(--chart-green)"
                    }, {
                        key: "tcpTimeWait",
                        label: "TIME_WAIT",
                        color: "var(--chart-blue)"
                    }]} formatY={go} formatValue={Rx} />}</HostSection>}{<HostSection title={"重传与队列溢出"}>{<Chart data={Os(t)} seriesDefs={[{
                        key: "tcpRetransPct",
                        label: "重传 %",
                        color: "var(--chart-amber)"
                    }, {
                        key: "tcpRetrans",
                        label: "重传段/秒",
                        color: "var(--chart-blue)"
                    }, {
                        key: "tcpOverflow",
                        label: "溢出/秒",
                        color: "var(--chart-red)"
                    }]} formatY={go} formatValue={Rx} />}</HostSection>}</HostGrid>}</div>
}
const nbe: ConsoleColumn<HostContainer>[] = [{
    key: "name",
    header: "容器",
    render: e => <span className={"font-mono text-[12px]"}>{e.name}</span>
}, {
    key: "image",
    header: "镜像",
    render: e => <span className={"font-mono text-[12px] break-all"} title={e.image || void 0}>{e.image || "—"}</span>
}, {
    key: "cpu",
    header: "CPU",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{Ns(e.cpuPercent)}</span>,
    className: "text-right"
}, {
    key: "memory",
    header: "内存",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{ms(e.memoryUsedBytes)}{e.memoryLimitBytes > 0 && ` / ${ms(e.memoryLimitBytes)} (${Ns(e.memoryPercent)})`}</span>,
    className: "text-right"
}, {
    key: "net",
    header: "网络 rx/tx",
    render: e => <span className={"text-[12.5px] tabular-nums"}>{$l(e.rxBytesPerSec)}{" / "}{$l(e.txBytesPerSec)}</span>,
    className: "text-right"
}];
function sbe({
    containers: e
}: {containers:HostContainer[]}) {
    const t = e.map(r => ({
        ...r,
        id: r.id
    }));
    return <ConsoleTable rows={t} columns={nbe} emptyLabel={"没有发现容器"} />
}
function gB(e:HostSeriesPoint[], t:string) {
    return e.reduce((r, s) => r + (s[t] || 0), 0)
}
function Dp(e:HostSeriesPoint[], t:string) {
    return e.reduce((r, s) => Math.max(r, s[t] || 0), 0)
}
function ibe(e:HostSnapshot|null, t:HostSeriesPoint[]): HostAlert[] {
    var h;
    const r: HostAlert[] = [];
    if (!e) return r;
    const s = gB(t, "oom");
    s > 0 ? r.push({
        key: "oom",
        tone: "err",
        text: `窗口内发生 ${s} 次 OOM kill —— 有进程被内核杀掉`
    }) : (((h = e.vm) == null ? void 0 : h.oomKillTotal) ?? 0) > 0 && r.push({
        key: "oom-total",
        tone: "warn",
        text: `开机以来累计 ${e.vm!.oomKillTotal} 次 OOM kill（当前窗口内没有新增）`
    }), gB(t, "tcpOverflow") > 0 && r.push({
        key: "overflow",
        tone: "err",
        text: "accept 队列有溢出/丢弃 —— 新连接被内核直接丢掉，用户侧表现为连接超时"
    });
    const i = Dp(t, "cpuSteal");
    i >= 5 && r.push({
        key: "steal",
        tone: "warn",
        text: `CPU steal 峰值 ${i.toFixed(1)}% —— 宿主被同物理机的邻居抢占，本机使用率不涨也会变慢`
    });
    const a = Dp(t, "psiIo");
    a >= 20 && r.push({
        key: "psi-io",
        tone: "warn",
        text: `IO 压力峰值 ${a.toFixed(0)}% —— 有任务在等磁盘`
    });
    const o = Dp(t, "psiMem");
    o >= 10 && r.push({
        key: "psi-mem",
        tone: "warn",
        text: `内存压力峰值 ${o.toFixed(0)}% —— 内核在回收内存上花了可观时间`
    });
    const u = Dp(t, "swapOut");
    u >= 100 && r.push({
        key: "swapout",
        tone: "warn",
        text: `换出峰值 ${ga(u)} 页/秒 —— 内存不足，正在往 swap 写`
    }), gB(t, "netErr") + gB(t, "netDrop") > 0 && r.push({
        key: "neterr",
        tone: "warn",
        text: "网卡有 errs/drop 计数增长 —— 存在丢包"
    });
    const d = Dp(t, "procBlock");
    return d >= 5 && r.push({
        key: "blocked",
        tone: "warn",
        text: `D 状态进程峰值 ${d} —— 大量进程卡在不可中断的 IO 上`
    }), r
}
const wI = [{
        value: "1",
        label: "1秒"
    }, {
        value: "3",
        label: "3秒"
    }, {
        value: "5",
        label: "5秒"
    }, {
        value: "10",
        label: "10秒"
    }],
    jI = [{
        value: "overview",
        label: "概览"
    }, {
        value: "cpu",
        label: "CPU"
    }, {
        value: "memory",
        label: "内存"
    }, {
        value: "disk",
        label: "磁盘"
    }, {
        value: "network",
        label: "网络 / TCP"
    }, {
        value: "containers",
        label: "容器"
    }],
    abe = "3",
    SI = "cc.hostMonitor.refresh",
    kI = "cc.hostMonitor.tab",
    NI = [{
        value: "10m",
        label: "10分钟"
    }, {
        value: "30m",
        label: "30分钟"
    }, {
        value: "2h",
        label: "2小时"
    }],
    lbe: Record<string,number> = {
        "10m": 600 * 1e3,
        "30m": 1800 * 1e3,
        "2h": 7200 * 1e3
    },
    obe = "10m",
    EI = "cc.hostMonitor.window";
function zw(e:string, t:Array<{value:string}>, r:string): string {
    const s = window.localStorage.getItem(e);
    return t.some(i => i.value === s) ? s! : r
}
function cbe() {
    const [e, t] = p.useState<HostMetricsReport|null>(null), [r, s] = p.useState<string|null>(null), [i, a] = p.useState(!0), [o, u] = p.useState(() => zw(SI, wI, abe)), [d, h] = p.useState(() => zw(kI, jI, "overview")), [m, x] = p.useState(() => zw(EI, NI, obe));
    const [hostRevision, setHostRevision] = p.useState(0);
    p.useEffect(() => {
        window.localStorage.setItem(SI, o)
    }, [o]), p.useEffect(() => {
        window.localStorage.setItem(kI, d)
    }, [d]), p.useEffect(() => {
        window.localStorage.setItem(EI, m)
    }, [m]), p.useEffect(() => {
        let y = !1;
        const j = Number(o) * 1e3,
            k = () => {
                a(true);
                monitoringResources.hostMetrics(j).then(O => {
                    y || (t(O), s(null), a(!1))
                }).catch(O => {
                    y || (s((O == null ? void 0 : O.message) ?? "加载失败"), a(!1))
                })
            };
        k();
        const D = setInterval(k, j);
        return () => {
            y = !0, clearInterval(D)
        }
    }, [o, hostRevision]);
    useConsoleHydration([`/admin/host-metrics?intervalMs=${Number(o)*1000}`], ([value]) => { t(value as HostMetricsReport); a(false); });
    const g = (e == null ? void 0 : e.current) ?? null,
        B = p.useMemo(() => {
            const y = (e == null ? void 0 : e.series) ?? [],
                j = y.length > 0 ? y[y.length - 1]!.t : 0;
            return y.filter(k => j - k.t <= lbe[m]!)
        }, [e, m]),
        _ = (g == null ? void 0 : g.host) ?? null,
        b = p.useMemo(() => ibe(_, B), [_, B]);
    if (!e) return <div className="max-w-[1200px] mx-auto space-y-6"><h1 className="text-[26px] font-semibold">宿主机监控</h1>{r && !i ? <LoadError message={r} onRetry={() => setHostRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在加载宿主机监控" cards={4} chartHeight={260} columns={6} rows={5} />}</div>;
    return <div className={"max-w-[1200px] mx-auto space-y-6"}>{<header className={"flex items-start justify-between gap-4 flex-wrap"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"宿主机监控"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{_?.scope_note || "CPU · 内存 · 磁盘 IO · 网络 · TCP · 资源压力 · Docker 容器占用 · 网络质量"}</p>}</div>}{<div className={"flex items-center gap-4 shrink-0"}>{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"窗口"}</span>}{<SegmentedControl<string> value={m} onChange={x} options={NI} />}</div>}{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"刷新"}</span>}{<SegmentedControl<string> value={o} onChange={u} options={wI} />}</div>}</div>}</header>}{r && <div className={"border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--err)]"}>{r}</div>}{i && !e && <div className={"text-[14px] text-[var(--mute)]"}>{"Loading…"}</div>}{e && !(_ != null && _.available) && <div className={"border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink-3)]"}>{"宿主机监控未启用。需要在部署时叠加 docker-compose.host-monitor.yml 并设置 HOST_METRICS_ENABLED=true 才能采集数据。"}</div>}{(_ == null ? void 0 : _.available) && <Fragment>{<HostAlerts alerts={b} />}{<SegmentedControl<string> value={d} onChange={h} options={jI} />}{d === "overview" && <HostOverview host={_!} series={B} />}{d === "cpu" && <HostCpuPanel host={_!} series={B} />}{d === "memory" && <HostMemoryPanel host={_!} series={B} />}{d === "disk" && <HostDiskPanel host={_!} series={B} />}{d === "network" && <HostNetworkPanel host={_!} series={B} />}{d === "containers" && (g!.containers.available ? <HostContainers containers={g!.containers.containers} /> : <div className={"border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink-3)]"}>{"容器指标不可用（docker.sock 未挂载或连接失败）。"}</div>)}</Fragment>}{<NetworkQuality />}</div>
}
const ube = 3e3 * 1e3;
function dbe() {
    const [e, t] = p.useState("loading"), [r, s] = p.useState<string|null>(null), i = p.useRef<ReturnType<typeof setInterval>|null>(null), a = p.useCallback(async () => {
        try {
            const result = await monitoringResources.kibanaSession();
            if (!result || result.ok === false || result.status === "not_configured") {
                throw new Error((result == null ? void 0 : result.message) || "无法建立 Kibana 会话")
            }
            return !0
        } catch (d) {
            return s(d instanceof Error ? d.message : "无法建立 Kibana 会话"), !1
        }
    }, []), o = p.useCallback(() => {
        i.current !== null && clearInterval(i.current), i.current = setInterval(async () => {
            await a() || console.warn("[AdminKibanaPage] Kibana session renew failed, will retry on next interval.")
        }, ube)
    }, [a]), u = p.useCallback(async () => {
        t("loading"), s(null), await a() ? (t("ready"), o()) : t("error")
    }, [a, o]);
    return p.useEffect(() => (u(), () => {
        i.current !== null && (clearInterval(i.current), i.current = null)
    }), [u]), e === 'loading' ? <div className="space-y-4"><h1 className="text-[26px] font-semibold">Kibana</h1><DataPanelSkeleton label="正在建立 Kibana 会话" cards={0} columns={5} rows={6} chartHeight={280} /><p className="text-[13px] text-[var(--ink-3)]">正在建立 Kibana 会话，成功后才会加载工作台。</p></div> : <div className={"flex flex-col -mx-4 -mb-4 sm:-mx-7 sm:-mb-7 -mt-16 md:-mt-7"} style={{
            height: "100vh"
        }}>{e === "loading" && <div className={"flex flex-col items-center justify-center flex-1 gap-3"}>{<div className={"w-5 h-5 border-2 border-[var(--ink-3)] border-t-[var(--ink)] rounded-full animate-spin"} />}{<p className={"text-[14px] text-[var(--ink-3)]"}>{"正在建立 Kibana 会话…"}</p>}</div>}{e === "error" && <div className={"flex flex-col items-center justify-center flex-1 gap-4"}>{<div className={"max-w-sm w-full border border-[var(--err)] rounded p-5 space-y-3"}>{<p className={"text-[14px] font-medium text-[var(--err)]"}>{"Kibana 会话建立失败"}</p>}{r && <p className={"text-[13px] text-[var(--ink-3)] break-words"}>{r}</p>}{<ConsoleButton variant={"primary"} onClick={() => void u()}>{"重试"}</ConsoleButton>}</div>}</div>}{e === "ready" && <iframe src={"/admin/kibana/"} title={"Kibana"} className={"flex-1 w-full border-0"} allow={"fullscreen"} />}</div>
}
const TraceRouteView=Gye,HostSection=Ds,HostGrid=dg,HostNote=cb,HostAlerts=Vye,HostOverview=Yye,CpuCores=Xye,HostCpuPanel=Qye,HostMemoryPanel=Zye,HostDiskPanel=tbe,HostNetworkPanel=rbe,HostContainers=sbe,NetworkQuality=qye;
return {HostMonitorPage:cbe,KibanaPage:dbe,NetworkQualityPanel:qye,TraceRouteView:Gye,HostSection:Ds,HostGrid:dg,HostNote:cb,HostAlerts:Vye,HostOverview:Yye,HostCpuCores:Xye,HostCpuPanel:Qye,HostMemoryPanel:Zye,HostDiskPanel:tbe,HostNetworkPanel:rbe,HostContainers:sbe,hostHelper_Rye:Rye,hostHelper_Hye:Hye,hostHelper_yu:yu,hostHelper_ok:ok,hostHelper_CI:CI,hostHelper_Uye:Uye,hostHelper_zye:zye,hostHelper_Ns:Ns,hostHelper_ms:ms,hostHelper_Dollarl:$l,hostHelper_ga:ga,hostHelper_Gs:Gs,hostHelper_Hd:Hd,hostHelper_js:js,hostHelper_Kye:Kye,hostHelper_Un:Un,hostHelper_ny:ny,hostHelper_Uw:Uw,hostHelper_ebe:ebe,hostHelper_nbe:nbe,hostHelper_gB:gB,hostHelper_Dp:Dp,hostHelper_ibe:ibe,hostHelper_wI:wI,hostHelper_zw:zw,hostHelper_ube:ube,hostHelper_Iye:Iye,hostHelper_bI:bI,hostHelper_Fye:Fye,hostHelper_Dollarye:$ye,hostHelper_sy:sy,hostHelper_Lx:Lx,hostHelper_iy:iy,hostHelper_go:go,hostHelper_Rx:Rx,hostHelper_Ix:Ix,hostHelper_Wye:Wye,hostHelper_Jye:Jye,hostHelper_Os:Os,hostHelper_jI:jI,hostHelper_abe:abe,hostHelper_SI:SI,hostHelper_kI:kI,hostHelper_NI:NI,hostHelper_lbe:lbe,hostHelper_obe:obe,hostHelper_EI:EI};
}
