import * as p from 'react';
import {DataPanelSkeleton, LoadError, SkeletonTableRows} from '../../components/skeleton.tsx';
import {useNavigate as ai,useSearchParams as Ud} from 'react-router-dom';
import {useAuth as Or} from '../../store/preserved-console.ts';
import {canManageVendors as wk,isVendorAdministrator as Eu} from '../../permissions/console-access.ts';
import {vendorsResources,vendorUsageResources} from '../../api/extended-resources.ts';
import {ApiError as Ia} from '../../api/client.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {FieldLabel,ConsoleInput,SegmentedControl} from '../../components/console-controls.tsx';
import {accountVendorOption as py} from '../accounts/account-helpers.ts';
import {accountModelMoney as pl} from '../accounts/account-display-helpers.ts';
import type {AccountVendor} from '../accounts/account-types.ts';
import {vf} from '../usage/usage-helpers.ts';
import {Ww,AI,Kp,Cbe,wbe,jbe,ay,cd,Jw} from './vendor-usage-helpers.ts';
import type {VendorUsageTask,VendorUsageResult,VendorUsageQueryResponse,VendorUsageDependencies,UsageStatisticProps,UsagePaginationProps} from './vendor-usage-types.ts';
export function createVendorUsagePage({Components,CK}: VendorUsageDependencies) {
function VendorUsagePage() {
    var le, Ue, Ze;
    const [vendorsLoading, setVendorsLoading] = p.useState(true), [vendorsError, setVendorsError] = p.useState(""), [vendorsReload, setVendorsReload] = p.useState(0);
    const [vendorsLoaded, setVendorsLoaded] = p.useState(false);
    const queryScope = p.useRef("");
    const e = Or($e => $e.user),
        t = wk(e),
        r = Eu(e),
        s = ai(),
        [i, a] = Ud(),
        o = i.get("query_id") ?? "",
        u = i.get("owner_user_id") ?? "",
        d = p.useMemo(() => AI("7"), []),
        [h, m] = p.useState("7"),
        [x, g] = p.useState(d.start),
        [B, _] = p.useState(d.end),
        [b, y] = p.useState("day"),
        [j, k] = p.useState<AccountVendor[]>([]),
        [D, O] = p.useState<VendorUsageTask | null>(null),
        [N, S] = p.useState<VendorUsageResult>(),
        [E, M] = p.useState(!1),
        [A, z] = p.useState(!!o),
        [G, R] = p.useState(""),
        [K, P] = p.useState(1),
        [I, $] = p.useState(1),
        [Y, V] = p.useState(0),
        [W, X] = p.useState(Date.now()),
        L = (D == null ? void 0 : D.status) === "queued" || (D == null ? void 0 : D.status) === "running";
    p.useLayoutEffect(() => { k([]); setVendorsLoaded(false); }, [e?.id]);
    p.useLayoutEffect(() => { O(null); S(undefined); R(""); z(!!o); }, [o, e?.id]);
    p.useEffect(() => {
        if (!t) { setVendorsLoading(false); return; }
        let $e = !0; setVendorsLoading(true); setVendorsError("");
        return vendorsResources.list<{items?: AccountVendor[]}>().then(Qe => {
            if ($e) { k(Qe.items ?? []); setVendorsLoaded(true); }
        }).catch(Qe => {
            $e && setVendorsError(Qe instanceof Error ? Qe.message : "供应商列表加载失败")
        }).finally(() => { if ($e) setVendorsLoading(false); }), () => {
            $e = !1
        }
    }, [t, vendorsReload, e?.id]), p.useEffect(() => {
        if (!o) {
            O(null), S(void 0);
            return
        }
        const scope = `${e?.id || ""}:${o}`;
        if (queryScope.current !== scope) { queryScope.current = scope; O(null); S(undefined); R(""); }
        const $e = new AbortController;
        let Qe: ReturnType<typeof setTimeout> | undefined;
        const Ct = async () => {
            z(!0);
            try {
                const ve = await vendorUsageResources.getQueriesByIdPageValueAccountPageValue<VendorUsageQueryResponse>(o, K, I, $e.signal);
                if ($e.signal.aborted) return;
                O(ve.task), S(ve.result), R(""), (ve.task.status === "queued" || ve.task.status === "running") && (Qe = setTimeout(() => void Ct(), 2e3))
            } catch (ve) {
                if ($e.signal.aborted) return;
                R(ve instanceof Error ? ve.message : "查询状态加载失败"), ve instanceof Ia && [401, 403, 404].includes(ve.status) && (S(void 0), O(null)), (!(ve instanceof Ia) || ve.status >= 500) && (Qe = setTimeout(() => void Ct(), 3e3))
            } finally {
                $e.signal.aborted || z(!1)
            }
        };
        return Ct(), () => {
            $e.abort(), Qe && clearTimeout(Qe)
        }
    }, [o, K, I, Y, e == null ? void 0 : e.id]), p.useEffect(() => {
        if (!L) return;
        X(Date.now());
        const $e = setInterval(() => X(Date.now()), 1e3);
        return () => clearInterval($e)
    }, [L]);

    function H($e: string) {
        const Qe = new URLSearchParams(i);
        $e ? Qe.set("owner_user_id", $e) : Qe.delete("owner_user_id"), a(Qe, {
            replace: !0
        })
    }

    function re($e: string) {
        if (m($e), $e === "all") return;
        const Qe = AI($e);
        g(Qe.start), _(Qe.end)
    }
    async function ue() {
        var Ct;
        const $e = vf(x),
            Qe = vf(B);
        if (h !== "all" && (!$e || !Qe)) {
            R("请填写有效的开始时间和结束时间");
            return
        }
        M(!0), R("");
        try {
            const ve = await vendorUsageResources.createQueries<{task: VendorUsageTask}>({
                    ...h === "all" ? {
                        range: "all"
                    } : {
                        since: $e,
                        until: Qe
                    },
                    granularity: b,
                    ...t && u ? {
                        owner_user_id: u
                    } : {}
                });
            O(ve.task), S(void 0), P(1), $(1);
            const dt = new URLSearchParams(i);
            dt.set("query_id", ve.task.id), a(dt, {
                replace: !0
            })
        } catch (ve) {
            R(ve instanceof Error ? ve.message : "提交查询失败");
            const dt = ve instanceof Ia ? (Ct = (ve.detail as {task_id?: string} | null)) == null ? void 0 : Ct.task_id : void 0;
            if (dt) {
                const Ut = new URLSearchParams(i);
                Ut.set("query_id", dt), a(Ut, {
                    replace: !0
                }), V(ct => ct + 1)
            }
        } finally {
            M(!1)
        }
    }
    async function ye() {
        if (o) try {
            await vendorUsageResources.removeQueriesById(o), V($e => $e + 1)
        } catch ($e) {
            R($e instanceof Error ? $e.message : "取消失败")
        }
    }

    function Me() {
        D && (m(D.input.range === "all" ? "all" : "7"), g(Kp(D.input.since)), _(Kp(D.input.until)), y(D.input.granularity), H(D.input.owner_user_id ?? ""))
    }
    const initialLoading = !!o && !N && !G && (A || !D || L);
    const Re = N == null ? void 0 : N.totals,
        We = (D == null ? void 0 : D.input.granularity) ?? b,
        _e = ((le = j.find($e => $e.id === (D == null ? void 0 : D.input.owner_user_id))) == null ? void 0 : le.username) ?? ((D == null ? void 0 : D.input.owner_user_id) === (e == null ? void 0 : e.id) ? "仅我的账号" : (e == null ? void 0 : e.role) === "admin" ? "全部供应商与平台账号" : "我的账号"),
        Te = D ? `${D.input.range==="all"?"全部历史":Kp(D.input.since).replace("T"," ")} ~ ${Kp(D.input.until).replace("T"," ")}` : "提交查询后显示统计",
        De = D ? Math.max(0, Math.floor(((D.completed_at ? Date.parse(D.completed_at) : W) - Date.parse(D.created_at)) / 1e3)) : 0,
        Z = Math.max(1, ...((N == null ? void 0 : N.days) ?? []).map($e => ay($e.requests)));
    return <div className={"mx-auto max-w-[1200px] space-y-6"}>{<header className={"flex flex-wrap items-end justify-between gap-4"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"用量统计"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--mute)]"}>{"提交查询任务，查看归属账号的请求、Token 与成本"}</p>}</div>}{<ConsoleButton variant={"default"} onClick={() => s(CK(i.toString()))}>{"返回"}</ConsoleButton>}</header>}{<div className={"space-y-3 border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex flex-wrap items-end gap-3"}>{t && <FieldLabel label={"供应商筛选"} className={"min-w-[240px] max-w-[420px] flex-1"}>{vendorsLoading && !vendorsLoaded ? <DataPanelSkeleton label="加载供应商筛选" formFields={1} rows={0} /> : vendorsError && j.length === 0 ? <LoadError message={vendorsError} onRetry={() => setVendorsReload(value => value + 1)} compact /> : <Components.$B aria-label={"搜索供应商"} value={u} onChange={H} emptyLabel={"仅我的账号"} searchPlaceholder={"搜索供应商"} options={[...r && (e != null && e.id) ? [{
                            value: e.id,
                            label: "仅我的账号",
                            identity: "供应商管理员",
                            parent: "无上级"
                        }] : [], ...j.map($e => py($e))]} />}</FieldLabel>}{<FieldLabel label={"开始时间（北京时间）"}>{<ConsoleInput type={"datetime-local"} step={1} value={h === "all" ? "" : x} onChange={$e => {
                            m("7"), g($e.target.value)
                        }} />}</FieldLabel>}{<FieldLabel label={"结束时间（含该秒）"}>{<ConsoleInput type={"datetime-local"} step={1} value={h === "all" ? "" : B} onChange={$e => {
                            m("7"), _($e.target.value)
                        }} />}</FieldLabel>}</div>}{<div className={"flex flex-wrap items-center gap-3"}>{<SegmentedControl<string> options={wbe} value={h} onChange={re} />}{<FieldLabel label={"统计粒度"}>{<SegmentedControl<string> options={Ww} value={b} onChange={y} />}</FieldLabel>}{<ConsoleButton variant={"primary"} disabled={E || L} onClick={() => void ue()}>{E ? "提交中…" : "提交查询"}</ConsoleButton>}{L && <ConsoleButton onClick={() => void ye()}>{"取消查询"}</ConsoleButton>}</div>}{<p className={"text-xs text-[var(--ink-3)]"}>{"支持全部已保留数据，也可自定义任意时间范围。查询在后台执行，刷新页面可继续查看；结果保留 24 小时。"}</p>}</div>}{G && <LoadError message={G} onRetry={() => V($e => $e + 1)} retrying={A} />}{D && <div role={"status"} className={"border border-[var(--rule)] p-3 text-sm rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex flex-wrap items-center justify-between gap-2"}>{<span>{jbe[D.status]}{" · 已用时 "}{De}{" 秒"}</span>}{<ConsoleButton size={"sm"} onClick={Me}>{"使用本次查询条件"}</ConsoleButton>}</div>}{<p className={"mt-1 text-xs text-[var(--ink-3)]"}>{_e}{" · "}{Te}{" · "}{(Ue = Ww.find($e => $e.value === D.input.granularity)) == null ? void 0 : Ue.label}</p>}{L && <p className={"mt-1 text-xs"}>{"任务完成后自动显示结果，单次查询最长 10 分钟。"}</p>}{D.error && <p className={"mt-2 text-[var(--err)]"}>{D.error}</p>}</div>}{initialLoading ? <DataPanelSkeleton label="加载查询结果" cards={5} rows={0} /> : <div className={"grid grid-cols-1 overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)] sm:grid-cols-5"}>{<UsageStatistic label={"请求数"} value={Re ? cd(Re.requests) : "—"} hint={"本次查询全部请求"} />}{<UsageStatistic label={"Tokens"} value={Re ? cd(Re.tokens) : "—"} hint={"输入与输出合计"} />}{<UsageStatistic label={"成本"} value={Re ? Jw(Re.cost) : "—"} hint={"实际计费记录汇总"} />}{<UsageStatistic label={"Opus 已用额度"} value={pl(Re == null ? void 0 : Re.model_usage.opus)} hint={"缓存补偿前"} />}{<UsageStatistic label={"Fable 已用额度"} value={pl(Re == null ? void 0 : Re.model_usage.fable)} hint={"缓存补偿前"} />}</div>}{<section className={"rounded border border-[var(--rule)] bg-[var(--surface)]"}>{<div className={"border-b border-[var(--rule)] px-4 py-3"}>{<h2 className={"font-semibold text-[17px]"}>{(Ze = Ww.find($e => $e.value === We)) == null ? void 0 : Ze.label}{"趋势"}</h2>}{<p className={"text-xs text-[var(--ink-3)]"}>{"请求数、Tokens 与成本 · 北京时间"}</p>}</div>}{<div className={"overflow-x-auto"}>{<table className={"w-full min-w-[640px] text-left text-xs"}>{<thead>{<tr>{<th className={"px-4 py-2"}>{"时间"}</th>}{<th className={"w-[42%] px-4 py-2"}>{"请求数"}</th>}{<th className={"px-4 py-2 text-right"}>{"Tokens"}</th>}{<th className={"px-4 py-2 text-right"}>{"成本"}</th>}</tr>}</thead>}{<tbody>{initialLoading && <SkeletonTableRows columns={4} rows={6} />}{N == null ? void 0 : N.days.map($e => <tr className={"border-t border-[var(--rule)]"} key={$e.day}>{<td className={"whitespace-nowrap px-4 py-3"}>{Cbe($e.day, We)}</td>}{<td className={"px-4 py-3"}>{<div className={"flex items-center gap-3"}>{<div className={"h-1.5 flex-1 bg-[var(--rule-2)]"}>{<div className={"h-full bg-[var(--accent)]"} style={{
                                                width: `${Math.max(2,ay($e.requests)/Z*100)}%`
                                            }} />}</div>}{<span className={"w-16 text-right"}>{cd($e.requests)}</span>}</div>}</td>}{<td className={"px-4 py-3 text-right"}>{cd($e.tokens)}</td>}{<td className={"px-4 py-3 text-right"}>{Jw($e.cost)}</td>}</tr>)}{!initialLoading && !(N != null && N.days.length) && <tr>{<td colSpan={4} className={"px-4 py-10 text-center text-[var(--ink-3)]"}>{G ? "查询结果加载失败，请点击上方重试。" : L ? "查询任务执行中…" : N ? "所选范围内暂无用量记录" : "提交查询后显示结果"}</td>}</tr>}</tbody>}</table>}</div>}{N && <UsagePagination loading={A} page={N.page} count={N.bucket_count} size={N.page_size} onChange={P} />}</section>}{<section className={"rounded border border-[var(--rule)] bg-[var(--surface)]"}>{<div className={"border-b border-[var(--rule)] px-4 py-3"}>{<h2 className={"font-semibold text-[17px]"}>{"按账号明细"}</h2>}{<p className={"text-xs text-[var(--ink-3)]"}>{"按成本从高到低排列"}</p>}</div>}{<div className={"overflow-x-auto"}>{<table className={"w-full min-w-[640px] text-xs"}>{<thead>{<tr>{["账号", "Opus 已用额度", "Fable 已用额度", "请求数", "Tokens", "成本"].map(($e, Qe) => <th className={`px-4 py-2 ${Qe?"text-right":"text-left"}`} key={$e}>{$e}</th>)}</tr>}</thead>}{<tbody>{initialLoading && <SkeletonTableRows columns={6} rows={6} />}{N == null ? void 0 : N.accounts.map($e => <tr className={"border-t border-[var(--rule)]"} key={$e.account_id}>{<td className={"px-4 py-3"}>{<div>{$e.name || "未命名账号"}</div>}{<div className={"text-[12px] text-[var(--ink-3)]"}>{$e.account_id}</div>}</td>}{<td className={"px-4 py-3 text-right"}>{pl($e.model_usage.opus)}</td>}{<td className={"px-4 py-3 text-right"}>{pl($e.model_usage.fable)}</td>}{<td className={"px-4 py-3 text-right"}>{cd($e.requests)}</td>}{<td className={"px-4 py-3 text-right"}>{cd($e.tokens)}</td>}{<td className={"px-4 py-3 text-right"}>{Jw($e.cost)}</td>}</tr>)}{!initialLoading && !(N != null && N.accounts.length) && <tr>{<td colSpan={6} className={"px-4 py-10 text-center text-[var(--ink-3)]"}>{G ? "查询结果加载失败，请点击上方重试。" : L ? "查询任务执行中…" : N ? "所选范围内暂无账号用量" : "提交查询后显示结果"}</td>}</tr>}</tbody>}</table>}</div>}{N && <UsagePagination loading={A} page={N.account_page} count={N.account_count} size={N.page_size} onChange={$} />}</section>}</div>
}
function UsageStatistic({
    label: e,
    value: t,
    hint: r
}: UsageStatisticProps) {
    return <div className={"border-r border-[var(--rule)] px-4 py-3 last:border-r-0"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e}</div>}{<div className={"mt-1 text-[22px] tabular-nums text-[var(--ink)]"}>{t}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{r}</div>}</div>
}
function UsagePagination({
    page: e,
    count: t,
    size: r,
    loading: s,
    onChange: i
}: UsagePaginationProps) {
    const a = Math.max(1, Math.ceil(t / r));
    return <div className={"flex items-center justify-end gap-3 border-t border-[var(--rule)] px-4 py-2 text-xs"}>{<span>{"共 "}{cd(t)}{" 条 · 第 "}{e}{" / "}{a}{" 页"}</span>}{<ConsoleButton size={"sm"} disabled={s || e <= 1} onClick={() => i(e - 1)}>{"上一页"}</ConsoleButton>}{<ConsoleButton size={"sm"} disabled={s || e >= a} onClick={() => i(e + 1)}>{"下一页"}</ConsoleButton>}</div>
}
return {VendorUsagePage,UsageStatistic,UsagePagination};
}
