import * as p from 'react';
import {Fragment} from 'react';
import {ChartSkeleton, DataPanelSkeleton, LoadError, SkeletonRegion, SkeletonTableRows, SkeletonText} from '../../components/skeleton.tsx';
import {useTranslation as yk} from '../../locale/locale.tsx';
import {publicKeyUsageResources} from '../../api/public-key-usage.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {SegmentedControl,ConsoleToolbar,FieldLabel,ConsoleSelect,ConsoleInput} from '../../components/console-controls.tsx';
import {StackedUsageChart} from '../../components/console-interactive-charts.tsx';
import type {UsageWindow,UsageMetric,UsageLog} from '../usage/usage-types.ts';
import type {LogCursor} from '../request-log-types.ts';
import type {KeyUsageSummary,KeyUsageBucket,KeyUsageWindowName,KeyUsageWindow,KeyUsageResponse,KeyUsageDependencies} from './key-usage-types.ts';
import {Jp,Dk,y4} from '../usage/usage-helpers.ts';
import {j4,S4,bA,FK,$K,HK,UK,zK,GK,Zh,wA,qK,jA,KK,N4,Wr,sl,WK,JK,VK,YK} from './key-usage-helpers.ts';
export function createKeyUsagePage({Components}: KeyUsageDependencies) {
function KeyUsagePage() {
    const [timelineLoaded, setTimelineLoaded] = p.useState(false), [detailsLoaded, setDetailsLoaded] = p.useState(false);
    const timelineRequest = p.useRef(0), detailRequest = p.useRef(0);
    const [timelineError, setTimelineError] = p.useState("");
    const [detailError, setDetailError] = p.useState("");
    const e = yk(),
        [t, r] = p.useState(""),
        [s, i] = p.useState(!1),
        [a, o] = p.useState(!1),
        [u, d] = p.useState(""),
        [h, m] = p.useState<KeyUsageSummary | null>(null),
        [x, g] = p.useState(""),
        [B, _] = p.useState(0),
        b = p.useRef<ReturnType<typeof setInterval> | null>(null),
        y = p.useRef(0),
        [j, k] = p.useState<UsageWindow>("24h"),
        [D, O] = p.useState<UsageMetric>("tokens"),
        [N, S] = p.useState(""),
        E = p.useMemo(() => Jp(), []),
        [M, A] = p.useState(E.start),
        [z, G] = p.useState(E.end),
        [R, K] = p.useState(E.start),
        [P, I] = p.useState(E.end),
        [$, Y] = p.useState(!0),
        [V, W] = p.useState<KeyUsageBucket[]>([]),
        [X, L] = p.useState(!1),
        [H, re] = p.useState<UsageLog[]>([]),
        [ue, ye] = p.useState<LogCursor | null>(null),
        [Me, Re] = p.useState(!1),
        [We, _e] = p.useState(new Set<string>),
        [Te, De] = p.useState(!1);
    p.useEffect(() => () => {
        timelineRequest.current += 1; detailRequest.current += 1;
        b.current && clearInterval(b.current)
    }, []), p.useEffect(() => {
        y.current = B
    }, [B]);
    const Z = (Ne: number) => {
            b.current && clearInterval(b.current), _(Ne), y.current = Ne, !(Ne <= 0) && (b.current = setInterval(() => {
                _(rt => rt <= 1 ? (b.current && clearInterval(b.current), b.current = null, 0) : rt - 1)
            }, 1e3))
        },
        le = async (Ne: KeyUsageResponse<unknown>) => {
            if (Ne.status === 404) d(e("keyUsage.error404"));
            else if (Ne.status === 429) {
                const rt = await Ne.json().catch(() => ({}));
                Z($K(rt)), d(e("keyUsage.error429"))
            } else d(e("keyUsage.errorGeneric"))
        }, Ue = async (Ne?: p.FormEvent) => {
            if (Ne?.preventDefault(), !(a || B > 0)) {
                d(""), m(null), o(!0);
                try {
                    const rt = await publicKeyUsageResources.lookup({token: t});
                    if (rt.status === 200) {
                        const jt = await rt.json();
                        L(true); Re(true); setTimelineLoaded(false); setDetailsLoaded(false); W([]); re([]); setTimelineError(""); setDetailError(""); m(jt), g(t)
                    } else await le(rt)
                } catch {
                    d(e("keyUsage.errorGeneric"))
                } finally {
                    o(!1)
                }
            }
        }, Ze = p.useMemo(() => Dk(j), [j]), $e = $ ? R : "", Qe = $ ? P : "", Ct = p.useCallback(async () => {
            if (!x || y.current > 0) return;
            const request = ++timelineRequest.current;
            L(!0); setTimelineError("");
            const Ne = HK({
                token: x,
                range: Ze,
                model: N,
                timeSearch: $e,
                timeSearchEnd: Qe
            });
            try {
                const rt = await publicKeyUsageResources.timeline(Ne);
                if (request !== timelineRequest.current) return;
                if (rt.status === 200) {
                    const jt = await rt.json();
                    if (request === timelineRequest.current) { W(jt.buckets ?? []); setTimelineLoaded(true); }
                } else { await le(rt); setTimelineError(e("keyUsage.errorGeneric")); }
            } catch {
                if (request === timelineRequest.current) setTimelineError(e("keyUsage.errorGeneric"))
            } finally {
                if (request === timelineRequest.current) L(!1)
            }
        }, [x, Ze, N, $e, Qe]), ve = p.useCallback(async (Ne: LogCursor | null) => {
            if (!x || y.current > 0) return;
            const request = ++detailRequest.current;
            Re(!0); setDetailError("");
            const rt = UK({
                token: x,
                range: Ze,
                model: N,
                timeSearch: $e,
                timeSearchEnd: Qe,
                cursor: Ne
            });
            try {
                const jt = await publicKeyUsageResources.logs(rt);
                if (request !== detailRequest.current) return;
                if (jt.status === 200) {
                    const Yt = await jt.json();
                    if (request !== detailRequest.current) return;
                    re(Bt => Ne ? [...Bt, ...Yt.items ?? []] : Yt.items ?? []), ye(Yt.cursor ?? null); setDetailsLoaded(true)
                } else { await le(jt); setDetailError(e("keyUsage.errorGeneric")); }
            } catch {
                if (request === detailRequest.current) setDetailError(e("keyUsage.errorGeneric"))
            } finally {
                if (request === detailRequest.current) Re(!1)
            }
        }, [x, Ze, N, $e, Qe]), dt = p.useCallback(async () => {
            if (!(!x || Te || y.current > 0)) {
                De(!0), d("");
                try {
                    const Ne = await publicKeyUsageResources.lookup({token: x});
                    if (Ne.status === 200) {
                        const rt = await Ne.json();
                        m(rt)
                    } else await le(Ne);
                    _e(new Set<string>), await Promise.all([Ct(), ve(null)])
                } catch {
                    d(e("keyUsage.errorGeneric"))
                } finally {
                    De(!1)
                }
            }
        }, [x, Te, Ct, ve]);
    p.useEffect(() => {
        x && Ct()
    }, [x, Ct]), p.useEffect(() => {
        x && (_e(new Set<string>), ve(null))
    }, [x, ve]);
    const Ut = N !== "" && D === "tokens",
        ct = p.useMemo(() => {
            const Ne = new Set<string>;
            for (const Tt of V) Ne.add(Tt.t);
            const rt = [...Ne].sort();
            if (Ut) {
                const Tt = {
                    input: new Map<string, number>,
                    output: new Map<string, number>,
                    cache_read: new Map<string, number>,
                    cache_write: new Map<string, number>
                };
                for (const Nt of V) Tt.input.set(Nt.t, (Tt.input.get(Nt.t) ?? 0) + (Nt.input_tokens ?? 0)), Tt.output.set(Nt.t, (Tt.output.get(Nt.t) ?? 0) + (Nt.output_tokens ?? 0)), Tt.cache_read.set(Nt.t, (Tt.cache_read.get(Nt.t) ?? 0) + (Nt.cache_read ?? 0)), Tt.cache_write.set(Nt.t, (Tt.cache_write.get(Nt.t) ?? 0) + (Nt.cache_write ?? 0));
                const mr = [{
                    label: "Input",
                    color: Zh[0],
                    points: rt.map(Nt => Tt.input.get(Nt) ?? 0)
                }, {
                    label: "Output",
                    color: Zh[1],
                    points: rt.map(Nt => Tt.output.get(Nt) ?? 0)
                }, {
                    label: e("keyUsage.colCacheRead"),
                    color: Zh[2],
                    points: rt.map(Nt => Tt.cache_read.get(Nt) ?? 0)
                }, {
                    label: e("keyUsage.colCacheWrite"),
                    color: Zh[3],
                    points: rt.map(Nt => Tt.cache_write.get(Nt) ?? 0)
                }];
                return {
                    xAxis: rt,
                    series: mr
                }
            }
            const jt = new Set<string>;
            for (const Tt of V) jt.add(Tt.model);
            const Yt = [...jt].sort(),
                Bt = (Tt: string, mr: string) => `${Tt}\0${mr}`,
                at = new Map<string, number>;
            for (const Tt of V) {
                const mr = at.get(Bt(Tt.t, Tt.model)) ?? 0;
                at.set(Bt(Tt.t, Tt.model), mr + (D === "count" ? Tt.count : Tt.tokens))
            }
            const Yr = Yt.map((Tt, mr) => ({
                label: Tt,
                color: wA(mr),
                points: rt.map(Nt => at.get(Bt(Nt, Tt)) ?? 0)
            }));
            return {
                xAxis: rt,
                series: Yr
            }
        }, [V, D, Ut]),
        mt = p.useMemo(() => {
            const Ne = new Map<string, number>;
            for (const jt of V) {
                const Yt = D === "count" ? jt.count : jt.tokens;
                Ne.set(jt.model, (Ne.get(jt.model) ?? 0) + Yt)
            }
            return [...Ne.entries()].sort((jt, Yt) => Yt[1] - jt[1]).map(([jt, Yt], Bt) => ({
                label: jt,
                value: Yt,
                color: wA(Bt)
            }))
        }, [V, D]),
        q = mt.reduce((Ne, rt) => Ne + rt.value, 0),
        pe = p.useMemo(() => V.reduce((Ne, rt) => Ne + Wr(rt.cost), 0), [V]);

    function ke(Ne: UsageWindow) {
        const rt = y4(Ne);
        k(Ne), A(rt.start), G(rt.end), K(rt.start), I(rt.end), Y(!0)
    }

    function wt(Ne: string) {
        _e(rt => {
            const jt = new Set<string>(rt);
            return jt.has(Ne) ? jt.delete(Ne) : jt.add(Ne), jt
        })
    }

    function kt() {
        K(M.trim()), I(z.trim()), Y(!0)
    }

    function it() {
        const Ne = Jp();
        A(Ne.start), G(Ne.end), K(Ne.start), I(Ne.end), Y(!0)
    }

    function Cn() {
        timelineRequest.current += 1; detailRequest.current += 1; setTimelineLoaded(false); setDetailsLoaded(false); setTimelineError(""); setDetailError("");
        g(""), m(null), r(""), d(""), W([]), re([]), ye(null), _e(new Set<string>), S(""), k("24h"), O("tokens");
        const Ne = Jp();
        A(Ne.start), G(Ne.end), K(Ne.start), I(Ne.end), Y(!0)
    }

    function xt() {
        const Ne = "time,model,billed_model,status,input,output,cache_write,cache_read,total,cost_usd,first_token_ms,total_ms",
            rt = H.map(Bt => [Bt.created_at, Bt.request_model ?? "", Bt.billed_model ?? "", Bt.block_reason ?? Bt.response_status ?? "", Wr(Bt.input_tokens), Wr(Bt.output_tokens), Wr(Bt.cache_write), Wr(Bt.cache_read), Wr(Bt.total_tokens), Wr(Bt.cost).toFixed(6), Bt.first_token_ms ?? "", Bt.latency_ms ?? ""].join(",")),
            jt = new Blob([
                [Ne, ...rt].join(`
`)
            ], {
                type: "text/csv"
            }),
            Yt = document.createElement("a");
        Yt.href = URL.createObjectURL(jt), Yt.download = `key-usage-logs-${Date.now()}.csv`, Yt.click(), URL.revokeObjectURL(Yt.href)
    }
    const Hr: {key: KeyUsageWindowName;label: string}[] = [{
            key: "5h",
            label: e("keyUsage.window5h")
        }, {
            key: "7d",
            label: e("keyUsage.window7d")
        }, {
            key: "total",
            label: e("keyUsage.windowTotal")
        }],
        ht = (Ne: KeyUsageWindow) => {
            const rt = FK(Ne.remaining_usd);
            return rt === j4 ? e("keyUsage.unlimited") : rt
        },
        zt = a || B > 0 || t.length === 0,
        Wt = B > 0 ? `${e("keyUsage.query")} (${B})` : e(a ? "common.loading" : "keyUsage.query");
    return !h || !x ? <div className={"min-h-screen flex items-center justify-center bg-[var(--canvas)] p-4 py-10"}>{<div className={"w-full max-w-xl px-7 py-9 sm:px-8 sm:py-10 bg-[var(--surface)] rounded-[20px] border border-[var(--rule)] shadow-[var(--shadow-sm)]"}>{<div className={"w-10 h-10 rounded-[11px] bg-[var(--ink)] shadow-[var(--shadow-sm)] flex items-center justify-center mb-6"}>{<svg width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"var(--bg)"} strokeWidth={"2.5"} strokeLinecap={"round"} strokeLinejoin={"round"}>{<path d={"M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"} />}</svg>}</div>}{<h1 className={"text-[20px] font-semibold tracking-tight text-[var(--ink)] mb-1"}>{e("keyUsage.title")}</h1>}{<p className={"text-[14px] text-[var(--ink-3)] mb-7"}>{e("keyUsage.subtitle")}</p>}{<form onSubmit={Ue} className={"flex flex-col gap-4"}>{<div className={"relative"}>{<input type={s ? "text" : "password"} autoFocus={!0} value={t} onChange={Ne => r(Ne.target.value.trim())} placeholder={e("keyUsage.tokenPlaceholder")} className={YK + " pr-16"} autoComplete={"off"} data-1p-ignore={!0} data-lpignore={"true"} data-bwignore={!0} data-form-type={"other"} />}{<button type={"button"} onClick={() => i(Ne => !Ne)} className={"absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors"}>{e(s ? "keyUsage.hide" : "keyUsage.show")}</button>}</div>}{u && <LoadError message={u} onRetry={() => void Ue()} retrying={a} compact />}{<button type={"submit"} disabled={zt} className={"w-full h-10 rounded-[10px] bg-[var(--primary)] text-[14px] font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-[filter,opacity] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"}>{Wt}</button>}</form>}{a && <DataPanelSkeleton label="查询 Key 用量" cards={3} chartHeight={180} rows={0} />}</div>}</div> : <div className={"bg-background min-h-screen py-8 px-4"}>{<div className={"max-w-[1280px] mx-auto space-y-6"} aria-busy={X || Me || Te}>{<header className={"sticky top-0 z-20 -mx-4 px-4 py-4 bg-background border-b border-[var(--rule)] flex items-start justify-between gap-4 flex-wrap"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{e("keyUsage.title")}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{e("keyUsage.subtitle")}</p>}</div>}{<div className={"flex items-center gap-3 flex-wrap"}>{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.dashboardWindow")}</span>}{<SegmentedControl<UsageWindow> value={j} options={GK} onChange={ke} />}</div>}{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.dashboardMetric")}</span>}{<SegmentedControl<UsageMetric> value={D} options={zK(e)} onChange={O} />}</div>}{<ConsoleButton variant={"default"} onClick={dt} disabled={Te || B > 0} title={e("keyUsage.refresh")}>{<svg width={"14"} height={"14"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"} className={Te ? "animate-spin" : ""}>{<path d={"M21 12a9 9 0 1 1-2.64-6.36"} />}{<polyline points={"21 3 21 9 15 9"} />}</svg>}{e("keyUsage.refresh")}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={Cn}>{e("keyUsage.backToLookup")}</ConsoleButton>}</div>}</header>}{u && <LoadError message={u} onRetry={() => void dt()} retrying={Te} compact />}{<div className={"border border-[var(--rule)] bg-[var(--surface)] px-4 py-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between"}>{<span className={"text-[14px] font-semibold text-[var(--ink)]"}>{h.client.name}</span>}{<span className={"text-[13px] text-[var(--ink-3)]"}>{e("keyUsage.status")}{": "}{h.client.status}</span>}</div>}{<div className={"text-[13px] text-[var(--ink-3)] mt-1"}>{e("keyUsage.createdAt")}{": "}{new Date(h.client.created_at!).toLocaleString()}</div>}</div>}{<div className={"grid grid-cols-1 sm:grid-cols-3 gap-3"}>{Hr.map(({
                    key: Ne,
                    label: rt
                }) => {
                    const jt = h.windows[Ne];
                    return <div className={"border border-[var(--rule)] bg-[var(--surface)] px-4 py-3 rounded-2xl shadow-[var(--shadow-xs)]"} key={Ne}>{<div className={"text-[14px] font-semibold text-[var(--ink)] mb-2"}>{rt}</div>}{<dl className={"flex flex-col gap-1.5 text-[13px]"}>{<div className={"flex items-center justify-between"}>{<dt className={"text-[var(--ink-3)]"}>{e("keyUsage.requests")}</dt>}{<dd className={"text-[var(--ink)] tabular-nums"}>{bA(jt.requests)}</dd>}</div>}{<div className={"flex items-center justify-between"}>{<dt className={"text-[var(--ink-3)]"}>{e("keyUsage.tokens")}</dt>}{<dd className={"text-[var(--ink)] tabular-nums"}>{bA(jt.tokens)}</dd>}</div>}{<div className={"flex items-center justify-between"}>{<dt className={"text-[var(--ink-3)]"}>{e("keyUsage.cost")}</dt>}{<dd className={"text-[var(--ink)] tabular-nums"}>{S4(jt.cost)}</dd>}</div>}{<div className={"flex items-center justify-between"}>{<dt className={"text-[var(--ink-3)]"}>{e("keyUsage.remaining")}</dt>}{<dd className={"text-[var(--ink)] tabular-nums"}>{ht(jt)}</dd>}</div>}</dl>}</div>
                })}</div>}{timelineError && V.length > 0 && <LoadError message={timelineError} onRetry={() => void Ct()} retrying={X} compact />}{detailError && H.length > 0 && <LoadError message={detailError} onRetry={() => void ve(null)} retrying={Me} compact />}{<ConsoleToolbar>{<FieldLabel label={e("keyUsage.filterModel")}>{<ConsoleSelect value={N} onChange={Ne => S(Ne.target.value)}>{<option value={""}>{e("keyUsage.filterModelAll")}</option>}{<option value={"claude-opus-4-7"}>{"Opus 4.7"}</option>}{<option value={"claude-sonnet-4-6"}>{"Sonnet 4.6"}</option>}{<option value={"claude-haiku-4-5-20251001"}>{"Haiku 4.5"}</option>}</ConsoleSelect>}</FieldLabel>}{<div className={"ml-auto"}>{<ConsoleButton variant={"ghost"} onClick={xt}>{e("keyUsage.exportCsv")}</ConsoleButton>}</div>}</ConsoleToolbar>}{<section className={"grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5"}>{<div className={"border border-[var(--rule)] bg-[var(--surface)] p-4 flex flex-col rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between mb-3"}>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{Ut ? e("keyUsage.tokenBreakdownTitle", N) : `${e(D==="count"?"keyUsage.metricRequests":"keyUsage.metricTokens")} — ${Ze.granularity==="hour"?e("keyUsage.byHour"):e("keyUsage.byDay")}`}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)] tabular-nums"}>{X && !timelineLoaded ? e("keyUsage.loading") : timelineError && V.length === 0 ? "—" : e("keyUsage.entriesCount", V.length)}</span>}</div>}{X && !timelineLoaded ? <SkeletonRegion label="加载 Key 用量趋势"><ChartSkeleton height={240} /></SkeletonRegion> : timelineError && V.length === 0 ? <LoadError message={timelineError} onRetry={() => void Ct()} /> : ct.series.length === 0 ? <div className={"flex-1 min-h-[220px] flex items-center justify-center text-[13px] text-[var(--ink-3)]"}>{e("keyUsage.noData")}</div> : <div className={"flex-1 min-h-0"}>{<StackedUsageChart series={ct.series} xLabels={ct.xAxis} height={240} formatX={Ne => qK(Ne, Ze.granularity)} />}</div>}</div>}{<div className={"border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between mb-3"}>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{e("keyUsage.pieTitle")}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{e(D === "count" ? "keyUsage.pieByCount" : "keyUsage.pieByTokens")}</span>}</div>}{X && !timelineLoaded ? <SkeletonRegion label="加载模型占比"><ChartSkeleton height={240} /></SkeletonRegion> : timelineError && V.length === 0 ? <LoadError message={timelineError} onRetry={() => void Ct()} /> : <Components.f4 slices={mt} size={180} layout={"vertical"} centerLabel={e("keyUsage.totalLabel")} centerValue={jA(q)} formatValue={jA} />}</div>}</section>}{<section>{<div className={"flex flex-wrap items-end justify-between gap-3 mb-2"}>{<div>{<h2 className={"text-[14px] font-medium"}>{e("keyUsage.detailsTitle")}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)] tabular-nums"}>{Me && !detailsLoaded ? e("keyUsage.loading") : detailError && H.length === 0 ? "—" : e("keyUsage.entriesCount", H.length)}</span>}</div>}{<div className={"flex flex-wrap items-end justify-end gap-2"}>{<div className={"min-w-[116px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.periodCost")}</div>}{<div className={"mt-0.5 text-[14px] font-medium tabular-nums"}>{X && !timelineLoaded ? <SkeletonText width="4em" /> : timelineError && V.length === 0 ? "—" : sl(pe)}</div>}</div>}{<FieldLabel label={e("keyUsage.startTime")}>{<ConsoleInput type={"datetime-local"} step={1} value={M} onChange={Ne => A(Ne.target.value)} onKeyDown={Ne => {
                                    Ne.key === "Enter" && kt()
                                }} className={"w-[190px]"} />}</FieldLabel>}{<FieldLabel label={e("keyUsage.endTime")}>{<ConsoleInput type={"datetime-local"} step={1} value={z} onChange={Ne => G(Ne.target.value)} onKeyDown={Ne => {
                                    Ne.key === "Enter" && kt()
                                }} className={"w-[190px]"} />}</FieldLabel>}{<ConsoleButton variant={"primary"} size={"sm"} className={"h-[31px]"} onClick={kt}>{e("keyUsage.search")}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} className={"h-[31px]"} onClick={it}>{e("keyUsage.reset")}</ConsoleButton>}</div>}</div>}{<div className={"border border-[var(--rule)] bg-[var(--surface)] rounded overflow-hidden"}>{H.length === 0 && !Me && detailError ? <LoadError message={detailError} onRetry={() => void ve(null)} /> : H.length === 0 && (detailsLoaded || !Me) ? <div className={"p-6 text-center text-[var(--ink-3)] text-[13px]"}>{e("keyUsage.noDataInRange")}</div> : <div className={"w-full overflow-x-auto"}>{<table className={"w-full border-collapse text-[13px]"}>{<thead>{<tr className={"border-b border-[var(--rule)] text-left text-[12px] text-[var(--ink-3)]"}>{<th className={"px-3 py-2 w-8"} />}{<th className={"px-3 py-2 whitespace-nowrap"}>{e("keyUsage.colTime")}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{e("keyUsage.filterModel")}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{e("keyUsage.status")}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"Input"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"Output"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{e("keyUsage.colCacheWrite")}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{e("keyUsage.colCacheRead")}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{e("keyUsage.cost")}</th>}</tr>}</thead>}{<tbody>{Me && !detailsLoaded && <SkeletonTableRows columns={9} rows={6} />}{H.map(Ne => {
                                    const rt = Ne.id || Ne.trace_id,
                                        jt = We.has(rt),
                                        Yt = VK(Ne),
                                        Bt = Yt.tone === "ok" ? "var(--ok)" : Yt.tone === "warn" ? "var(--warn)" : Yt.tone === "err" ? "var(--err)" : "var(--ink-3)",
                                        at = WK(Ne);
                                    return <Fragment key={rt}>{<tr onClick={() => wt(rt)} className={"border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)]"}>{<td className={"px-3 py-2 text-[var(--ink-3)]"}>{jt ? "▾" : "▸"}</td>}{<td className={"px-3 py-2 tabular-nums whitespace-nowrap"}>{KK(Ne.created_at)}</td>}{<td className={"px-3 py-2 whitespace-nowrap"}>{Ne.request_model ?? "—"}</td>}{<td className={"px-3 py-2 whitespace-nowrap"}>{<span className={"inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[12.5px]"} style={{
                                                        color: Bt,
                                                        background: `color-mix(in srgb, ${Bt} 12%, transparent)`
                                                    }}>{Yt.text}</span>}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Wr(Ne.input_tokens).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Wr(Ne.output_tokens).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Wr(Ne.cache_write).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Wr(Ne.cache_read).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums font-medium"}>{sl(Wr(Ne.cost))}</td>}</tr>}{jt && <tr className={"border-b border-[var(--rule)] bg-[var(--mute-bg)]"}>{<td />}{<td colSpan={8} className={"px-3 py-3"}>{<div className={"grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.firstTokenLatency")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{JK(Ne, e)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.totalLatency")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{N4(Ne.latency_ms)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.streaming")}</div>}{<div className={"mt-0.5 font-medium"}>{Ne.streaming ? e("keyUsage.yes") : e("keyUsage.no")}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.retryCount")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{Ne.retry_count ?? 0}</div>}</div>}</div>}{<div className={"mt-4 border-t border-[var(--rule)] pt-3"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-2"}>{e("keyUsage.billingDetail")}{at.hasPricing ? ` · ${Ne.model_pattern??Ne.billed_model??Ne.request_model??""}` : ""}</div>}{at.hasPricing ? <div className={"text-[12.5px] text-[var(--ink-2)] space-y-1"}>{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"Input"}</span>}{<span>{Wr(Ne.input_tokens).toLocaleString()}{" × $"}{at.inputMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{sl(at.inputUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"Output"}</span>}{<span>{Wr(Ne.output_tokens).toLocaleString()}{" × $"}{at.outputMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{sl(at.outputUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{e("keyUsage.colCacheWrite")}</span>}{<span>{Wr(Ne.cache_write).toLocaleString()}{" × $"}{at.cacheWriteMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{sl(at.cacheWriteUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{e("keyUsage.colCacheRead")}</span>}{<span>{Wr(Ne.cache_read).toLocaleString()}{" × $"}{at.cacheReadMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{sl(at.cacheReadUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1"}>{<span className={"text-[var(--ink-3)]"}>{e("keyUsage.baseSubtotal")}</span>}{<span />}{<span className={"tabular-nums text-right"}>{sl(at.baseUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{e("keyUsage.groupMultiplier")}</span>}{<span>{"×"}{at.multiplier.toFixed(3).replace(/\.?0+$/, "")}</span>}{<span />}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1 text-[var(--ink)] font-medium"}>{<span>{e("keyUsage.totalLabel")}</span>}{<span />}{<span className={"tabular-nums text-right"}>{sl(at.totalUsd)}</span>}</div>}</div> : <div className={"text-[12.5px] text-[var(--ink-3)]"}>{e("keyUsage.noPricingInfo")}</div>}</div>}{<div className={"mt-3 border-t border-[var(--rule)] pt-3"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-2"}>{e("keyUsage.costSource")}</div>}{Ne.consumed_subscription_id ? <div className={"grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.source")}</div>}{<div className={"mt-0.5 font-medium"}>{Ne.consumed_plan_type === "pool" ? e("keyUsage.subscriptionSource") : Ne.consumed_plan_type === "quota" ? e("keyUsage.balanceSource") : Ne.consumed_plan_type ?? "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.planName")}</div>}{<div className={"mt-0.5 font-medium"}>{Ne.consumed_plan_name ?? "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.thisRequestCost")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{sl(Wr(Ne.cost))}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.balanceAfter")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{sl(Wr(Ne.consumed_balance_after))}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.currentBalanceShort")}{" "}{sl(Wr(Ne.current_balance))}</div>}</div>}</div> : <div className={"grid grid-cols-2 md:grid-cols-2 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.source")}</div>}{<div className={"mt-0.5 font-medium"}>{e("keyUsage.payAsYouGo")}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e("keyUsage.thisRequestCost")}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{sl(Wr(Ne.cost))}</div>}</div>}</div>}</div>}{<div className={"mt-3 border-t border-[var(--rule)] pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"Trace"}</div>}{<div className={"mt-0.5 font-mono text-[12px] text-[var(--ink-2)] break-all"}>{Ne.trace_id}</div>}</div>}{Ne.error_message && <div>{<div className={"text-[12px] text-[var(--err)]"}>{e("keyUsage.errorLabel")}</div>}{<div className={"mt-0.5 text-[12.5px] text-[var(--ink)] break-all"}>{Ne.error_message}</div>}</div>}</div>}</td>}</tr>}</Fragment>
                                })}</tbody>}</table>}</div>}{ue && <div className={"flex justify-center p-3 border-t border-[var(--rule)]"}>{<ConsoleButton variant={"ghost"} onClick={() => ve(ue)} disabled={Me}>{e(Me ? "keyUsage.loading" : "keyUsage.loadMore")}</ConsoleButton>}</div>}</div>}</section>}</div>}</div>
}
return {KeyUsagePage};
}
