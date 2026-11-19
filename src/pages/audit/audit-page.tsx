import * as p from 'react';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
import { DataPanelSkeleton, LoadError } from '../../components/skeleton.tsx';
import type { ConsoleColumn } from '../../components/console-controls.tsx';
import type { AuditRecord, AuditFilter } from './audit-types.ts';
import { monitoringResources } from '../../api/extended-resources.ts';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { FieldLabel, ConsoleInput, ConsoleSelect, ConsoleBadge, ConsoleTable } from '../../components/console-controls.tsx';
import { ConsoleModal } from '../../components/console-overlays.tsx';
export function createAuditPage() {
const A6: Record<string,{label:string;tone:string}> = {
    "plan.create": {
        label: "创建套餐",
        tone: "accent"
    },
    "plan.update": {
        label: "修改套餐",
        tone: "info"
    },
    "plan.delete": {
        label: "删除套餐",
        tone: "err"
    },
    "plan.assign_user": {
        label: "分配套餐",
        tone: "info"
    },
    "account.create": {
        label: "新增账号",
        tone: "accent"
    },
    "account.update": {
        label: "修改账号",
        tone: "info"
    },
    "account.enable": {
        label: "启用账号",
        tone: "ok"
    },
    "account.disable": {
        label: "禁用账号",
        tone: "warn"
    },
    "account.delete": {
        label: "删除账号",
        tone: "err"
    },
    "account.reset_token": {
        label: "重置 Token",
        tone: "warn"
    },
    "oauth_account.create": {
        label: "新增账号",
        tone: "accent"
    },
    "oauth_account.update": {
        label: "修改账号",
        tone: "info"
    },
    "oauth_account.enable": {
        label: "启用账号",
        tone: "ok"
    },
    "oauth_account.disable": {
        label: "禁用账号",
        tone: "warn"
    },
    "oauth_account.delete": {
        label: "删除账号",
        tone: "err"
    },
    "group.create": {
        label: "创建账号组",
        tone: "accent"
    },
    "group.update": {
        label: "修改账号组",
        tone: "info"
    },
    "group.delete": {
        label: "删除账号组",
        tone: "err"
    },
    "group.assign_account": {
        label: "账号换组",
        tone: "info"
    },
    "group.assign_client": {
        label: "客户端换组",
        tone: "info"
    },
    "user.register": {
        label: "用户注册",
        tone: "mute"
    },
    "user.ban": {
        label: "封禁用户",
        tone: "err"
    },
    "user.unban": {
        label: "解封用户",
        tone: "ok"
    },
    "user.grant_role": {
        label: "提升管理员",
        tone: "warn"
    },
    "user.revoke_role": {
        label: "撤销管理员",
        tone: "warn"
    },
    "user.delete": {
        label: "删除用户",
        tone: "err"
    },
    "subscription.grant": {
        label: "授予订阅",
        tone: "ok"
    },
    "subscription.revoke": {
        label: "撤销订阅",
        tone: "warn"
    },
    "subscription.adjust_balance": {
        label: "调整余额",
        tone: "info"
    },
    "client.create": {
        label: "新建 Client",
        tone: "accent"
    },
    "client.update": {
        label: "修改 Client",
        tone: "info"
    },
    "client.revoke": {
        label: "撤销 Client",
        tone: "warn"
    },
    "client.rotate_key": {
        label: "轮换 Key",
        tone: "warn"
    },
    "client.ip_allowlist_update": {
        label: "修改 IP 白名单",
        tone: "warn"
    },
    "client.delete": {
        label: "删除 Client",
        tone: "err"
    },
    "system.reload": {
        label: "重载配置",
        tone: "mute"
    },
    "license.replace_offline": {
        label: "更换离线签名",
        tone: "warn"
    },
    "system.campaign_create": {
        label: "新建活动",
        tone: "accent"
    },
    "system.campaign_update": {
        label: "修改活动",
        tone: "info"
    },
    "campaign.create": {
        label: "新建活动",
        tone: "accent"
    },
    "campaign.update": {
        label: "修改活动",
        tone: "info"
    },
    "campaign.delete": {
        label: "删除活动",
        tone: "err"
    }
};
function gP(e: string) {
    return A6[e] ?? {
        label: e,
        tone: "mute"
    }
}
const fne = ["plan", "user", "oauth_account", "group", "subscription", "client", "campaign", "system", "license"],
    Qv: AuditFilter = {
        actor: "",
        action: "",
        resource_type: "",
        since: "",
        until: ""
    },
    mne = 50;
function dp(e: number) {
    return String(e).padStart(2, "0")
}
function vP(e: string | null | undefined) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? e : `${t.getFullYear()}-${dp(t.getMonth()+1)}-${dp(t.getDate())} ${dp(t.getHours())}:${dp(t.getMinutes())}:${dp(t.getSeconds())}`
}
function pne(e: string | null | undefined) {
    return e ? e.length <= 16 ? e : `${e.slice(0,8)}…${e.slice(-6)}` : "-"
}
function xne(e: string | null | undefined) {
    if (!e) return "";
    const t = new Date(`${e}T00:00:00`);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}
function gne(e: string | null | undefined) {
    if (!e) return "";
    const t = new Date(`${e}T23:59:59.999`);
    return Number.isNaN(t.getTime()) ? "" : t.toISOString()
}
function BP(e: unknown) {
    if (e == null) return "—";
    try {
        return JSON.stringify(e, null, 2)
    } catch {
        return String(e)
    }
}
function vne() {
    const requestSequence = p.useRef(0), requestActive = p.useRef(false), appendActive = p.useRef(false);
    const [e, t] = p.useState<AuditFilter>(Qv), [r, s] = p.useState<AuditFilter>(Qv), [i, a] = p.useState<AuditRecord[]>([]), [o, u] = p.useState(0), [d, h] = p.useState(0), [m, x] = p.useState(!0), [g, B] = p.useState<string | null>(null), [_, b] = p.useState<AuditRecord | null>(null), y = p.useMemo(() => JSON.stringify(r), [r]);
    const [loaded, setLoaded] = p.useState(false);
    async function j(N: number, S: boolean) {
        const sequence = ++requestSequence.current;
        requestActive.current = true; appendActive.current = !S;
        x(!0), B(null);
        try {
            const E = new URLSearchParams;
            E.set("limit", String(mne)), E.set("offset", String(N)), r.actor.trim() && E.set("actor", r.actor.trim()), r.action && E.set("action", r.action), r.resource_type && E.set("resource_type", r.resource_type);
            const M = xne(r.since);
            M && E.set("since", M);
            const A = gne(r.until);
            A && E.set("until", A);
            const z = await monitoringResources.audit(E.toString());
            if (sequence !== requestSequence.current) return;
            u(z.total), h(N + z.items.length), a(S ? z.items : [...i, ...z.items]), setLoaded(true)
        } catch (E) {
            if (sequence === requestSequence.current) B(E instanceof Error ? E.message : "加载失败")
        } finally {
            if (sequence === requestSequence.current) { requestActive.current = false; appendActive.current = false; x(!1); }
        }
    }
    p.useEffect(() => {
        j(0, !0)
    }, [y]);
    const cachedQuery = new URLSearchParams({limit:String(mne),offset:'0'});
    if (r.actor.trim()) cachedQuery.set('actor',r.actor.trim());
    if (r.action) cachedQuery.set('action',r.action);
    if (r.resource_type) cachedQuery.set('resource_type',r.resource_type);
    if (xne(r.since)) cachedQuery.set('since',xne(r.since));
    if (gne(r.until)) cachedQuery.set('until',gne(r.until));
    useConsoleHydration([`/admin/audit?${cachedQuery}`], ([value]) => {
        if (requestActive.current || appendActive.current || d > mne) return;
        const result = value as {items:AuditRecord[];total:number}; a(result.items); u(result.total); h(result.items.length); setLoaded(true); x(false);
    });
    useConsoleRefresh(() => !requestActive.current && d <= mne ? j(0,true) : undefined);
    const k = () => {
            s({
                ...e
            })
        },
        D = () => {
            t(Qv), s(Qv)
        },
        O: ConsoleColumn<AuditRecord>[] = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap text-[var(--ink-2)] tabular-nums",
            render: N => vP(N.created_at)
        }, {
            key: "actor",
            header: "操作人",
            render: N => N.actor_email ?? <span className={"text-[var(--ink-3)]"}>{"-"}</span>
        }, {
            key: "action",
            header: "动作",
            render: N => {
                const S = gP(N.action),
                    E = S.label.replace(/\s/g, "").length;
                return <ConsoleBadge tone={S.tone}>{<span className={E <= 4 ? "whitespace-nowrap" : ""}>{S.label}</span>}</ConsoleBadge>
            }
        }, {
            key: "resource",
            header: "资源",
            render: N => <div className={"flex items-center gap-2"}>{<span className={"text-[12.5px] text-[var(--ink-3)]"}>{N.resource_type ?? "-"}</span>}{<span className={"text-[12.5px] text-[var(--ink-2)]"} title={N.resource_id ?? ""}>{pne(N.resource_id)}</span>}</div>
        }, {
            key: "summary",
            header: "摘要",
            className: "max-w-[360px]",
            render: N => <span className={"block truncate"} title={N.summary ?? ""}>{N.summary ?? <span className={"text-[var(--ink-3)]"}>{"-"}</span>}</span>
        }, {
            key: "ip",
            header: "IP",
            className: "whitespace-nowrap text-[12.5px] text-[var(--ink-3)]",
            render: N => N.ip ?? "-"
        }];
    if (!loaded) return <div className="max-w-[1300px] mx-auto p-6 space-y-5"><header><h1 className="text-[24px] font-semibold">审计日志</h1></header>{g && !m ? <LoadError message={g} onRetry={() => void j(0, true)} /> : <DataPanelSkeleton label="正在加载审计日志" columns={6} rows={8} />}</div>;
    return <div className={"max-w-[1300px] mx-auto p-6 space-y-5"}>{<header>{<h1 className={"text-[24px] font-semibold text-[var(--ink)]"}>{"审计日志"}</h1>}{<p className={"mt-1 text-[14px] text-[var(--ink-3)]"}>{"管理员操作全量记录（操作人 / 动作 / 资源 / 时间窗）。"}</p>}</header>}{<div className={"flex gap-6"}>{<aside className={"w-[260px] shrink-0 self-start sticky top-4 border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-4 text-[13px] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl shadow-[var(--shadow-xs)]"}>{<h3 className={"text-[12px] text-[var(--ink-3)]"}>{"过滤条件"}</h3>}{<FieldLabel label={"操作人"}>{<ConsoleInput value={e.actor} onChange={N => t({
                            ...e,
                            actor: N.target.value
                        })} placeholder={"邮箱包含 / UUID"} />}</FieldLabel>}{<FieldLabel label={"动作"}>{<ConsoleSelect value={e.action} onChange={N => t({
                            ...e,
                            action: N.target.value
                        })}>{<option value={""}>{"全部"}</option>}{Object.entries(A6).map(([N, S]) => <option value={N} key={N}>{S.label}{" ("}{N}{")"}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"资源"}>{<ConsoleSelect value={e.resource_type} onChange={N => t({
                            ...e,
                            resource_type: N.target.value
                        })}>{<option value={""}>{"全部"}</option>}{fne.map(N => <option value={N} key={N}>{N}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"开始日期"}>{<ConsoleInput type={"date"} value={e.since} onChange={N => t({
                            ...e,
                            since: N.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"结束日期"}>{<ConsoleInput type={"date"} value={e.until} onChange={N => t({
                            ...e,
                            until: N.target.value
                        })} />}</FieldLabel>}{<div className={"flex flex-col gap-2 pt-1"}>{<ConsoleButton variant={"primary"} onClick={k} disabled={m}>{"搜索"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} onClick={D} disabled={m}>{"重置"}</ConsoleButton>}</div>}</aside>}{<div className={"flex-1 min-w-0 space-y-5"}>{g && <div className={"border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[13px]"}>{g}</div>}{<div className={"bg-[var(--surface)] border border-[var(--rule)] rounded"}>{<ConsoleTable rows={i} columns={O} onRowClick={N => b(N)} emptyLabel={m ? "加载中…" : "暂无数据"} />}</div>}{<div className={"flex items-center justify-between text-[13px] text-[var(--ink-3)]"}>{<span>{"共 "}{o}{" 条，已加载 "}{i.length}</span>}{d < o && <ConsoleButton variant={"ghost"} onClick={() => void j(d, !1)} disabled={m}>{m ? "加载中…" : `加载更多（剩余 ${o-d}）`}</ConsoleButton>}</div>}</div>}</div>}{<ConsoleModal open={!!_} onClose={() => b(null)} title={_ ? `${gP(_.action).label} · ${_.resource_type??"-"}` : "详情"} footer={<ConsoleButton variant={"default"} onClick={() => b(null)}>{"关闭"}</ConsoleButton>}>{_ && <div className={"space-y-4"}>{<div className={"grid grid-cols-1 md:grid-cols-2 gap-2 text-[13px]"}>{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded"}>{<span className={"text-[var(--ink-3)]"}>{"时间："}</span>}{<span className={"text-[var(--ink)]"}>{vP(_.created_at)}</span>}</div>}{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded"}>{<span className={"text-[var(--ink-3)]"}>{"操作人："}</span>}{<span className={"text-[var(--ink)]"}>{_.actor_email ?? "-"}</span>}</div>}{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded"}>{<span className={"text-[var(--ink-3)]"}>{"Action："}</span>}{<span className={"font-mono text-[var(--ink)]"}>{_.action}</span>}</div>}{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded"}>{<span className={"text-[var(--ink-3)]"}>{"资源："}</span>}{<span className={"font-mono text-[var(--ink)]"}>{_.resource_type ?? "-"}{" · "}{_.resource_id ?? "-"}</span>}</div>}{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded"}>{<span className={"text-[var(--ink-3)]"}>{"IP："}</span>}{<span className={"font-mono text-[var(--ink)]"}>{_.ip ?? "-"}</span>}</div>}{<div className={"bg-[var(--rule-2)] px-3 py-2 rounded truncate"} title={_.user_agent ?? ""}>{<span className={"text-[var(--ink-3)]"}>{"UA："}</span>}{<span className={"text-[var(--ink)]"}>{_.user_agent ?? "-"}</span>}</div>}</div>}{_.summary && <div className={"text-[13px] text-[var(--ink-2)] bg-[var(--rule-2)] px-3 py-2 rounded"}>{_.summary}</div>}{<div className={"grid grid-cols-1 md:grid-cols-2 gap-3"}>{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"Before"}</div>}{<pre className={"font-mono text-[12px] text-[var(--ink)] bg-[var(--rule-2)] p-3 rounded max-h-[50vh] overflow-auto whitespace-pre-wrap break-all"}>{BP(_.before)}</pre>}</div>}{<div>{<div className={"text-[12px] text-[var(--ink-3)] mb-1"}>{"After"}</div>}{<pre className={"font-mono text-[12px] text-[var(--ink)] bg-[var(--rule-2)] p-3 rounded max-h-[50vh] overflow-auto whitespace-pre-wrap break-all"}>{BP(_.after)}</pre>}</div>}</div>}</div>}</ConsoleModal>}</div>
}
return {AuditPage:vne,auditActions:A6,auditAction:gP,auditResourceTypes:fne,defaultAuditFilter:Qv,auditPageSize:mne,auditPad:dp,auditTimestamp:vP,auditResourceId:pne,auditSince:xne,auditUntil:gne,auditJson:BP};
}
