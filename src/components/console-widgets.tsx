import * as p from 'react';
import type {ReactNode} from 'react';
import {ConsoleButton,ConsoleToggle} from './console-buttons.tsx';
import {oauthAccountsResources} from '../api/extended-resources.ts';
import {filterSupplierOptions as y9,supplierSelectionLabel as b9,supplierIdentityLabel as aA} from './supplier-options.ts';
import type {SupplierOption} from './supplier-options.ts';
import type {AccountModelUsageData} from '../pages/accounts/account-display-types.ts';
import type { AccountReportMetadata } from '../api/account-report-types.ts';
import { useConsoleIdentityRevision } from '../api/use-account-report-updates.ts';
import {defaultSystemRewriteRules,defaultSystemRewriteText,validateSystemRewriteRules,appendSystemRewriteRules,applySystemRewriteRules} from './system-rewrite.ts';
export interface VendorSelectProps {value:string;options:SupplierOption[];onChange(value:string):void;emptyLabel?:string;placeholder?:string;searchPlaceholder?:string;disabled?:boolean;className?:string;'aria-label'?:string}
export interface DonutSlice {label:string;value:number;color:string}
export interface DonutChartProps {slices:DonutSlice[];size?:number;strokeWidth?:number;centerLabel?:ReactNode;centerValue?:ReactNode;formatValue?(value:number):ReactNode;layout?:string}
export interface RewriteEditorProps {enabled:boolean;rules:string;onChange(enabled:boolean,rules:string):void}
interface RewritePreview {before:string;after:string;hits:string}
export interface AccountModelUsageResult extends AccountReportMetadata {accounts:Record<string,AccountModelUsageData>;summary:AccountModelUsageData|null;generated_at:string|null}
export interface AccountModelUsageSeed {key:string;value:AccountModelUsageResult}
interface ModelUsageState {key:string;value:AccountModelUsageResult|null;loading:boolean;error:string;message:string;revision:number}
export type AccountCostWindows=Record<`${'req'|'tokens'|'cost_official'|'cost'|'cache_credit_loss'}_${'5h'|'7d'|'30d'}`,number>;
export function VendorSelect({
    value: e,
    options: t,
    onChange: r,
    emptyLabel: s = "全部",
    placeholder: i,
    searchPlaceholder: a = "搜索…",
    disabled: o = !1,
    className: u = "",
    "aria-label": d
}:VendorSelectProps) {
    const h = p.useId(),
        m = p.useRef<HTMLDivElement>(null),
        x = p.useRef<HTMLInputElement>(null),
        [g, B] = p.useState(!1),
        [_, b] = p.useState(""),
        [y, j] = p.useState(0),
        k = p.useMemo(() => y9(t, _), [t, _]),
        D = p.useMemo(() => [{
            value: "",
            label: s
        }, ...k], [s, k]),
        O = b9(t, e, s);
    p.useEffect(() => {
        if (!g) return;
        const E = (A:MouseEvent) => {
                var z;
                (z = m.current) != null && z.contains(A.target as Node) || B(!1)
            },
            M = (A:KeyboardEvent) => {
                A.key === "Escape" && B(!1)
            };
        return document.addEventListener("mousedown", E), document.addEventListener("keydown", M), () => {
            document.removeEventListener("mousedown", E), document.removeEventListener("keydown", M)
        }
    }, [g]), p.useEffect(() => {
        g && (b(""), j(0), queueMicrotask(() => {
            var E;
            return (E = x.current) == null ? void 0 : E.focus()
        }))
    }, [g]);

    function N(E:string) {
        r(E), B(!1)
    }

    function S(E:number) {
        j(M => D.length === 0 ? 0 : (M + E + D.length) % D.length)
    }
    return <div ref={m} className={`relative w-full ${u}`}>{<button type={"button"} disabled={o} aria-label={d} aria-expanded={g} aria-haspopup={"listbox"} aria-controls={h} onClick={() => {
                o || B(E => !E)
            }} className={"appearance-none w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 pr-7 text-left text-[13px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"}>{<span className={`block truncate ${e?"text-[var(--ink)]":"text-[var(--ink-3)]"}`}>{i && !e && !g ? i : O}</span>}</button>}{<svg aria-hidden={!0} viewBox={"0 0 10 6"} className={"pointer-events-none absolute right-2 top-[13px] w-2.5 h-1.5 text-[var(--ink-2)]"}>{<path d={"M1 1l4 4 4-4"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.2"} strokeLinecap={"round"} strokeLinejoin={"round"} />}</svg>}{g && <div className={"absolute z-30 mt-1 w-full overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_color-mix(in_oklch,var(--ink)_12%,transparent)]"}>{<input ref={x} value={_} onChange={E => {
                    b(E.target.value), j(0)
                }} onKeyDown={E => {
                    if (E.key === "ArrowDown") E.preventDefault(), S(1);
                    else if (E.key === "ArrowUp") E.preventDefault(), S(-1);
                    else if (E.key === "Enter") {
                        E.preventDefault();
                        const M = D[y];
                        M && N(M.value)
                    }
                }} placeholder={a} aria-label={a} className={"w-full border-b border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px] text-[var(--ink)] outline-none"} />}{<ul id={h} role={"listbox"} className={"max-h-56 overflow-y-auto py-1"}>{D.map((E, M) => {
                    const A = E.value === e,
                        z = M === y;
                    return <li key={`${E.value||"all"}:${E.label}`}>{<button type={"button"} role={"option"} aria-selected={A} onMouseEnter={() => j(M)} onClick={() => N(E.value)} className={`flex w-full flex-col items-start px-2.5 py-1.5 text-left text-[13px] ${z?"bg-[var(--rule-2)]":""} ${A?"text-[var(--ink)] font-medium":"text-[var(--ink-2)]"}`}>{<span className={"truncate"}>{E.label}</span>}{E.hint && <span className={"truncate text-[12px] text-[var(--ink-3)]"}>{E.hint}</span>}{aA(E) && <span className={"truncate text-[12px] text-[var(--ink-3)]"}>{aA(E)}</span>}</button>}</li>
                })}{k.length === 0 && t.length > 0 && <li className={"px-2.5 py-2 text-[13px] text-[var(--ink-3)]"}>{"没有匹配的供应商"}</li>}</ul>}</div>}</div>
}
export function DonutChart({
    slices: e,
    size: t = 200,
    strokeWidth: r = 22,
    centerLabel: s,
    centerValue: i,
    formatValue: a,
    layout: o = "horizontal"
}:DonutChartProps) {
    const [u, d] = p.useState<number|null>(null), {
        segments: h,
        total: m
    } = p.useMemo(() => {
        const j = e.reduce((M, A) => M + Math.max(0, A.value), 0);
        if (j === 0) return {
            segments: [],
            total: 0
        };
        const k = (t - r) / 2,
            D = t / 2,
            O = t / 2,
            N = 2 * Math.PI * k;
        let S = 0;
        return {
            segments: e.map(M => {
                const A = Math.max(0, M.value) / j,
                    z = A * N,
                    G = {
                        ...M,
                        frac: A,
                        dashArray: `${z} ${N-z}`,
                        dashOffset: -S
                    };
                return S += z, G
            }),
            total: j,
            r: k,
            cx: D,
            cy: O,
            circ: N
        }
    }, [e, t, r]);
    if (m === 0 || h.length === 0) return <div className={"flex items-center justify-center text-[13px] text-[var(--ink-3)] border border-[var(--rule)] rounded"} style={{
            width: t,
            height: t
        }}>{"暂无数据"}</div>;
    const x = (t - r) / 2,
        g = t / 2,
        B = t / 2,
        _ = o === "vertical",
        b = _ ? "flex flex-col items-center gap-4" : "flex items-center gap-5",
        y = _ ? "w-full space-y-1 text-[13px]" : "flex-1 min-w-0 space-y-1 text-[13px]";
    return <div className={b} style={_ ? void 0 : {
            minHeight: t
        }}>{<div className={"relative"} style={{
                width: t,
                height: t
            }}>{<svg viewBox={`0 0 ${t} ${t}`} style={{
                    width: t,
                    height: t
                }}>{<circle cx={g} cy={B} r={x} fill={"none"} stroke={"var(--rule-2)"} strokeWidth={r} />}{h.map((j, k) => <circle cx={g} cy={B} r={x} fill={"none"} stroke={j.color} strokeWidth={u === k ? r + 2 : r} strokeDasharray={j.dashArray} strokeDashoffset={j.dashOffset} transform={`rotate(-90 ${g} ${B})`} style={{
                        cursor: "pointer",
                        transition: "stroke-width 120ms ease"
                    }} onMouseEnter={() => d(k)} onMouseLeave={() => d(null)} key={j.label} />)}</svg>}{(s || i) && <div className={"absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"}>{s && <div className={"text-[12px] text-[var(--ink-3)]"}>{s}</div>}{i && <div className={"mt-0.5 text-[18px] font-medium tabular-nums text-[var(--ink)]"}>{i}</div>}</div>}</div>}{<ul className={y}>{h.map((j, k) => {
                const D = u === k;
                return <li onMouseEnter={() => d(k)} onMouseLeave={() => d(null)} className={`flex items-center gap-2 px-2 py-1 rounded cursor-default ${D?"bg-[var(--rule-2)]":""}`} key={j.label}>{<span className={"inline-block w-2.5 h-2.5 rounded-sm shrink-0"} style={{
                            background: j.color
                        }} />}{<span className={"truncate flex-1 text-[12.5px] text-[var(--ink)]"} title={j.label}>{j.label}</span>}{<span className={"tabular-nums text-[12.5px] text-[var(--ink-2)]"}>{a ? a(j.value) : j.value}</span>}{<span className={"tabular-nums text-[12px] text-[var(--ink-3)] w-[38px] text-right"}>{(j.frac * 100).toFixed(1)}{"%"}</span>}</li>
            })}</ul>}</div>
}
export function SystemRewriteEditor({
    enabled: e,
    rules: t,
    onChange: r
}:RewriteEditorProps) {
    const [s, i] = p.useState(""), [a, o] = p.useState<RewritePreview|null>(null), [u, d] = p.useState(""), h = validateSystemRewriteRules(t);

    function m(g:boolean,B:string) {
        o(null), d(""), r(g, B)
    }

    function x() {
        try {
            const g = e ? applySystemRewriteRules(s, t) : {
                system: s,
                hits: []
            };
            o({
                before: s,
                after: g.system,
                hits: e ? g.hits.map(B => `第 ${B.line} 行 ${B.name}：${B.count} 处`).join("；") || "未命中，原文透传" : "开关已关闭，原文透传"
            }), d("")
        } catch (g) {
            o(null), d(g instanceof Error ? g.message : "预览失败")
        }
    }
    return <div className={"space-y-2 border border-[var(--rule)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleToggle label={"System 自定义重写"} checked={e} onChange={g => m(g.target.checked, t)} />}{<p className={"text-[12.5px] text-[var(--ink-3)]"}>{"只替换 System 文本中命中的片段，保留工具、消息和块属性。不改响应内容。保存后对新请求生效。"}</p>}{<div className={"flex flex-wrap gap-2"}>{defaultSystemRewriteRules.map(g => <ConsoleButton type={"button"} size={"sm"} variant={"ghost"} disabled={!!h} onClick={() => m(e, appendSystemRewriteRules(t, JSON.stringify(g)))} key={g.name}>{"添加 "}{g.name}</ConsoleButton>)}{<ConsoleButton type={"button"} size={"sm"} variant={"ghost"} onClick={() => m(e, defaultSystemRewriteText)}>{"恢复两条默认规则"}</ConsoleButton>}</div>}{<textarea aria-label={"System 重写规则"} aria-invalid={!!h} spellCheck={!1} className={"w-full min-h-[140px] rounded border border-[var(--rule)] bg-[var(--bg)] p-2 text-[13px]"} value={t} onChange={g => m(e, g.target.value)} />}{<p className={"text-[12.5px] text-[var(--ink-3)]"}>{"每行一个 JSON，依次执行一次。find 为匹配文本，replace 为空则删除；regex: true 启用 RE2 正则，flags 支持 g/i/m/s（默认 g），捕获组用 $1–$99，enabled: false 暂停单条。留空不替换。"}</p>}{<code className={"block whitespace-pre-wrap text-[12.5px]"}>{`{"find":"old","replace":"new"}
{"regex":true,"find":"^prefix:.*$","flags":"gm","replace":""}`}</code>}{h && <p role={"alert"} className={"text-[13px] text-[var(--err)]"}>{h}{"（修正后才能保存）"}</p>}{<details>{<summary className={"cursor-pointer text-[13px]"}>{"本地预览（不请求上游）"}</summary>}{<textarea aria-label={"待预览的 System 文本"} placeholder={"粘贴 System 文本"} className={"mt-2 w-full min-h-[80px] rounded border border-[var(--rule)] bg-[var(--bg)] p-2 text-[13px]"} value={s} onChange={g => {
                    i(g.target.value), o(null)
                }} />}{<ConsoleButton type={"button"} size={"sm"} variant={"ghost"} disabled={!!h} onClick={x}>{"预览替换"}</ConsoleButton>}{u && <p role={"alert"} className={"text-[var(--err)] text-[13px]"}>{u}</p>}{a && <div className={"space-y-2 text-[13px]"} aria-live={"polite"}>{<p>{a.hits}</p>}{<div className={"grid gap-2 sm:grid-cols-2"}>{<div>{"原文"}{<pre className={"max-h-[240px] overflow-auto whitespace-pre-wrap border border-[var(--rule)] p-2"}>{a.before}</pre>}</div>}{<div>{"替换后"}{<pre className={"max-h-[240px] overflow-auto whitespace-pre-wrap border border-[var(--rule)] p-2"}>{a.after}</pre>}</div>}</div>}</div>}</details>}</div>
}
export function useAccountModelUsage(e:string[],t:string,r:boolean,s:number,seed?:AccountModelUsageSeed|null) {
    const identityRevision = useConsoleIdentityRevision();
    const seedKey = `${t}:${e.join(",")}`;
    const i = `${identityRevision}:${seedKey}`,
        a = p.useRef(s),
        [o, u] = p.useState<ModelUsageState|null>(null);
    const latestState = p.useRef(o);
    latestState.current = o;
    const refreshedScope = p.useRef<{key:string;revision:number}|null>(null);
    const seededValue = seed?.key === seedKey ? seed.value : null;
    const seedTime = Date.parse(seededValue?.report_generated_at ?? seededValue?.generated_at ?? '');
    const savedTime = Date.parse(o?.key === i ? o.value?.report_generated_at ?? o.value?.generated_at ?? '' : '');
    // A later worker snapshot may supersede a manual refresh, but a stale
    // list response must never roll the manually refreshed amount backwards.
    const newerSeed = !!seededValue && !o?.loading && Number.isFinite(seedTime) && Number.isFinite(savedTime) && seedTime > savedTime;
    const refreshing = s !== a.current || refreshedScope.current?.key === i && refreshedScope.current.revision === s && !newerSeed;
    const initialValue = r && !refreshing ? seededValue : null;
    p.useEffect(() => {
        if (!r) return;
        const h = s !== a.current;
        if (h) refreshedScope.current = { key: i, revision: s };
        a.current = s;
        const refreshRequested = refreshedScope.current?.key === i && refreshedScope.current.revision === s && !newerSeed;
        if (initialValue && !refreshRequested) {
            u({ key: i, value: initialValue, loading: false, error: "", message: "", revision: s });
            return;
        }
        const previous = latestState.current;
        if (refreshRequested && previous?.key === i && previous.revision === s && !previous.loading) return;
        let m = !1;
        const x = new AbortController;
        return u(B => ({
            key: i,
            value: (B == null ? void 0 : B.key) === i ? B!.value : null,
            loading: !0,
            error: "",
            message: "",
            revision: s
        })), (async () => {
            try {
                const B = new URLSearchParams({
                    ids: e.join(","),
                    ...refreshRequested ? {
                        refresh: "1"
                    } : {}
                });
                t && B.set("owner", t);
                const _ = await oauthAccountsResources.listModelUsageValue(B, x.signal);
                m || u({
                    key: i,
                    value: _,
                    loading: !1,
                    error: "",
                    message: refreshRequested ? "已获取可用统计，数据时间见下方。" : "",
                    revision: s
                })
            } catch (B) {
                m || u(_ => ({
                    key: i,
                    value: (_ == null ? void 0 : _.key) === i ? _!.value : null,
                    loading: !1,
                    error: B instanceof Error ? B.message : "用量获取失败，请稍后手动重试",
                    message: "",
                    revision: s
                }))
            }
        })(), () => {
            m = !0, x.abort()
        }
    }, [i, r, s, initialValue]);
    const d = r && (o == null ? void 0 : o.key) === i ? o : null;
    return {
        ...initialValue ?? (d == null ? void 0 : d.value) ?? {
            accounts: {},
            summary: null,
            generated_at: null
        },
        loading: r && !initialValue && (!d || d.revision !== s || d.loading),
        error: initialValue ? "" : (d == null ? void 0 : d.error) ?? "",
        message: initialValue ? "" : (d == null ? void 0 : d.message) ?? ""
    }
}
export function AccountUsageHistory({
    cw: e
}:{cw:AccountCostWindows}) {
    const t = [{
            label: "最近 5 小时",
            req: e.req_5h,
            tok: e.tokens_5h,
            off: e.cost_official_5h,
            bill: e.cost_5h,
            loss: e.cache_credit_loss_5h
        }, {
            label: "最近 7 天",
            req: e.req_7d,
            tok: e.tokens_7d,
            off: e.cost_official_7d,
            bill: e.cost_7d,
            loss: e.cache_credit_loss_7d
        }, {
            label: "最近 30 天",
            req: e.req_30d,
            tok: e.tokens_30d,
            off: e.cost_official_30d,
            bill: e.cost_30d,
            loss: e.cache_credit_loss_30d
        }],
        r = (i:number,a:number) => {
            if (i <= 0) return null;
            const o = a / i;
            return Math.abs(o - 1) < .001 ? null : o.toFixed(3) + "×"
        },
        s = (i:number) => i.toLocaleString();
    return <section className={"pt-4 border-t border-[var(--rule)]"}>{<div className={"flex items-baseline justify-between pb-2"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"历史额度消耗"}</div>}{<div className={"text-[12px] text-[var(--ink-3)]"}>{"来源 "}{<code className={"font-mono"}>{"usage_records"}</code>}{" · 官方价 = 上游真实开支 · 计费价 = 客户端实际扣费"}</div>}</div>}{<div className={"rounded-md border border-[var(--rule)] overflow-hidden"}>{<table className={"w-full text-[13px]"}>{<thead>{<tr className={"bg-[var(--mute-bg)] text-[var(--ink-3)] text-[12px]"}>{<th className={"text-left px-3 py-2 font-medium"}>{"窗口"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"请求"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"Token"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"官方价"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"计费价"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"补偿损失"}</th>}{<th className={"text-right px-3 py-2 font-medium"}>{"倍率"}</th>}</tr>}</thead>}{<tbody>{t.map((i, a) => {
                        const o = r(i.off, i.bill);
                        return <tr className={a < t.length - 1 ? "border-b border-[var(--rule-2)]" : ""} key={i.label}>{<td className={"px-3 py-2 text-[var(--ink-2)]"}>{i.label}</td>}{<td className={"px-3 py-2 text-right tabular-nums text-[var(--ink-2)]"}>{s(i.req)}</td>}{<td className={"px-3 py-2 text-right tabular-nums text-[var(--ink-2)]"}>{s(i.tok)}</td>}{<td className={"px-3 py-2 text-right tabular-nums text-[var(--ink-3)]"}>{"$"}{i.off.toFixed(2)}</td>}{<td className={"px-3 py-2 text-right tabular-nums font-medium text-[var(--ink)]"}>{"$"}{i.bill.toFixed(2)}</td>}{<td className={"px-3 py-2 text-right tabular-nums text-[var(--warn)]"}>{"$"}{i.loss.toFixed(2)}</td>}{<td className={"px-3 py-2 text-right"}>{o ? <span className={"tabular-nums text-[12px] px-1.5 py-0.5 rounded bg-[var(--mute-bg)] text-[var(--ink-2)]"}>{o}</span> : <span className={"tabular-nums text-[12px] text-[var(--ink-3)]"}>{"—"}</span>}</td>}</tr>
                    })}</tbody>}</table>}</div>}</section>
}
