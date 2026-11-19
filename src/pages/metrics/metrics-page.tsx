import * as p from 'react';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import { Fragment } from 'react';
import { useAuth as Or } from '../../store/preserved-console.ts';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { MetricsReport, MetricVolume, MetricDistributionRow } from './metric-types.ts';
import { monitoringResources } from '../../api/extended-resources.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { ReportFreshness } from '../overview-helpers.tsx';
import { CompactStackedChart } from '../../components/console-interactive-charts.tsx';
import { SegmentedControl, MetricGrid, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
export function createMetricsPage() {
const qre = [{
    value: "1h",
    label: "近 1h"
}, {
    value: "24h",
    label: "近 24h"
}, {
    value: "7d",
    label: "近 7d"
}];
function Lh(e:number|null|undefined) {
    return e == null ? "样本不足" : e >= 1e3 ? `${(e/1e3).toFixed(2)} s` : `${e} ms`
}
function Z0(e:number) {
    return `${(e*100).toFixed(2)}%`
}
function ha(e:number) {
    return e.toLocaleString()
}
function dP({
    rows: e,
    labelHeader: t,
    emptyLabel: r
}: {rows:MetricVolume[];labelHeader:string;emptyLabel:string}) {
    const s = e.reduce((o, u) => Math.max(o, u.n), 0) || 1,
        i: ConsoleColumn<MetricVolume>[] = [{
            key: "label",
            header: t,
            render: o => <span className={"text-[12.5px] truncate inline-block max-w-[240px] align-middle"}>{o.label}</span>
        }, {
            key: "bar",
            header: "",
            render: o => <div className={"w-full bg-[var(--rule-2)] h-2 rounded-[6px] overflow-hidden"}>{<div className={"h-full bg-[var(--ink)]"} style={{
                        width: `${Math.max(2,o.n/s*100)}%`
                    }} />}</div>,
            style: {
                width: "60%"
            }
        }, {
            key: "n",
            header: "次数",
            render: o => <span className={"text-[12.5px] tabular-nums"}>{ha(o.n)}</span>,
            style: {
                width: "80px"
            },
            className: "text-right"
        }],
        a = e.map((o, u) => ({
            ...o,
            id: `${o.label}-${u}`
        }));
    return <ConsoleTable rows={a} columns={i} emptyLabel={r} />
}
const VolumeTable=dP;
function Kre() {
    const e = Or(t => t.user);
    return <MetricsBody key={`${e==null?void 0:e.id}:${e==null?void 0:e.role}:${e==null?void 0:e.vendor_role}`} />
}
function Wre() {
    const [e, t] = p.useState("24h"), [r, s] = p.useState<Record<string,MetricsReport|null>>({}), [i, a] = p.useState(0), o = e, u = r[o] ?? null, [d, h] = p.useState(!0), [m, x] = p.useState<string|null>(null);
    const checkedMetrics = (value: unknown): MetricsReport => {
        const object = (item: unknown): item is Record<string,unknown> => !!item && typeof item === "object" && !Array.isArray(item),
            count = (item: unknown) => Number.isSafeInteger(item) && (item as number) >= 0,
            sample = (item:unknown) => item === null || typeof item === "number" && Number.isFinite(item) && item >= 0,
            ratio = (item:unknown) => typeof item === "number" && Number.isFinite(item) && item >= 0 && item <= 1,
            distribution = (item:unknown) => object(item) && count(item.n) && sample(item.p50) && sample(item.p95)
                && Array.isArray(item.byModel) && item.byModel.every(row => object(row) && typeof row.model === "string" && count(row.n) && sample(row.p50) && sample(row.p95)),
            volume = (items:unknown) => Array.isArray(items) && items.every(row => object(row) && typeof row.label === "string" && count(row.n));
        if (!object(value) || value.window !== e || !Number.isFinite(Date.parse(value.since as string)) || !Number.isFinite(Date.parse(value.until as string))
            || !object(value.errorRate) || !["total", "ok", "gw", "up"].every(key => count((value.errorRate as Record<string,unknown>)[key]))
            || !ratio(value.errorRate.gwRate) || !ratio(value.errorRate.upRate)
            || !Array.isArray(value.errorRate.byReason) || !value.errorRate.byReason.every(row => object(row) && typeof row.reason === "string" && (row.source == null || typeof row.source === "string") && count(row.n))
            || !distribution(value.latency) || !distribution(value.firstToken)
            || !object(value.volume) || !volume(value.volume.byModel) || !volume(value.volume.byAccount)) throw Error("指标响应格式无效，请检查服务端统计接口后重试");
        return value as unknown as MetricsReport
    };
    p.useEffect(() => {
        let y = !1;
        return h(!0), x(null), monitoringResources.metrics(e).then(j => {
            if (y) return;
            const metrics = checkedMetrics(j);
            s(k => ({
                ...k,
                [o]: metrics
            })), h(!1)
        }).catch(j => {
            y || (x(typeof j?.message === "string" ? j.message : "指标加载失败，请重试"), h(!1))
        }), () => {
            y = !0
        }
    }, [e, i, o]);
    useConsoleHydration([`/admin/metrics?window=${e}`], ([value]) => { try { s(previous => ({ ...previous, [o]: checkedMetrics(value) })); h(false); x(null); } catch { /* The ordinary read reports validation errors. */ } });
    useConsoleRefresh(() => a(value => value + 1));
    const g = p.useMemo(() => {
            if (!u) return null;
            const y = u.errorRate.total;
            if (y === 0) return null;
            const j = u.errorRate.ok,
                k = u.errorRate.gw,
                D = u.errorRate.up,
                O = Math.max(0, y - j - k - D);
            return {
                labels: [u.window],
                series: [{
                    label: "成功",
                    color: "var(--chart-green)",
                    values: [j]
                }, {
                    label: "网关拦截",
                    color: "var(--chart-amber)",
                    values: [k]
                }, {
                    label: "上游错误",
                    color: "var(--chart-red)",
                    values: [D]
                }, {
                    label: "其他",
                    color: "var(--chart-label)",
                    values: [O]
                }]
            }
        }, [u]),
        B = p.useMemo(() => u ? u.latency.byModel.map((y, j) => ({
            ...y,
            id: `lat-${y.model}-${j}`
        })) : [], [u]),
        _ = p.useMemo(() => u ? u.firstToken.byModel.map((y, j) => ({
            ...y,
            id: `ft-${y.model}-${j}`
        })) : [], [u]),
        b: ConsoleColumn<MetricDistributionRow>[] = [{
            key: "model",
            header: "模型",
            render: y => <span className={"font-mono text-[12px]"}>{y.model}</span>
        }, {
            key: "p50",
            header: "P50",
            render: y => <span className={"text-[12.5px] tabular-nums"}>{Lh(y.p50)}</span>,
            className: "text-right"
        }, {
            key: "p95",
            header: "P95",
            render: y => <span className={"text-[12.5px] tabular-nums"}>{Lh(y.p95)}</span>,
            className: "text-right"
        }, {
            key: "n",
            header: "样本",
            render: y => <span className={"text-[12.5px] tabular-nums"}>{ha(y.n)}</span>,
            className: "text-right"
        }];
    if (!u) return <div className="max-w-[1200px] mx-auto space-y-7"><header><h1 className="text-[26px] font-semibold">指标</h1><p className="text-[14px] text-[var(--mute)] mt-1">延迟 · 首 token · 错误分布</p></header>{m && !d ? <LoadError message={m} onRetry={() => a(value => value + 1)} /> : <DataPanelSkeleton label="正在加载指标" cards={5} columns={4} rows={6} chartHeight={190} />}</div>;
    return <div className={"max-w-[1200px] mx-auto space-y-7"}>{<header>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"指标"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"延迟 · 首 token · 错误分布"}</p>}</header>}{<div className={"flex flex-wrap items-center gap-x-4 gap-y-2 -mt-3"}>{<ReportFreshness report={u} />}{<button type={"button"} disabled={d} onClick={() => a(y => y + 1)} className={"inline-flex items-center h-8 px-3 rounded-[9px] border border-[var(--input)] bg-[var(--surface)] text-[12.5px] font-semibold text-[var(--ink)] shadow-[var(--shadow-xs)] hover:bg-[var(--muted)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"}>{d ? "正在获取统计…" : m ? "重试统计" : "刷新统计"}</button>}</div>}{<div className={"flex items-center gap-3"}>{<SegmentedControl<string> value={e} onChange={t} options={qre} />}{u && <span className={"text-[12px] text-[var(--ink-3)]"}>{new Date(u.since).toLocaleString()}{" → "}{new Date(u.until).toLocaleString()}</span>}</div>}{m && <div role={"alert"} className={"border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--err)]"}>{m}</div>}{d && !u && <div className={"text-[14px] text-[var(--mute)]"}>{"Loading…"}</div>}{u && <Fragment>{<MetricGrid cols={5} items={[{
                    label: "总请求",
                    value: ha(u.errorRate.total),
                    sub: `成功 ${ha(u.errorRate.ok)}`
                }, {
                    label: "延迟 P50",
                    value: Lh(u.latency.p50),
                    sub: `样本 ${ha(u.latency.n)}`
                }, {
                    label: "延迟 P95",
                    value: Lh(u.latency.p95),
                    sub: u.latency.note ?? " ",
                    tone: u.latency.p95 != null && u.latency.p95 > 1e4 ? "warn" : ""
                }, {
                    label: "首 token P50",
                    value: Lh(u.firstToken.p50),
                    sub: `流式样本 ${ha(u.firstToken.n)}`
                }, {
                    label: "首 token P95",
                    value: Lh(u.firstToken.p95),
                    sub: u.firstToken.note ?? " ",
                    tone: u.firstToken.p95 != null && u.firstToken.p95 > 5e3 ? "warn" : ""
                }]} />}{<MetricGrid cols={3} items={[{
                    label: "错误率 (网关)",
                    value: Z0(u.errorRate.gwRate),
                    sub: `${ha(u.errorRate.gw)} / ${ha(u.errorRate.total)}`,
                    tone: u.errorRate.gwRate > .05 ? "warn" : ""
                }, {
                    label: "错误率 (上游)",
                    value: Z0(u.errorRate.upRate),
                    sub: `${ha(u.errorRate.up)} / ${ha(u.errorRate.total)}`,
                    tone: u.errorRate.upRate > .05 ? "err" : ""
                }, {
                    label: "成功率",
                    value: u.errorRate.total === 0 ? "—" : Z0(u.errorRate.ok / u.errorRate.total),
                    sub: `窗口 ${u.window}`,
                    tone: "ok"
                }]} />}{<section className={"space-y-3"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"请求结果构成"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] p-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{g ? <CompactStackedChart labels={g.labels} series={g.series} width={600} height={140} /> : <div className={"text-[13px] text-[var(--ink-3)] py-8 text-center"}>{"窗口内无请求"}</div>}{<div className={"mt-3 flex flex-wrap gap-2"}>{<ConsoleBadge tone={"ok"}>{"成功 "}{ha(u.errorRate.ok)}</ConsoleBadge>}{<ConsoleBadge tone={"warn"}>{"网关拦截 "}{ha(u.errorRate.gw)}</ConsoleBadge>}{<ConsoleBadge tone={"err"}>{"上游错误 "}{ha(u.errorRate.up)}</ConsoleBadge>}</div>}</div>}</section>}{<section className={"grid md:grid-cols-2 gap-6"}>{<div className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"按模型 · 延迟 (2xx)"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)]"}>{<ConsoleTable rows={B} columns={b} emptyLabel={"窗口内无成功样本"} />}</div>}</div>}{<div className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"按模型 · 首 token (流式)"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)]"}>{<ConsoleTable rows={_} columns={b} emptyLabel={"窗口内无流式样本"} />}</div>}</div>}</section>}{<section className={"grid md:grid-cols-2 gap-6"}>{<div className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"请求量 · 按模型"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] p-2"}>{<VolumeTable rows={u.volume.byModel} labelHeader={"模型"} emptyLabel={"窗口内无请求"} />}</div>}</div>}{<div className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"请求量 · 按 OAuth 账号"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] p-2"}>{<VolumeTable rows={u.volume.byAccount} labelHeader={"账号"} emptyLabel={"窗口内无请求"} />}</div>}</div>}</section>}{<section className={"space-y-2"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"拦截原因 Top 12"}</h3>}{<div className={"bg-[var(--surface)] border border-[var(--rule)]"}>{<ConsoleTable rows={u.errorRate.byReason.map((y, j) => ({
                            ...y,
                            id: `${y.reason}-${y.source??"na"}-${j}`
                        }))} columns={[{
                            key: "reason",
                            header: "原因",
                            render: y => <span className={"font-mono text-[12px]"}>{y.reason}</span>
                        }, {
                            key: "source",
                            header: "来源",
                            render: y => {
                                if (!y.source) return <ConsoleBadge tone={"mute"}>{"—"}</ConsoleBadge>;
                                const j = y.source === "gw" ? "warn" : y.source === "up" ? "err" : "info";
                                return <ConsoleBadge tone={j}>{y.source}</ConsoleBadge>
                            },
                            style: {
                                width: "100px"
                            }
                        }, {
                            key: "n",
                            header: "次数",
                            render: y => <span className={"text-[12.5px] tabular-nums"}>{ha(y.n)}</span>,
                            className: "text-right",
                            style: {
                                width: "120px"
                            }
                        }]} emptyLabel={"窗口内无拦截"} />}</div>}</section>}</Fragment>}</div>
}
const MetricsBody=Wre;
return {MetricsPage:Kre,MetricsBody:Wre,MetricsVolumeTable:dP,metricsWindows:qre,metricsLatency:Lh,metricsRate:Z0,metricsCount:ha};
}
