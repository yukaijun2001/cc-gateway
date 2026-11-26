import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { Fragment } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { GroupRecord } from '../../api/groups.ts';
import type { AdminRequestLog, AdminRequestLogsResult, AdminLogFilter, LogCursor, AdminLogsDependencies, LogSectionProps, LogFieldProps } from './admin-log-types.ts';
import { monitoringResources, settingsResources } from '../../api/extended-resources.ts';
import { groupResources } from '../../api/resources.ts';
import { ConsoleButton, ConsoleCheckbox } from '../../components/console-buttons.tsx';
import { SegmentedControl, FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
import { GroupBadge } from '../../components/group-badge.tsx';
import { FirstContentDiagnostics } from '../request-logs.tsx';
import { RequestDetailNotice, requestDetailEmptyLabel } from './request-detail-notice.tsx';
import { RequestLogError } from './request-log-error.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
export function createAdminLogsPage({At,Tf}: AdminLogsDependencies) {
const rre: Record<string,string> = {response:"读取上游响应",request:"出站请求连接",eof:"上游结束时校验",client:"客户端主动断开"};
const Jv = (e:unknown) => typeof e === "number" && Number.isFinite(e) ? `${e.toLocaleString()} ms` : "未记录";
const Y0 = (e:unknown,t:unknown) => typeof e === "string" ? `${e.includes(":")?`[${e}]`:e}${typeof t === "number"?`:${t}`:""}` : "未记录";
function nre({
    value: e
}: {value:unknown}) {
    if (!e || typeof e != "object" || Array.isArray(e)) return null;
    const t = e as Record<string,unknown>;
    return <div className={"mt-3 text-[12.5px] text-[var(--ink-2)] space-y-1"}>{<div className={"font-medium"}>{"原生流连接诊断 · "}{rre[String(t.failure_phase)] ?? "已完成"}</div>}{<div>{"传输错误 "}{String(t.error_code ?? "未记录")}{" · Socket 错误 "}{String(t.socket_error_code ?? "未记录")}{" · 出站方式 "}{String(t.mode ?? "-")}{" · 尝试 "}{Number(t.attempt ?? 0) + 1}</div>}{<div>{"响应头 "}{Jv(t.header_ms)}{" · 最后接收 "}{Jv(t.last_wire_byte_ms)}{" · 最后发送 "}{Jv(t.last_client_chunk_ms)}{" · 终止时刻 "}{Jv(t.observed_at_ms)}</div>}{<div>{"上游编码 "}{String(t.content_encoding ?? "-")}{" · 原始接收 "}{Number(t.wire_bytes ?? 0).toLocaleString()}{" 字节"}</div>}{<div className={"font-mono break-all"}>{"上游请求 ID："}{String(t.upstream_request_id ?? "未返回")}</div>}{<div className={"font-mono break-all"}>{"当次代理："}{String(t.proxy_id ?? "无绑定")}{" · "}{Y0(t.proxy_host, t.proxy_port)}</div>}{<div className={"font-mono break-all"}>{"本地连接 "}{Y0(t.local_address, t.local_port)}{" → 对端 "}{Y0(t.peer_address, t.peer_port)}</div>}{<div>{"原始响应完整："}{t.raw_response_complete === !0 ? "是" : "否"}{" · 收到 aborted："}{t.raw_response_aborted === !0 ? "是" : "否"}{" · Socket timeout："}{t.socket_timeout_seen === !0 ? "是" : "未观察到"}{" · Socket close："}{t.socket_close_seen === !0 ? "是" : "未观察到"}</div>}{<div className={"text-[var(--ink-3)]"}>{"对端地址表示网关直接连接的一跳；使用代理时仍需结合代理日志判断最终断开来源。"}</div>}</div>
}
const sre = 1e4,
    ire = [{
        value: "rate_limited",
        label: "限流"
    }, {
        value: "plan_forbidden_model",
        label: "套餐禁模型"
    }, {
        value: "quota_exceeded",
        label: "配额耗尽"
    }, {
        value: "auth_missing",
        label: "缺失鉴权"
    }, {
        value: "ip_not_allowed",
        label: "IP 不在白名单"
    }, {
        value: "malformed_block",
        label: "格式错误"
    }, {
        value: "upstream_5xx",
        label: "上游 5xx"
    }, {
        value: "upstream_429",
        label: "上游 429"
    }, {
        value: "post_rewrite_prompt_too_long",
        label: "上下文预压缩"
    }, {
        value: "content_moderation_blocked",
        label: "审核拦截"
    }, {
        value: "content_moderation_error",
        label: "审核异常"
    }],
    are = [{
        value: "all",
        label: "全部"
    }, {
        value: "success",
        label: "成功"
    }, {
        value: "error",
        label: "错误"
    }, {
        value: "cancelled",
        label: "调用方断开"
    }],
    lre = [{
        value: "",
        label: "全部"
    }, {
        value: "gw",
        label: "网关"
    }, {
        value: "up",
        label: "上游"
    }, {
        value: "client",
        label: "调用方"
    }],
    ore = [{
        value: "",
        label: "全部"
    }, {
        value: "true",
        label: "流式"
    }, {
        value: "false",
        label: "非流式"
    }];
function cre(e: unknown) {
    const detail = e && typeof e === "object" ? e as {system_rewrite?:unknown;rewrite_mode?:unknown;rewritten?:unknown} : null;
    if (typeof detail?.rewrite_mode === "string") return `${({aggressive:"激进模板",canonical:"标准模板",third_party:"第三方兼容",passthrough:"直通"} as Record<string,string>)[detail.rewrite_mode] ?? detail.rewrite_mode} · ${detail.rewritten === true ? "已改写" : "未改写"}`;
    const t = detail?.system_rewrite;
    return !Array.isArray(t) || !t.length ? "无命中记录" : t.filter((r: {name?:unknown;count?:unknown}|null) => r && typeof r.name == "string" && typeof r.count == "number").map(r => `${r.name}: ${r.count} 处`).join("；") || "无命中记录"
}
const XT = {
    requestHeadersIn: !0,
    requestHeadersOut: !0,
    requestBodyIn: !0,
    requestBodyOut: !0,
    responseHeaders: !0,
    responseBody: !0,
    moderationDecision: !0,
    moderationResponse: !0
};
function Zo(e: number) {
    return String(e).padStart(2, "0")
}
function ure(e: Date) {
    return [e.getFullYear(), Zo(e.getMonth() + 1), Zo(e.getDate())].join("-") + `T${Zo(e.getHours())}:${Zo(e.getMinutes())}`
}
function X0(): AdminLogFilter {
    return {
        search: "",
        user_email: "",
        client_name: "",
        oauth_account_name: "",
        group_id: "",
        model: "",
        status: "all",
        block_source: "",
        streaming: "",
        block_reason: [],
        since: ure(new Date(Date.now() - 1440 * 60 * 1e3)),
        until: ""
    }
}
const dre = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
function hre(e: string) {
    const t = e.trim().match(dre);
    if (!t) return "";
    const [, r, s, i, a, o, u] = t, d = Number(r), h = Number(s), m = Number(i), x = Number(a), g = Number(o), B = Number(u), _ = new Date(d, h - 1, m, x, g, B);
    return _.getFullYear() !== d || _.getMonth() !== h - 1 || _.getDate() !== m || _.getHours() !== x || _.getMinutes() !== g || _.getSeconds() !== B ? "" : _.toISOString()
}
function QT(e: string | null | undefined) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${Zo(t.getMonth()+1)}-${Zo(t.getDate())} ${Zo(t.getHours())}:${Zo(t.getMinutes())}:${Zo(t.getSeconds())}`
}
function fre(e: string | null | undefined, t = 60) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}
function mre(e: string | null | undefined, t = 72) {
    return e ? e.length > t ? `${e.slice(0,t)}...` : e : "-"
}
function ZT(e: AdminRequestLog) {
    return e.shape_profile_out || e.shape_profile_in || e.request_family_out || e.request_family_in || "-"
}
function eP(e: string | null | undefined) {
    if (!e) return "";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}
const pre = /^ccg-[a-z0-9]+-[a-f0-9]{8,}$/i;
function xre(e: string) {
    return pre.test(e.trim())
}
function gre(e: AdminLogFilter, t: number, r: LogCursor | null) {
    const s = new URLSearchParams;
    s.set("mode", "cursor"), s.set("limit", String(t)), r && (s.set("cursor_at", r.createdAt), s.set("cursor_id", r.id));
    const i = e.search.trim(),
        a = hre(i),
        o = xre(i);
    if (a ? s.set("created_at", a) : i && s.set("search", i), e.user_email.trim() && s.set("user_email", e.user_email.trim()), e.client_name.trim() && s.set("client_name", e.client_name.trim()), e.oauth_account_name.trim() && s.set("oauth_account_name", e.oauth_account_name.trim()), e.group_id && s.set("group_id", e.group_id), e.model.trim() && s.set("model", e.model.trim()), e.status !== "all" && s.set("status", e.status), e.block_source && s.set("block_source", e.block_source), e.streaming && s.set("streaming", e.streaming), e.block_reason.length > 0 && s.set("block_reason", e.block_reason.join(",")), !a && !o) {
        const u = eP(e.since);
        u && s.set("since", u);
        const d = eP(e.until);
        d && s.set("until", d)
    }
    return s.toString()
}
function k6(e: unknown) {
    if (e == null || e === "") return "";
    if (typeof e == "string") try {
        return JSON.stringify(JSON.parse(e), null, 2)
    } catch {
        return e
    }
    try {
        return JSON.stringify(e, null, 2)!
    } catch {
        return String(e)
    }
}
const vre = new Set(["failed", "upstream_error", "adapter_error"]);
function tP(e: AdminRequestLog) {
    return e.stream_terminal_state === "client_cancelled" || e.response_status === 499 ? <ConsoleBadge tone={"warn"}>{"调用方断开"}</ConsoleBadge> : e.stream_terminal_state && vre.has(e.stream_terminal_state) || e.stream_terminal_state === "incomplete" && e.stream_error_code ? <ConsoleBadge tone={"err"}>{"流失败"}</ConsoleBadge> : Bre(e.response_status)
}
function Bre(e: number | null | undefined) {
    return e == null || e === 0 ? <ConsoleBadge tone={"err"}>{"日志丢失"}</ConsoleBadge> : e >= 200 && e < 300 ? <ConsoleBadge tone={"ok"}>{e}</ConsoleBadge> : <ConsoleBadge tone={"err"}>{e}</ConsoleBadge>
}
const _re: Record<string,string> = {
    rate_limited: "限流",
    plan_forbidden_model: "禁模型",
    quota_exceeded: "配额",
    auth_missing: "缺鉴权",
    ip_not_allowed: "IP 白名单",
    malformed_block: "格式错误",
    upstream_5xx: "上游5xx",
    upstream_429: "上游429",
    post_rewrite_prompt_too_long: "上下文预压缩"
};
function lu({
    title: e,
    open: t,
    onToggle: r,
    action: s,
    children: i
}: LogSectionProps) {
    // Full-screen view for long headers/bodies; Escape leaves full screen first (capture phase, before the modal's own Escape handler).
    const [max, setMax] = p.useState(false);
    p.useEffect(() => {
        if (!max) return;
        const onKey = (ev: KeyboardEvent) => {
            if (ev.key === "Escape") { ev.stopImmediatePropagation(); setMax(false); }
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [max]);
    const show = t || max;
    return <Fragment>{max && <div aria-hidden={true} className={"fixed inset-0 z-[70] bg-[var(--scrim)]"} onClick={ev => { ev.stopPropagation(); setMax(false); }} />}{<section className={max ? "fixed z-[71] inset-3 sm:inset-x-[4vw] sm:inset-y-[4vh] border border-[var(--rule)] rounded bg-[var(--surface)] shadow-[var(--shadow-pop)] overflow-hidden flex flex-col" : `border border-[var(--rule)] rounded bg-[var(--surface)] overflow-hidden flex flex-col min-h-0 ${t?"flex-1":"shrink-0 h-fit"}`}>{<div className={"flex items-center justify-between gap-2 px-3 py-2 bg-[var(--rule-2)] border-b border-[var(--rule)] shrink-0"}>{max ? <span className={"text-[13px] font-medium text-[var(--ink)]"}>{e}</span> : <button type={"button"} onClick={r} className={"flex items-center gap-2 text-left min-w-0"}>{<span className={"text-[13px] font-medium text-[var(--ink)]"}>{e}</span>}{<span className={"text-[12px] text-[var(--ink-3)] shrink-0"}>{t ? "收起" : "展开"}</span>}</button>}{<div className={"flex items-center gap-1 shrink-0"}>{s}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => setMax(v => !v)} title={max ? "退出全屏（Esc）" : "全屏查看"}>{max ? "退出全屏" : "全屏"}</ConsoleButton>}</div>}</div>}{show && <div className={"p-3 flex-1 min-h-0 overflow-auto"}>{i}</div>}</section>}</Fragment>
}
function fu({
    value: e, emptyLabel = '暂无数据'
}: {value:unknown;emptyLabel?:string}) {
    const t = k6(e),
        r = t.length > sre,
        [s, i] = p.useState(!r);
    return p.useEffect(() => {
        i(!r)
    }, [t, r]), t ? r && !s ? <div className={"flex flex-col gap-2"}>{<div className={"text-[13px] text-[var(--ink-3)]"}>{"内容较大（"}{t.length.toLocaleString()}{" 字符），默认已折叠。"}</div>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => i(!0)}>{"点击展开"}</ConsoleButton>}</div> : <pre className={"font-mono text-[12px] bg-[var(--rule-2)] rounded p-3 whitespace-pre-wrap break-all overflow-auto text-[var(--ink)] h-full min-h-0"}>{t}</pre> : <div className={"text-[13px] text-[var(--ink-3)]"}>{emptyLabel}</div>
}
function rs({
    label: e,
    children: t,
    wide: r
}: LogFieldProps) {
    return <div className={`flex flex-col gap-0.5 px-3 py-1.5 rounded bg-[var(--rule-2)] ${r?"min-w-[340px] max-w-[520px]":"min-w-[120px]"}`}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{e}</span>}{<div className={"text-[13px] text-[var(--ink)] min-w-0"}>{t}</div>}</div>
}
function yre({
    inbound: e,
    outbound: t, emptyLabel
}: {inbound:unknown;outbound:unknown;emptyLabel?:string}) {
    const r = e != null && t != null && k6(e) === k6(t),
        [s, i] = p.useState(!1);
    return p.useEffect(() => {
        i(!1)
    }, [e, t]), r && !s ? <div className={"flex flex-col gap-2"}>{<div className={"text-[13px] text-[var(--ink-3)]"}>{"与入站相同"}</div>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => i(!0)}>{"仍然显示"}</ConsoleButton>}</div> : <LogValue value={t} emptyLabel={emptyLabel} />
}
const NativeTransportDiagnostics=nre, LogSection=lu, LogValue=fu, LogField=rs, OutboundLogValue=yre;
function bre() {
    const listSequence = p.useRef(0);
    const defaultSince = p.useRef(X0().since);
    const [detailEnabling, setDetailEnabling] = p.useState(false);
    const [detailConfigError, setDetailConfigError] = p.useState<string | null>(null);
    const currentDetailId = p.useRef<string | null>(null);
    const detailRetry = p.useRef<{id:string;createdAt:string} | null>(null);
    const enableRequestDetails = async () => {
        if (detailEnabling) return;
        const id = currentDetailId.current;
        setDetailEnabling(true); setDetailConfigError(null);
        try {
            await settingsResources.setRequestLogDetailMode({ value: 'always' });
            const categories = await settingsResources.listRequestLogCategories();
            if (!categories.record_message_requests) await settingsResources.setRequestLogCategories({ ...categories, record_message_requests: true });
            if (id === currentDetailId.current) z(detail => detail ? { ...detail, detail_logging_config: { mode: 'always', source: 'setting', record_message_requests: true, record_derived_requests: categories.record_derived_requests } } : detail);
        } catch (caught) {
            if (id === currentDetailId.current) setDetailConfigError(caught instanceof Error ? caught.message : '开启详细日志失败');
        } finally { setDetailEnabling(false); }
    };
    const [e, t] = p.useState(() => X0()), [r, s] = p.useState(() => X0()), [i, a] = p.useState(() => typeof window > "u" ? !0 : window.matchMedia("(min-width: 768px)").matches), [o, u] = p.useState<GroupRecord[]>([]), [d, h] = p.useState<AdminRequestLog[]>([]), [m, x] = p.useState(1), [g] = p.useState(50), [B, _] = p.useState<Array<LogCursor|null>>([null]), [b, y] = p.useState<LogCursor|null>(null), [j, k] = p.useState(!0), [D, O] = p.useState<string|null>(null), [N, S] = p.useState(!0), [E, M] = p.useState<string|null>(null), [A, z] = p.useState<AdminRequestLog|null>(null), [G, R] = p.useState(!1), [K, P] = p.useState<string|null>(null), [I, $] = p.useState(XT), [Y, V] = p.useState<string|null>(null), [W, X] = p.useState<"headers"|"body"|"response"|"moderation">("body"), L = async (Z: AdminLogFilter, le: LogCursor|null) => {
        const sequence = ++listSequence.current;
        k(!0), O(null);
        try {
            const query = new URLSearchParams(gre(Z, g, le));
            if (Z.since === defaultSince.current && !Z.until && !query.has('created_at')) { query.delete('since'); query.set('range','24h'); }
            const Ue = query.toString(),
                Ze = await monitoringResources.requestLogs(Ue),
                $e = Ze.logs ?? Ze.items ?? [];
            if (sequence === listSequence.current) { h($e); y(Ze.cursor ?? null); }
        } catch (Ue) {
            if (sequence === listSequence.current) O(Ue instanceof Error ? Ue.message : "加载失败")
        } finally {
            if (sequence === listSequence.current) k(!1)
        }
    }, H = async (Z: string, le: string) => {
        currentDetailId.current = Z; detailRetry.current = {id: Z, createdAt: le}; setDetailConfigError(null);
        M(Z), z(null), R(!0), P(null), $({
            ...XT
        }), V(null), X("body");
        try {
            const Ue = await monitoringResources.getRequestLogsByIdCreatedAtValue(Z, encodeURIComponent(le));
            if (currentDetailId.current === Z) z(Ue)
        } catch (Ue) {
            if (currentDetailId.current === Z) P(Ue instanceof Error ? Ue.message : "加载详情失败")
        } finally {
            if (currentDetailId.current === Z) R(!1)
        }
    };
    p.useEffect(() => {
        L(r, B[m - 1] ?? null);
        return () => { listSequence.current++; };
    }, [r, B, m, g]), p.useEffect(() => {
        let Z = !1;
        return (async () => {
            try {
                const le = await groupResources.list();
                Z || u(le.items ?? [])
            } catch {}
        })(), () => {
            Z = !0
        }
    }, []), p.useEffect(() => {
        if (!N) return;
        const Z = window.setInterval(() => {
            L(r, B[m - 1] ?? null)
        }, 15e3);
        return () => window.clearInterval(Z)
    }, [N, r, B, m, g]);
    const hydrationQuery = new URLSearchParams(gre(r,g,B[m-1]??null));
    if (r.since === defaultSince.current && !r.until && !hydrationQuery.has('created_at')) { hydrationQuery.delete('since'); hydrationQuery.set('range','24h'); }
    useConsoleHydration(N ? [`/admin/request-logs?${hydrationQuery}`] : [], ([value]) => { const result = value as AdminRequestLogsResult; h(result.logs ?? result.items ?? []); y(result.cursor ?? null); k(false); });
    useConsoleRefresh(() => { if (N) return L(r,B[m-1]??null); });
    const re = !!(E || G || K);
    p.useEffect(() => {
        if (!re) return;
        const Z = document.body.style.overflow;
        return document.body.style.overflow = "hidden", () => {
            document.body.style.overflow = Z
        }
    }, [re]);
    const ue = () => {
            _([null]), y(null), x(1), s({
                ...e
            })
        },
        ye = () => {
            const Z = X0();
            defaultSince.current = Z.since;
            t(Z), _([null]), y(null), x(1), s(Z)
        },
        Me = async () => {
            if (await At.confirm("确定清空所有请求日志？此操作不可恢复。", {
                    danger: !0
                })) try {
                const Z = await monitoringResources.clearRequestLogs();
                await At.alert(`已清空 ${Z.deleted} 条日志`), L(r, B[m - 1] ?? null)
            } catch (Z) {
                await At.alert("清空失败: " + (Z instanceof Error ? Z.message : String(Z)))
            }
        }, Re = () => {
            currentDetailId.current = null; setDetailConfigError(null);
            M(null), z(null), P(null), R(!1), V(null), X("body")
        };
    p.useEffect(() => {
        if (!re) return;
        const Z = (le: KeyboardEvent) => {
            le.key === "Escape" && (le.stopPropagation(), Re())
        };
        return window.addEventListener("keydown", Z), () => window.removeEventListener("keydown", Z)
    }, [re]);
    const We = (Z: keyof typeof XT) => {
            $(le => ({
                ...le,
                [Z]: !le[Z]
            }))
        },
        _e = async (Z: string, le: unknown) => {
            const Ue = k6(le);
            Ue && (await Tf(Ue), V(Z), window.setTimeout(() => {
                V(Ze => Ze === Z ? null : Ze)
            }, 1500))
        }, Te = () => {
            b && (_(Z => {
                const le = Z.slice(0, m);
                return le[m] = b, le
            }), x(Z => Z + 1))
        }, De: ConsoleColumn<AdminRequestLog>[] = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap tabular-nums text-[var(--ink-2)]",
            render: Z => QT(Z.created_at)
        }, {
            key: "client",
            header: "客户端",
            render: Z => Z.client_name || <span className={"text-[var(--ink-3)]"}>{"-"}</span>
        }, {
            key: "account",
            header: "账号",
            render: Z => Z.oauth_account_name || <span className={"text-[var(--ink-3)]"}>{"-"}</span>
        }, {
            key: "group",
            header: "分组",
            className: "whitespace-nowrap",
            style: {
                minWidth: "96px"
            },
            render: Z => <GroupBadge id={Z.selected_group_id} name={Z.selected_group_name} color={Z.selected_group_color} />
        }, {
            key: "operation",
            header: "操作 / 形态",
            className: "max-w-[260px]",
            render: Z => <div className={"flex flex-col gap-1 min-w-0"}>{<div className={"flex items-center gap-1"}>{<ConsoleBadge tone={Z.is_root ? "info" : "mute"}>{Z.is_root ? "root" : "child"}</ConsoleBadge>}{(Z.request_family_out || Z.request_family_in) && <span className={"text-[12px] text-[var(--ink-2)]"}>{Z.request_family_out || Z.request_family_in}</span>}</div>}{<span className={"truncate text-[12.5px] text-[var(--ink-2)]"} title={ZT(Z)}>{ZT(Z)}</span>}{Z.operation_id && <span className={"truncate text-[12px] text-[var(--ink-3)]"} title={Z.operation_id}>{Z.operation_id}</span>}</div>
        }, {
            key: "path",
            header: "方法 + 路径",
            className: "max-w-[420px]",
            render: Z => <div className={"flex items-center gap-2 min-w-0"}>{<span className={"text-[12px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)] shrink-0"}>{Z.method || "-"}</span>}{Z.streaming === !0 ? <span className={"text-[12px] px-1.5 py-0.5 rounded border border-[var(--ink-2)] text-[var(--ink)] shrink-0"} title={"流式响应"}>{"流"}</span> : Z.streaming === !1 ? <span className={"text-[12px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-3)] shrink-0"} title={"非流式"}>{"静"}</span> : null}{<span className={"truncate text-[var(--ink)]"} title={Z.path || ""}>{mre(Z.path)}</span>}</div>
        }, {
            key: "model",
            header: "模型",
            className: "max-w-[220px]",
            render: Z => <span className={"block truncate"} title={Z.request_model || ""}>{Z.request_model || <span className={"text-[var(--ink-3)]"}>{"-"}</span>}</span>
        }, {
            key: "status",
            header: "状态",
            render: Z => <div className={"flex items-center gap-1"}>{tP(Z)}{Z.block_source === "gw" && <span title={"网关拦截"}>{<ConsoleBadge tone={"warn"}>{"网关"}</ConsoleBadge>}</span>}{Z.block_source === "up" && <span title={"上游拦截"}>{<ConsoleBadge tone={"err"}>{"上游"}</ConsoleBadge>}</span>}{Z.block_reason && <span className={"text-[12px] px-1.5 py-0.5 rounded bg-[var(--rule-2)] text-[var(--ink-2)]"} title={Z.block_reason}>{_re[Z.block_reason] ?? Z.block_reason}</span>}</div>
        }, {
            key: "latency",
            header: "延迟",
            className: "whitespace-nowrap tabular-nums",
            render: Z => Z.latency_ms !== null ? `${Z.latency_ms} ms` : <span className={"text-[var(--ink-3)]"}>{"-"}</span>
        }, {
            key: "error",
            header: "错误",
            className: "max-w-[280px]",
            render: Z => <RequestLogError message={Z.error_message} copyText={Tf} />
        }];
    return <div className={"max-w-[1440px] mx-auto p-4 md:p-6 space-y-5"}>{<header className={"flex items-start justify-between gap-4"}>{<div>{<h1 className={"text-[24px] font-semibold text-[var(--ink)]"}>{"请求日志"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"按时间查看请求记录、状态、延迟与入/出站完整报文。"}</p>}</div>}{<ConsoleCheckbox className={"shrink-0 whitespace-nowrap"} label={"自动刷新"} checked={N} onChange={Z => S(Z.target.checked)} />}</header>}{<div className={"flex flex-col md:flex-row gap-4 md:gap-6"}>{<aside className={"w-full md:w-[300px] md:shrink-0 md:self-start md:sticky md:top-4 border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-4 text-[13px] rounded-2xl shadow-[var(--shadow-xs)] md:max-h-[calc(100vh-2rem)] md:overflow-y-auto"}>{<button type={"button"} className={"md:hidden w-full flex items-center justify-between text-[var(--ink-2)]"} onClick={() => a(Z => !Z)} aria-expanded={i}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"过滤条件"}</span>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{i ? "收起 ▴" : "展开 ▾"}</span>}</button>}{<h3 className={"hidden md:block text-[12px] text-[var(--ink-3)]"}>{"过滤条件"}</h3>}{<div className={`${i?"flex":"hidden"} md:flex flex-col gap-4`}>{<FieldLabel label={"搜索"}>{<ConsoleInput value={e.search} onChange={Z => t(le => ({
                                ...le,
                                search: Z.target.value
                            }))} onKeyDown={Z => {
                                Z.key === "Enter" && ue()
                            }} placeholder={"路径、错误或 2026-06-22 12:34:56"} />}</FieldLabel>}{<FieldLabel label={"用户邮箱"}>{<ConsoleInput value={e.user_email} onChange={Z => t(le => ({
                                ...le,
                                user_email: Z.target.value
                            }))} placeholder={"模糊匹配"} />}</FieldLabel>}{<FieldLabel label={"客户端"}>{<ConsoleInput value={e.client_name} onChange={Z => t(le => ({
                                ...le,
                                client_name: Z.target.value
                            }))} placeholder={"客户端名称"} />}</FieldLabel>}{<FieldLabel label={"OAuth 账号"}>{<ConsoleInput value={e.oauth_account_name} onChange={Z => t(le => ({
                                ...le,
                                oauth_account_name: Z.target.value
                            }))} placeholder={"账号名"} />}</FieldLabel>}{<FieldLabel label={"分组"}>{<ConsoleSelect value={e.group_id} onChange={Z => t(le => ({
                                ...le,
                                group_id: Z.target.value
                            }))}>{<option value={""}>{"全部"}</option>}{<option value={"__none__"}>{"共享池（无分组）"}</option>}{o.map(Z => <option value={Z.id} key={Z.id}>{Z.name}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"模型"}>{<ConsoleInput value={e.model} onChange={Z => t(le => ({
                                ...le,
                                model: Z.target.value
                            }))} placeholder={"模型名包含"} />}</FieldLabel>}{<FieldLabel label={"状态"}>{<SegmentedControl options={are} value={e.status} onChange={Z => t(le => ({
                                ...le,
                                status: Z
                            }))} />}</FieldLabel>}{<FieldLabel label={"来源"}>{<SegmentedControl options={lre} value={e.block_source} onChange={Z => t(le => ({
                                ...le,
                                block_source: Z
                            }))} />}</FieldLabel>}{<FieldLabel label={"流式"}>{<SegmentedControl options={ore} value={e.streaming} onChange={Z => t(le => ({
                                ...le,
                                streaming: Z
                            }))} />}</FieldLabel>}{<FieldLabel label={"拦截原因"}>{<div className={"flex flex-wrap gap-1"}>{ire.map(Z => {
                                const le = e.block_reason.includes(Z.value);
                                return <button type={"button"} onClick={() => t(Ue => ({
                                        ...Ue,
                                        block_reason: le ? Ue.block_reason.filter(Ze => Ze !== Z.value) : [...Ue.block_reason, Z.value]
                                    }))} className={`px-2 py-0.5 rounded-[7px] text-[12.5px] border transition-colors ${le?"bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]":"bg-[var(--surface)] text-[var(--ink-2)] border-[var(--rule)] hover:bg-[var(--rule-2)]"}`} key={Z.value}>{Z.label}</button>
                            })}</div>}</FieldLabel>}{<FieldLabel label={"开始时间"}>{<ConsoleInput type={"datetime-local"} value={e.since} onChange={Z => t(le => ({
                                ...le,
                                since: Z.target.value
                            }))} />}</FieldLabel>}{<FieldLabel label={"结束时间"}>{<ConsoleInput type={"datetime-local"} value={e.until} onChange={Z => t(le => ({
                                ...le,
                                until: Z.target.value
                            }))} />}</FieldLabel>}{<div className={"flex flex-col gap-2 pt-1"}>{<ConsoleButton variant={"primary"} onClick={ue} disabled={j}>{"搜索"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={ye} disabled={j}>{"重置"}</ConsoleButton>}{<ConsoleButton variant={"danger"} onClick={Me} disabled={j}>{"清空日志"}</ConsoleButton>}</div>}</div>}</aside>}{<div className={"flex-1 min-w-0 space-y-5"}>{D && d.length > 0 && <div className={"border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[13px]"}>{D}</div>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] rounded overflow-x-auto"}>{<ConsoleTable rows={d} columns={De} onRowClick={Z => void H(Z.id, Z.created_at)} emptyLabel={"暂无数据"} loading={j} skeletonRows={12} skeletonRowHeight={72} error={D} onRetry={() => void L(r, B[m - 1] ?? null)} />}</div>}{<div className={"flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-3)]"}>{<span>{"第 "}{m}{" 页，本页 "}{d.length}{" 条"}{b ? "，还有更多" : ""}</span>}{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => x(Z => Math.max(1, Z - 1))} disabled={j || m <= 1}>{"上一页"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={Te} disabled={j || !b}>{"下一页"}</ConsoleButton>}</div>}</div>}</div>}</div>}{(E || G || K) && createPortal(<div className={"fixed inset-0 z-[60] bg-[var(--scrim)] overflow-hidden overscroll-contain"} onClick={Re} onWheel={Z => Z.stopPropagation()} onTouchMove={Z => Z.stopPropagation()}>{<div className={"relative w-[96vw] h-[94vh] sm:w-[94vw] sm:h-[92vh] mx-auto my-[3vh] bg-[var(--surface)] border border-[var(--rule)] rounded shadow-[var(--shadow-pop)] flex flex-col overflow-hidden"} onClick={Z => Z.stopPropagation()}>{<header className={"shrink-0 px-5 py-3 border-b border-[var(--rule)] bg-[var(--surface)] flex items-center justify-between gap-4"}>{<div className={"flex items-baseline gap-3 min-w-0"}>{<strong className={"font-semibold text-[16px] text-[var(--ink)] shrink-0"}>{"请求详情"}</strong>}{(A == null ? void 0 : A.trace_id) && <button type={"button"} onClick={() => void _e("traceId", A!.trace_id)} className={"text-[12.5px] text-[var(--ink-3)] hover:text-[var(--ink)] truncate"} title={"点击复制 trace_id"}>{Y === "traceId" ? "已复制" : A!.trace_id}</button>}</div>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={Re}>{"关闭"}</ConsoleButton>}</header>}{<div className={"flex-1 overflow-hidden flex flex-col bg-[var(--bg)]"}>{G ? <DataPanelSkeleton label="正在加载请求详情" className="p-5 overflow-auto" cards={4} columns={2} rows={6} formFields={4} /> : K ? <LoadError className="m-5" title="请求详情加载失败" message={K} onRetry={() => { const target = detailRetry.current; if (target) void H(target.id, target.createdAt); }} /> : A ? <Fragment>{<div className={"shrink-0 px-5 py-3 border-b border-[var(--rule)] bg-[var(--surface)] overflow-x-auto"}>{<div className={"flex items-stretch gap-2 min-w-max text-[13px]"}>{<LogField label={"方法 + 路径"} wide={!0}>{<div className={"flex items-center gap-2 min-w-0"}>{<span className={"text-[12px] px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--ink-2)] border border-[var(--rule)] shrink-0"}>{A.method || "-"}</span>}{<span className={"text-[var(--ink)] truncate"} title={A.path || ""}>{A.path || "-"}</span>}</div>}</LogField>}{<LogField label={"状态"}>{tP(A)}</LogField>}{<LogField label={"流完整性"}>{<div className={"flex flex-col gap-0.5"}>{<span>{A.stream_terminal_state ?? (A.streaming === false ? "非流式请求" : "旧记录 / 无诊断")}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{A.stream_saw_message_stop == null ? "message_stop: -" : `message_stop: ${A.stream_saw_message_stop?"已发送":"未发送"}`}</span>}{A.stream_error_code && <span className={"text-[12px] text-[var(--err)]"}>{A.stream_error_code}</span>}</div>}</LogField>}{<LogField label={"延迟"}>{<span className={"text-[var(--ink)] tabular-nums"}>{A.latency_ms !== null ? `${A.latency_ms} ms` : "-"}</span>}</LogField>}{<LogField label={"模型"}>{<span className={"text-[var(--ink)] truncate"} title={A.request_model || ""}>{A.request_model || "-"}</span>}</LogField>}{<LogField label={"客户端"}>{<span className={"text-[var(--ink)] truncate"} title={A.client_name || ""}>{A.client_name || "-"}</span>}</LogField>}{<LogField label={"账号"}>{<span className={"text-[var(--ink)] truncate"} title={A.oauth_account_name || ""}>{A.oauth_account_name || "-"}</span>}</LogField>}{<LogField label={"分组"}>{<GroupBadge id={A.selected_group_id} name={A.selected_group_name} color={A.selected_group_color} />}</LogField>}{<LogField label={"Operation"} wide={!0}>{<div className={"font-mono break-all"}>{A.operation_id || "-"}</div>}</LogField>}{<LogField label={"关系"}>{<div className={"flex items-center gap-2"}>{<ConsoleBadge tone={A.is_root ? "info" : "mute"}>{A.is_root == null ? "未记录" : A.is_root ? "root" : "child"}</ConsoleBadge>}{<span className={"font-mono text-[12px]"}>{A.parent_trace_id || "-"}</span>}</div>}</LogField>}{<LogField label={"Shape In"}>{<span className={"font-mono text-[12px]"}>{A.shape_profile_in || A.request_family_in || "-"}</span>}</LogField>}{<LogField label={"System 重写"} wide={!0}>{<span className={"text-[12.5px]"}>{cre(A.shape_reason)}</span>}</LogField>}{<LogField label={"Shape Out"}>{<span className={"font-mono text-[12px]"}>{A.shape_profile_out || A.request_family_out || "-"}</span>}</LogField>}{<LogField label={"时间"}>{<span className={"text-[var(--ink)] whitespace-nowrap"}>{QT(A.created_at)}</span>}</LogField>}{<LogField label={"Root Trace"} wide={!0}>{<div className={"font-mono break-all"}>{A.root_trace_id || "-"}</div>}</LogField>}{<LogField label={"Session Key"} wide={!0}>{<div className={"font-mono break-all"}>{A.session_key || "-"}</div>}</LogField>}</div>}</div>}{<RequestDetailNotice detail={A} configuration={A.detail_logging_config} enabling={detailEnabling} error={detailConfigError} onEnable={enableRequestDetails} />}{A.stream_diagnostics && <details className={"group shrink-0 px-5 py-2 border-b border-[var(--rule)] bg-[var(--surface)]"}>{<summary className={"cursor-pointer select-none text-[12.5px] text-[var(--ink-2)] flex items-center gap-2 [&::-webkit-details-marker]:hidden"}>{<span className={"inline-block transition-transform group-open:rotate-90"}>{"›"}</span>}{<span className={"font-medium"}>{"流诊断"}</span>}{<span className={"text-[var(--ink-3)] truncate"}>{`${String(A.stream_diagnostics.terminal_state ?? "-")} · 最后上游 ${String(A.stream_diagnostics.last_upstream_event ?? "-")} · 最后客户端 ${String(A.stream_diagnostics.last_client_event ?? "-")}`}</span>}</summary>}{<div className={"pt-2"}>{<div className={"grid grid-cols-2 md:grid-cols-5 gap-2 text-[12.5px]"}>{<LogField label={"终止状态"}>{String(A.stream_diagnostics.terminal_state ?? "-")}</LogField>}{<LogField label={"最后上游"}>{String(A.stream_diagnostics.last_upstream_event ?? "-")}</LogField>}{<LogField label={"最后客户端"}>{String(A.stream_diagnostics.last_client_event ?? "-")}</LogField>}{<LogField label={"上游字节"}>{Number(A.stream_diagnostics.bytes_from_upstream ?? 0).toLocaleString()}</LogField>}{<LogField label={"客户端字节"}>{Number(A.stream_diagnostics.bytes_to_client ?? 0).toLocaleString()}</LogField>}{<LogField label={"最后上游事件时间"}>{typeof A.stream_diagnostics.last_upstream_event_ms == "number" ? `${A.stream_diagnostics.last_upstream_event_ms} ms` : "-"}</LogField>}</div>}{<FirstContentDiagnostics value={A.stream_diagnostics.first_content} />}{<NativeTransportDiagnostics value={A.stream_diagnostics.transport} />}</div>}</details>}{<div className={"shrink-0 px-5 pt-3"}>{<SegmentedControl<"headers"|"body"|"response"|"moderation"> value={W} onChange={X} options={[{ value: "headers", label: "请求头" }, { value: "body", label: "请求体" }, { value: "response", label: (A.response_source === "gateway" || A.block_source === "gw") ? "网关响应" : "模型上游响应" }, { value: "moderation", label: `审核链路 (${A.moderation_decisions.length})` }]} />}</div>}{/* One large viewer: the selected pair (inbound vs outbound, or response headers vs body) fills all height below the summary. */}{<div className={"flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 md:grid-rows-[minmax(0,1fr)] gap-4 p-3 sm:p-5 sm:pt-3 overflow-auto md:overflow-hidden max-md:[&>section]:min-h-[60vh]"}>{W === "headers" ? <Fragment>{<LogSection title={"入站请求头（Client → Gateway）"} open={I.requestHeadersIn} onToggle={() => We("requestHeadersIn")}>{<LogValue value={A.request_headers_in} emptyLabel={requestDetailEmptyLabel(A, "inbound")} />}</LogSection>}{<LogSection title={"出站请求头（Gateway → Anthropic）"} open={I.requestHeadersOut} onToggle={() => We("requestHeadersOut")}>{<LogValue value={A.request_headers_out} emptyLabel={requestDetailEmptyLabel(A, "outbound")} />}</LogSection>}</Fragment> : W === "body" ? <Fragment>{<LogSection title={"入站请求体（Client → Gateway）"} open={I.requestBodyIn} onToggle={() => We("requestBodyIn")} action={<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void _e("requestBodyIn", A.request_body)}>{Y === "requestBodyIn" ? "已复制" : "复制"}</ConsoleButton>}>{<LogValue value={A.request_body} emptyLabel={requestDetailEmptyLabel(A, "inbound")} />}</LogSection>}{<LogSection title={"出站请求体（Gateway → Anthropic，改写后）"} open={I.requestBodyOut} onToggle={() => We("requestBodyOut")} action={<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void _e("requestBodyOut", A.request_body_out)}>{Y === "requestBodyOut" ? "已复制" : "复制"}</ConsoleButton>}>{<OutboundLogValue inbound={A.request_body} outbound={A.request_body_out} emptyLabel={requestDetailEmptyLabel(A, "outbound")} />}</LogSection>}</Fragment> : W === "response" ? <Fragment>{<LogSection title={(A.response_source === "gateway" || A.block_source === "gw") ? "网关响应头（Gateway → Client）" : "模型上游响应头（Upstream → Gateway）"} open={I.responseHeaders} onToggle={() => We("responseHeaders")}>{<LogValue value={A.response_headers} emptyLabel={requestDetailEmptyLabel(A, "response")} />}</LogSection>}{<LogSection title={(A.response_source === "gateway" || A.block_source === "gw") ? "网关响应体（Gateway → Client）" : "模型上游响应体（Upstream → Gateway）"} open={I.responseBody} onToggle={() => We("responseBody")} action={<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void _e("responseBody", A.response_body)}>{Y === "responseBody" ? "已复制" : "复制"}</ConsoleButton>}>{<LogValue value={A.response_body} emptyLabel={requestDetailEmptyLabel(A, "response")} />}</LogSection>}</Fragment> : <Fragment>{<LogSection title={"审核判定（Gateway Policy）"} open={I.moderationDecision} onToggle={() => We("moderationDecision")}>{<LogValue value={A.moderation_decisions} />}</LogSection>}{<LogSection title={"审核上游响应（Moderation Provider → Gateway）"} open={I.moderationResponse} onToggle={() => We("moderationResponse")}>{A.moderation_observability_error ? <div className={"p-3 text-[13px] text-[var(--err)]"}>{"审核链路读取失败，请查看管理 API 日志"}</div> : A.moderation_requests.length > 0 ? <LogValue value={A.moderation_requests} /> : A.moderation_decisions.some(Z => Z.cache_hit) ? <div className={"p-3 text-[13px] text-[var(--ink-2)]"}>{"缓存命中，本次未请求审核上游"}</div> : <div className={"p-3 text-[13px] text-[var(--ink-3)]"}>{"本次没有审核上游请求记录"}</div>}</LogSection>}</Fragment>}</div>}{A.error_message && <div className={"sticky bottom-0 bg-[var(--err-weak)] border-t border-[var(--err)] text-[var(--err)] font-mono text-[12px] px-5 py-3 whitespace-pre-wrap break-all"}>{A.error_message}</div>}</Fragment> : null}</div>}</div>}</div>, document.body)}</div>
}
return {transportPhaseLabels:rre,transportMilliseconds:Jv,transportAddress:Y0,AdminLogsPage:bre,NativeTransportDiagnostics:nre,LogSection:lu,LogValue:fu,LogField:rs,OutboundLogValue:yre,defaultLogFilter:X0,parseLogTimestamp:hre,formatLogTimestamp:QT,truncateLogText:fre,truncateLogPath:mre,logShape:ZT,normalizeLogTimestamp:eP,isTraceSearch:xre,logQuery:gre,formatLogValue:k6,logStatus:tP,responseStatus:Bre,logRewriteReason:cre,padLogNumber:Zo,logDateInput:ure,logDefaults:XT,logBodyLimit:sre,logBlockReasons:ire,logStatuses:are,logBlockSources:lre,logStreamingOptions:ore};
}
