import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { Fragment } from 'react';
import { useSearchParams as Ud } from 'react-router-dom';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { GroupRecord } from '../../api/groups.ts';
import type { AlertRule, AlertChannel, AlertDelivery, AlertSummary, AlertRuleDraft, AlertChannelDraft, AlertChannelPayload, AlertToast } from './alert-types.ts';
import { alertsResources } from '../../api/extended-resources.ts';
import { groupResources } from '../../api/resources.ts';
import { ConsoleButton, ConsoleCheckbox, ConsoleToggle } from '../../components/console-buttons.tsx';
import { SegmentedControl, FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
export function createAlertsPage() {
const tne = [{
        value: "active",
        label: "当前告警"
    }, {
        value: "rules",
        label: "告警规则"
    }, {
        value: "channels",
        label: "通知渠道"
    }, {
        value: "deliveries",
        label: "投递记录"
    }],
    rne: Record<string,string> = {
        available_accounts: "可用账号数",
        rpm: "RPM"
    },
    e1: Record<string,string> = {
        standard: "标准 Webhook",
        bark: "Bark",
        wecom: "企业微信机器人",
        feishu: "飞书机器人",
        custom: "自定义 JSON",
        email: "邮件 (SMTP)"
    },
    o_: Record<string,{headers:string;body:string}> = {
        standard: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "event_id": "{{event_id}}",
  "event": "{{event_type}}",
  "title": "{{alert_title}}",
  "content": "{{alert_content}}",
  "severity": "{{severity}}",
  "scope": "{{scope_name}}",
  "current_value": "{{current_value}}",
  "threshold": "{{threshold}}",
  "alert_url": "{{alert_url}}"
}`
        },
        bark: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "title": "{{alert_title}}",
  "body": "{{alert_content}}",
  "group": "2Coding 告警",
  "url": "{{alert_url}}"
}`
        },
        wecom: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "msgtype": "text",
  "text": {
    "content": "{{alert_title}}\\n{{alert_content}}"
  }
}`
        },
        feishu: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "msg_type": "text",
  "content": {
    "text": "{{alert_title}}\\n{{alert_content}}"
  }
}`
        },
        custom: {
            headers: `{
  "Content-Type": "application/json"
}`,
            body: `{
  "title": "{{alert_title}}",
  "content": "{{alert_content}}"
}`
        }
    },
    mP: AlertRuleDraft = {
        name: "",
        metric: "available_accounts",
        scope_type: "all",
        scope_id: "",
        operator: "lt",
        threshold: "2",
        duration_seconds: "120",
        severity: "warning",
        channel_ids: [],
        enabled: !0
    },
    pP: AlertChannelDraft = {
        name: "",
        preset: "standard",
        url: "",
        headers: o_.standard!.headers,
        body_template: o_.standard!.body,
        enabled: !0
    },
    nne = {
        normal: 0,
        pending: 0,
        firing: 0,
        unacknowledged: 0,
        data_unavailable: 0,
        failed_deliveries: 0
    };
function OB(e: unknown): Record<string, unknown> | null {
    return e && typeof e == "object" && !Array.isArray(e) ? e as Record<string,unknown> : null
}
function Fh<Row>(e: unknown, t: string[]): Row[] {
    if (Array.isArray(e)) return e;
    const r = OB(e);
    if (!r) return [];
    for (const s of t)
        if (Array.isArray(r[s])) return r[s] as Row[];
    return []
}
function sne(e: string | null) {
    return e === "active" || e === "rules" || e === "channels" || e === "deliveries"
}
function t1(e: string | null | undefined) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : t.toLocaleString()
}
function ine(e: number) {
    return e >= 60 && e % 60 === 0 ? `${e/60} 分钟` : `${e} 秒`
}
function ane(e: string) {
    return rne[e] ?? e
}
function lne(e: string) {
    return e === "lt" ? "<" : ">"
}
function xP(e: string) {
    return e === "critical" ? <ConsoleBadge tone={"err"}>{"严重"}</ConsoleBadge> : <ConsoleBadge tone={"warn"}>{"警告"}</ConsoleBadge>
}
function one(e: string) {
    return e === "sent" || e === "delivered" || e === "success" ? "ok" : e === "failed" || e === "dead" ? "err" : e === "pending" || e === "retrying" ? "warn" : "mute"
}
function cne(e: string) {
    return e === "triggered" ? "触发" : e === "recovered" ? "恢复" : e === "closed" ? "关闭" : "测试"
}
function une(e: AlertRule) {
    return e.enabled ? e.data_status !== "ok" ? <ConsoleBadge tone={"warn"}>{e.data_status === "unavailable" ? "指标不可用" : "尚未评估"}</ConsoleBadge> : e.current_state === "firing" ? <ConsoleBadge tone={"err"}>{"告警中"}</ConsoleBadge> : e.current_state === "pending" ? <ConsoleBadge tone={"warn"}>{"等待触发"}</ConsoleBadge> : <ConsoleBadge tone={"ok"}>{"正常"}</ConsoleBadge> : <ConsoleBadge tone={"mute"}>{"已停用"}</ConsoleBadge>
}
function dne({
    toast: e,
    onClose: t
}: {toast: AlertToast | null; onClose: () => void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = window.setTimeout(t, 3500);
            return () => window.clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return <div className={"fixed top-6 right-6 z-[70] max-w-[calc(100vw-3rem)]"}>{<div className={"flex items-center gap-3 rounded border bg-[var(--surface)] px-4 py-2.5 text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{<span>{e.message}</span>}{<button type={"button"} onClick={t} className={"text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div>}</div>
}
const AlertsToastView = dne;
function hne() {
    const [loadedTabs, setLoadedTabs] = p.useState<Set<string>>(() => new Set());
    const [errorTab, setErrorTab] = p.useState<string | null>(null);
    const [e, t] = Ud(), r = e.get("tab"), s = sne(r) ? r : "active", [i, a] = p.useState<AlertRule[]>([]), [o, u] = p.useState<AlertChannel[]>([]), [d, h] = p.useState<AlertSummary>(nne), [m, x] = p.useState<AlertDelivery[]>([]), [g, B] = p.useState<GroupRecord[]>([]), [_, b] = p.useState(!1), [y, j] = p.useState<string | null>(null), [k, D] = p.useState<AlertToast | null>(null), [O, N] = p.useState(!1), [S, E] = p.useState<AlertRule | null>(null), [M, A] = p.useState<AlertRuleDraft>(mP), [z, G] = p.useState(!1), [R, K] = p.useState<AlertChannel | null>(null), [P, I] = p.useState<AlertChannelDraft>(pP), [$, Y] = p.useState<string | null>(null), [V, W] = p.useState(!1), [X, L] = p.useState<string | null>(null), H = p.useCallback(async () => {
        const [q, pe, ke] = await Promise.all([alertsResources.listRules(), alertsResources.listChannels(), groupResources.list()]);
        a(Fh<AlertRule>(q, ["items", "rules"])), u(Fh<AlertChannel>(pe, ["items", "channels"])), B(Fh<GroupRecord>(ke, ["items", "groups"]))
    }, []), re = p.useCallback(async () => {
        const q = await alertsResources.listChannels();
        u(Fh<AlertChannel>(q, ["items", "channels"]))
    }, []), ue = p.useCallback(async () => {
        var wt;
        const [q, pe] = await Promise.all([alertsResources.listSummary(), alertsResources.listRules()]), ke = OB((wt = OB(q)) == null ? void 0 : wt.summary);
        h({
            normal: Number((ke == null ? void 0 : ke.normal) ?? 0),
            pending: Number((ke == null ? void 0 : ke.pending) ?? 0),
            firing: Number((ke == null ? void 0 : ke.firing) ?? 0),
            unacknowledged: Number((ke == null ? void 0 : ke.unacknowledged) ?? 0),
            data_unavailable: Number((ke == null ? void 0 : ke.data_unavailable) ?? 0),
            failed_deliveries: Number((ke == null ? void 0 : ke.failed_deliveries) ?? 0)
        }), a(Fh<AlertRule>(pe, ["items", "rules"]))
    }, []), ye = p.useCallback(async () => {
        const q = await alertsResources.listDeliveriesLimit100();
        x(Fh<AlertDelivery>(q, ["items", "deliveries"]))
    }, []), Me = p.useCallback(async () => {
        b(!0), j(null); setErrorTab(null);
        try {
            s === "rules" ? await H() : s === "channels" ? await re() : s === "deliveries" ? await ye() : await ue();
            setLoadedTabs(tabs => new Set(tabs).add(s))
        } catch (q) {
            j(q instanceof Error ? q.message : "加载告警数据失败"); setErrorTab(s)
        } finally {
            b(!1)
        }
    }, [re, ye, ue, H, s]);
    p.useEffect(() => {
        Me()
    }, [Me]);
    useConsoleHydration(s === 'active' ? ['/admin/alerts/summary', '/admin/alerts/rules'] : s === 'channels' ? ['/admin/alerts/channels'] : s === 'deliveries' ? ['/admin/alerts/deliveries?limit=100'] : ['/admin/alerts/rules', '/admin/alerts/channels', '/admin/groups'], values => {
        if (s === 'active') { h((values[0] as {summary:AlertSummary}).summary); a(Fh<AlertRule>(values[1], ['items', 'rules'])); }
        else if (s === 'channels') u(Fh<AlertChannel>(values[0], ['items', 'channels']));
        else if (s === 'deliveries') x(Fh<AlertDelivery>(values[0], ['items', 'deliveries']));
        else { a(Fh<AlertRule>(values[0], ['items', 'rules'])); u(Fh<AlertChannel>(values[1], ['items', 'channels'])); B(Fh<GroupRecord>(values[2], ['items', 'groups'])); }
        setLoadedTabs(tabs => new Set(tabs).add(s)); b(false);
    });
    useConsoleRefresh(Me);
    const Re = (q: string) => {
            t({
                tab: q
            }, {
                replace: !0
            })
        },
        We = () => {
            E(null), A({
                ...mP,
                channel_ids: []
            }), Y(null), N(!0)
        },
        _e = (q: AlertRule) => {
            E(q), A({
                name: q.name,
                metric: q.metric,
                scope_type: q.scope_type,
                scope_id: q.scope_id ?? "",
                operator: q.operator,
                threshold: String(q.threshold),
                duration_seconds: String(q.duration_seconds),
                severity: q.severity,
                channel_ids: [...q.channel_ids ?? []],
                enabled: q.enabled
            }), Y(null), N(!0)
        },
        Te = async () => {
            if (!M.threshold.trim()) return Y("请填写阈值");
            if (!M.duration_seconds.trim()) return Y("请填写持续时间");
            const q = Number(M.threshold),
                pe = Number(M.duration_seconds);
            if (!M.name.trim()) return Y("请填写规则名称");
            if (M.scope_type === "group" && !M.scope_id) return Y("请选择账号组");
            if (!Number.isFinite(q) || q < 0) return Y("阈值必须是大于或等于 0 的数字");
            if (!Number.isInteger(pe) || pe < 0) return Y("持续时间必须是大于或等于 0 的整数");
            if (M.channel_ids.length === 0) return Y("请至少选择一个通知渠道");
            if (M.enabled && o.some(ke => M.channel_ids.includes(ke.id) && !ke.enabled)) return Y("启用规则不能使用已停用的通知渠道");
            W(!0), Y(null);
            try {
                const ke = JSON.stringify({
                    name: M.name.trim(),
                    metric: M.metric,
                    scope_type: M.scope_type,
                    scope_id: M.scope_type === "group" ? M.scope_id : null,
                    operator: M.operator,
                    threshold: q,
                    duration_seconds: pe,
                    severity: M.severity,
                    channel_ids: M.channel_ids,
                    enabled: M.enabled
                });
                S ? await alertsResources.setRulesByIdSerialized(S.id, ke) : await alertsResources.createRulesSerialized(ke), N(!1), D({
                    message: S ? "告警规则已更新" : "告警规则已创建",
                    tone: "ok"
                }), await H()
            } catch (ke) {
                Y(ke instanceof Error ? ke.message : "保存规则失败")
            } finally {
                W(!1)
            }
        }, De = async (q: AlertRule) => {
            if (window.confirm(`确认删除告警规则“${q.name}”？`)) {
                L(q.id);
                try {
                    await alertsResources.removeRulesById(q.id), D({
                        message: "告警规则已删除",
                        tone: "ok"
                    }), await H()
                } catch (pe) {
                    D({
                        message: pe instanceof Error ? pe.message : "删除规则失败",
                        tone: "err"
                    })
                } finally {
                    L(null)
                }
            }
        }, Z = () => {
            K(null), I({
                ...pP
            }), Y(null), G(!0)
        }, le = (q: AlertChannel) => {
            K(q), I({
                name: q.name,
                type: q.type === "email" ? "email" : "webhook",
                preset: q.preset ?? "custom",
                url: "",
                recipients: "",
                subject: "",
                headers: "",
                body_template: "",
                enabled: q.enabled
            }), Y(null), G(!0)
        }, Ue = (q: string) => {
            if (q === "email") { I(ke => ({ ...ke, type: "email", preset: "email", url: "", recipients: "", subject: "{{alert_title}}", headers: "", body_template: "{{alert_content}}" })); return }
            const pe = o_[q]!;
            I(ke => ({
                ...ke,
                type: "webhook",
                preset: q,
                headers: pe.headers,
                body_template: pe.body
            }))
        }, Ze = async () => {
            if (!P.name.trim()) return Y("请填写渠道名称");
            if (P.type === "email") {
                if (!R && !P.recipients!.trim()) return Y("请填写邮件接收地址");
                const payload: AlertChannelPayload = { name: P.name.trim(), type: "email", preset: "email", enabled: P.enabled };
                P.subject?.trim() && (payload.subject = P.subject.trim());
                P.body_template?.trim() && (payload.body_template = P.body_template.trim());
                P.recipients!.trim() && (payload.recipients = P.recipients!.trim());
                W(!0), Y(null);
                try {
                    R ? await alertsResources.setChannelsById(R.id, payload) : await alertsResources.createChannels(payload);
                    G(!1), D({ message: R ? "邮件渠道已更新" : "邮件渠道已创建", tone: "ok" }), await re()
                } catch (error) { Y(error instanceof Error ? error.message : "保存邮件渠道失败") }
                finally { W(!1) }
                return
            }
            if (!R && !P.url.trim()) return Y("请填写 Webhook 地址");
            if (R && P.url.trim() && (!P.headers.trim() || !P.body_template.trim())) return Y("修改 Webhook 地址时，请同时重新填写请求头和请求体模板，避免旧凭据发送到新地址");
            let q: Record<string,unknown> | undefined;
            if (P.headers.trim()) try {
                const ke = JSON.parse(P.headers),
                    wt = OB(ke);
                if (!wt) return Y("请求头必须是 JSON 对象");
                q = wt
            } catch {
                return Y("请求头不是有效的 JSON")
            }
            if (P.body_template.trim()) try {
                JSON.parse(P.body_template)
            } catch {
                return Y("请求体模板必须保持有效的 JSON 格式")
            } else if (!R) return Y("请填写请求体模板");
            const pe: AlertChannelPayload = {
                name: P.name.trim(),
                type: "webhook",
                preset: P.preset,
                enabled: P.enabled
            };
            P.url.trim() && (pe.url = P.url.trim()), q && (pe.headers = q), P.body_template.trim() && (pe.body_template = P.body_template.trim()), W(!0), Y(null);
            try {
                const ke = JSON.stringify(pe);
                R ? await alertsResources.setChannelsByIdSerialized(R.id, ke) : await alertsResources.createChannelsSerialized(ke), G(!1), D({
                    message: R ? "通知渠道已更新" : "通知渠道已创建",
                    tone: "ok"
                }), await re()
            } catch (ke) {
                Y(ke instanceof Error ? ke.message : "保存渠道失败")
            } finally {
                W(!1)
            }
        }, $e = async (q: AlertChannel) => {
            L(q.id);
            try {
                const result = await alertsResources.createChannelsByIdTest(q.id);
                if (!result.ok) throw Error(result.error || "测试通知发送失败");
                D({
                    message: q.type === "email" ? "测试邮件已被 SMTP 服务接受（不代表已进入收件箱）" : `测试消息已成功发送到“${q.name}”`,
                    tone: "ok"
                }), await re()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "测试发送失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, Qe = async (q: AlertChannel) => {
            if (window.confirm(`确认删除通知渠道“${q.name}”？`)) {
                L(q.id);
                try {
                    await alertsResources.removeChannelsById(q.id), D({
                        message: "通知渠道已删除",
                        tone: "ok"
                    }), await re()
                } catch (pe) {
                    D({
                        message: pe instanceof Error ? pe.message : "删除渠道失败",
                        tone: "err"
                    })
                } finally {
                    L(null)
                }
            }
        }, Ct = async (q: AlertRule) => {
            L(q.id);
            try {
                await alertsResources.createRulesByIdAck(q.id), D({
                    message: "告警已确认",
                    tone: "ok"
                }), await ue()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "确认告警失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, ve = async (q: AlertDelivery) => {
            L(q.id);
            try {
                const result = await alertsResources.createDeliveriesByIdRetry(q.id);
                if (!result.ok) throw Error(result.error || "重试投递失败");
                D({
                    message: "重试投递成功",
                    tone: "ok"
                }), await ye()
            } catch (pe) {
                D({
                    message: pe instanceof Error ? pe.message : "重试投递失败",
                    tone: "err"
                })
            } finally {
                L(null)
            }
        }, dt: ConsoleColumn<AlertRule>[] = [{
            key: "name",
            header: "规则",
            render: q => <div>{<div className={"font-medium text-[var(--ink)]"}>{q.name}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{q.scope_type === "group" ? q.scope_name ?? "指定分组" : "全部账号池"}</div>}</div>
        }, {
            key: "condition",
            header: "触发条件",
            render: q => <span className={"tabular-nums"}>{ane(q.metric)}{" "}{lne(q.operator)}{" "}{q.threshold}{"，持续 "}{ine(q.duration_seconds)}</span>
        }, {
            key: "severity",
            header: "级别",
            render: q => xP(q.severity)
        }, {
            key: "channels",
            header: "渠道",
            render: q => {
                var pe;
                return <span className={"tabular-nums text-[var(--ink-2)]"}>{((pe = q.channel_ids) == null ? void 0 : pe.length) ?? 0}{" 个"}</span>
            }
        }, {
            key: "status",
            header: "状态",
            render: q => une(q)
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            className: "text-right whitespace-nowrap",
            render: q => <div className={"flex justify-end gap-1.5"}>{<ConsoleButton size={"sm"} onClick={() => _e(q)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} disabled={X === q.id} onClick={() => void De(q)}>{"删除"}</ConsoleButton>}</div>
        }], Ut: ConsoleColumn<AlertChannel>[] = [{
            key: "name",
            header: "渠道",
            render: q => <div>{<div className={"font-medium text-[var(--ink)]"}>{q.name}</div>}{<div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{e1[q.preset] ?? "Webhook"}</div>}</div>
        }, {
            key: "endpoint",
            header: "地址",
            render: q => <span className={"text-[12.5px] text-[var(--ink-2)]"}>{q.type === "email" ? `${q.recipient_count || 0} 个收件人` : q.url_masked || "已安全配置"}</span>
        }, {
            key: "tested",
            header: "最近测试",
            render: q => <div>{<div className={"text-[var(--ink-2)]"}>{t1(q.last_tested_at)}</div>}{q.last_error && <div className={"mt-0.5 max-w-[260px] truncate text-[12px] text-[var(--err)]"} title={q.last_error}>{q.last_error}</div>}</div>
        }, {
            key: "status",
            header: "状态",
            render: q => q.enabled ? <ConsoleBadge tone={"ok"}>{"已启用"}</ConsoleBadge> : <ConsoleBadge tone={"mute"}>{"已停用"}</ConsoleBadge>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            className: "text-right whitespace-nowrap",
            render: q => <div className={"flex justify-end gap-1.5"}>{<ConsoleButton size={"sm"} disabled={X === q.id} onClick={() => void $e(q)}>{"测试"}</ConsoleButton>}{<ConsoleButton size={"sm"} onClick={() => le(q)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} disabled={X === q.id} onClick={() => void Qe(q)}>{"删除"}</ConsoleButton>}</div>
        }], ct: ConsoleColumn<AlertRule>[] = [{
            key: "alert",
            header: "告警",
            render: q => <div>{<div className={"flex items-center gap-2"}>{xP(q.severity)}{<span className={"font-medium"}>{q.name}</span>}</div>}{<div className={"mt-1 text-[12px] text-[var(--ink-3)]"}>{q.scope_name ?? "全部账号池"}</div>}</div>
        }, {
            key: "value",
            header: "当前值 / 阈值",
            render: q => <div className={"tabular-nums"}>{<div>{q.data_status === "ok" ? q.last_value ?? "—" : "—"}{" / "}{q.threshold}</div>}{q.data_status !== "ok" && q.last_value !== null && q.last_value !== void 0 && <div className={"mt-0.5 text-[12px] text-[var(--ink-3)]"}>{"上次："}{q.last_value}</div>}</div>
        }, {
            key: "firing_since",
            header: "触发时间",
            render: q => <span className={"whitespace-nowrap text-[var(--ink-2)]"}>{t1(q.firing_since)}</span>
        }, {
            key: "status",
            header: "状态",
            render: q => q.data_status !== "ok" ? <ConsoleBadge tone={"warn"}>{"指标不可用"}</ConsoleBadge> : q.ack_at ? <ConsoleBadge tone={"info"}>{"已确认"}</ConsoleBadge> : <ConsoleBadge tone={"err"}>{"告警中"}</ConsoleBadge>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            className: "text-right",
            render: q => q.ack_at ? <span className={"text-[var(--ink-3)]"}>{"—"}</span> : <ConsoleButton size={"sm"} disabled={X === q.id} onClick={() => void Ct(q)}>{"确认"}</ConsoleButton>
        }], mt: ConsoleColumn<AlertDelivery>[] = [{
            key: "created_at",
            header: "时间",
            render: q => <span className={"whitespace-nowrap text-[var(--ink-2)]"}>{t1(q.created_at)}</span>
        }, {
            key: "rule",
            header: "告警",
            render: q => q.rule_name ?? "测试消息"
        }, {
            key: "event",
            header: "类型",
            render: q => cne(q.event_type)
        }, {
            key: "channel",
            header: "渠道",
            render: q => q.channel_name ?? "—"
        }, {
            key: "status",
            header: "结果",
            render: q => <ConsoleBadge tone={one(q.status)}>{q.status}</ConsoleBadge>
        }, {
            key: "attempts",
            header: "尝试",
            render: q => <span className={"tabular-nums"}>{q.attempts ?? 0}</span>
        }, {
            key: "detail",
            header: "说明",
            className: "max-w-[320px]",
            render: q => <span className={q.last_error ? "block truncate text-[var(--err)]" : "text-[var(--ink-3)]"} title={q.last_error ?? ""}>{q.last_error ?? (q.http_status ? `HTTP ${q.http_status}` : "—")}</span>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            className: "text-right",
            render: q => q.status === "failed" && q.retryable ? <ConsoleButton size={"sm"} disabled={X === q.id} onClick={() => void ve(q)}>{"重试"}</ConsoleButton> : <span className={"text-[var(--ink-3)]"}>{q.status === "failed" ? "已过期" : "—"}</span>
        }];
    return <div className={"mx-auto max-w-[1200px] space-y-6"}>{<AlertsToastView toast={k} onClose={() => D(null)} />}{<header className={"flex flex-wrap items-end justify-between gap-4"}>{<div>{<h1 className={"font-semibold tracking-tight text-[26px] text-[var(--ink)]"}>{"告警中心"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"账号池规则、Webhook 渠道与投递结果，仅管理员可见。"}</p>}</div>}{<div className={"flex gap-2"}>{<ConsoleButton size={"sm"} onClick={() => void Me()} disabled={_}>{"刷新"}</ConsoleButton>}{s === "rules" && <ConsoleButton variant={"primary"} onClick={We}>{"新建规则"}</ConsoleButton>}{s === "channels" && <ConsoleButton variant={"primary"} onClick={Z}>{"新建渠道"}</ConsoleButton>}</div>}</header>}{<div className={"overflow-x-auto pb-1"}>{<SegmentedControl<string> value={s} onChange={Re} options={tne} />}</div>}{y && errorTab === s && loadedTabs.has(s) && <LoadError compact message={y} onRetry={() => void Me()} retrying={_} />}{<div className={"overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]"}>{!loadedTabs.has(s) ? y && errorTab === s ? <LoadError message={y} onRetry={() => void Me()} retrying={_} /> : <DataPanelSkeleton label="正在加载告警数据" cards={s === "active" ? 6 : 0} columns={s === "channels" ? 4 : 6} rows={6} /> : s === "active" ? <div>{<div className={"grid grid-cols-2 border-b border-[var(--rule)] sm:grid-cols-3 lg:grid-cols-6"}>{[
                        ["告警中", d.firing],
                        ["未确认", d.unacknowledged],
                        ["等待触发", d.pending],
                        ["正常规则", d.normal],
                        ["指标未就绪", d.data_unavailable],
                        ["24h 投递失败", d.failed_deliveries]
                    ].map(([q, pe]) => <div className={"border-r border-[var(--rule)] px-3 py-3 last:border-r-0"} key={String(q)}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{q}</div>}{<div className={"mt-1 text-[18px] tabular-nums text-[var(--ink)]"}>{pe}</div>}</div>)}</div>}{<ConsoleTable rows={i.filter(q => q.current_state === "firing")} columns={ct} emptyLabel={"当前没有触发中的告警。"} density={"comfortable"} />}</div> : s === "rules" ? <ConsoleTable rows={i} columns={dt} emptyLabel={"暂无告警规则。点击“新建规则”开始配置。"} density={"comfortable"} /> : s === "channels" ? <ConsoleTable rows={o} columns={Ut} emptyLabel={"暂无通知渠道。点击“新建渠道”配置 Webhook。"} density={"comfortable"} /> : <ConsoleTable rows={m} columns={mt} emptyLabel={"暂无投递记录。"} density={"comfortable"} />}</div>}{<ConsoleModal open={O} title={S ? "编辑告警规则" : "新建告警规则"} onClose={() => N(!1)} footer={<Fragment>{<ConsoleButton onClick={() => N(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={V} onClick={() => void Te()}>{V ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"grid gap-4 sm:grid-cols-2"}>{<FieldLabel label={"规则名称"} className={"sm:col-span-2"}>{<ConsoleInput value={M.name} onChange={q => A({
                            ...M,
                            name: q.target.value
                        })} placeholder={"例如：主账号组可用账号不足"} />}</FieldLabel>}{<FieldLabel label={"指标"}>{<ConsoleSelect value={M.metric} onChange={q => A({
                            ...M,
                            metric: q.target.value
                        })}>{<option value={"available_accounts"}>{"可用账号数"}</option>}{<option value={"rpm"}>{"RPM"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"范围"}>{<ConsoleSelect value={M.scope_type} onChange={q => A({
                            ...M,
                            scope_type: q.target.value,
                            scope_id: ""
                        })}>{<option value={"all"}>{"全部账号池"}</option>}{<option value={"group"}>{"指定账号组"}</option>}</ConsoleSelect>}</FieldLabel>}{M.scope_type === "group" && <FieldLabel label={"账号组"} className={"sm:col-span-2"}>{<ConsoleSelect value={M.scope_id} onChange={q => A({
                            ...M,
                            scope_id: q.target.value
                        })}>{<option value={""}>{"请选择账号组"}</option>}{g.map(q => <option value={q.id} key={q.id}>{q.name}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"条件"}>{<ConsoleSelect value={M.operator} onChange={q => A({
                            ...M,
                            operator: q.target.value
                        })}>{<option value={"lt"}>{"小于"}</option>}{<option value={"gt"}>{"大于"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"阈值"}>{<ConsoleInput type={"number"} min={"0"} step={"1"} value={M.threshold} onChange={q => A({
                            ...M,
                            threshold: q.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"持续时间（秒）"} hint={"填 0 表示满足条件后立即触发。"}>{<ConsoleInput type={"number"} min={"0"} step={"1"} value={M.duration_seconds} onChange={q => A({
                            ...M,
                            duration_seconds: q.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"级别"}>{<ConsoleSelect value={M.severity} onChange={q => A({
                            ...M,
                            severity: q.target.value
                        })}>{<option value={"warning"}>{"警告"}</option>}{<option value={"critical"}>{"严重"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"通知渠道"} className={"sm:col-span-2"} hint={"每条规则至少选择一个通知渠道。"}>{<div className={"flex min-h-9 flex-wrap gap-x-4 gap-y-2 rounded border border-[var(--rule)] px-3 py-2"}>{o.length === 0 ? <span className={"text-[12.5px] text-[var(--ink-3)]"}>{"暂无渠道，请先到“通知渠道”页签创建。"}</span> : o.map(q => <ConsoleCheckbox label={`${q.name}${q.enabled?"":"（已停用）"}`} checked={M.channel_ids.includes(q.id)} disabled={!q.enabled && !M.channel_ids.includes(q.id)} onChange={pe => A(ke => ({
                                ...ke,
                                channel_ids: pe.target.checked ? [...ke.channel_ids, q.id] : ke.channel_ids.filter(wt => wt !== q.id)
                            }))} key={q.id} />)}</div>}</FieldLabel>}{<div className={"sm:col-span-2"}>{<ConsoleToggle label={"启用规则"} checked={M.enabled} onChange={q => A({
                            ...M,
                            enabled: q.target.checked
                        })} />}</div>}</div>}{$ && <div className={"mt-4 rounded border border-[var(--err)] px-3 py-2 text-[13px] text-[var(--err)]"}>{$}</div>}</ConsoleModal>}{<ConsoleModal open={z} title={R ? "编辑通知渠道" : "新建通知渠道"} onClose={() => G(!1)} size={"lg"} footer={<Fragment>{<ConsoleButton onClick={() => G(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={V} onClick={() => void Ze()}>{V ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"grid gap-4 sm:grid-cols-2"}>{<FieldLabel label={"渠道名称"}>{<ConsoleInput value={P.name} onChange={q => I({
                            ...P,
                            name: q.target.value
                        })} placeholder={"例如：运维手机"} />}</FieldLabel>}{<FieldLabel label={"渠道类型 / Webhook 模板"}>{<ConsoleSelect value={P.preset} onChange={q => Ue(q.target.value)}>{Object.keys(e1).map(q => <option value={q} key={q}>{e1[q]}</option>)}</ConsoleSelect>}</FieldLabel>}{P.type === "email" && <FieldLabel label={"收件人邮箱"} className={"sm:col-span-2"} hint={R ? "留空保留现有收件人；重新填写可替换。" : "多个地址用逗号、分号或换行分隔。"}>{<ConsoleInput type={"text"} value={P.recipients} onChange={q => I({ ...P, recipients: q.target.value })} placeholder={R ? "留空保留现有收件人" : "ops@example.com"} />}</FieldLabel>}{P.type === "email" && <FieldLabel label={"邮件主题模板"} className={"sm:col-span-2"}>{<ConsoleInput value={P.subject} onChange={q => I({ ...P, subject: q.target.value })} />}</FieldLabel>}{P.type !== "email" && <FieldLabel label={"Webhook 地址"} className={"sm:col-span-2"} hint={R ? "地址已加密保存且不会回显；留空表示保持原值。" : "Bark Key、机器人 Token 等可放在地址中，保存后不再回显。"}>{<ConsoleInput type={"password"} autoComplete={"new-password"} value={P.url} onChange={q => I({
                            ...P,
                            url: q.target.value
                        })} placeholder={R ? "留空保持现有地址" : "https://…"} />}</FieldLabel>}{P.type !== "email" && <FieldLabel label={"请求头 JSON"} className={"sm:col-span-2"} hint={R ? "可能包含 Token，因此不会回显；留空表示保持原值。" : "如需鉴权，请在此添加 Authorization 等请求头。"}>{<textarea rows={4} spellCheck={!1} value={P.headers} onChange={q => I({
                            ...P,
                            headers: q.target.value
                        })} placeholder={R ? "留空保持现有请求头" : '{ "Content-Type": "application/json" }'} className={"w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[12px] text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"} />}</FieldLabel>}{<FieldLabel label={"请求体模板"} className={"sm:col-span-2"} hint={"模板会加密保存且不回显；仅支持白名单变量。编辑时留空表示保持原值。"}>{<textarea rows={10} spellCheck={!1} value={P.body_template} onChange={q => I({
                            ...P,
                            body_template: q.target.value
                        })} placeholder={R ? "留空保持现有请求体模板" : o_.standard!.body} className={"w-full resize-y rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[12px] leading-5 text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"} />}</FieldLabel>}{<div className={"sm:col-span-2 rounded bg-[var(--rule-2)] px-3 py-2 text-[12px] leading-5 text-[var(--ink-3)]"}>{"可用变量："}{"{{event_id}}"}{" · "}{"{{event_type}}"}{" · "}{"{{alert_title}}"}{" · "}{"{{alert_content}}"}{" · "}{"{{severity}}"}{" · "}{"{{rule_name}}"}{" · "}{"{{metric}}"}{" · "}{"{{scope_name}}"}{" · "}{"{{current_value}}"}{" · "}{"{{threshold}}"}{" · "}{"{{opened_at}}"}{" · "}{"{{alert_url}}"}</div>}{<div className={"sm:col-span-2"}>{<ConsoleToggle label={"启用渠道"} checked={P.enabled} onChange={q => I({
                            ...P,
                            enabled: q.target.checked
                        })} />}</div>}</div>}{$ && <div className={"mt-4 rounded border border-[var(--err)] px-3 py-2 text-[13px] text-[var(--err)]"}>{$}</div>}</ConsoleModal>}</div>
}
return {AlertsPage:hne,AlertsToast:dne,alertsTabs:tne,alertMetricLabels:rne,alertChannelLabels:e1,alertChannelPresets:o_,defaultAlertRule:mP,defaultAlertChannel:pP,defaultAlertSummary:nne,alertObject:OB,alertRows:Fh,isAlertTab:sne,alertTimestamp:t1,alertDuration:ine,alertMetric:ane,alertOperator:lne,alertSeverity:xP,alertDeliveryTone:one,alertEvent:cne,alertRuleBadge:une};
}
