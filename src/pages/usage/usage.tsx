import * as p from 'react';
import {Fragment} from 'react';
import {ChartSkeleton, DataPanelSkeleton, LoadError, SkeletonRegion, SkeletonTableRows, SkeletonText} from '../../components/skeleton.tsx';
import {useAuth as Or} from '../../store/preserved-console.ts';
import {isVendor as si,canManageVendors as wk,isVendorAdministrator as Eu} from '../../permissions/console-access.ts';
import {personalResources,vendorsResources} from '../../api/extended-resources.ts';
import {clientResources} from '../../api/resources.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {SegmentedControl,ConsoleToolbar,FieldLabel,ConsoleSelect,ConsoleInput} from '../../components/console-controls.tsx';
import {StackedUsageChart} from '../../components/console-interactive-charts.tsx';
import {accountVendorOption as py} from '../accounts/account-helpers.ts';
import type {AccountVendor} from '../accounts/account-types.ts';
import type {LogCursor} from '../request-log-types.ts';
import type {UsageWindow,UsageMetric,UsageBucket,UsageClient,UsageLog,UsageResponse,UsageLogResponse,UsageDependencies} from './usage-types.ts';
import {SK,kK,Qh,Jp,Dk,y4,EK,DK,OK,yA,AK,w4,Kr,nl,TK,PK,MK,LK,RK,usageAxisRange,usageBucketAxis,formatUsageRange} from './usage-helpers.ts';
import {buildStackedTrend} from '../usage-trend.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createUsagePage({Components}: UsageDependencies) {
function UsagePage() {
    const [initialDatesUntouched, setInitialDatesUntouched] = p.useState(true);
    const [statsLoaded, setStatsLoaded] = p.useState(false), [detailsLoaded, setDetailsLoaded] = p.useState(false), [clientsLoaded, setClientsLoaded] = p.useState(false), [vendorsLoaded, setVendorsLoaded] = p.useState(false);
    const [statsReload, setStatsReload] = p.useState(0);
    const [filterReload, setFilterReload] = p.useState(0), [clientsLoading, setClientsLoading] = p.useState(true), [vendorsLoading, setVendorsLoading] = p.useState(true), [clientsError, setClientsError] = p.useState(""), [vendorsError, setVendorsError] = p.useState("");
    const dataScope = p.useRef("");
    const activeLogRequest = p.useRef<AbortController | null>(null);
    const e = Or(q => q.user),
        t = (e == null ? void 0 : e.role) === "admin",
        r = si(e),
        s = wk(e),
        i = Eu(e),
        [a, o] = p.useState<UsageWindow>("today"),
        [u, d] = p.useState<UsageMetric>("tokens"),
        [h, m] = p.useState(""),
        [x, g] = p.useState(""),
        [B, _] = p.useState(""),
        [b, y] = p.useState<AccountVendor[]>([]),
        j = p.useMemo(() => Jp(), []),
        [k, D] = p.useState(j.start),
        [O, N] = p.useState(j.end),
        [S, E] = p.useState(j.start),
        [M, A] = p.useState(j.end),
        [z, G] = p.useState(!0),
        [R, K] = p.useState<UsageBucket[]>([]),
        [P, I] = p.useState<UsageClient[]>([]),
        [$, Y] = p.useState(!0),
        [V, W] = p.useState(""),
        [X, L] = p.useState(""),
        [H, re] = p.useState<UsageLog[]>([]),
        [ue, ye] = p.useState<LogCursor | null>(null),
        [Me, Re] = p.useState(!0),
        [We, _e] = p.useState(new Set<string>);
    const [filtersReady, setFiltersReady] = p.useState(false);
    p.useEffect(() => {
        // Filter option lists are secondary: wait for the first stats + rows paint
        // (or a short timeout) so they do not compete for the connection.
        if (filtersReady) return;
        if (statsLoaded && detailsLoaded) { setFiltersReady(true); return; }
        const timer = setTimeout(() => setFiltersReady(true), 1500);
        return () => clearTimeout(timer);
    }, [filtersReady, statsLoaded, detailsLoaded]);
    p.useEffect(() => {
        if (!filtersReady) return;
        let active = true; setClientsLoading(true); setClientsError("");
        clientResources.listIncludingDeleted().then(q => {
            const pe = Array.isArray(q) ? q : Array.isArray(q == null ? void 0 : q.items) ? q.items : [];
            if (!active) return;
            setClientsLoaded(true); I(pe!.map(ke => ({
                id: ke.id,
                name: ke.deleted_at ? `${ke.name} (已删除)` : ke.name
            })))
        }).catch(cause => { if (active) setClientsError(cause instanceof Error ? cause.message : "客户端筛选加载失败"); }).finally(() => { if (active) setClientsLoading(false); });
        return () => { active = false; };
    }, [filterReload, e?.id, filtersReady]), p.useEffect(() => {
        if (!s) { setVendorsLoading(false); return; }
        if (!filtersReady) return;
        let active = true; setVendorsLoading(true); setVendorsError("");
        vendorsResources.list<{items?: AccountVendor[]}>().then(q => { if (active) { y(q.items ?? []); setVendorsLoaded(true); } }).catch(cause => { if (active) setVendorsError(cause instanceof Error ? cause.message : "供应商筛选加载失败"); }).finally(() => { if (active) setVendorsLoading(false); });
        return () => { active = false; };
    }, [s, filterReload, e?.id, filtersReady]), p.useEffect(() => {
        r && I(q => {
            const pe = new Map(q.map(ke => [ke.id, ke]));
            for (const ke of R) pe.has(ke.client_id) || pe.set(ke.client_id, {
                id: ke.client_id,
                name: ke.client_name
            });
            return [...pe.values()]
        })
    }, [r, R]);
    const [modelSeen, setModelSeen] = p.useState<string[]>(["claude-opus-4-7", "claude-sonnet-4-6", "claude-haiku-4-5-20251001"]);
    p.useEffect(() => {
        const q = R.map(pe => pe.model).filter(pe => pe && !modelSeen.includes(pe));
        if (q.length) setModelSeen(pe => [...new Set([...pe, ...q])])
    }, [R, modelSeen]);
    const modelLabels: Record<string, string> = {"claude-opus-4-7": "Opus 4.7", "claude-sonnet-4-6": "Sonnet 4.6", "claude-haiku-4-5-20251001": "Haiku 4.5"},
        modelOptions = modelSeen.includes(x) || !x ? modelSeen : [...modelSeen, x];
    const Te = p.useMemo(() => Dk(a), [a]),
        De = z ? S : "",
        Z = z ? M : "";
    const useTodayPreset = initialDatesUntouched && a === "today" && z && !h && !x && !B;
    const statsQuery = useTodayPreset ? 'granularity=hour&preset=today' : EK(Te,h,x,De,Z,B);
    const logQuery = p.useCallback((cursor: LogCursor | null) => {
        if (!useTodayPreset) return DK({range:Te,clientId:h,model:x,timeSearch:De,timeSearchEnd:Z,ownerUserId:B,cursor});
        const query = new URLSearchParams({limit:'50',preset:'today'});
        if (cursor) { query.set('cursor_at',cursor.createdAt); query.set('cursor_id',cursor.id); }
        return query.toString();
    }, [useTodayPreset,Te,h,x,De,Z,B]);
    p.useLayoutEffect(() => { K([]); re([]); ye(null); setStatsLoaded(false); setDetailsLoaded(false); Y(true); Re(true); }, [e?.id, B]);
    p.useLayoutEffect(() => { I([]); y([]); setClientsLoaded(false); setVendorsLoaded(false); }, [e?.id]);
    p.useEffect(() => {
        const scope = `${e?.id || ""}:${B}`;
        if (dataScope.current !== scope) dataScope.current = scope;
        Y(!0), W("");
        let q = !0;
        const pe = statsQuery;
        return personalResources.usage<UsageResponse>(pe).then(ke => {
            if (q) { K(ke.buckets ?? []); setStatsLoaded(true); }
        }).catch(ke => {
            q && W(ke instanceof Error ? ke.message : "用量查询失败")
        }).finally(() => {
            q && Y(!1)
        }), () => {
            q = !1
        }
    }, [statsQuery, statsReload, e?.id]);
    useConsoleHydration([`/me/usage?${statsQuery}`], ([value]) => { K((value as UsageResponse).buckets ?? []); setStatsLoaded(true); Y(false); });
    useConsoleRefresh(() => setStatsReload(value => value + 1));
    const le = p.useCallback(async (q: LogCursor | null) => {
        if (q && activeLogRequest.current) return;
        activeLogRequest.current?.abort();
        const controller = new AbortController();
        activeLogRequest.current = controller;
        Re(!0), L("");
        const pe = logQuery(q);
        try {
            const ke = await personalResources.logs<UsageLogResponse>(pe, controller.signal);
            if (controller.signal.aborted) return;
            re(wt => {
                if (!q) return ke.items ?? [];
                const seen = new Set(wt.map(item => item.id || item.trace_id));
                return [...wt, ...(ke.items ?? []).filter(item => !seen.has(item.id || item.trace_id))];
            }); ye(ke.cursor ?? null); setDetailsLoaded(true)
        } catch (ke) {
            if (!controller.signal.aborted) {
                L(ke instanceof Error ? ke.message : "明细查询失败");
                if (!q) ye(null);
            }
        } finally {
            if (activeLogRequest.current === controller) { activeLogRequest.current = null; Re(!1); }
        }
    }, [logQuery,e?.id]);
    useConsoleHydration([`/me/logs?${logQuery(null)}`], ([value]) => {
        if (H.length > 50) return;
        const result = value as UsageLogResponse; re(result.items ?? []); ye(result.cursor ?? null); setDetailsLoaded(true); Re(false);
    });
    p.useEffect(() => {
        _e(new Set<string>); ye(null); void le(null);
        return () => { activeLogRequest.current?.abort(); activeLogRequest.current = null; };
    }, [le]);
    const axisRange = p.useMemo(() => {
            const q = usageAxisRange(Te, De, Z);
            return [q[0], Math.min(q[1], Math.max(q[0], Date.now()))] as [number, number]
        }, [Te, De, Z, R]),
        axisIds = p.useMemo(() => usageBucketAxis(axisRange[0], axisRange[1], Te.granularity), [axisRange, Te.granularity]),
        rangeText = a === "all" && !(z && (De || Z)) ? "全部时间" : formatUsageRange(axisRange[0], axisRange[1]),
        Ue = x !== "" && u === "tokens",
        modelRows = p.useMemo(() => R.map(ht => ({bucket: ht.t, model: ht.model, value: u === "count" ? ht.count : ht.tokens})), [R, u]),
        Ze = p.useMemo(() => {
            if (!Ue) return buildStackedTrend(modelRows, axisIds);
            const pe = [...new Set([...axisIds, ...R.map(ht => ht.t)])].sort(),
                xt = {
                    input: new Map<string, number>,
                    output: new Map<string, number>,
                    cache_read: new Map<string, number>,
                    cache_write: new Map<string, number>
                };
            for (const ht of R) xt.input.set(ht.t, (xt.input.get(ht.t) ?? 0) + (ht.input_tokens ?? 0)), xt.output.set(ht.t, (xt.output.get(ht.t) ?? 0) + (ht.output_tokens ?? 0)), xt.cache_read.set(ht.t, (xt.cache_read.get(ht.t) ?? 0) + (ht.cache_read ?? 0)), xt.cache_write.set(ht.t, (xt.cache_write.get(ht.t) ?? 0) + (ht.cache_write ?? 0));
            return {
                xAxis: pe,
                series: [{label: "Input", color: Qh[0], points: pe.map(ht => xt.input.get(ht) ?? 0)}, {label: "Output", color: Qh[1], points: pe.map(ht => xt.output.get(ht) ?? 0)}, {label: "缓存读", color: Qh[2], points: pe.map(ht => xt.cache_read.get(ht) ?? 0)}, {label: "缓存写", color: Qh[3], points: pe.map(ht => xt.cache_write.get(ht) ?? 0)}]
            }
        }, [R, modelRows, axisIds, Ue]),
        $e = p.useMemo(() => buildStackedTrend(modelRows, []).series.map(q => ({
            label: q.label,
            value: q.points.reduce((pe, ke) => pe + ke, 0),
            color: q.color
        })).sort((q, pe) => pe.value - q.value), [modelRows]),
        Qe = $e.reduce((q, pe) => q + pe.value, 0),
        Ct = p.useMemo(() => R.reduce((q, pe) => q + Kr(pe.cost), 0), [R]);

    function ve(q: UsageWindow) {
        setInitialDatesUntouched(q === "today");
        const pe = y4(q);
        o(q), D(pe.start), N(pe.end), E(pe.start), A(pe.end), G(!0)
    }

    function dt(q: string) {
        _e(pe => {
            const ke = new Set<string>(pe);
            return ke.has(q) ? ke.delete(q) : ke.add(q), ke
        })
    }

    function Ut() {
        setInitialDatesUntouched(false);
        E(k.trim()), A(O.trim()), G(!0)
    }

    function ct() {
        setInitialDatesUntouched(true);
        const q = Jp();
        o("today"), D(q.start), N(q.end), E(q.start), A(q.end), G(!0)
    }

    function mt() {
        const pe = [...["time", "client", "client_ip", "model", "billed_model", "status", "input", "output", "cache_write", "cache_read", "total", "cost_usd", "first_token_ms", "total_ms"], ...t ? ["account_route", "account_switch_count", "outbound_session_id", "session_slot"] : []].join(","),
            ke = H.map(it => [it.created_at, it.client_name, it.client_ip ?? "", it.request_model ?? "", it.billed_model ?? "", it.block_reason ?? it.response_status ?? "", Kr(it.input_tokens), Kr(it.output_tokens), Kr(it.cache_write), Kr(it.cache_read), Kr(it.total_tokens), Kr(it.cost).toFixed(6), it.first_token_ms ?? "", it.latency_ms ?? "", ...t ? [it.account_route_summary ?? "", it.account_switch_count ?? 0, it.outbound_session_id ?? "", it.session_slot ? JSON.stringify(it.session_slot) : ""] : []].map(LK).join(",")),
            wt = new Blob([
                [pe, ...ke].join(`
`)
            ], {
                type: "text/csv"
            }),
            kt = document.createElement("a");
        kt.href = URL.createObjectURL(wt), kt.download = `usage-logs-${Date.now()}.csv`, kt.click(), URL.revokeObjectURL(kt.href)
    }
    return <div className={"max-w-[1280px] mx-auto space-y-6"} aria-busy={$ || Me}>{<header className={"flex items-start justify-between gap-4 flex-wrap"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"用量"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"分模型趋势与占比"}{" · "}{rangeText}{" · UTC+8"}</p>}</div>}{<div className={"flex items-center gap-3 flex-wrap"}>{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"窗口"}</span>}{<SegmentedControl<UsageWindow> value={a} options={SK} onChange={ve} />}</div>}{<div className={"flex items-center gap-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"指标"}</span>}{<SegmentedControl<UsageMetric> value={u} options={kK} onChange={d} />}</div>}</div>}</header>}{V && R.length > 0 && <LoadError message={V} onRetry={() => setStatsReload(value => value + 1)} retrying={$} compact />}{X && H.length > 0 && <LoadError message={X} onRetry={() => void le(null)} retrying={Me} compact />}{<ConsoleToolbar>{s && <FieldLabel label={"供应商"} className={"min-w-[280px]"}>{vendorsLoading && !vendorsLoaded ? <DataPanelSkeleton label="加载供应商筛选" formFields={1} rows={0} /> : vendorsError ? <LoadError message={vendorsError} onRetry={() => setFilterReload(value => value + 1)} compact /> : <Components.$B aria-label={"搜索供应商"} value={B} onChange={_} emptyLabel={"仅我的账号"} searchPlaceholder={"搜索供应商"} options={[...i && (e != null && e.id) ? [{
                        value: e.id,
                        label: "仅我的账号",
                        identity: "供应商管理员",
                        parent: "无上级"
                    }] : [], ...b.map(q => py(q))]} />}</FieldLabel>}{<FieldLabel label={"客户端"}>{clientsLoading && !clientsLoaded ? <DataPanelSkeleton label="加载客户端筛选" formFields={1} rows={0} /> : clientsError ? <LoadError message={clientsError} onRetry={() => setFilterReload(value => value + 1)} compact /> : <ConsoleSelect value={h} onChange={q => m(q.target.value)}>{<option value={""}>{"全部"}</option>}{P.map(q => <option value={q.id} key={q.id}>{q.name}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"模型"}>{<ConsoleSelect value={x} onChange={q => g(q.target.value)}>{<option value={""}>{"全部"}</option>}{modelOptions.map(q => <option value={q} key={q}>{modelLabels[q] ?? q}</option>)}</ConsoleSelect>}</FieldLabel>}{<div className={"ml-auto"}>{<ConsoleButton variant={"ghost"} onClick={mt} title={"只导出当前已加载的明细行；更多记录请先在表格底部加载"}>{`导出已加载的 ${H.length} 条`}</ConsoleButton>}</div>}</ConsoleToolbar>}{<section className={"grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5"}>{<div className={"border border-[var(--rule)] bg-[var(--surface)] p-4 flex flex-col rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between mb-3"}>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{Ue ? `Token 分类 — ${x}` : `${u==="count"?"请求数":"Token"} — 按${Te.granularity==="hour"?"小时":"天"}`}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)] tabular-nums"}>{$ && !statsLoaded ? "加载中…" : V && R.length === 0 ? "未加载" : `${R.length} 条`}</span>}</div>}{$ && !statsLoaded ? <SkeletonRegion label="加载用量趋势"><ChartSkeleton height={240} /></SkeletonRegion> : V && R.length === 0 ? <LoadError message={V} onRetry={() => setStatsReload(value => value + 1)} /> : Ze.series.length === 0 ? <div className={"flex-1 min-h-[220px] flex items-center justify-center text-[13px] text-[var(--ink-3)]"}>{"暂无数据"}</div> : <div className={"flex-1 min-h-0"}>{<StackedUsageChart series={Ze.series} xLabels={Ze.xAxis} height={240} formatX={q => OK(q, Te.granularity)} />}</div>}</div>}{<div className={"border border-[var(--rule)] bg-[var(--surface)] p-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between mb-3"}>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{"模型占比"}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{u === "count" ? "按请求数" : "按 Token"}</span>}</div>}{$ && !statsLoaded ? <SkeletonRegion label="加载模型占比"><ChartSkeleton height={240} /></SkeletonRegion> : V && R.length === 0 ? <LoadError message={V} onRetry={() => setStatsReload(value => value + 1)} /> : <Components.f4 slices={$e} size={180} layout={"vertical"} centerLabel={"合计"} centerValue={yA(Qe)} formatValue={yA} />}</div>}</section>}{<section>{<div className={"flex flex-wrap items-end justify-between gap-3 mb-2"}>{<div>{<h2 className={"text-[14px] font-medium"}>{"明细"}</h2>}{<span className={"text-[12.5px] text-[var(--ink-3)] tabular-nums"}>{Me && !detailsLoaded ? "加载中..." : X && H.length === 0 ? "未加载" : `${H.length} 条`}</span>}</div>}{<div className={"flex flex-wrap items-end justify-end gap-2"}>{<div className={"min-w-[116px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"区间消费"}</div>}{<div className={"mt-0.5 text-[14px] font-medium tabular-nums"}>{$ && !statsLoaded ? <SkeletonText width="4em" /> : V && R.length === 0 ? "—" : nl(Ct)}</div>}</div>}{<FieldLabel label={"开始时间"}>{<ConsoleInput type={"datetime-local"} step={1} value={k} onChange={q => D(q.target.value)} onKeyDown={q => {
                                q.key === "Enter" && Ut()
                            }} className={"w-[190px]"} />}</FieldLabel>}{<FieldLabel label={"结束时间"}>{<ConsoleInput type={"datetime-local"} step={1} value={O} onChange={q => N(q.target.value)} onKeyDown={q => {
                                q.key === "Enter" && Ut()
                            }} className={"w-[190px]"} />}</FieldLabel>}{<ConsoleButton variant={"primary"} size={"sm"} className={"h-[31px]"} onClick={Ut}>{"搜索"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} className={"h-[31px]"} onClick={ct}>{"重置"}</ConsoleButton>}</div>}</div>}{<div className={"border border-[var(--rule)] bg-[var(--surface)] rounded overflow-hidden"}>{H.length === 0 && !Me && X ? <LoadError message={X} onRetry={() => void le(null)} /> : H.length === 0 && (detailsLoaded || !Me) ? <div className={"p-6 text-center text-[var(--ink-3)] text-[13px]"}>{X ? "明细未加载成功，请重试查询。" : "该时间段没有数据。"}</div> : <div className={"w-full overflow-x-auto"}>{<table className={"w-full border-collapse text-[13px]"}>{<thead>{<tr className={"border-b border-[var(--rule)] text-left text-[12px] text-[var(--ink-3)]"}>{<th className={"px-3 py-2 w-8"} />}{<th className={"px-3 py-2 whitespace-nowrap"}>{"时间"}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{"客户端"}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{"调用 IP"}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{"模型"}</th>}{<th className={"px-3 py-2 whitespace-nowrap"}>{"状态"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"Input"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"Output"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"缓存写"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"缓存读"}</th>}{<th className={"px-3 py-2 text-right whitespace-nowrap"}>{"消费"}</th>}</tr>}</thead>}{<tbody>{Me && !detailsLoaded && <SkeletonTableRows columns={11} rows={6} />}{H.map(q => {
                                const pe = q.id || q.trace_id,
                                    ke = We.has(pe),
                                    wt = RK(q),
                                    kt = wt.tone === "ok" ? "var(--ok)" : wt.tone === "warn" ? "var(--warn)" : wt.tone === "err" ? "var(--err)" : "var(--ink-3)",
                                    it = TK(q);
                                return <Fragment key={pe}>{<tr onClick={() => dt(pe)} className={"border-b border-[var(--rule)] cursor-pointer hover:bg-[var(--rule-2)]"}>{<td className={"px-3 py-2 text-[var(--ink-3)]"}>{ke ? "▾" : "▸"}</td>}{<td className={"px-3 py-2 tabular-nums whitespace-nowrap"}>{AK(q.created_at)}</td>}{<td className={"px-3 py-2 whitespace-nowrap"}>{q.client_name}</td>}{<td className={"px-3 py-2 whitespace-nowrap text-[var(--ink-2)]"}>{q.client_ip ?? "—"}</td>}{<td className={"px-3 py-2 whitespace-nowrap"}>{q.request_model ?? "—"}</td>}{<td className={"px-3 py-2 whitespace-nowrap"}>{<span className={"inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[12.5px]"} style={{
                                                    color: kt,
                                                    background: `color-mix(in srgb, ${kt} 12%, transparent)`
                                                }}>{wt.text}</span>}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Kr(q.input_tokens).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Kr(q.output_tokens).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Kr(q.cache_write).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums"}>{Kr(q.cache_read).toLocaleString()}</td>}{<td className={"px-3 py-2 text-right tabular-nums font-medium"}>{nl(Kr(q.cost))}</td>}</tr>}{ke && <tr className={"border-b border-[var(--rule)] bg-[var(--mute-bg)]"}>{<td />}{<td colSpan={10} className={"px-3 py-3"}>{<div className={"grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"首 Token 延迟"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{PK(q)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"总请求时间"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{w4(q.latency_ms)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"流式"}</div>}{<div className={"mt-0.5 font-medium"}>{q.streaming ? "是" : "否"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"重试"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{q.retry_count ?? 0}</div>}</div>}</div>}{t && <div className={"mt-3 text-[13px] space-y-2"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"账号路由"}</div>}{<div className={"mt-0.5 font-mono text-[12px] text-[var(--ink-2)] break-all"}>{q.account_route_summary ? `${q.account_route_summary} · 切换 ${q.account_switch_count??0} 次` : "无账号跳转"}</div>}</div>}{<div className={"grid grid-cols-1 md:grid-cols-2 gap-3"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"命中 Session Slot"}</div>}{<div className={"mt-0.5 font-mono text-[12px] text-[var(--ink-2)] break-all"}>{MK(q.session_slot)}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"出站 Session"}</div>}{<div className={"mt-0.5 font-mono text-[12px] text-[var(--ink-2)] break-all"}>{q.outbound_session_id ?? "—"}</div>}</div>}</div>}</div>}{<div className={"mt-4 border-t border-[var(--rule)] pt-3"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"计费明细"}{it.hasPricing ? ` · ${q.model_pattern??q.billed_model??q.request_model??""}` : ""}</div>}{it.hasPricing ? <div className={"text-[12.5px] text-[var(--ink-2)] space-y-1"}>{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"Input"}</span>}{<span>{Kr(q.input_tokens).toLocaleString()}{" × $"}{it.inputMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{nl(it.inputUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"Output"}</span>}{<span>{Kr(q.output_tokens).toLocaleString()}{" × $"}{it.outputMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{nl(it.outputUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"缓存写"}</span>}{<span>{Kr(q.cache_write).toLocaleString()}{" × $"}{it.cacheWriteMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{nl(it.cacheWriteUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"缓存读"}</span>}{<span>{Kr(q.cache_read).toLocaleString()}{" × $"}{it.cacheReadMtok.toFixed(2)}{"/MTok"}</span>}{<span className={"tabular-nums text-right"}>{nl(it.cacheReadUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1"}>{<span className={"text-[var(--ink-3)]"}>{"基准小计"}</span>}{<span />}{<span className={"tabular-nums text-right"}>{nl(it.baseUsd)}</span>}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2"}>{<span className={"text-[var(--ink-3)]"}>{"分组倍率"}</span>}{<span>{"×"}{it.multiplier.toFixed(3).replace(/\.?0+$/, "")}</span>}{<span />}</div>}{<div className={"grid grid-cols-[120px_1fr_auto] gap-2 border-t border-[var(--rule)] pt-1 text-[var(--ink)] font-medium"}>{<span>{"合计"}</span>}{<span />}{<span className={"tabular-nums text-right"}>{nl(it.totalUsd)}</span>}</div>}</div> : <div className={"text-[12.5px] text-[var(--ink-3)]"}>{"该模型暂无定价信息,无法展开公式。"}</div>}</div>}{!r && <div className={"mt-3 border-t border-[var(--rule)] pt-3"}>{<div className={"text-[12px] text-[var(--ink-3)] mb-2"}>{"消费来源"}</div>}{q.consumed_subscription_id ? <div className={"grid grid-cols-2 md:grid-cols-4 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"来源"}</div>}{<div className={"mt-0.5 font-medium"}>{q.consumed_plan_type === "pool" ? "订阅" : q.consumed_plan_type === "quota" ? "余额" : q.consumed_plan_type ?? "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"套餐"}</div>}{<div className={"mt-0.5 font-medium"}>{q.consumed_plan_name ?? "—"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"本次消费"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{nl(Kr(q.cost))}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"扣款后余额"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{nl(Kr(q.consumed_balance_after))}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{"当前 "}{nl(Kr(q.current_balance))}</div>}</div>}</div> : <div className={"grid grid-cols-2 md:grid-cols-2 gap-3 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"来源"}</div>}{<div className={"mt-0.5 font-medium"}>{"按量计费"}</div>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"本次消费"}</div>}{<div className={"mt-0.5 tabular-nums font-medium"}>{nl(Kr(q.cost))}</div>}</div>}</div>}</div>}{<div className={"mt-3 border-t border-[var(--rule)] pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-[13px]"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"Trace"}</div>}{<div className={"mt-0.5 font-mono text-[12px] text-[var(--ink-2)] break-all"}>{q.trace_id}</div>}</div>}{q.error_message && <div>{<div className={"text-[12px] text-[var(--err)]"}>{"错误"}</div>}{<div className={"mt-0.5 text-[12.5px] text-[var(--ink)] break-all"}>{q.error_message}</div>}</div>}</div>}</td>}</tr>}</Fragment>
                            })}</tbody>}</table>}</div>}{ue && <div className={"flex justify-center p-3 border-t border-[var(--rule)]"}>{<ConsoleButton variant={"ghost"} onClick={() => le(ue)} disabled={Me}>{Me ? "加载中…" : "加载更多"}</ConsoleButton>}</div>}</div>}</section>}</div>
}
return {UsagePage};
}
