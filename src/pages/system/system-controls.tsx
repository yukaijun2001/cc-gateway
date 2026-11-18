import * as p from 'react';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import type { ComponentType } from 'react';
import type { SystemField, ToastPort } from './system-types.ts';
import type { InboundModerationConfig, ModerationCategoryRule, RequestLogCategories, FreezeRule, SmtpConfig } from './system-control-types.ts';
import type { SettingRecord } from '../../api/settings.ts';
import { profileResources, settingsResources } from '../../api/extended-resources.ts';
import { ConsoleButton, ConsoleCheckbox, ConsoleToggle } from '../../components/console-buttons.tsx';
import { FieldLabel, ConsoleInput, ConsoleSelect } from '../../components/console-controls.tsx';
export function createSystemControls({PlusIcon,TrashIcon,SaveIcon}: {PlusIcon:ComponentType<{size:number}>;TrashIcon:ComponentType<{size:number}>;SaveIcon:ComponentType<{size:number}>}) {
function $h({
    fields: e,
    onToast: t,
    saveLabel: r = "保存"
}: ToastPort & {fields:SystemField[];saveLabel?:string}) {
    const [loaded, setLoaded] = p.useState(false), [loading, setLoading] = p.useState(true), [loadError, setLoadError] = p.useState<string|null>(null);
    const [s, i] = p.useState<Record<string,string>>({}), [a, o] = p.useState<Record<string,string>>({}), [u, d] = p.useState(!1), [smtpRecipient, setSmtpRecipient] = p.useState(""), [smtpStatus, setSmtpStatus] = p.useState<SmtpConfig | null>(null), [smtpClearPassword, setSmtpClearPassword] = p.useState(false), isSmtp = e.some(field => field.key === "smtp_host"), h = p.useCallback(async () => {
        setLoading(true); setLoadError(null);
        try {
            const g = isSmtp ? await settingsResources.listSmtp() : await settingsResources.list(),
                B: Record<string,string> = {};
            if (isSmtp) {
                const smtp = g as SmtpConfig;
                B.smtp_host = smtp.host ?? ""; B.smtp_port = String(smtp.port ?? 587); B.smtp_secure = smtp.secure ? "true" : "false";
                B.smtp_user = smtp.username ?? ""; B.smtp_pass = ""; B.smtp_from_name = smtp.from_name ?? ""; B.smtp_from = smtp.from ?? "";
                setSmtpStatus(smtp); setSmtpClearPassword(false); i(B); o(B); setLoaded(true); return
            }
            for (const _ of e) {
                const b = (g as SettingRecord[]).find(y => y.key === _.key);
                B[_.key] = ((b == null ? void 0 : b.value) ?? _.defaultValue ?? "") as string
            }
            i(B), o(B), setLoaded(true)
        } catch (error) { const message = error instanceof Error ? error.message : "配置读取失败"; setLoadError(message); t({ message, tone: "err" }); }
        finally { setLoading(false); }
    }, [isSmtp]);
    p.useEffect(() => {
        h()
    }, [h]);
    const m = smtpClearPassword || e.some(g => (s[g.key] ?? "") !== (a[g.key] ?? "")),
        x = async () => {
            d(!0);
            try {
                if (isSmtp) {
                    const result = await settingsResources.setSmtp({ host: s.smtp_host ?? "", port: s.smtp_port ?? "587", secure: (s.smtp_secure ?? "false") === "true", require_tls: true, username: s.smtp_user ?? "", password: s.smtp_pass ?? "", clear_password: smtpClearPassword, from_name: s.smtp_from_name ?? "", from: s.smtp_from ?? "" });
                    setSmtpStatus(result); i({ ...s, smtp_pass: "" }); o({ ...s, smtp_pass: "" });
                    t({ message: "SMTP 配置已加密保存", tone: "ok" }); await h(); return
                }
                const g = e.filter(B => (s[B.key] ?? "") !== (a[B.key] ?? ""));
                for (const B of g) await settingsResources.setValue(B.key, {
                        value: s[B.key] ?? ""
                    });
                o({
                    ...a,
                    ...Object.fromEntries(g.map(B => [B.key, s[B.key] ?? ""]))
                }), t({
                    message: "已保存",
                    tone: "ok"
                })
            } catch (g) {
                t({
                    message: g instanceof Error ? g.message : "保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        },
        testSmtp = async () => {
            d(!0);
            try {
                const result = await settingsResources.createSmtpTest({ recipient: smtpRecipient || s.smtp_from || "" });
                t({ message: result.ok ? "测试邮件已被 SMTP 服务接受（不代表已进入收件箱）" : `测试邮件失败：${result.error || result.status}`, tone: result.ok ? "ok" : "err" });
            } catch (g) { t({ message: typeof (g as {message?:unknown})?.message === "string" ? (g as {message:string}).message : "测试邮件失败", tone: "err" }); }
            finally { d(!1); }
        };
    if (!loaded) return loadError && !loading ? <LoadError message={loadError} onRetry={() => void h()} /> : <DataPanelSkeleton label="正在读取配置" rows={0} formFields={e.length} />;
    return <div className={"border border-[var(--rule)] p-4 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex flex-wrap items-end gap-4"}>{e.map(g => <FieldLabel label={g.label} hint={g.hint} className={g.className ?? "w-[240px]"} key={g.key}>{g.type === "select" ? <ConsoleSelect value={s[g.key] ?? ""} onChange={B => i({
                        ...s,
                        [g.key]: B.target.value
                    })} disabled={u}>{(g.options ?? []).map(B => <option value={B.value} key={B.value}>{B.label}</option>)}</ConsoleSelect> : <ConsoleInput type={g.type === "password" ? "password" : "text"} autoComplete={g.type === "password" ? "new-password" : "off"} value={s[g.key] ?? ""} onChange={B => i({
                        ...s,
                        [g.key]: B.target.value
                    })} disabled={u} placeholder={g.placeholder} />}</FieldLabel>)}</div>}{isSmtp && <div className={"flex flex-wrap items-end gap-3"}>{<FieldLabel label={"测试收件地址"} className={"w-[280px]"}>{<ConsoleInput type={"email"} value={smtpRecipient} onChange={event => setSmtpRecipient(event.target.value)} placeholder={"留空则发送到发件人地址"} />}</FieldLabel>}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{smtpStatus?.credentials_readable === false ? "SMTP 密码无法解密，请检查部署密钥或重新输入密码。" : smtpStatus?.password_configured ? "SMTP 密码已加密配置；密码框留空表示保留原密码。" : "未设置 SMTP 密码。"}</span>}{<ConsoleToggle label={"清除密码（须同时清空用户名）"} checked={smtpClearPassword} disabled={u} onChange={event => setSmtpClearPassword(event.target.checked)} />}{<ConsoleButton disabled={u || !smtpStatus?.configured || m} onClick={() => void testSmtp()}>{"测试邮件"}</ConsoleButton>}</div>}{<div className={"flex justify-end"}>{<ConsoleButton variant={"primary"} disabled={u || !m} onClick={x}>{u ? "保存中…" : r}</ConsoleButton>}</div>}</div>
}
const T6 = ["harassment", "harassment/threatening", "hate", "hate/threatening", "illicit", "illicit/violent", "self-harm", "self-harm/intent", "self-harm/instructions", "sexual", "sexual/minors", "violence", "violence/graphic"],
    P6: Record<string,ModerationCategoryRule> = Object.fromEntries(T6.map(e => [e, {
        action: e === "violence" ? "log" : "block",
        threshold: null
    }])),
    _P: InboundModerationConfig = {
        enabled: !1,
        api_base_url: "https://api.openai.com",
        model: "omni-moderation-latest",
        endpoint: "/v1/moderations",
        has_api_key: !1,
        api_key_mask: null,
        policy_mode: "category_rules",
        contextual_relaxation_enabled: !0,
        category_rules: P6,
        updated_at: null
    };
function Bne({
    onToast: e
}: ToastPort) {
    const [loaded, setLoaded] = p.useState(false), [loadError, setLoadError] = p.useState<string|null>(null);
    const [t, r] = p.useState(_P), [s, i] = p.useState(_P), [a, o] = p.useState(""), [u, d] = p.useState(!1), [h, m] = p.useState(!0), [x, g] = p.useState(!1), B = p.useCallback(async () => {
        m(!0);
        try {
            const j = await settingsResources.listInboundModeration();
            r(j), i(j), o(""), d(!1), setLoaded(true), setLoadError(null)
        } catch (j) {
            setLoadError(j instanceof Error ? j.message : '审核配置加载失败');
            e({
                message: j instanceof Error ? j.message : "审核配置加载失败",
                tone: "err"
            })
        } finally {
            m(!1)
        }
    }, [e]);
    p.useEffect(() => {
        B()
    }, [B]);
    if (!loaded) return loadError && !h ? <LoadError title="审核配置加载失败" message={loadError} onRetry={() => void B()} /> : <DataPanelSkeleton label="正在读取审核配置" rows={0} formFields={6} />;
    const _ = t.enabled !== s.enabled || t.api_base_url !== s.api_base_url || t.model !== s.model || t.endpoint !== s.endpoint || t.policy_mode !== s.policy_mode || t.contextual_relaxation_enabled !== s.contextual_relaxation_enabled || JSON.stringify(t.category_rules) !== JSON.stringify(s.category_rules) || a.trim().length > 0 || u,
        b = async () => {
            g(!0);
            try {
                const j = await settingsResources.setInboundModeration({
                        enabled: t.enabled,
                        api_base_url: t.api_base_url,
                        model: t.model,
                        endpoint: t.endpoint,
                        policy_mode: t.policy_mode,
                        contextual_relaxation_enabled: t.contextual_relaxation_enabled,
                        category_rules: t.category_rules,
                        api_key: a,
                        clear_api_key: u
                    });
                r(j), i(j), o(""), d(!1), e({
                    message: j.gateway_reload_notified === !1 ? "审核配置已保存；worker 广播失败，将由短缓存自动刷新" : "审核配置已保存并广播到所有 worker",
                    tone: j.gateway_reload_notified === !1 ? "err" : "ok"
                })
            } catch (j) {
                e({
                    message: j instanceof Error ? j.message : "审核配置保存失败",
                    tone: "err"
                })
            } finally {
                g(!1)
            }
        }, y = (j: string, k: Partial<ModerationCategoryRule>) => {
            r(D => ({
                ...D,
                category_rules: {
                    ...D.category_rules,
                    [j]: {
                        ...D.category_rules[j]!,
                        ...k
                    }
                }
            }))
        };
    return <section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"进入请求审核"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"在选择上游账号前调用兼容 OpenAI Moderation 的接口。默认 OpenAI，API Key 默认留空；配置由数据库统一保存并广播给所有 worker。"}</p>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"仅审核 user 文本，以及 tool_result、搜索结果中的文本；图片、文档、文件、音视频等非文本内容不发送到审核服务，也不会阻断请求。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 space-y-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleCheckbox label={"启用进入请求审核"} checked={t.enabled} disabled={h || x} onChange={j => r({
                    ...t,
                    enabled: j.target.checked
                })} />}{<div className={"flex flex-wrap items-end gap-4"}>{<FieldLabel label={"API Base URL"} className={"w-[300px]"}>{<ConsoleInput value={t.api_base_url} disabled={h || x} placeholder={"https://api.openai.com"} onChange={j => r({
                            ...t,
                            api_base_url: j.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"审核端点"} hint={"相对于 Base URL 的路径"} className={"w-[220px]"}>{<ConsoleInput value={t.endpoint} disabled={h || x} placeholder={"/v1/moderations"} onChange={j => r({
                            ...t,
                            endpoint: j.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"审核模型"} className={"w-[250px]"}>{<ConsoleInput value={t.model} disabled={h || x} placeholder={"omni-moderation-latest"} onChange={j => r({
                            ...t,
                            model: j.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"API Key"} hint={s.has_api_key ? `已配置 ${s.api_key_mask??"••••••••"}；留空保持不变` : "尚未配置"} className={"w-[280px]"}>{<ConsoleInput type={"password"} autoComplete={"new-password"} value={a} disabled={h || x || u} placeholder={s.has_api_key ? "留空保持现有 Key" : "sk-…"} onChange={j => {
                            o(j.target.value), j.target.value && d(!1)
                        }} />}</FieldLabel>}</div>}{<div className={"border-t border-[var(--rule)] pt-4 space-y-4"}>{<div className={"flex flex-wrap items-end gap-4"}>{<FieldLabel label={"分类策略"} className={"w-[260px]"}>{<ConsoleSelect value={t.policy_mode} disabled={h || x} onChange={j => r({
                                ...t,
                                policy_mode: j.target.value
                            })}>{<option value={"category_rules"}>{"网关分类规则"}</option>}{<option value={"provider_flagged"}>{"完全跟随上游 flagged"}</option>}</ConsoleSelect>}</FieldLabel>}{<ConsoleCheckbox label={"历史工具与搜索结果仅执行高风险分类"} checked={t.contextual_relaxation_enabled} disabled={h || x || t.policy_mode !== "category_rules"} onChange={j => r({
                            ...t,
                            contextual_relaxation_enabled: j.target.checked
                        })} />}</div>}{t.policy_mode === "category_rules" && <div className={"overflow-x-auto border border-[var(--rule)] rounded"}>{<table className={"w-full min-w-[720px] text-[13px]"}>{<thead className={"bg-[var(--rule-2)] text-[var(--ink-2)]"}>{<tr>{<th className={"text-left font-medium px-3 py-2"}>{"分类"}</th>}{<th className={"text-left font-medium px-3 py-2 w-[180px]"}>{"命中动作"}</th>}{<th className={"text-left font-medium px-3 py-2 w-[240px]"}>{"分数阈值"}</th>}</tr>}</thead>}{<tbody>{T6.map(j => {
                                const k = (t.category_rules[j] ?? P6[j])!;
                                return <tr className={"border-t border-[var(--rule)]"} key={j}>{<td className={"px-3 py-2 text-[var(--ink)]"}>{j}</td>}{<td className={"px-3 py-2"}>{<ConsoleSelect value={k.action} disabled={h || x} onChange={D => y(j, {
                                                action: D.target.value
                                            })}>{<option value={"block"}>{"阻断"}</option>}{<option value={"log"}>{"仅记录"}</option>}</ConsoleSelect>}</td>}{<td className={"px-3 py-2"}>{<ConsoleInput type={"number"} min={"0"} max={"1"} step={"0.01"} value={k.threshold ?? ""} disabled={h || x || k.action === "log"} placeholder={"留空使用上游分类结果"} onChange={D => y(j, {
                                                threshold: D.target.value === "" ? null : Number(D.target.value)
                                            })} />}</td>}</tr>
                            })}</tbody>}</table>}</div>}</div>}{<div className={"flex flex-wrap justify-between items-center gap-3"}>{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"审核日志保存网关判定和白名单化的审核上游响应，不保存审核原文、未知响应字段或 API Key。"}</div>}{<div className={"flex items-center gap-2"}>{s.has_api_key && <ConsoleButton variant={"default"} disabled={h || x} onClick={() => {
                            d(!u), o("")
                        }}>{u ? "取消清除 Key" : "清除 Key"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={h || x || !_} onClick={b}>{x ? "保存中…" : "保存审核配置"}</ConsoleButton>}</div>}</div>}</div>}</section>
}
const yP: RequestLogCategories = {
    record_derived_requests: !0,
    record_moderation_requests: !0,
    record_message_requests: !0,
    updated_at: null
};
function _ne({
    onToast: e
}: ToastPort) {
    const [loadError, setLoadError] = p.useState<string|null>(null);
    const [t, r] = p.useState(yP), [s, i] = p.useState(yP), [a, o] = p.useState(!0), [u, d] = p.useState(!1), [h, m] = p.useState(!1), x = p.useCallback(async () => {
        o(!0);
        try {
            const _ = await settingsResources.listRequestLogCategories();
            r(_), i(_), m(!0), setLoadError(null)
        } catch (_) {
            setLoadError(_ instanceof Error ? _.message : '日志类别设置加载失败');
            e({
                message: _ instanceof Error ? _.message : "日志类别设置加载失败",
                tone: "err"
            })
        } finally {
            o(!1)
        }
    }, [e]);
    p.useEffect(() => {
        x()
    }, [x]);
    if (!h) return loadError && !a ? <LoadError message={loadError} onRetry={() => void x()} /> : <DataPanelSkeleton label="正在读取日志类别设置" rows={0} formFields={3} />;
    const g = t.record_derived_requests !== s.record_derived_requests || t.record_moderation_requests !== s.record_moderation_requests || t.record_message_requests !== s.record_message_requests,
        B = async () => {
            if (!h) {
                e({
                    message: "日志类别设置未加载，禁止保存",
                    tone: "err"
                });
                return
            }
            d(!0);
            try {
                const _ = await settingsResources.setRequestLogCategories({
                        record_derived_requests: t.record_derived_requests,
                        record_moderation_requests: t.record_moderation_requests,
                        record_message_requests: t.record_message_requests
                    });
                r(_), i(_), e({
                    message: _.gateway_reload_notified === !1 ? "日志类别已保存；worker 广播失败，将由短缓存自动刷新" : "日志类别已保存并广播到所有 worker",
                    tone: _.gateway_reload_notified === !1 ? "err" : "ok"
                })
            } catch (_) {
                e({
                    message: _ instanceof Error ? _.message : "日志类别设置保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        };
    return <div className={"border border-[var(--rule)] p-4 space-y-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex flex-wrap items-center gap-x-6 gap-y-3"}>{<div className={"flex items-center gap-1.5"}>{<ConsoleCheckbox label={"记录派生请求"} checked={t.record_derived_requests} disabled={a || u || !h} onChange={_ => r({
                        ...t,
                        record_derived_requests: _.target.checked
                    })} />}{<details className={"relative"}>{<summary className={"list-none cursor-pointer w-5 h-5 rounded-full border border-[var(--rule)] text-[12.5px] text-center leading-[18px] text-[var(--ink-3)]"}>{"?"}</summary>}{<div className={"absolute z-40 left-0 mt-2 w-[560px] max-w-[85vw] max-h-[65vh] overflow-y-auto border border-[var(--rule)] bg-[var(--surface)] p-3 text-[12.5px] text-[var(--ink-2)] shadow-lg rounded-2xl"}>{<div className={"font-medium text-[var(--ink)] mb-1.5"}>{"派生请求完整类型"}</div>}{<div className={"text-[12px] text-[var(--ink-3)] mt-2 mb-1"}>{"[outbound] event_batch · event_logging_batch"}</div>}{<div className={"grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 pl-2"}>{["tengu_started", "tengu_startup_telemetry", "tengu_startup_manual_model_config", "tengu_api_before_normalize", "tengu_api_after_normalize", "tengu_tool_search_mode_decision", "tengu_sysprompt_boundary_found", "tengu_sysprompt_missing_boundary_marker", "tengu_sysprompt_block", "tengu_api_cache_breakpoints", "tengu_api_query", "tengu_api_success", "tengu_startup_v2", "tengu_oauth_start", "tengu_oauth_auth_code_received", "tengu_oauth_success", "tengu_identity_fetched"].map(_ => <code key={_}>{_}</code>)}</div>}{<div className={"text-[12px] text-[var(--ink-3)] mt-3 mb-1"}>{"[outbound] session_init · endpoint / profile"}</div>}{<ul className={"list-disc pl-5 space-y-1"}>{<li>{<code>{"/api/eval/*"}</code>}{" · "}{<code>{"session_init:/api/eval/*"}</code>}</li>}{<li>{<code>{"/api/oauth/account/settings"}</code>}{" · "}{<code>{"session_init:/api/oauth/account/settings"}</code>}</li>}{<li>{<code>{"/api/claude_code_grove"}</code>}{" · "}{<code>{"session_init:/api/claude_code_grove"}</code>}</li>}{<li>{<code>{"/api/claude_cli/bootstrap"}</code>}{" · "}{<code>{"session_init:/api/claude_cli/bootstrap"}</code>}</li>}{<li>{<code>{"/api/claude_code_penguin_mode"}</code>}{" · "}{<code>{"session_init:/api/claude_code_penguin_mode"}</code>}</li>}{<li>{<code>{"/v1/mcp_servers"}</code>}{" · "}{<code>{"session_init:/v1/mcp_servers"}</code>}</li>}{<li>{<code>{"/mcp-registry/v0/servers"}</code>}{" · "}{<code>{"session_init:/mcp-registry/v0/servers"}</code>}</li>}</ul>}{<div className={"text-[12px] text-[var(--ink-3)] mt-3 mb-1"}>{"其他派生请求"}</div>}{<ul className={"list-disc pl-5 space-y-1"}>{<li>{<code>{"/v1/messages/count_tokens"}</code>}{"：Haiku probe、compact 预估、通用 token 计数"}</li>}</ul>}</div>}</details>}</div>}{<ConsoleCheckbox label={"记录审核请求"} checked={t.record_moderation_requests} disabled={a || u || !h} onChange={_ => r({
                    ...t,
                    record_moderation_requests: _.target.checked
                })} />}{<ConsoleCheckbox label={"记录 message 请求"} checked={t.record_message_requests} disabled={a || u || !h} onChange={_ => r({
                    ...t,
                    record_message_requests: _.target.checked
                })} />}{<ConsoleButton variant={"primary"} disabled={a || u || !h || !g} onClick={B}>{u ? "保存中…" : "保存记录范围"}</ConsoleButton>}{!a && !h && <ConsoleButton variant={"default"} disabled={u} onClick={x}>{"重新加载"}</ConsoleButton>}</div>}{<p className={"text-[12.5px] text-[var(--ink-3)]"}>{"Message 包含所有外部入站 "}{<code>{"/v1/messages"}</code>}{" 请求（"}{<code>{"/count_tokens"}</code>}{" 除外）；关闭后由网关在系统层面跳过对应日志写入，不只是隐藏管理页面中的记录。"}</p>}{<p className={"text-[12.5px] text-[var(--ink-3)]"}>{"审核请求开关同时控制 "}{<code>{"request_logs"}</code>}{" 中脱敏的 "}{<code>{"/v1/moderations"}</code>}{" 上游调用和专用审核结果；不会保存审核原文、Authorization 或未知上游字段，详情模式可保存白名单化审核结果。"}</p>}</div>
}
function yne() {
    const [e, t] = p.useState(""), [r, s] = p.useState<string | null>(null), [i, a] = p.useState(!1), [o, u] = p.useState(""), d = Array.from(e.trim()).length, h = d > 20 || /[\r\n\u0000-\u001f\u007f]/.test(e);
    const [revision, setRevision] = p.useState(0), [loading, setLoading] = p.useState(true);
    p.useEffect(() => {
        let x = !0;
        setLoading(true);
        return settingsResources.listConsoleIdentifier().then(g => {
            x && (t(g.value), s(g.value))
        }).catch(() => {
            x && u("标识加载失败，请刷新页面重试")
        }).finally(() => { if (x) setLoading(false); }), () => {
            x = !1
        }
    }, [revision]);
    const m = async () => {
        if (!(h || r === null)) {
            a(!0);
            try {
                const x = await settingsResources.setConsoleIdentifier({
                        value: e.trim()
                    });
                t(x.value), s(x.value), u("已保存"), window.dispatchEvent(new Event("console-identifier-updated"))
            } catch (x) {
                u(x instanceof Error ? x.message : "保存失败")
            } finally {
                a(!1)
            }
        }
    };
    if (r === null) return o && !loading ? <LoadError title="控制台标识加载失败" message={o} onRetry={() => setRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在读取控制台标识" rows={0} formFields={1} />;
    return <section className={"space-y-3"}>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"控制台标识"}</h2>}{<div className={"border border-[var(--rule)] p-4 space-y-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<FieldLabel label={"标识"} hint={"替换浏览器标签上的 Claude。最多 20 个字符，留空则仍显示 Claude。"}>{<ConsoleInput value={e} disabled={i || r === null} onChange={x => t(x.target.value)} aria-invalid={h} />}</FieldLabel>}{<p className={`text-[13px] ${h?"text-destructive":"text-muted-foreground"}`}>{d}{"/20"}{h ? " · 请输入不超过 20 个字符的单行文本" : ""}</p>}{<ConsoleButton onClick={() => void m()} disabled={i || h || r === null || e.trim() === r}>{"保存"}</ConsoleButton>}{o && <p role={"status"} className={"text-[13px]"}>{o}</p>}</div>}</section>
}
const bP = "upstream_error_freeze_rules",
    r1 = 50,
    n1 = 10080,
    bne: FreezeRule[] = [{
        id: "anthropic-safeguards-flagged",
        name: "Safeguards flagged",
        match: "Output blocked by content filtering policy",
        cooldownMinutes: 1,
        enabled: !0
    }];
function nf() {
    return bne.map(e => ({
        ...e
    }))
}
function CP(e: unknown): FreezeRule[] {
    if (!e) return nf();
    try {
        const t: unknown = JSON.parse(e as string);
        if (!Array.isArray(t)) return nf();
        const r = t.filter(s => s && typeof s == "object" && typeof s.id == "string" && typeof s.name == "string" && typeof s.match == "string" && Number.isInteger(s.cooldownMinutes) && typeof s.enabled == "boolean");
        return r.length === t.length ? r : nf()
    } catch {
        return nf()
    }
}
function Cne() {
    return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
}
function wne({
    onToast: e
}: ToastPort) {
    const [loaded, setLoaded] = p.useState(false), [loadError, setLoadError] = p.useState<string|null>(null);
    const [t, r] = p.useState(nf), [s, i] = p.useState(nf), [a, o] = p.useState<string | null>(null), [u, d] = p.useState(!0), [h, m] = p.useState(!1), x = p.useCallback(async () => {
        d(!0);
        try {
            const j = (await settingsResources.list()).find(D => D.key === bP),
                k = CP(j == null ? void 0 : j.value);
            r(k), i(k), o((j == null ? void 0 : j.updated_at) ?? null), setLoaded(true), setLoadError(null)
        } catch (y) {
            setLoadError(y instanceof Error ? y.message : '上游错误冻结规则加载失败');
            e({
                message: y instanceof Error ? y.message : "上游错误冻结规则加载失败",
                tone: "err"
            })
        } finally {
            d(!1)
        }
    }, [e]);
    p.useEffect(() => {
        x()
    }, [x]);
    if (!loaded) return loadError && !u ? <LoadError message={loadError} onRetry={() => void x()} /> : <DataPanelSkeleton label="正在读取冻结规则" columns={5} rows={4} />;
    const g = JSON.stringify(t) !== JSON.stringify(s),
        B = (y: string, j: Partial<FreezeRule>) => {
            r(k => k.map(D => D.id === y ? {
                ...D,
                ...j
            } : D))
        },
        _ = () => {
            if (t.length >= r1) {
                e({
                    message: `最多配置 ${r1} 条上游错误冻结规则`,
                    tone: "err"
                });
                return
            }
            r(y => [...y, {
                id: Cne(),
                name: "自定义规则",
                match: "",
                cooldownMinutes: 1,
                enabled: !0
            }])
        },
        b = async () => {
            const y = t.find(j => j.name.trim() === "" || j.match.trim() === "" || !Number.isInteger(j.cooldownMinutes) || j.cooldownMinutes < 1 || j.cooldownMinutes > n1);
            if (y) {
                e({
                    message: `规则“${y.name||"未命名"}”需要填写匹配文本，冻结分钟数必须为 1-${n1} 的整数`,
                    tone: "err"
                });
                return
            }
            m(!0);
            try {
                const j = t.map(O => ({
                        ...O,
                        name: O.name.trim(),
                        match: O.match.trim()
                    })),
                    k = await settingsResources.setValue(bP, {
                            value: JSON.stringify(j)
                        }),
                    D = CP(k.value);
                r(D), i(D), o(k.updated_at ?? null), e({
                    message: "上游错误冻结规则已保存，Gateway 最迟 10 秒内生效",
                    tone: "ok"
                })
            } catch (j) {
                e({
                    message: j instanceof Error ? j.message : "上游错误冻结规则保存失败",
                    tone: "err"
                })
            } finally {
                m(!1)
            }
        };
    return <section className={"space-y-3"}>{<div className={"flex flex-wrap items-end justify-between gap-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"上游错误冻结规则"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"匹配上游错误返回后冻结对应 OAuth 账号，并同步数据库、Redis 和全部 Gateway worker。"}</p>}</div>}{<ConsoleButton onClick={_} disabled={u || h || t.length >= r1}>{<PlusIcon size={14} />}{"新增规则"}</ConsoleButton>}</div>}{<div className={"border border-[var(--rule)] rounded overflow-x-auto"}>{<table className={"w-full min-w-[900px] text-[13px]"}>{<thead className={"bg-[var(--rule-2)] text-[var(--ink-2)]"}>{<tr>{<th className={"text-left font-medium px-3 py-2 w-[90px]"}>{"启用"}</th>}{<th className={"text-left font-medium px-3 py-2 w-[220px]"}>{"规则名称"}</th>}{<th className={"text-left font-medium px-3 py-2"}>{"上游错误包含文本"}</th>}{<th className={"text-left font-medium px-3 py-2 w-[150px]"}>{"冻结分钟"}</th>}{<th className={"w-[54px]"} aria-label={"操作"} />}</tr>}</thead>}{<tbody>{t.map(y => <tr className={"border-t border-[var(--rule)]"} key={y.id}>{<td className={"px-3 py-2"}>{<ConsoleCheckbox checked={y.enabled} disabled={u || h} aria-label={`启用 ${y.name}`} onChange={j => B(y.id, {
                                    enabled: j.target.checked
                                })} />}</td>}{<td className={"px-3 py-2"}>{<ConsoleInput value={y.name} maxLength={80} disabled={u || h} onChange={j => B(y.id, {
                                    name: j.target.value
                                })} />}</td>}{<td className={"px-3 py-2"}>{<ConsoleInput className={"w-full font-mono"} value={y.match} maxLength={500} disabled={u || h} placeholder={"上游 error.message 中的稳定文本"} onChange={j => B(y.id, {
                                    match: j.target.value
                                })} />}</td>}{<td className={"px-3 py-2"}>{<ConsoleInput className={"w-full"} type={"number"} min={"1"} max={n1} step={"1"} value={y.cooldownMinutes} disabled={u || h} onChange={j => B(y.id, {
                                    cooldownMinutes: Number(j.target.value)
                                })} />}</td>}{<td className={"px-2 py-2 text-right"}>{<ConsoleButton variant={"ghost"} size={"sm"} className={"text-[var(--err)]"} title={`删除 ${y.name}`} aria-label={`删除 ${y.name}`} disabled={u || h} onClick={() => r(j => j.filter(k => k.id !== y.id))}>{<TrashIcon size={14} />}</ConsoleButton>}</td>}</tr>)}{!u && t.length === 0 && <tr className={"border-t border-[var(--rule)]"}>{<td colSpan={5} className={"px-3 py-8 text-center text-[var(--ink-3)]"}>{"当前未配置规则"}</td>}</tr>}</tbody>}</table>}</div>}{<div className={"flex flex-wrap items-center justify-between gap-3"}>{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{a ? `上次更新 ${new Date(a).toLocaleString()}` : "当前使用内置默认规则"}</div>}{<ConsoleButton variant={"primary"} disabled={u || h || !g} onClick={b}>{<SaveIcon size={14} />}{h ? "保存中…" : "保存规则"}</ConsoleButton>}</div>}</section>
}
const wP = "outbound_proxy_auth_failover_enabled";
function twoFactor({onToast}: ToastPort) {
    const [enabled, setEnabled] = p.useState(false), [saved, setSaved] = p.useState(false), [busy, setBusy] = p.useState(true), [enrollment, setEnrollment] = p.useState<{qr_code:string;secret:string}|null>(null), [enrollmentBusy, setEnrollmentBusy] = p.useState(false);
    const [loaded, setLoaded] = p.useState(false), [loadError, setLoadError] = p.useState<string|null>(null), [revision, setRevision] = p.useState(0);
    p.useEffect(() => { let active = true; setBusy(true); settingsResources.list().then(rows => { if (!active) return; const row = rows.find(item => item.key === 'two_factor_enabled'); const value = row?.value === true || String(row?.value).toLowerCase() === 'true'; setEnabled(value); setSaved(value); setLoaded(true); setLoadError(null); }).catch(() => { if (active) { setLoadError('2FA 配置读取失败'); onToast({message:'2FA 配置读取失败',tone:'err'}); } }).finally(() => { if (active) setBusy(false); }); return () => { active = false; }; }, [onToast, revision]);
    const save = async () => { setBusy(true); try { const row = await settingsResources.setValue('two_factor_enabled', {value: enabled ? 'true' : 'false'}); const value = row.value === true || String(row.value).toLowerCase() === 'true'; setEnabled(value); setSaved(value); setEnrollment(null); onToast({message: value ? 'TOTP 2FA 已开启' : 'TOTP 2FA 已关闭', tone:'ok'}); } catch (error) { onToast({message:error instanceof Error ? error.message : '2FA 保存失败',tone:'err'}); } finally { setBusy(false); } };
    const showEnrollment = async () => { setEnrollmentBusy(true); try { setEnrollment(await profileResources.twoFactorEnrollment()); } catch (error) { onToast({message:error instanceof Error ? error.message : '二维码读取失败',tone:'err'}); } finally { setEnrollmentBusy(false); } };
    if (!loaded) return loadError && !busy ? <LoadError message={loadError} onRetry={() => setRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在读取 2FA 配置" rows={0} formFields={2} />;
    return <section className="space-y-3"><div><h2 className="font-semibold tracking-tight text-[18px] text-[var(--ink)]">二次验证（Authenticator）</h2><p className="text-[12.5px] text-[var(--ink-3)] mt-0.5">开启后，管理员和用户首次密码登录会进入绑定流程，之后必须输入 Authenticator 的 6 位动态验证码。不会发送邮箱验证码。</p></div><div className="border border-[var(--rule)] p-4 flex flex-wrap items-center gap-4 rounded-2xl shadow-[var(--shadow-xs)]"><ConsoleCheckbox label="启用 TOTP 二次验证" checked={enabled} disabled={busy} onChange={event => setEnabled(event.target.checked)} /><span className="text-[12.5px] text-[var(--ink-3)]">{busy ? '读取中…' : saved ? '当前已启用' : '当前已关闭'}</span><ConsoleButton variant="primary" disabled={busy || enabled === saved} onClick={() => void save()}>保存 2FA 设置</ConsoleButton>{saved && <ConsoleButton variant="default" disabled={enrollmentBusy} onClick={() => void showEnrollment()}>{enrollmentBusy ? '读取二维码…' : '显示绑定二维码'}</ConsoleButton>}</div>{enrollment && <div className="border border-[var(--rule)] p-4 flex flex-wrap items-start gap-4 bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-xs)]"><img src={enrollment.qr_code} alt="Authenticator 绑定二维码" className="w-[240px] h-[240px]" /><div className="max-w-[420px] space-y-2"><p className="text-[13px] text-[var(--ink-2)]">用第二部手机的 Authenticator 扫描此二维码。原手机上的动态验证码不会失效。</p><p className="text-[12px] font-mono break-all text-[var(--ink-3)]">手动密钥：{enrollment.secret}</p><p className="text-[12.5px] text-[var(--err)]">请只在受控环境展示，绑定完成后关闭此页面。</p></div></div>}</section>
}
function jne({
    onToast: e
}: ToastPort) {
    const [t, r] = p.useState(!1), [s, i] = p.useState<boolean | null>(null), [a, o] = p.useState(!1), [u, d] = p.useState(!1);
    const [revision, setRevision] = p.useState(0);
    p.useEffect(() => {
        let m = !0;
        d(false);
        return settingsResources.list().then(x => {
            var B;
            if (!m) return;
            const g = ((B = x.find(_ => _.key === wP)) == null ? void 0 : B.value) === "true";
            r(g), i(g)
        }).catch(() => {
            m && d(!0)
        }), () => {
            m = !1
        }
    }, [revision]);
    async function h() {
        o(!0);
        try {
            const m = await settingsResources.setValue(wP, {
                    value: t
                });
            i(m.value === "true"), r(m.value === "true"), e({
                message: "代理自动切换设置已保存",
                tone: "ok"
            })
        } catch {
            e({
                message: "保存失败，请重试",
                tone: "err"
            })
        } finally {
            o(!1)
        }
    }
    if (s === null) return u ? <LoadError title="代理自动切换设置加载失败" onRetry={() => setRevision(value => value + 1)} /> : <DataPanelSkeleton label="正在读取代理自动切换设置" rows={0} formFields={1} />;
    return <section className={"space-y-3"}>{<div>{<h2 className={"font-semibold tracking-tight text-[18px] text-[var(--ink)]"}>{"代理认证失败自动切换"}</h2>}{<p className={"text-[12.5px] text-[var(--ink-3)] mt-0.5"}>{"后台确认代理出现 HTTP 407 或 SOCKS 认证失败时，为绑定账号切换到有使用权限、未满额且检测通过的代理。 账号认证失效不会触发切换；没有可用代理时保留原绑定，等待恢复。"}</p>}</div>}{<div className={"border border-[var(--rule)] p-4 flex flex-wrap items-center gap-4 rounded-2xl shadow-[var(--shadow-xs)]"}>{<ConsoleCheckbox label={"开启自动切换"} checked={t} onChange={m => r(m.target.checked)} disabled={a || s === null} />}{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{u ? "读取失败，请刷新页面" : s === null ? "读取中…" : `当前：${s?"已开启":"已关闭"}`}{s !== null && " · 同一账号两次自动切换至少间隔 10 分钟"}</span>}{<ConsoleButton variant={"primary"} disabled={a || s === null || s === t} onClick={h}>{a ? "保存中…" : "保存"}</ConsoleButton>}</div>}{<p className={"text-[12.5px] text-[var(--ink-3)]"}>{"关闭后停止自动更换绑定。代理冷却结束后仍会自动检测，检测通过即恢复使用；此检测不依赖主动刷新开关。"}</p>}</section>
}
return {SettingsFields:$h,moderationCategoryNames:T6,defaultModerationCategoryRules:P6,defaultInboundModeration:_P,InboundModerationSettings:Bne,defaultRequestLogCategories:yP,RequestLogCategorySettings:_ne,ConsoleIdentifierSettings:yne,freezeRuleSetting:bP,maxFreezeRules:r1,maxFreezeMinutes:n1,builtinFreezeRules:bne,defaultFreezeRules:nf,parseFreezeRules:CP,newFreezeRuleId:Cne,FreezeRuleSettings:wne,proxyFailoverSetting:wP,ProxyFailoverSettings:jne,twoFactor};
}
