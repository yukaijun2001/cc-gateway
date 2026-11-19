import * as p from 'react';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import type { KafkaConfig, KafkaCaptureFields, KafkaStatus, KafkaConfigInput, LogExportToastValue } from './log-export-types.ts';
import { logExportResources } from '../../api/extended-resources.ts';
import { ApiError as Ia } from '../../api/client.ts';
import { ConsoleButton, ConsoleCheckbox, ConsoleToggle } from '../../components/console-buttons.tsx';
import { SegmentedControl, FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge } from '../../components/console-controls.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
export function createLogExportPage() {
const rN: KafkaCaptureFields = {
        headers: !0,
        request_parameters: !0,
        system: !0,
        tools: !0,
        messages: !1,
        response_headers: !0,
        response_body: !0
    },
    Cre = {
        ...rN,
        messages: !0
    },
    N6: KafkaConfig = {
        enabled: !1,
        brokers: [],
        topic: "",
        tls_enabled: !0,
        sasl: {
            enabled: !1,
            mechanism: "scram-sha-256",
            username: "",
            username_configured: !1,
            password_configured: !1,
            credentials_readable: !0
        },
        scopes: {
            business: !0,
            auxiliary: !1,
            moderation: !1
        },
        capture: {
            profile: "key_fields",
            fields: rN,
            mandatory_fields: []
        },
        generation: 0,
        updated_at: null,
        encryption_ready: !1
    },
    wre = [{
        value: "key_fields",
        label: "关键配置"
    }, {
        value: "full",
        label: "完整调用链"
    }, {
        value: "custom",
        label: "自定义"
    }],
    jre: Record<string,string> = {
        key_fields: "关键配置",
        full: "完整调用链",
        custom: "自定义"
    },
    Sre: Array<{key:keyof KafkaCaptureFields;label:string;description:string}> = [{
        key: "headers",
        label: "请求头",
        description: "入站请求和各次出站尝试的请求头"
    }, {
        key: "request_parameters",
        label: "请求基础参数",
        description: "模型、流式开关、最大 Token 等参数"
    }, {
        key: "system",
        label: "System / Instructions",
        description: "改写前后的系统提示配置"
    }, {
        key: "tools",
        label: "Tools",
        description: "工具定义与出站工具配置"
    }, {
        key: "messages",
        label: "Messages / Input",
        description: "对话正文，可能包含大量敏感内容"
    }, {
        key: "response_headers",
        label: "响应头",
        description: "最终返回客户端的响应头"
    }, {
        key: "response_body",
        label: "响应体",
        description: "流式响应聚合后的最终语义内容"
    }],
    kre: Record<string,string> = {
        schema_version: "Schema 版本",
        event_type: "事件类型",
        event_id: "事件 ID",
        trace_id: "Trace ID",
        "request.started_at": "请求开始时间",
        "request.ended_at": "请求结束时间",
        "request.method": "HTTP 方法",
        "request.path": "请求路径",
        "request.model": "模型",
        "request.streaming": "是否流式",
        "identity.client_id": "客户端 ID",
        "identity.client_name": "客户端名称",
        "identity.account_id": "账号 ID",
        "identity.account_name": "账号名称",
        "identity.group_id": "分组 ID",
        "identity.group_name": "分组名称",
        "response.terminal_state": "最终状态",
        "response.http_status": "HTTP 状态码",
        "metrics.latency_ms": "总耗时",
        "metrics.first_token_ms": "首 Token 耗时",
        "metrics.retry_count": "重试次数",
        "metrics.usage": "Token 用量",
        "metrics.cost": "费用信息",
        "error.type": "错误类型",
        "error.message": "脱敏错误信息",
        "error.block_reason": "阻断原因",
        "capture.truncated": "是否截断",
        "capture.original_bytes": "原始大小",
        "capture.truncated_fields": "截断字段",
        started_at: "请求开始时间",
        completed_at: "请求结束时间",
        method: "HTTP 方法",
        path: "请求路径",
        model: "模型",
        client_id: "客户端标识",
        account_id: "账号标识",
        group_id: "分组标识",
        stream: "是否流式",
        outcome: "最终结果",
        status_code: "HTTP 状态码",
        duration_ms: "总耗时",
        first_token_ms: "首 Token 耗时",
        retry_count: "重试次数",
        usage: "Token 用量",
        cost: "费用信息",
        error: "阻断与错误信息",
        truncation: "截断与原始大小信息"
    },
    E6 = [{
        state: "normal",
        label: "正常",
        description: "按所选模板采集成功与错误请求。"
    }, {
        state: "busy",
        label: "繁忙",
        description: "缩小成功请求的可选正文上限，错误请求仍优先保留。"
    }, {
        state: "protect",
        label: "保护",
        description: "成功请求降级为关键配置，省略对话及大响应正文。"
    }, {
        state: "overload",
        label: "过载",
        description: "确定性采样成功请求，并优先丢弃最旧成功事件。"
    }];
function Ll(e: unknown): Record<string,unknown> | null {
    return e && typeof e == "object" && !Array.isArray(e) ? e as Record<string,unknown> : null
}
function rP(e: unknown): KafkaConfig {
    const t = Ll(e),
        r = Ll(t == null ? void 0 : t.config) ?? t;
    if (!r) return N6;
    const s = Ll(r.sasl),
        i = Ll(r.scopes),
        a = Ll(r.capture),
        o = Ll(a == null ? void 0 : a.fields),
        u = s == null ? void 0 : s.mechanism,
        d = a == null ? void 0 : a.profile;
    return {
        enabled: r.enabled === !0,
        brokers: Array.isArray(r.brokers) ? r.brokers.filter(h => typeof h == "string") : [],
        topic: typeof r.topic == "string" ? r.topic : "",
        tls_enabled: r.tls_enabled !== !1,
        sasl: {
            enabled: (s == null ? void 0 : s.enabled) === !0,
            mechanism: u === "plain" || u === "scram-sha-512" ? u : "scram-sha-256",
            username: typeof s?.username == "string" ? s.username : "",
            username_configured: (s == null ? void 0 : s.username_configured) === !0,
            password_configured: (s == null ? void 0 : s.password_configured) === !0,
            credentials_readable: (s == null ? void 0 : s.credentials_readable) !== !1
        },
        scopes: {
            business: (i == null ? void 0 : i.business) !== !1,
            auxiliary: (i == null ? void 0 : i.auxiliary) === !0,
            moderation: (i == null ? void 0 : i.moderation) === !0
        },
        capture: {
            profile: d === "full" || d === "custom" ? d : "key_fields",
            fields: {
                headers: (o == null ? void 0 : o.headers) !== !1,
                request_parameters: (o == null ? void 0 : o.request_parameters) !== !1,
                system: (o == null ? void 0 : o.system) !== !1,
                tools: (o == null ? void 0 : o.tools) !== !1,
                messages: (o == null ? void 0 : o.messages) === !0,
                response_headers: (o == null ? void 0 : o.response_headers) !== !1,
                response_body: (o == null ? void 0 : o.response_body) !== !1
            },
            mandatory_fields: Array.isArray(a?.mandatory_fields) ? a.mandatory_fields.filter(h => typeof h == "string") : []
        },
        generation: typeof r.generation == "number" ? r.generation : 0,
        updated_at: typeof r.updated_at == "string" ? r.updated_at : null,
        encryption_ready: r.encryption_ready === !0
    }
}
function Nre(e: unknown): KafkaStatus | null {
    const t = Ll(e);
    return (t ? Ll(t.detail) ?? Ll(t.status) ?? t : null) as KafkaStatus | null
}
function nP(e: string) {
    return [...new Set(e.split(/[\n,]/).map(t => t.trim()).filter(Boolean))]
}
function Q0(e: string | null | undefined) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleString()
}
function lp(e: number | null | undefined) {
    return e == null || !Number.isFinite(e) || e < 0 ? "—" : e < 1024 ? `${e} B` : e < 1024 ** 2 ? `${(e/1024).toFixed(1)} KiB` : e < 1024 ** 3 ? `${(e/1024**2).toFixed(1)} MiB` : `${(e/1024**3).toFixed(1)} GiB`
}
function sP(e: unknown) {
    return typeof e == "number" && Number.isFinite(e) ? e.toLocaleString() : "—"
}
function Ere(e: number | null | undefined) {
    return e == null || !Number.isFinite(e) || e < 0 ? "—" : e < 1e3 ? `${Math.round(e)} ms` : `${(e/1e3).toFixed(e<1e4?1:0)} s`
}
function Dre(e: number | null | undefined) {
    if (e == null || !Number.isFinite(e)) return "—";
    const t = e > 1 ? e : e * 100;
    return `${Math.max(0,Math.min(100,t)).toFixed(t<10?1:0)}%`
}
function Ore(e: unknown) {
    if (Array.isArray(e)) return String(e.length);
    if (typeof e == "number" && Number.isFinite(e)) return String(e);
    const t = Ll(e);
    return t ? String(Object.keys(t).length) : "—"
}
function Are(e: string | null | undefined) {
    return e === "normal" ? "ok" : e === "busy" || e === "protect" ? "warn" : e === "overload" ? "err" : "mute"
}
function iP(e: string | null | undefined) {
    var t;
    return ((t = E6.find(r => r.state === e)) == null ? void 0 : t.label) ?? (e || "未就绪")
}
function op({
    title: e,
    description: t,
    aside: r,
    children: s
}: {title:ReactNode;description?:ReactNode;aside?:ReactNode;children?:ReactNode}) {
    return <section className={"overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]"}>{<div className={"flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] px-4 py-3"}>{<div>{<h2 className={"text-[14px] font-medium text-[var(--ink)]"}>{e}</h2>}{t && <p className={"mt-1 text-[12.5px] leading-5 text-[var(--ink-3)]"}>{t}</p>}</div>}{r}</div>}{<div className={"p-4"}>{s}</div>}</section>
}
function Tre({
    toast: e,
    onClose: t
}: {toast:LogExportToastValue | null;onClose():void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = window.setTimeout(t, 3500);
            return () => window.clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return <div className={"fixed right-6 top-6 z-[70] max-w-[calc(100vw-3rem)]"}>{<div className={"flex items-center gap-3 rounded border bg-[var(--surface)] px-4 py-2.5 text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{<span>{e.message}</span>}{<button type={"button"} onClick={t} className={"text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div>}</div>
}
const LogExportSection=op, LogExportToast=Tre;
function Pre() {
    const [configLoaded, setConfigLoaded] = p.useState(false);
    const [e, t] = p.useState<KafkaConfig>(N6), [r, s] = p.useState(""), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState<KafkaStatus | null>(null), [m, x] = p.useState(!0), [g, B] = p.useState(!1), [_, b] = p.useState(!1), [y, j] = p.useState(!1), [k, D] = p.useState<string | null>(null), [O, N] = p.useState<string | null>(null), [S, E] = p.useState(!1), [M, A] = p.useState<LogExportToastValue | null>(null), z = p.useCallback(async () => {
        x(!0);
        try {
            const H = rP(await logExportResources.listKafka());
            setConfigLoaded(true); t(H), s(H.brokers.join(`
`)), a(""), u(H.sasl.username), D(null), E(!1)
        } catch (H) {
            D(H instanceof Error ? H.message : "加载 Kafka 配置失败")
        } finally {
            x(!1)
        }
    }, []), G = p.useCallback(async (H = !1) => {
        H || j(!0); N(null);
        try {
            h(Nre(await logExportResources.listKafkaStatus())), N(null)
        } catch (re) {
            N(re instanceof Error ? re.message : "加载运行状态失败")
        } finally {
            H || j(!1)
        }
    }, []);
    p.useEffect(() => {
        z(), G()
    }, [z, G]), p.useEffect(() => {
        const H = window.setInterval(() => void G(!0), 5e3);
        return () => window.clearInterval(H)
    }, [G]);
    const R = p.useMemo(() => e.capture.mandatory_fields.map(H => ({
            key: H,
            label: kre[H] ?? H
        })), [e.capture.mandatory_fields]),
        K = (H: string) => {
            t(re => ({
                ...re,
                capture: {
                    ...re.capture,
                    profile: H,
                    fields: H === "key_fields" ? {
                        ...rN
                    } : H === "full" ? {
                        ...Cre
                    } : re.capture.fields
                }
            }))
        },
        P = (H: keyof KafkaCaptureFields, re: boolean) => {
            t(ue => ({
                ...ue,
                capture: {
                    ...ue.capture,
                    fields: {
                        ...ue.capture.fields,
                        [H]: re
                    }
                }
            }))
        },
        I = () => {
            const H = nP(r);
            return e.enabled && H.length === 0 ? "启用日志推送前，请至少填写一个 Kafka Broker" : e.enabled && !e.topic.trim() ? "启用日志推送前，请填写 Kafka Topic" : e.sasl.enabled && !e.sasl.username.trim() ? "启用 SASL 后请填写用户名" : e.sasl.enabled && e.sasl.mechanism === "plain" && !e.tls_enabled ? "SASL PLAIN 必须启用 TLS" : e.sasl.enabled && e.sasl.username.trim() !== o && !i ? "用户名变更后请重新填写密码" : e.sasl.enabled && (!e.sasl.credentials_readable || !e.sasl.password_configured) && !i ? "启用 SASL 后请填写密码" : e.enabled && !e.encryption_ready ? "服务端加密密钥未就绪，暂不能启用日志推送" : e.enabled && !Object.values(e.scopes).some(Boolean) ? "启用日志推送前，请至少选择一个推送范围" : null
        },
        $ = async () => {
            var ue;
            const H = I();
            if (H) {
                A({
                    message: H,
                    tone: "err"
                });
                return
            }
            const re: KafkaConfigInput = {
                expected_generation: e.generation,
                enabled: e.enabled,
                brokers: nP(r),
                topic: e.topic.trim(),
                tls_enabled: e.tls_enabled,
                sasl: {
                    enabled: e.sasl.enabled,
                    mechanism: e.sasl.mechanism,
                    username: e.sasl.username.trim(),
                    ...i ? {
                        password: i
                    } : {}
                },
                scopes: e.scopes,
                capture: {
                    profile: e.capture.profile,
                    fields: e.capture.fields
                }
            };
            B(!0);
            try {
                const ye = await logExportResources.setKafka(re),
                    Me = rP(ye),
                    Re = ((ue = Ll(ye)) == null ? void 0 : ue.gateway_reload_notified) === !0;
                t(Me), s(Me.brokers.join(`
`)), a(""), u(Me.sasl.username), E(!1), A(Re ? {
                    message: "Kafka 日志推送配置已保存，Gateway 已收到刷新通知",
                    tone: "ok"
                } : {
                    message: "配置已保存，但即时刷新通知失败；Gateway 将自动重试同步",
                    tone: "err"
                }), await G(!0)
            } catch (ye) {
                ye instanceof Ia && ye.status === 409 && E(!0), A({
                    message: ye instanceof Error ? ye.message : "保存 Kafka 配置失败",
                    tone: "err"
                })
            } finally {
                B(!1)
            }
        }, Y = async () => {
            b(!0);
            try {
                const result = await logExportResources.createKafkaTest({
                        generation: e.generation
                    });
                if (result?.ok !== true || result?.queued !== true) throw new Error(typeof result?.error === "string" ? result.error : typeof result?.message === "string" ? result.message : result?.code || "Kafka 未确认接收测试事件");
                A({
                    message: "测试事件已由 Kafka 确认接收",
                    tone: "ok"
                }), await G(!0)
            } catch (H) {
                A({
                    message: H instanceof Error ? H.message : "Kafka 连接测试失败",
                    tone: "err"
                })
            } finally {
                b(!1)
            }
        }, V = ((d == null ? void 0 : d.capture_bytes) ?? 0) + ((d == null ? void 0 : d.queue_bytes) ?? 0) + ((d == null ? void 0 : d.inflight_bytes) ?? 0), W = d != null && d.budget_bytes && d.budget_bytes > 0 ? Math.min(100, Math.max(0, V / d.budget_bytes * 100)) : null, X = (d == null ? void 0 : d.protection_state) ?? null, L = (d == null ? void 0 : d.desired_generation) === e.generation && (d == null ? void 0 : d.active_generation) === e.generation && (d == null ? void 0 : d.enabled) === e.enabled;
    return <div className={"mx-auto max-w-[1200px] space-y-6"}>{<LogExportToast toast={M} onClose={() => A(null)} />}{<header className={"flex flex-wrap items-end justify-between gap-4"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"日志推送"}</h1>}{<p className={"mt-1 max-w-[760px] text-[14px] leading-5 text-[var(--ink-3)]"}>{"将一次网关调用的入站请求、改写后的出站尝试和最终响应，以同一 Trace ID 推送到外部 Kafka。 该功能独立于本地请求日志，并采用尽力投递，不保证绝不丢失。"}</p>}</div>}{<div className={"flex items-center gap-2"}>{<ConsoleButton size={"sm"} disabled={m || g || _ || !!k || S} onClick={() => void Y()}>{_ ? "测试中…" : "测试已保存配置"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={m || g || _ || !!k || S} onClick={() => void $()}>{g ? "保存中…" : "保存配置"}</ConsoleButton>}</div>}</header>}{<div className={"rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-4 py-3 text-[13px] leading-5 text-[var(--ink-2)]"}>{<div className={"font-medium text-[var(--ink)]"}>{"敏感信息、留存与使用责任"}</div>}{<p className={"mt-1"}>{"推送日志可能包含敏感内容。系统会强制隐藏已知凭证，但无法识别自由文本中的全部敏感信息。 发送后的访问权限、留存期限和删除由您的 Kafka 配置决定，关闭功能不会删除已发送数据；请只采集必要字段并依法使用。 您负责所配置 Kafka 及消费方的访问和留存管理，系统负责本功能承诺的权限控制、脱敏和凭证保护。"}</p>}{<p className={"mt-1 text-[var(--ink-3)]"}>{"本系统不会为 Kafka 推送额外持久化请求或响应正文；连接测试只发送合成事件。"}</p>}</div>}{k && <div className={"flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[13px] text-[var(--err)]"}>{<span>{"加载配置失败："}{k}{"。为避免覆盖已有配置，重新加载成功前不能保存。"}</span>}{<ConsoleButton size={"sm"} disabled={m} onClick={() => void z()}>{"重新加载配置"}</ConsoleButton>}</div>}{S && !k && <div className={"flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[13px] text-[var(--ink-2)]"}>{<span>{"配置已被其他管理员更新。请重新加载后再修改；重新加载会丢弃本页尚未保存的内容。"}</span>}{<ConsoleButton size={"sm"} disabled={m} onClick={() => void z()}>{"重新加载最新配置"}</ConsoleButton>}</div>}{!configLoaded ? m ? <DataPanelSkeleton label="正在加载日志推送配置" rows={0} formFields={6} /> : <LoadError title="日志推送配置加载失败" message={k} onRetry={() => void z()} /> : <Fragment>{<LogExportSection title={"Kafka 连接"} description={"连接与认证信息加密保存。切换配置时，Gateway 会先验证新连接，再替换当前 Producer。"} aside={<div className={"flex items-center gap-3"}>{<ConsoleBadge tone={e.encryption_ready ? "ok" : "err"}>{e.encryption_ready ? "凭证加密已就绪" : "凭证加密未就绪"}</ConsoleBadge>}{<ConsoleToggle label={"启用推送"} checked={e.enabled} onChange={H => t({
                            ...e,
                            enabled: H.target.checked
                        })} />}</div>}>{<div className={"grid gap-4 lg:grid-cols-2"}>{<FieldLabel label={"Broker 地址"} hint={"每行或逗号分隔一个 host:port；地址中不要包含用户名或密码。"}>{<textarea rows={4} spellCheck={!1} value={r} onChange={H => s(H.target.value)} placeholder={`kafka-1.example.com:9093
kafka-2.example.com:9093`} className={"w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[12.5px] leading-5 text-[var(--ink)] transition-shadow focus:border-[var(--ink)] focus:outline-none focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)]"} />}</FieldLabel>}{<div className={"space-y-4"}>{<FieldLabel label={"Topic"}>{<ConsoleInput className={"w-full"} value={e.topic} onChange={H => t({
                                    ...e,
                                    topic: H.target.value
                                })} placeholder={"gateway.request.completed"} />}</FieldLabel>}{<div className={"flex flex-wrap gap-x-6 gap-y-2"}>{<ConsoleToggle label={"启用 TLS"} checked={e.tls_enabled} onChange={H => t({
                                    ...e,
                                    tls_enabled: H.target.checked
                                })} />}{<ConsoleToggle label={"启用 SASL"} checked={e.sasl.enabled} onChange={H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        enabled: H.target.checked
                                    }
                                })} />}</div>}{!e.tls_enabled && <div className={"mt-3 rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[12.5px] text-[var(--warn)]"}>{"TLS 已关闭，日志内容可能以明文传输；仅可用于可信隔离网络，SASL PLAIN 在此状态下禁止保存。"}</div>}</div>}</div>}{e.sasl.enabled && <div className={"mt-4 border-t border-[var(--rule)] pt-4"}>{!e.sasl.credentials_readable && e.sasl.username_configured && <div className={"mb-3 rounded border border-[var(--err)] bg-[var(--err-weak)] px-3 py-2 text-[12.5px] text-[var(--err)]"}>{"已保存的 SASL 凭证无法使用当前加密密钥读取，请重新填写用户名和密码后保存。"}</div>}{<div className={"grid gap-4 md:grid-cols-3"}>{<FieldLabel label={"SASL 机制"}>{<ConsoleSelect value={e.sasl.mechanism} onChange={H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        mechanism: H.target.value
                                    }
                                })}>{<option value={"plain"}>{"PLAIN"}</option>}{<option value={"scram-sha-256"}>{"SCRAM-SHA-256"}</option>}{<option value={"scram-sha-512"}>{"SCRAM-SHA-512"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"用户名"}>{<ConsoleInput className={"w-full"} autoComplete={"off"} value={e.sasl.username} onChange={H => t({
                                    ...e,
                                    sasl: {
                                        ...e.sasl,
                                        username: H.target.value
                                    }
                                })} />}</FieldLabel>}{<FieldLabel label={"密码"} hint={e.sasl.username.trim() !== o ? "用户名已变更，必须重新填写密码。" : e.sasl.password_configured ? "密码已配置；留空表示保持原密码。" : "密码保存后不会再次回显。"}>{<ConsoleInput className={"w-full"} type={"password"} autoComplete={"new-password"} value={i} onChange={H => a(H.target.value)} placeholder={e.sasl.password_configured ? "留空保持现有密码" : "请输入密码"} />}</FieldLabel>}</div>}</div>}{<div className={"mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--rule)] pt-3 text-[12px] text-[var(--ink-3)]"}>{<span>{"配置代次："}{e.generation}</span>}{<span>{"最近更新："}{Q0(e.updated_at)}</span>}{<span>{"测试使用已保存配置，并由实际 Gateway Runtime 发起。"}</span>}</div>}</LogExportSection>}{<LogExportSection title={"推送范围"} description={"这些开关仅决定 Kafka 是否采集对应请求，不会改变本地请求日志设置。请求开始时会固定本次使用的范围快照。"}>{<div className={"grid gap-3 md:grid-cols-3"}>{[
                        ["business", "业务请求", "/v1/messages、/v1/responses 等主要模型调用。"],
                        ["auxiliary", "辅助请求", "Count tokens、Telemetry、Session init 等派生请求。"],
                        ["moderation", "审核请求", "内容审核及其返回结果。"]
                    ].map(([H, re, ue]) => {
                        const ye = H as keyof KafkaConfig["scopes"];
                        return <div className={"flex items-start gap-3 border border-[var(--rule)] p-3 hover rounded-2xl shadow-[var(--shadow-xs)]:bg-[var(--rule-2)]"} key={H}>{<ConsoleCheckbox aria-label={re} checked={e.scopes[ye]} onChange={Me => t({
                                    ...e,
                                    scopes: {
                                        ...e.scopes,
                                        [ye]: Me.target.checked
                                    }
                                })} />}{<span>{<span className={"block text-[13px] font-medium text-[var(--ink)]"}>{re}</span>}{<span className={"mt-1 block text-[12.5px] leading-5 text-[var(--ink-3)]"}>{ue}</span>}</span>}</div>
                    })}</div>}</LogExportSection>}{<LogExportSection title={"采集模板与字段"} description={"所选字段是允许采集的最大范围。系统会强制脱敏，并可能在高负载时进一步截断，但不会采集未选择的字段。"}>{<div className={"overflow-x-auto pb-1"}>{<SegmentedControl<string> value={e.capture.profile} onChange={K} options={wre} />}</div>}{<div className={"mt-3 rounded bg-[var(--rule-2)] px-3 py-2 text-[12.5px] leading-5 text-[var(--ink-3)]"}>{e.capture.profile === "key_fields" ? "关键配置默认不采集 Messages / Input，适合排查模型、System、Tools 和响应差异。" : e.capture.profile === "full" ? "完整调用链包含对话正文，数据更敏感且体积更大，仍受强制脱敏和大小上限保护。" : "自定义模板允许按需关闭可选内容；请求类字段同时作用于入站请求和全部出站尝试。"}</div>}{<div className={"mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>{Sre.map(H => <div className={`flex items-start gap-3 border border-[var(--rule)] p-3 rounded-2xl shadow-[var(--shadow-xs)] ${e.capture.profile==="custom"?"cursor-pointer hover:bg-[var(--rule-2)]":"opacity-75"}`} key={H.key}>{<ConsoleCheckbox aria-label={H.label} checked={e.capture.fields[H.key]} disabled={e.capture.profile !== "custom"} onChange={re => P(H.key, re.target.checked)} />}{<span>{<span className={"block text-[13px] font-medium text-[var(--ink)]"}>{H.label}</span>}{<span className={"mt-1 block text-[12px] leading-4 text-[var(--ink-3)]"}>{H.description}</span>}</span>}</div>)}</div>}{<div className={"mt-5 border-t border-[var(--rule)] pt-4"}>{<div className={"flex items-center gap-2"}>{<h3 className={"text-[13px] font-medium text-[var(--ink)]"}>{"后端强制字段"}</h3>}{<ConsoleBadge tone={"mute"}>{"不可关闭"}</ConsoleBadge>}</div>}{<p className={"mt-1 text-[12px] leading-5 text-[var(--ink-3)]"}>{"用于关联、终态判断、计量和截断说明，不受模板或自动保护状态影响。"}</p>}{R.length > 0 ? <div className={"mt-3 flex flex-wrap gap-x-5 gap-y-2"}>{R.map(H => <ConsoleCheckbox label={H.label} checked={!0} disabled={!0} className={"cursor-not-allowed opacity-70"} key={H.key} />)}</div> : <div className={"mt-3 text-[12.5px] text-[var(--ink-3)]"}>{"服务端尚未返回强制字段清单。"}</div>}</div>}</LogExportSection>}{<LogExportSection title={"自动保护规则"} description={"保护由 Gateway 强制执行，不能关闭。系统按当前采集内存、发送队列和 Kafka ACK 速度自适应，不使用固定 RPM 或时间段阈值。"} aside={<ConsoleBadge tone={Are(X)}>{iP(X)}</ConsoleBadge>}>{<div className={"grid gap-3 sm:grid-cols-2 lg:grid-cols-4"}>{E6.map(H => {
                        const re = X === H.state;
                        return <div className={`rounded border p-3 ${re?"border-[var(--ink)] bg-[var(--rule-2)]":"border-[var(--rule)]"}`} key={H.state}>{<div className={"flex items-center justify-between gap-2"}>{<span className={"text-[13px] font-medium text-[var(--ink)]"}>{H.label}</span>}{re && <span className={"text-[12px] text-[var(--ink-3)]"}>{"当前"}</span>}</div>}{<p className={"mt-2 text-[12px] leading-5 text-[var(--ink-3)]"}>{H.description}</p>}</div>
                    })}</div>}{<div className={"mt-4 text-[12.5px] leading-5 text-[var(--ink-3)]"}>{"错误、阻断、断流和取消请求始终优先于成功请求。高压时可能截断正文、降低成功请求采样率或丢弃最旧成功事件； 降级信息写入事件元数据，被丢弃事件只计入运行统计和后续事件的累计指标。"}</div>}</LogExportSection>}{<LogExportSection title={"运行状态"} description={"由 Gateway Cluster 汇总，进程或容器重启后统计可能清零，不作为长期审计数据。"} aside={<ConsoleButton size={"sm"} disabled={y} onClick={() => void G()}>{y ? "刷新中…" : "刷新"}</ConsoleButton>}>{O && d && <LoadError compact className="mb-4" message={O} onRetry={() => void G()} retrying={y} />}{!d ? O ? <LoadError message={O} onRetry={() => void G()} retrying={y} /> : <DataPanelSkeleton label="正在加载日志推送运行状态" cards={7} rows={0} chartHeight={160} /> : <Fragment>{<div className={"grid grid-cols-2 overflow-hidden rounded border border-[var(--rule)] sm:grid-cols-3 lg:grid-cols-7"}>{[
                        ["运行开关", (d == null ? void 0 : d.enabled) == null ? "—" : d!.enabled ? "已启用" : "已停用"],
                        ["保护状态", iP(X)],
                        ["有效模板", d != null && d.effective_profile ? jre[d.effective_profile] ?? d.effective_profile : "—"],
                        ["成功采样率", Dre(d == null ? void 0 : d.success_sample_rate)],
                        ["队列条数", sP(d == null ? void 0 : d.queue_count)],
                        ["Kafka ACK", Ere(d == null ? void 0 : d.ack_latency_ms)],
                        ["Worker", Ore(d == null ? void 0 : d.workers)]
                    ].map(([H, re]) => <div className={"border-b border-r border-[var(--rule)] px-3 py-3 last:border-r-0 lg:border-b-0"} key={H}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{H}</div>}{<div className={"mt-1 text-[15px] tabular-nums text-[var(--ink)]"}>{re}</div>}</div>)}</div>}{<div className={"mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]"}>{<div className={"border border-[var(--rule)] p-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center justify-between gap-3 text-[12.5px]"}>{<span className={"font-medium text-[var(--ink)]"}>{"日志推送内存占用"}</span>}{<span className={"tabular-nums text-[var(--ink-2)]"}>{lp(V)}{" / "}{lp(d == null ? void 0 : d.budget_bytes)}</span>}</div>}{<div className={"mt-2 h-2 overflow-hidden rounded-full bg-[var(--rule-2)]"}>{<div className={"h-full rounded-full bg-[var(--ink)] transition-[width]"} style={{
                                    width: `${W??0}%`
                                }} />}</div>}{<div className={"mt-2 text-[12px] text-[var(--ink-3)]"}>{"采集 "}{lp(d == null ? void 0 : d.capture_bytes)}{" · 队列 "}{lp(d == null ? void 0 : d.queue_bytes)}{" · 发送中 "}{lp(d == null ? void 0 : d.inflight_bytes)}</div>}{<div className={"mt-3 grid grid-cols-4 gap-2 text-center"}>{[
                                ["已发送", d == null ? void 0 : d.sent_count],
                                ["失败", d == null ? void 0 : d.failed_count],
                                ["丢弃", d == null ? void 0 : d.dropped_count],
                                ["截断", d == null ? void 0 : d.truncated_count]
                            ].map(([H, re]) => <div key={String(H)}>{<div className={"text-[14px] tabular-nums text-[var(--ink)]"}>{sP(re)}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{H}</div>}</div>)}</div>}</div>}{<div className={"border border-[var(--rule)] p-3 text-[12.5px] rounded-2xl shadow-[var(--shadow-xs)]"}>{<dl className={"grid grid-cols-[auto_1fr] gap-x-4 gap-y-2"}>{<dt className={"text-[var(--ink-3)]"}>{"配置代次"}</dt>}{<dd className={"text-right text-[var(--ink-2)]"}>{(d == null ? void 0 : d.active_generation) ?? "—"}{" / "}{(d == null ? void 0 : d.desired_generation) ?? "—"}{L && <span className={"ml-2 text-[var(--ok)]"}>{"已生效"}</span>}</dd>}{<dt className={"text-[var(--ink-3)]"}>{"最近成功"}</dt>}{<dd className={"text-right text-[var(--ink-2)]"}>{Q0(d == null ? void 0 : d.last_success_at)}</dd>}{<dt className={"text-[var(--ink-3)]"}>{"最近失败"}</dt>}{<dd className={"text-right text-[var(--ink-2)]"}>{Q0(d == null ? void 0 : d.last_failure_at)}</dd>}</dl>}{(d == null ? void 0 : d.last_error) && <div className={"mt-3 border-t border-[var(--rule)] pt-3"}>{<div className={"text-[12px] text-[var(--err)]"}>{"最近错误"}</div>}{<p className={"mt-1 break-words leading-5 text-[var(--err)]"}>{d!.last_error}</p>}</div>}</div>}</div>}</Fragment>}</LogExportSection>}</Fragment>}</div>
}
return {LogExportPage:Pre,LogExportSection:op,LogExportToast:Tre,defaultKafkaFields:rN,fullKafkaFields:Cre,defaultKafkaConfig:N6,kafkaCaptureProfiles:wre,kafkaCaptureLabels:jre,kafkaFieldOptions:Sre,kafkaMandatoryLabels:kre,kafkaProtectionStates:E6,kafkaObject:Ll,normalizeKafkaConfig:rP,normalizeKafkaStatus:Nre,kafkaBrokers:nP,kafkaTimestamp:Q0,kafkaBytes:lp,kafkaCount:sP,kafkaLatency:Ere,kafkaRatio:Dre,kafkaWorkerCount:Ore,kafkaTone:Are,kafkaProtectionLabel:iP};
}
