import * as p from 'react';
import { Fragment } from 'react';
import { ConsoleButton } from '../../components/console-buttons.tsx';
import { ConsoleBadge, ConsoleInput, FieldLabel } from '../../components/console-controls.tsx';
import { ConsoleModal as ConsoleDialog } from '../../components/console-overlays.tsx';
import { DataPanelSkeleton, LoadError, SkeletonForm, SkeletonRegion } from '../../components/skeleton.tsx';
import { oauthAccountsResources } from '../../api/extended-resources.ts';
import { dockerConsoleResources } from '../../api/resources.ts';
import { accountLastUsed as fo } from './account-helpers.ts';
import { defaultTokenExpiry as s_, accountAuthModes as t6, normalizeOAuthCallback as gx, parseSiTokens as QF, parseAccessTokens as ZF, parseSessionKeys as e6 } from './import-helpers.ts';
import type { JsonObject } from '../../api/resource-transport.ts';
import type { ReauthorizedAccountResult } from './account-details-types.ts';
import type { AccountSessionSlotsProps, AccountDisguisePanelProps, AccountDockerPanelProps, ReauthorizeAccountProps, AccountDetailPanelsDependencies, DisguiseTemplate } from './account-detail-panels-types.ts';
export function disguiseSourceBadge(e: unknown) {
    switch (e) {
        case "imported":
            return {
                label: "导入", tone: "ok"
            };
        case "manual":
            return {
                label: "手动", tone: "info"
            };
        case "cloned":
            return {
                label: "克隆", tone: "accent"
            };
        default:
            return {
                label: String(e), tone: "info"
            }
    }
}
export function disguiseTemplateOption(e: DisguiseTemplate, t?: string | null) {
    const r = [...e.is_default ? ["默认"] : [], e.name, disguiseSourceBadge(e.source).label, `${e.tools_count??0} 工具`];
    return t && e.id === t && r.push("当前"), r.join(" · ")
}
export const reauthorizationModeLabels: Record<string,string> = {
    new: "浏览器 OAuth",
    setup_token: "浏览器长期 Token",
    import: "RT / AT",
    access_token: "手动 OAT",
    session_key: "SK",
    si_token: "SI Token",
    session_key_si: "SK → SI"
};
export function createAccountDetailPanels(dependencies: AccountDetailPanelsDependencies) {
  const { Components, At, XF, Tf } = dependencies;
  const Rk=disguiseSourceBadge, gy=disguiseTemplateOption, cT=reauthorizationModeLabels;
function AccountSessionSlots({
    slots: e,
    max: t,
    history: r,
    policyVisible: s = !0
}: AccountSessionSlotsProps) {
    const [i, a] = p.useState<number | null>(null);
    if (t === 0 && s) return <div className={"text-[13px] text-[var(--ink-3)]"}>{"未配置 max_sessions；当前走共享调度"}</div>;
    const o = Math.max(t !== null && t > 0 ? t : 0, ...e.map(slot => slot.slot_index));
    return <div>{<div className={"flex justify-between items-center mb-2"}>{<span className={"text-[12px] text-[var(--ink-3)]"}>{"使用中 "}{e.length}{t !== null && t > 0 && ` / ${t}`}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{"最近事件 "}{r.length}</span>}</div>}{<div className={"flex gap-[3px] h-[4px] mb-3 rounded overflow-hidden"}>{Array.from({
                length: o
            }, (u, d) => {
                const h = e.find(slot => slot.slot_index === d + 1),
                    m = h ? h.status === "active" ? "var(--ok)" : "var(--warn)" : "var(--rule)";
                return <div className={"flex-1 rounded"} style={{
                        background: m
                    }} key={d} />
            })}</div>}{e.length === 0 && <div className={"text-[12.5px] text-[var(--ink-3)] mb-2"}>{"暂无活跃会话槽"}</div>}{e.map(u => {
            const d = i === u.slot_index,
                h = r.filter(m => m.slot_index === u.slot_index);
            return <div className={"mb-1"} key={u.slot_index}>{<button type={"button"} onClick={() => a(d ? null : u.slot_index)} className={`w-full text-left rounded px-2 py-1.5 flex items-center gap-2 transition-colors ${d?"bg-[var(--surface-2)] border border-[var(--rule)]":"bg-[var(--mute-bg)] hover:bg-[var(--surface-2)]"}`}>{<span className={"text-[12px] text-[var(--ink-3)] border border-[var(--rule)] rounded w-[18px] h-[18px] flex items-center justify-center bg-[var(--surface)] shrink-0"}>{u.slot_index}</span>}{<span className={"w-[6px] h-[6px] rounded-full shrink-0"} style={{
                            background: u.status === "active" ? "var(--ok)" : "var(--warn)"
                        }} />}{<span className={"text-[12.5px] text-[var(--ink-2)] flex-1 truncate"}>{u.derived_session_id ?? "-"}</span>}{<span className={"text-[12px] text-[var(--ink-3)] tabular-nums shrink-0"}>{"复用×"}{u.reuse_count}</span>}{<span className={"text-[12px] shrink-0"} style={{
                            color: u.status === "active" ? "var(--ok)" : "var(--ink-3)"
                        }}>{fo(u.last_used_at)}</span>}{<span className={"text-[12px] text-[var(--ink-3)] shrink-0"}>{d ? "▾" : "▸"}</span>}</button>}{d && <div className={"mt-1 pl-[26px] pr-2 pb-2 space-y-1 text-[12.5px]"}>{<div className={"flex flex-wrap gap-x-3 gap-y-0.5 text-[var(--ink-3)]"}>{<span>{"创建 "}{fo(u.created_at)}</span>}{<span>{"状态 "}{u.status}</span>}</div>}{u.bound_clients.length > 0 ? <div className={"flex flex-wrap gap-1"}>{u.bound_clients.map((m, x) => <span className={"text-[12px] bg-[var(--mute-bg)] text-[var(--ink-2)] px-1.5 py-0.5 rounded"} key={x}>{m}</span>)}</div> : <div className={"text-[var(--ink-3)]"}>{"无绑定客户端"}</div>}{h.length > 0 ? <div className={"border-t border-[var(--rule)] pt-1 space-y-0.5"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{"历史事件"}</div>}{h.slice(0, 10).map((m, x) => <div className={"flex gap-2 text-[12px] text-[var(--ink-2)]"} key={x}>{<span className={"text-[var(--ink-3)] w-[70px] shrink-0"}>{fo(m.created_at)}</span>}{<span className={"font-medium w-[60px] shrink-0"}>{m.action}</span>}{<span className={"truncate flex-1"}>{m.client_name ?? ""}{m.evicted_client ? ` ← ${m.evicted_client}` : ""}{m.reuse_number ? ` · reuse#${m.reuse_number}` : ""}{m.idle_duration_ms ? ` · idle ${(m.idle_duration_ms/1e3).toFixed(1)}s` : ""}</span>}</div>)}</div> : <div className={"text-[var(--ink-3)]"}>{"无历史事件"}</div>}</div>}</div>
        })}</div>
}
function AccountDisguisePanel({
    data: e,
    templates: t,
    onClear: r,
    onBind: s,
    busy: i,
    notice: a,
    onNoticeClose: o,
    onRetry
}: AccountDisguisePanelProps & { onRetry?(): void }) {
    const [u, d] = p.useState("");
    if (!e) return a ? <LoadError message={a.message} onRetry={onRetry} /> : <DataPanelSkeleton label="正在加载账号伪装配置" cards={1} rows={0} formFields={1} />;
    if (e.status === "no_identity") return <div className={"text-[13px] text-[var(--ink-3)]"}>{"账号未同步身份信息，无法启用伪装"}</div>;
    const h = e.status === "learned" && !!e.template_id,
        m = t ?? [],
        x = h ? m.find(B => B.id === e.template_id) : null,
        g = e.template_source ? Rk(e.template_source) : null;
    return <div className={"space-y-4 text-[13px]"}>{h ? <div className={"border border-[var(--rule)] bg-[var(--mute-bg)] p-3 space-y-2 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"flex items-center gap-2 flex-wrap"}>{<span className={"font-medium text-[var(--ink)]"}>{e.template_name ?? (x == null ? void 0 : x.name) ?? "未命名"}</span>}{g && <ConsoleBadge tone={g.tone}>{g.label}</ConsoleBadge>}{(x == null ? void 0 : x.is_default) && <ConsoleBadge tone={"info"}>{"默认"}</ConsoleBadge>}</div>}{e.template_description && <div className={"text-[12.5px] text-[var(--ink-3)]"}>{e.template_description}</div>}{<div className={"flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[var(--ink-2)]"}>{e.source_ua && <span>{"UA: "}{e.source_ua}</span>}{e.learned_at && <span>{"学习于 "}{fo(e.learned_at)}</span>}{<span>{"工具 "}{e.tools_count ?? 0}</span>}{<span>{"system 块 "}{e.system_blocks_count ?? 0}</span>}</div>}{e.tool_names && e.tool_names.length > 0 && <div className={"flex flex-wrap gap-1"}>{e.tool_names.map(B => <span className={"text-[12px] bg-[var(--surface)] border border-[var(--rule)] px-1.5 py-0.5 rounded"} key={B}>{B}</span>)}</div>}</div> : <div className={"text-[13px]"} style={{
                color: "var(--err)"
            }}>{"尚未绑定模板 · 上游将拒绝转发（防止指纹泄漏），请立即手动绑定"}</div>}{<div>{a && <div className={"mb-2"}>{<Components.id notice={a} onClose={o} />}</div>}{<div className={"text-[12px] font-semibold text-[var(--ink-3)] mb-1.5"}>{h ? "切换为已存模板" : "绑定已存模板"}</div>}{t === null ? <SkeletonRegion label="正在加载可绑定模板"><SkeletonForm fields={1} columns={1} /></SkeletonRegion> : m.length === 0 ? <div className={"text-[12.5px] text-[var(--ink-3)]"}>{"暂无可用模板"}</div> : <div className={"flex items-center gap-2"}>{<select value={u} onChange={B => d(B.target.value)} disabled={i} className={"flex-1 h-8 px-2 border border-[var(--rule)] bg-[var(--surface)] text-[13px] rounded"}>{<option value={""}>{"选择模板…"}</option>}{m.map(B => <option value={B.id} disabled={B.id === e.template_id} key={B.id}>{gy(B, e.template_id)}</option>)}</select>}{<ConsoleButton variant={"primary"} size={"sm"} onClick={() => u && s(u)} disabled={i || !u || u === e.template_id}>{"绑定"}</ConsoleButton>}</div>}</div>}{h && <div>{<ConsoleButton variant={"ghost"} size={"sm"} onClick={r} disabled={i}>{"解除绑定"}</ConsoleButton>}</div>}</div>
}
function AccountDockerPanel({
    accountId: e
}: AccountDockerPanelProps) {
    const [t, r] = p.useState(!1), [s, i] = p.useState(!1), [a, o] = p.useState<{tone: string;text: string} | null>(null), u = p.useCallback(async () => {
        if (window.confirm(`确认重启该账号的容器？

容器会被销毁并按当前配置重建：全部会话中断重来，容器 env（机器码、控制台开关等）随之刷新。
重建在后台进行，可能需要几分钟。`)) {
            i(!0), o(null);
            try {
                await dockerConsoleResources.restartContainer(e), o({
                    tone: "ok",
                    text: "已提交重建，容器在后台重启中；可打开控制台观察会话恢复。"
                })
            } catch (d) {
                o({
                    tone: "err",
                    text: d instanceof Error ? d.message : String(d)
                })
            } finally {
                i(!1)
            }
        }
    }, [e]);
    return <div className={"border-t border-[var(--rule)] pt-4"}>{<div className={"flex items-center gap-2"}>{<ConsoleButton variant={"default"} size={"sm"} onClick={() => r(!0)}>{"打开容器控制台"}</ConsoleButton>}{<ConsoleButton variant={"default"} size={"sm"} disabled={s} onClick={() => void u()}>{s ? "提交中…" : "重启容器"}</ConsoleButton>}</div>}{a && <div className={`text-[12.5px] mt-2 leading-relaxed ${a.tone==="ok"?"text-[var(--ink-3)]":"text-[var(--err)]"}`}>{a.text}</div>}{<ConsoleDialog open={t} title={"容器控制台"} size={"full"} onClose={() => r(!1)}>{<Components.NZ accountId={e} />}</ConsoleDialog>}</div>
}
function ReauthorizeAccountDialog({
    open: e,
    accountId: t,
    accountName: r,
    provider: s,
    credentialKind: i,
    inferenceBackend: a = "native",
    onClose: o,
    onSuccess: u
}: ReauthorizeAccountProps) {
    const d = s === "anthropic" && a === "native" ? i === "session_access" ? "si_token" : i === "long_lived_access" ? "setup_token" : "new" : "new",
        [h, m] = p.useState<string>(d),
        [x, g] = p.useState<{url: string} | null>(null),
        [B, _] = p.useState(""),
        [b, y] = p.useState(""),
        [j, k] = p.useState(""),
        [D, O] = p.useState(s_),
        [N, S] = p.useState(!1),
        [E, M] = p.useState(!1),
        [A, z] = p.useState(""),
        G = h === "new" || h === "setup_token",
        R = t6(s, a);
    p.useEffect(() => {
        e && (m(d), g(null), _(""), y(""), k(""), O(s_()), S(!1), M(!1), z(""))
    }, [e, t, d]);

    function K(L: string) {
        m(L), g(null), _(""), y(""), k(""), z(""), M(!1)
    }

    function P(L: unknown) {
        const H = XF(L);
        H && At.alert(H, {
            title: "订阅校验未通过"
        }), z(L instanceof Error ? L.message : "重新授权失败，原账号未更新")
    }
    async function I() {
        if (!N) {
            S(!0), z(""), M(!1);
            try {
                const L = await oauthAccountsResources.reauthorize<{url: string}>(t, {
                        oauth_flow: h === "setup_token" ? "setup_token" : "login"
                    });
                g(L), _("")
            } catch (L) {
                P(L)
            } finally {
                S(!1)
            }
        }
    }
    async function $() {
        if (x) try {
            await Tf(x.url), M(!0)
        } catch (L) {
            P(L)
        }
    }
    async function Y() {
        if (N || G && (!x || !B.trim())) return;
        let L = G ? "exchange" : "import",
            H: JsonObject = G ? {
                code: gx(B)
            } : {
                mode: h
            };
        if (h === "si_token" || h === "access_token") {
            const re = (h === "si_token" ? QF : ZF)(b);
            if (re.entries.length !== 1 || re.invalidLines.length) {
                z(`请填写一条完整的 ${h==="si_token"?"SI":"OAT"} Token，也可粘贴“账号名 | Token”`);
                return
            }
            H.access_token = re.entries[0]!.accessToken, h === "si_token" ? (L = "si", H = {
                access_token: H.access_token
            }) : H.expires_at = new Date(D).getTime()
        } else if (h === "session_key" || h === "session_key_si") {
            const re = e6(b);
            if (re.length !== 1) {
                z("重新授权一次只能填写一条 SK");
                return
            }
            H.session_key = re[0]
        } else h === "import" && (H.refresh_token = j.trim(), H.access_token = b.trim() || void 0);
        S(!0), z("");
        try {
            const re = await oauthAccountsResources.completeReauthorization<ReauthorizedAccountResult>(t, L, H);
            y(""), k(""), u(re)
        } catch (re) {
            P(re), G && (g(null), _(""))
        } finally {
            S(!1)
        }
    }
    const V = G ? !x || !!B.trim() : h === "import" ? !!(j.trim() || b.trim()) : !!b.trim(),
        W = () => {
            N || o()
        },
        X = h === "si_token" ? "新的 SI Token" : h === "access_token" ? "新的 OAT" : "SK / Session Key";
    return <ConsoleDialog open={e} title={`重新授权 · ${r}`} onClose={W} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={W} disabled={N}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={N || !V} onClick={() => void(G && !x ? I() : Y())}>{N ? "处理中…" : G && !x ? "生成授权链接" : h === "si_token" ? "验证并更新 SI" : h === "session_key_si" ? "授权并换取 SI" : "更新该账号授权"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-4 text-[13px]"}>{<div className={"flex flex-wrap gap-2"}>{R.map(L => <ConsoleButton variant={h === L.value ? "primary" : "default"} size={"sm"} disabled={N} onClick={() => K(L.value)} key={L.value}>{cT[L.value]}</ConsoleButton>)}</div>}{<div className={"border border-[var(--rule)] rounded bg-[var(--mute-bg)] px-3 py-2 text-[var(--ink-2)] space-y-1"}>{<div className={"flex items-center gap-2"}>{<ConsoleBadge tone={"warn"}>{"账号绑定授权"}</ConsoleBadge>}{<span>{cT[h]}</span>}</div>}{<p>{"本流程只更新账号「"}{r}{"」，不会新建账号。"}</p>}{<p>{"账号 ID、供应商归属、分组、出口代理、运行策略以及 7d / 30d 历史都会保留。"}</p>}{<p>{"按账号 UUID 和组织 UUID 校验；身份不一致时拒绝更新。"}</p>}{h === "si_token" && <p>{"粘贴同一账号和组织的新 SI；当前启停和冷却状态会保留，订阅额度不会重置。"}</p>}{h === "session_key_si" && <p>{"通过 SK 授权后自动换取 SI，并保存后续续期授权。账号需具备远控权限；转换失败时保留原凭据。"}</p>}{h === "setup_token" && <p>{"长期 Token 不包含 RT；如果上游不能提供 UUID，无法替换已绑定身份的账号。"}</p>}</div>}{A && <div className={"border border-[var(--err)] text-[var(--err)] rounded px-3 py-2"}>{A}</div>}{!G && h !== "import" && <FieldLabel label={X} hint={h === "si_token" ? "支持完整 SI，或“账号名 | SI”。" : "只填写本次要更新的一条凭据。"}>{<textarea value={b} onChange={L => y(L.target.value)} rows={5} disabled={N} spellCheck={!1} autoComplete={"off"} placeholder={h === "si_token" ? "sk-ant-si-… 或 账号名 | sk-ant-si-…" : h === "access_token" ? "sk-ant-oat01-…" : "sk-ant-sid…"} className={"w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12.5px] text-[var(--ink)] rounded resize-y"} />}</FieldLabel>}{h === "import" && <Fragment>{<FieldLabel label={"Refresh Token"} hint={"填写 RT 兑换新 AT；也可填写下方 AT。"}>{<ConsoleInput value={j} onChange={L => k(L.target.value)} disabled={N} autoComplete={"off"} placeholder={"sk-ant-ort…"} />}</FieldLabel>}{<FieldLabel label={"Access Token（可选）"} hint={"填写 AT 时直接校验它的 UUID；RT 可留空。"}>{<ConsoleInput value={b} onChange={L => y(L.target.value)} disabled={N} autoComplete={"off"} placeholder={"access_token"} />}</FieldLabel>}</Fragment>}{h === "access_token" && <FieldLabel label={"到期时间"}>{<ConsoleInput type={"datetime-local"} value={D} onChange={L => O(L.target.value)} disabled={N} />}</FieldLabel>}{G && x && <Fragment>{<FieldLabel label={"授权链接"} hint={"链接和回调状态 10 分钟有效，且只能成功使用一次。"}>{<code className={"block border border-[var(--rule)] bg-[var(--mute-bg)] px-2.5 py-2 font-mono text-[12px] rounded break-all select-all"}>{x.url}</code>}{<div className={"flex flex-wrap gap-2 mt-2"}>{<ConsoleButton variant={"default"} size={"sm"} onClick={() => void $()}>{E ? "已复制" : "复制链接"}</ConsoleButton>}{<ConsoleButton variant={"default"} size={"sm"} onClick={() => window.open(x.url, "_blank", "noopener,noreferrer")}>{"打开浏览器"}</ConsoleButton>}{<ConsoleButton variant={"ghost"} size={"sm"} onClick={() => void I()} disabled={N}>{"重新生成"}</ConsoleButton>}</div>}</FieldLabel>}{<FieldLabel label={"回调地址或 code#state"} hint={"完成浏览器授权后，粘贴完整回调地址或 code#state。"}>{<textarea value={B} onChange={L => _(gx(L.target.value))} placeholder={"完整回调地址或 code#state"} rows={3} disabled={N} className={"w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12.5px] rounded resize-y"} />}</FieldLabel>}</Fragment>}</div>}</ConsoleDialog>
}
return { AccountSessionSlots, AccountDisguisePanel, AccountDockerPanel, ReauthorizeAccountDialog };
}
