import * as p from 'react';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import {useParams as hk,useLocation as za,Link} from 'react-router-dom';
import {useAuth as Or} from '../../store/preserved-console.ts';
import {isPlatformAdministrator as yl,isVendorAdministrator as Eu} from '../../permissions/console-access.ts';
import {ConsoleButton} from '../../components/console-buttons.tsx';
import {ConsoleBadge,ConsoleInput,FieldLabel,ConsoleTable,ConsoleSelect,ConsoleToolbar,SegmentedControl} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {archivedAccountsResources,proxyErrorsResources} from '../../api/extended-resources.ts';
import type {ProxyErrorSettings} from '../proxies/proxy-types.ts';
import type {AccountOwner} from '../accounts/page-types.ts';
import type {ArchivedAccount,ArchivedPage,ProxyErrorRow,ProxyHistorySummary,HistoryDependencies} from './history-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createHistoryPages({u6,nS,rx,nx,hf,tx}:HistoryDependencies){
function Lee() {
    const e = Or(P => P.user),
        t = yl(e) || Eu(e),
        [r, s] = p.useState<AccountOwner[]>([]),
        [i, a] = p.useState({
            query: "",
            owner: "",
            created_from: "",
            created_to: ""
        }),
        [o, u] = p.useState(i),
        [d, h] = p.useState(1),
        [m, x] = p.useState(20),
        [g, B] = p.useState(0),
        [_, b] = p.useState<ArchivedPage|null>(null),
        [y, j] = p.useState(!0),
        [k, D] = p.useState(""),
        [O, N] = p.useState<ArchivedAccount|null>(null),
        [S, E] = p.useState(!1),
        [detailReady, setDetailReady] = p.useState(false),
        [M, A] = p.useState(""),
        z = p.useRef(0);
    p.useEffect(() => {
        ++z.current, N(null), A(""), s([]), b(null), j(true), D("");
        const P = {
            query: "",
            owner: "",
            created_from: "",
            created_to: ""
        };
        a(P), u(P), h(1)
    }, [e == null ? void 0 : e.id]), p.useEffect(() => {
        if (!t) return;
        let P = !1;
        return archivedAccountsResources.listOwners<{items:AccountOwner[]}>().then(I => {
            P || s(I.items)
        }).catch(() => {}), () => {
            P = !0
        }
    }, [t, e == null ? void 0 : e.id]), p.useEffect(() => {
        const P = new AbortController;
        let I = !1;
        j(!0), D("");
        const $ = new URLSearchParams({
            page: String(d),
            page_size: String(m),
            ...o
        });
        return archivedAccountsResources.listValue<ArchivedPage>($, P.signal).then(Y => {
            I || b(Y)
        }).catch(Y => {
            I || D(Y instanceof Error ? Y.message : "归档账号加载失败")
        }).finally(() => {
            I || j(!1)
        }), () => {
            I = !0, P.abort()
        }
    }, [o, d, m, g, e == null ? void 0 : e.id]);
    useConsoleHydration([`/admin/archived-accounts?${new URLSearchParams({page:String(d),page_size:String(m),...o})}`], ([value]) => { b(value as ArchivedPage); j(false); });
    useConsoleHydration(t ? ['/admin/archived-accounts/owners'] : [], ([value]) => { s((value as {items:AccountOwner[]}).items); });
    useConsoleRefresh(() => B(value => value + 1));
    const G = (P:p.FormEvent) => {
            P.preventDefault(), u({
                ...i
            }), h(1)
        },
        R = () => {
            ++z.current, N(null), A(""), E(!1), setDetailReady(false)
        },
        K = async (P:ArchivedAccount) => {
            const I = ++z.current;
            N(P), E(!0), A(""), setDetailReady(false);
            try {
                const $ = await archivedAccountsResources.getById<ArchivedAccount>(P.id);
                if (I === z.current) { N($); setDetailReady(true); }
            } catch ($) {
                I === z.current && A($ instanceof Error ? $.message : "详情读取失败")
            } finally {
                I === z.current && E(!1)
            }
        };
    if (!_) return <div className="mx-auto max-w-[1400px] space-y-5"><h1 className="text-[26px] font-semibold">已归档账号</h1>{k && !y ? <LoadError message={k} onRetry={() => B(value => value + 1)} /> : <DataPanelSkeleton label="正在加载归档账号" columns={6} rows={8} />}</div>;
    return <div className={"mx-auto w-full min-w-0 max-w-[1400px] space-y-5"}>{<header className={"flex items-center justify-between gap-4"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px]"}>{"已归档账号"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--mute)]"}>{"查询已归档账号及基础信息 · 时间均为北京时间"}</p>}</div>}{<ConsoleButton disabled={y} onClick={() => B(P => P + 1)}>{"刷新"}</ConsoleButton>}</header>}{<form onSubmit={G}>{<ConsoleToolbar>{<FieldLabel label={"名称 / 邮箱"}>{<ConsoleInput value={i.query} maxLength={200} aria-label={"搜索归档账号"} onChange={P => a({
                            ...i,
                            query: P.target.value
                        })} />}</FieldLabel>}{t && <FieldLabel label={"归属"}>{<ConsoleSelect value={i.owner} onChange={P => a({
                            ...i,
                            owner: P.target.value
                        })}>{<option value={""}>{"全部可见归属"}</option>}{yl(e) ? <option value={"__platform__"}>{"平台自有"}</option> : <option value={e == null ? void 0 : e.id}>{"仅我的账号"}</option>}{r.map(P => <option value={P.id} key={P.id}>{P.username}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"添加日期起"}>{<ConsoleInput type={"date"} value={i.created_from} max={i.created_to || void 0} aria-label={"添加开始日期"} onChange={P => a({
                            ...i,
                            created_from: P.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"添加日期止（含当天）"}>{<ConsoleInput type={"date"} value={i.created_to} min={i.created_from || void 0} aria-label={"添加结束日期"} onChange={P => a({
                            ...i,
                            created_to: P.target.value
                        })} />}</FieldLabel>}{<ConsoleButton type={"submit"} disabled={y}>{"查询"}</ConsoleButton>}{<ConsoleButton type={"button"} variant={"ghost"} onClick={() => {
                        const P = {
                            query: "",
                            owner: "",
                            created_from: "",
                            created_to: ""
                        };
                        a(P), u(P), h(1)
                    }}>{"重置"}</ConsoleButton>}</ConsoleToolbar>}</form>}{k && <p role={"alert"} className={"text-[var(--err)] text-sm"}>{k}</p>}{M && <p role={"alert"} className={"text-[var(--err)] text-sm"}>{M}</p>}{<div className={"overflow-x-auto rounded border border-[var(--rule)]"}>{<table className={"w-full text-left text-[13px]"}>{<thead className={"bg-[var(--surface)]"}>{<tr>{["账号", "归属", "添加时间", "归档时间", "最后异常", "操作"].map(P => <th className={"px-3 py-3 font-normal whitespace-nowrap"} key={P}>{P}</th>)}</tr>}</thead>}{<tbody>{y && <tr>{<td colSpan={6} className={"p-6 text-center"}>{"加载中…"}</td>}</tr>}{!y && !k && !(_ != null && _.items.length) && <tr>{<td colSpan={6} className={"p-6 text-center text-[var(--mute)]"}>{"没有匹配的归档账号"}</td>}</tr>}{_ == null ? void 0 : _.items.map(P => <tr className={"border-t border-[var(--rule)]"} key={P.id}>{<td className={"px-3 py-3"}>{<div>{P.name}</div>}{<div className={"text-[var(--mute)]"}>{P.email}</div>}</td>}{<td className={"px-3 py-3"}>{P.owner_name || "平台自有"}</td>}{<td className={"px-3 py-3 whitespace-nowrap"}>{ep(P.created_at)}</td>}{<td className={"px-3 py-3 whitespace-nowrap"}>{ep(P.deleted_at)}</td>}{<td className={"px-3 py-3 max-w-[320px] truncate"} title={P.last_error ?? void 0}>{P.last_error || "—"}</td>}{<td className={"px-3 py-3"}>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void K(P)}>{"详情"}</ConsoleButton>}</td>}</tr>)}</tbody>}</table>}</div>}{<div className={"flex flex-wrap items-center justify-end gap-3 text-[13px]"}>{<span>{_ ? `共 ${_.pagination.total_rows} 条 · 第 ${d} / ${_.pagination.total_pages} 页` : "—"}</span>}{<div className={"w-32"}>{<ConsoleSelect aria-label={"每页条数"} value={m} onChange={P => {
                        x(Number(P.target.value)), h(1)
                    }}>{[20, 50, 100].map(P => <option value={P} key={P}>{P}{" 条 / 页"}</option>)}</ConsoleSelect>}</div>}{<ConsoleButton disabled={y || d <= 1} onClick={() => h(P => P - 1)}>{"上一页"}</ConsoleButton>}{<ConsoleButton disabled={y || !_ || d >= _.pagination.total_pages} onClick={() => h(P => P + 1)}>{"下一页"}</ConsoleButton>}</div>}{<ConsoleModal open={O !== null} title={"归档账号详情"} onClose={R}>{!detailReady ? M && !S ? <LoadError title="归档账号详情加载失败" message={M} onRetry={() => { if (O) void K(O); }} /> : <DataPanelSkeleton label="正在加载归档账号详情" rows={0} formFields={8} /> : O && <dl className={"space-y-3 text-sm"}>{[
                    ["账号", O.name],
                    ["邮箱", O.email],
                    ["归属", O.owner_name || "平台自有"],
                    ["提供方 / 类型", `${O.provider} / ${O.auth_kind} / ${O.account_type}`],
                    ["添加时间", ep(O.created_at)],
                    ["归档时间", ep(O.deleted_at)],
                    ["最后使用", ep(O.last_used_at)],
                    ["健康状态", O.health_status],
                    ["最后异常", O.last_error]
                ].map(([P, I]) => <div key={P}>{<dt className={"text-[var(--mute)]"}>{P}</dt>}{<dd className={"mt-1 break-words whitespace-pre-wrap"}>{I || "—"}</dd>}</div>)}</dl>}</ConsoleModal>}</div>
}

function Wee() {
    const {
        proxyId: e = ""
    } = hk(), t = za().state ?? null, [r, s] = p.useState("24h"), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState(1), [m, x] = p.useState<ProxyErrorSettings|null>(null), [g, B] = p.useState<ProxyHistorySummary|null>(null), [_, b] = p.useState<ProxyErrorRow[]>([]), [y, j] = p.useState(0), [k, D] = p.useState(!1), [O, N] = p.useState<string|null>(null);
    const requestVersion = p.useRef(0);
    p.useEffect(() => { B(null); b([]); N(null); }, [e]);
    p.useEffect(() => {
        proxyErrorsResources.listSettings().then(x).catch(() => {})
    }, []), p.useEffect(() => {
        h(1)
    }, [e, r, i, o]);
    const S = p.useCallback(async () => {
        const version = ++requestVersion.current;
        D(!0), N(null);
        try {
            const K = new URLSearchParams({
                window: r,
                proxy_id: e
            });
            i && K.set("category", i), o && K.set("source", o);
            const P = new URLSearchParams(K);
            P.set("page", String(d)), P.set("page_size", String(CT));
            const [I, $] = await Promise.all([proxyErrorsResources.listSummaryValue<ProxyHistorySummary>(K), proxyErrorsResources.listValue<{rows:ProxyErrorRow[];total:number}>(P)]);
            if (version === requestVersion.current) { B(I); b($.rows); j($.total); }
        } catch (K) {
            if (version === requestVersion.current) N(K instanceof Error ? K.message : "加载失败")
        } finally {
            if (version === requestVersion.current) D(!1)
        }
    }, [e, r, i, o, d]);
    p.useEffect(() => {
        S(); return () => { requestVersion.current++; };
    }, [S]);
    const E = (g == null ? void 0 : g.proxies[0]) ?? null,
        M = E ?? _[0] ?? null,
        A = (t == null ? void 0 : t.name) ?? (M == null ? void 0 : M.proxy_name) ?? e,
        z = (t == null ? void 0 : t.endpoint) ?? (M ? `${M.proxy_host}:${M.proxy_port}` : null),
        G = Math.max(1, Math.ceil(y / CT)),
        R = [{
            key: "time",
            header: "时间",
            render: (K:ProxyErrorRow) => <span className={"text-[12.5px] whitespace-nowrap"}>{rx(K.created_at)}</span>
        }, {
            key: "category",
            header: "类别",
            render: (K:ProxyErrorRow) => <ConsoleBadge tone={nS(K.category)}>{hf[K.category] ?? K.category}</ConsoleBadge>
        }, {
            key: "source",
            header: "来源",
            render: (K:ProxyErrorRow) => <span className={"text-[12.5px] whitespace-nowrap"}>{tx[K.source] ?? K.source}</span>
        }, {
            key: "account",
            header: "账号",
            render: (K:ProxyErrorRow) => K.account_id ? <span className={"font-mono text-[12px]"} title={K.account_id}>{K.account_name ?? K.account_id.slice(0, 8)}</span> : <span className={"text-[var(--ink-3)]"}>{"—"}</span>
        }, {
            key: "reason",
            header: "原因",
            render: (K:ProxyErrorRow) => <span className={"text-[12.5px] break-all"}>{K.reason}</span>
        }, {
            key: "trace",
            header: "Trace",
            render: (K:ProxyErrorRow) => K.trace_id ? <span className={"text-[12px] text-[var(--ink-3)]"}>{K.trace_id}</span> : "—"
        }];
    if (!g) return <div className="max-w-[1200px] mx-auto space-y-4"><h1 className="text-[26px] font-semibold">代理错误日志</h1>{O && !k ? <LoadError message={O} onRetry={() => void S()} /> : <DataPanelSkeleton label="正在加载代理错误日志" cards={4} columns={6} rows={8} />}</div>;
    return <div className={"max-w-[1200px] mx-auto space-y-4"}>{<header className={"space-y-1"}>{<Link to={"/admin/proxies"} className={"text-[12.5px] text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"← 返回出站代理"}</Link>}{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)] break-all"}>{"代理错误日志 · "}{A}</h1>}{<div className={"flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-3)]"}>{z && <span className={"font-mono"}>{z}</span>}{E && !E.proxy_exists && <ConsoleBadge tone={"mute"}>{"代理已删除"}</ConsoleBadge>}{<span className={"font-mono text-[11.5px]"}>{e}</span>}</div>}</header>}{(m == null ? void 0 : m.level) === "basic" && <div className={"border border-[var(--warn)] bg-[var(--warn-weak)] p-3 text-[13px] text-[var(--warn)]"}>{"当前代理错误日志为“普通记录”，不会产生新明细，下方仅为历史数据。可在「出站代理 → 代理错误日志」切换为详细记录。"}</div>}{<ConsoleToolbar>{<SegmentedControl<string> options={u6} value={r} onChange={s} />}{<div className={"w-40"}>{<ConsoleSelect value={i} onChange={K => a(K.target.value)}>{<option value={""}>{"全部类别"}</option>}{Object.entries(hf).map(([K, P]) => <option value={K} key={K}>{P}</option>)}</ConsoleSelect>}</div>}{<div className={"w-40"}>{<ConsoleSelect value={o} onChange={K => u(K.target.value)}>{<option value={""}>{"全部来源"}</option>}{Object.entries(tx).map(([K, P]) => <option value={K} key={K}>{P}</option>)}</ConsoleSelect>}</div>}{<div className={"ml-auto"}>{<ConsoleButton size={"sm"} disabled={k} onClick={() => void S()}>{k ? "加载中…" : "刷新"}</ConsoleButton>}</div>}</ConsoleToolbar>}{<div className={"grid grid-cols-2 md:grid-cols-4 gap-3"}>{[
                ["错误数", String((g == null ? void 0 : g.total) ?? 0)],
                ["涉及账号", String((E == null ? void 0 : E.account_count) ?? 0)],
                ["首次", rx((E == null ? void 0 : E.first_at) ?? null)],
                ["最近", rx((E == null ? void 0 : E.last_at) ?? null)]
            ].map(([K, P]) => <div className={"border border-[var(--rule)] bg-[var(--surface)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"} key={K}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{K}</div>}{<div className={"mt-1 text-[16px] text-[var(--ink)] tabular-nums"}>{P}</div>}</div>)}</div>}{g && g.total > 0 && <div className={"flex flex-wrap items-center gap-1.5 text-[12.5px] text-[var(--ink-2)]"}>{nx(g.categories).map(([K, P]) => <ConsoleBadge tone={nS(K)} key={K}>{hf[K] ?? K}{" "}{P}</ConsoleBadge>)}{E && nx(E.sources).map(([K, P]) => <span className={"ml-2"} key={K}>{tx[K] ?? K}{" · "}{P}</span>)}</div>}{O && <div className={"text-[13px] text-[var(--err)]"}>{O}</div>}{<div className={"border border-[var(--rule)] bg-[var(--surface)]"}>{<ConsoleTable rows={_} columns={R} emptyLabel={k ? "加载中…" : "该时间窗口内没有错误明细。"} />}</div>}{G > 1 && <div className={"flex items-center justify-center gap-3"}>{<ConsoleButton size={"sm"} disabled={d <= 1 || k} onClick={() => h(K => Math.max(1, K - 1))}>{"上一页"}</ConsoleButton>}{<span className={"text-[13px] text-[var(--ink-3)] tabular-nums"}>{d}{" / "}{G}{" · 共 "}{y}{" 条"}</span>}{<ConsoleButton size={"sm"} disabled={d >= G || k} onClick={() => h(K => Math.min(G, K + 1))}>{"下一页"}</ConsoleButton>}</div>}</div>
}

const ep = (e?:string|null) => e ? new Date(e).toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    hour12: !1
}) : "—";

const CT = 50;
return {Lee,Wee,ep,CT};
}
