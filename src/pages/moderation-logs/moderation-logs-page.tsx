import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { ModerationLog, ModerationFilter, ModerationCursor, ModerationLogsResult } from './moderation-log-types.ts';
import { monitoringResources } from '../../api/extended-resources.ts';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
export function createModerationLogsPage() {
const Vv: ModerationFilter = {
        dateFrom: "",
        dateTo: "",
        traceId: "",
        clientId: "",
        decision: "",
        flagged: "",
        model: "",
        errorCode: "",
        upstreamStatus: ""
    },
    Mre = ["config_error", "invalid_input", "unsupported_input", "input_too_large", "upstream_timeout", "upstream_http_error", "invalid_upstream_response", "invalid_result_cardinality", "overall_timeout", "shared_dedupe_timeout", "global_concurrency_timeout", "local_concurrency_timeout", "local_concurrency_queue_full", "circuit_open", "moderation_unavailable"],
    lS = 50;
function cp(e: number) {
    return String(e).padStart(2, "0")
}
function Lre(e: string) {
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${cp(t.getMonth()+1)}-${cp(t.getDate())} ${cp(t.getHours())}:${cp(t.getMinutes())}:${cp(t.getSeconds())}`
}
function aP(e: string) {
    if (!e) return "";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}
function lP(e: string | null | undefined, t = 8, r = 6) {
    return e ? e.length <= t + r + 1 ? e : `${e.slice(0,t)}…${e.slice(-r)}` : "-"
}
function Rre(e: string) {
    return e === "allow" ? "ok" : e === "block" ? "err" : "warn"
}
function Ire(e: ModerationLog) {
    return e.decision === "allow" ? e.flagged === !1 ? "允许 · safe" : "允许 · 仅记录" : e.decision === "block" ? e.flagged === !0 ? "拦截 · flagged" : "拦截" : "错误"
}
function Fre(e: unknown) {
    if (!Array.isArray(e) || e.length === 0) return "—";
    const t = e.filter(s => typeof s == "string" && s.length > 0);
    if (t.length === 0) return "—";
    const r = t.slice(0, 3).join(", ");
    return t.length > 3 ? `${r} +${t.length-3}` : r
}
function $re(e: ModerationFilter, t: ModerationCursor | null) {
    const r = new URLSearchParams;
    r.set("limit", String(lS)), t && (r.set("cursor_at", t.at), r.set("cursor_id", t.id));
    const s = aP(e.dateFrom),
        i = aP(e.dateTo);
    s && r.set("date_from", s), i && r.set("date_to", i), e.traceId.trim() && r.set("trace_id", e.traceId.trim()), e.clientId.trim() && r.set("client_id", e.clientId.trim()), e.decision && r.set("decision", e.decision), e.flagged && r.set("flagged", e.flagged), e.model.trim() && r.set("model", e.model.trim()), e.errorCode && r.set("error_code", e.errorCode);
    const a = Number(e.upstreamStatus);
    return Number.isInteger(a) && a >= 100 && a <= 599 && r.set("upstream_status", String(a)), r
}
function Hre() {
    const [e, t] = p.useState<ModerationFilter>(Vv), [r, s] = p.useState<ModerationFilter>(Vv), [i, a] = p.useState<ModerationCursor | null>(null), [o, u] = p.useState<(ModerationCursor | null)[]>([]), [d, h] = p.useState<ModerationLogsResult>({
        items: [],
        limit: lS,
        has_more: !1,
        next_cursor: null
    }), [m, x] = p.useState(!0), [g, B] = p.useState(!1), [_, b] = p.useState<string | null>(null), [y, j] = p.useState(0), k = p.useMemo(() => JSON.stringify(r), [r]), D = i ? `${i.at}\0${i.id}` : "first";
    p.useEffect(() => {
        let A = !1;
        return (async () => {
            x(!0), b(null);
            try {
                const G = $re(r, i),
                    R = await monitoringResources.moderationLogs(G.toString());
                A || (h(R), B(!0))
            } catch (G) {
                A || (b(G instanceof Error ? G.message : "加载审核日志失败"), B(!0))
            } finally {
                A || x(!1)
            }
        })(), () => {
            A = !0
        }
    }, [k, D, y]);
    useConsoleHydration([`/admin/moderation-logs?${$re(r,i)}`], ([value]) => { h(value as ModerationLogsResult); B(true); x(false); });
    useConsoleRefresh(() => j(value => value + 1));
    if (!g || m && d.items.length === 0) return <div className="max-w-[1600px] mx-auto p-6 space-y-5"><h1 className="text-[24px] font-semibold">审核日志</h1><DataPanelSkeleton label="正在加载审核日志" columns={10} rows={8} /></div>;
    if (!m && _ && d.items.length === 0) return <div className="max-w-[1600px] mx-auto p-6 space-y-5"><h1 className="text-[24px] font-semibold">审核日志</h1><LoadError message={_} onRetry={() => j(value => value + 1)} /></div>;
    const O = () => {
            s({
                ...e
            }), a(null), u([]), j(A => A + 1)
        },
        N = () => {
            t(Vv), s(Vv), a(null), u([]), j(A => A + 1)
        },
        S = () => {
            !d.has_more || !d.next_cursor || (u(A => [...A, i]), a(d.next_cursor))
        },
        E = () => {
            if (o.length === 0) return;
            const A = o[o.length - 1] ?? null;
            u(z => z.slice(0, -1)), a(A)
        },
        M: ConsoleColumn<ModerationLog>[] = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap tabular-nums text-[var(--ink-2)]",
            render: A => Lre(A.created_at)
        }, {
            key: "decision",
            header: "结果",
            render: A => <ConsoleBadge tone={Rre(A.decision)}>{Ire(A)}</ConsoleBadge>
        }, {
            key: "client",
            header: "客户端",
            className: "min-w-[150px]",
            render: A => <div>{<div className={"text-[var(--ink)]"}>{A.client_name ?? "—"}</div>}{A.client_id && <div className={"text-[12px] text-[var(--ink-3)]"} title={A.client_id}>{lP(A.client_id)}</div>}</div>
        }, {
            key: "model",
            header: "模型",
            className: "max-w-[180px]",
            render: A => <span className={"block truncate text-[12.5px]"} title={A.model}>{A.model}</span>
        }, {
            key: "categories",
            header: "策略命中",
            className: "max-w-[220px]",
            render: A => {
                const z = Fre(A.matched_categories.length > 0 ? A.matched_categories : A.categories);
                return <div>{<span className={"block truncate"} title={z}>{z}</span>}{A.policy_reason && <span className={"block truncate text-[12px] text-[var(--ink-3)]"} title={A.policy_reason}>{A.policy_reason}</span>}</div>
            }
        }, {
            key: "latency_ms",
            header: "耗时",
            className: "whitespace-nowrap tabular-nums",
            render: A => `${A.latency_ms} ms`
        }, {
            key: "upstream_status",
            header: "上游状态",
            className: "whitespace-nowrap tabular-nums",
            render: A => A.upstream_status ?? "—"
        }, {
            key: "cache_hit",
            header: "缓存命中",
            className: "whitespace-nowrap",
            render: A => A.cache_hit ? <ConsoleBadge tone={"info"}>{"是"}</ConsoleBadge> : <span className={"text-[var(--ink-3)]"}>{"否"}</span>
        }, {
            key: "error_code",
            header: "错误码",
            className: "max-w-[190px]",
            render: A => A.error_code ? <span className={"block truncate text-[12.5px] text-[var(--err)]"} title={A.error_code}>{A.error_code}</span> : <span className={"text-[var(--ink-3)]"}>{"—"}</span>
        }, {
            key: "trace_id",
            header: "Trace",
            className: "whitespace-nowrap text-[12.5px]",
            render: A => <span title={A.trace_id}>{lP(A.trace_id, 10, 8)}</span>
        }];
    return <div className={"max-w-[1600px] mx-auto p-6 space-y-5"}>{<header>{<h1 className={"text-[24px] font-semibold text-[var(--ink)]"}>{"审核日志"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"进入请求审核的安全元数据；仅显示决定、命中分类和运行状态，不保存也不展示请求原文、headers 或 API Key。"}</p>}</header>}{<div className={"flex gap-5 items-start"}>{<aside className={"w-[260px] shrink-0 sticky top-4 border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-4 text-[13px] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl shadow-[var(--shadow-xs)]"}>{<h2 className={"text-[12px] text-[var(--ink-3)]"}>{"过滤条件"}</h2>}{<FieldLabel label={"Trace ID（精确）"}>{<ConsoleInput value={e.traceId} onChange={A => t({
                            ...e,
                            traceId: A.target.value
                        })} placeholder={"ccg-…"} />}</FieldLabel>}{<FieldLabel label={"客户端 ID（精确）"}>{<ConsoleInput value={e.clientId} onChange={A => t({
                            ...e,
                            clientId: A.target.value
                        })} placeholder={"UUID"} />}</FieldLabel>}{<FieldLabel label={"模型（精确）"}>{<ConsoleInput value={e.model} onChange={A => t({
                            ...e,
                            model: A.target.value
                        })} placeholder={"omni-moderation-latest"} />}</FieldLabel>}{<FieldLabel label={"结果"}>{<ConsoleSelect value={e.decision} onChange={A => t({
                            ...e,
                            decision: A.target.value
                        })}>{<option value={""}>{"全部"}</option>}{<option value={"allow"}>{"允许"}</option>}{<option value={"block"}>{"拦截"}</option>}{<option value={"error"}>{"错误"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"Flagged"}>{<ConsoleSelect value={e.flagged} onChange={A => t({
                            ...e,
                            flagged: A.target.value
                        })}>{<option value={""}>{"全部"}</option>}{<option value={"true"}>{"是"}</option>}{<option value={"false"}>{"否"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"错误码"}>{<ConsoleSelect value={e.errorCode} onChange={A => t({
                            ...e,
                            errorCode: A.target.value
                        })}>{<option value={""}>{"全部"}</option>}{Mre.map(A => <option value={A} key={A}>{A}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"上游状态码"}>{<ConsoleInput type={"number"} min={100} max={599} value={e.upstreamStatus} onChange={A => t({
                            ...e,
                            upstreamStatus: A.target.value
                        })} placeholder={"例如 401"} />}</FieldLabel>}{<FieldLabel label={"开始时间"} hint={"都留空时默认最近 24 小时"}>{<ConsoleInput type={"datetime-local"} value={e.dateFrom} onChange={A => t({
                            ...e,
                            dateFrom: A.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"结束时间"}>{<ConsoleInput type={"datetime-local"} value={e.dateTo} onChange={A => t({
                            ...e,
                            dateTo: A.target.value
                        })} />}</FieldLabel>}{<div className={"flex flex-col gap-2 pt-1"}>{<ConsoleButton variant={"primary"} onClick={O} disabled={m}>{"搜索"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={N} disabled={m}>{"重置"}</ConsoleButton>}</div>}</aside>}{<main className={"flex-1 min-w-0 space-y-4"}>{_ && <div className={"flex items-center justify-between gap-3 border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[13px]"}>{<span>{"加载审核日志失败："}{_}</span>}{<ConsoleButton variant={"ghost"} onClick={() => j(A => A + 1)} disabled={m}>{"重试"}</ConsoleButton>}</div>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] rounded"}>{<ConsoleTable rows={d.items} columns={M} emptyLabel={m ? "加载中…" : g && !_ ? "暂无审核日志" : "加载审核日志失败"} />}</div>}{<div className={"flex items-center justify-between text-[13px] text-[var(--ink-3)]"}>{<span>{"本页 "}{d.items.length}{" 条 · 每页最多 "}{d.limit || lS}{" 条"}</span>}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"ghost"} onClick={E} disabled={m || o.length === 0}>{"上一页"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={S} disabled={m || !d.has_more || !d.next_cursor}>{"下一页"}</ConsoleButton>}</div>}</div>}</main>}</div>}</div>
}
return {ModerationLogsPage:Hre,defaultModerationFilter:Vv,moderationErrorCodes:Mre,moderationPageSize:lS,moderationPad:cp,moderationTimestamp:Lre,moderationDate:aP,moderationId:lP,moderationTone:Rre,moderationDecision:Ire,moderationCategories:Fre,moderationQuery:$re};
}
