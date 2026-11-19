import * as p from 'react';
import {Fragment} from 'react';
import {DataPanelSkeleton, LoadError} from '../../components/skeleton.tsx';
import {campaignsResources} from '../../api/extended-resources.ts';
import {ConsoleButton,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleTable,ConsoleBadge,FieldLabel,ConsoleInput,ConsoleSelect,SegmentedControl} from '../../components/console-controls.tsx';
import type {ConsoleColumn} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {JT,J0,VT,YT,ere} from './campaign-helpers.ts';
import type {Campaign,CampaignStats,CampaignToastValue} from './campaign-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function CampaignsPage() {
    const [loaded, setLoaded] = p.useState(false);
    const [loadError, setLoadError] = p.useState("");
    const [statsError, setStatsError] = p.useState("");
    const [statsReload, setStatsReload] = p.useState(0);
    const [e, t] = p.useState("list"), [r, s] = p.useState<Campaign[]>([]), [i, a] = p.useState(!0), [o, u] = p.useState<CampaignToastValue | null>(null), [d, h] = p.useState(!1), [m, x] = p.useState<Campaign | null>(null), [g, B] = p.useState(YT()), [_, b] = p.useState(""), [y, j] = p.useState(!1), [k, D] = p.useState<Campaign | null>(null), [O, N] = p.useState(!1), [S, E] = p.useState(""), [M, A] = p.useState<CampaignStats | null>(null), [z, G] = p.useState(!1), R = p.useCallback(async () => {
        a(true); setLoadError("");
        try {
            const W = await campaignsResources.list<{campaigns?: Campaign[]}>();
            s(Array.isArray(W == null ? void 0 : W.campaigns) ? W.campaigns! : []); setLoaded(true)
        } catch (W) {
            u({
                message: W instanceof Error ? W.message : "加载失败",
                tone: "err"
            }), setLoadError(W instanceof Error ? W.message : "加载失败")
        } finally { a(false); }
    }, []);
    p.useEffect(() => {
        R().finally(() => a(!1))
    }, [R]), p.useEffect(() => {
        e === "stats" && !S && r.length > 0 && E(r[0]!.id)
    }, [e, r, S]), p.useEffect(() => {
        if (e !== "stats" || !S) return;
        let W = !1;
        setStatsError("");
        return G(!0), campaignsResources.listByIdStats<CampaignStats>(S).then(X => {
            W || A(X)
        }).catch(X => {
            W || (setStatsError(X instanceof Error ? X.message : "加载统计失败"), u({
                message: X instanceof Error ? X.message : "加载统计失败",
                tone: "err"
            }))
        }).finally(() => {
            W || G(!1)
        }), () => {
            W = !0
        }
    }, [e, S, statsReload]);
    useConsoleHydration(['/admin/campaigns'], ([value]) => { s((value as {campaigns?: Campaign[]}).campaigns ?? []); setLoaded(true); a(false); });
    useConsoleRefresh(R);
    p.useLayoutEffect(() => { A(null); setStatsError(""); }, [S]);
    const K = () => {
            x(null), B(YT()), b(""), h(!0)
        },
        P = (W: Campaign) => {
            x(W), B(ere(W)), b(""), h(!0)
        },
        I = async () => {
            const W = g.name.trim();
            if (!W) {
                b("请填写活动名称");
                return
            }
            if (!g.end_at) {
                b("必须设置截止时间");
                return
            }
            if (!g.max_uses || g.max_uses <= 0) {
                b("必须设置名额上限（> 0）");
                return
            }
            let X = null,
                L = null;
            try {
                g.inviter_rewards_text.trim() && (X = JSON.parse(g.inviter_rewards_text))
            } catch {
                b("邀请人奖励 JSON 解析失败");
                return
            }
            try {
                g.invitee_rewards_text.trim() && (L = JSON.parse(g.invitee_rewards_text))
            } catch {
                b("被邀请人奖励 JSON 解析失败");
                return
            }
            const H = new Date(g.end_at).toISOString(),
                re = g.start_at ? new Date(g.start_at).toISOString() : null,
                ue = {
                    name: W,
                    type: g.type,
                    status: g.status,
                    start_at: re,
                    end_at: H,
                    max_uses: g.max_uses,
                    invite_required: g.invite_required,
                    code_prefix: g.code_prefix.trim() || null,
                    codes_per_user: g.codes_per_user,
                    bind_window: g.bind_window.trim() || "5 days",
                    inviter_rewards: X,
                    invitee_rewards: L
                };
            j(!0), b("");
            try {
                m ? (await campaignsResources.updateById(m.id, ue), u({
                    message: `已更新 ${W}`,
                    tone: "ok"
                })) : (await campaignsResources.create(ue), u({
                    message: `已创建 ${W}`,
                    tone: "ok"
                })), h(!1), await R()
            } catch (ye) {
                b(ye instanceof Error ? ye.message : "保存失败")
            } finally {
                j(!1)
            }
        }, $ = async () => {
            if (k) {
                N(!0);
                try {
                    await campaignsResources.removeById(k.id), u({
                        message: `已删除 ${k.name}`,
                        tone: "ok"
                    }), D(null), await R()
                } catch (W) {
                    u({
                        message: W instanceof Error ? W.message : "删除失败",
                        tone: "err"
                    }), D(null)
                } finally {
                    N(!1)
                }
            }
        }, Y = p.useMemo<ConsoleColumn<Campaign>[]>(() => [{
            key: "name",
            header: "活动",
            render: W => <span className={"inline-flex items-center gap-2"}>{<span className={"text-[14px] text-[var(--ink)]"}>{W.name}</span>}{<ConsoleBadge tone={"info"}>{W.type}</ConsoleBadge>}</span>
        }, {
            key: "status",
            header: "状态",
            render: W => <ConsoleBadge tone={VT(W.status)}>{W.status}</ConsoleBadge>
        }, {
            key: "uses",
            header: "已用 / 名额",
            render: W => <span className={"tabular-nums text-[var(--ink-2)]"}>{W.current_uses}{" / "}{W.max_uses ?? "—"}</span>
        }, {
            key: "codes_per_user",
            header: "每人码数",
            render: W => <span className={"tabular-nums text-[var(--ink-2)]"}>{W.codes_per_user}</span>
        }, {
            key: "start_at",
            header: "开始",
            render: W => <span className={"text-[var(--ink-2)]"}>{J0(W.start_at)}</span>
        }, {
            key: "end_at",
            header: "截止",
            render: W => <span className={"text-[var(--ink-2)]"}>{J0(W.end_at)}</span>
        }, {
            key: "actions",
            header: <span className={"block text-right"}>{"操作"}</span>,
            render: W => <div className={"flex items-center gap-1.5 justify-end"}>{<ConsoleButton size={"sm"} variant={"default"} onClick={() => {
                        E(W.id), t("stats")
                    }}>{"统计"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"default"} onClick={() => P(W)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"danger"} onClick={() => D(W)}>{"删除"}</ConsoleButton>}</div>,
            className: "text-right"
        }], []), V = r.find(W => W.id === S) ?? null;
    return <div className={"max-w-[1200px] mx-auto space-y-6"} aria-busy={i || z}>{<CampaignToast toast={o} onClose={() => u(null)} />}{<header className={"flex items-start justify-between gap-4"}>{<div>{<h1 className={"text-[26px] font-semibold tracking-tight"}>{"推广活动"}</h1>}{<p className={"text-[14px] text-[var(--mute)] mt-1"}>{"邀请 / 奖励活动配置与统计。创建活动必须设定截止时间与名额上限。"}</p>}</div>}{<div className={"flex items-center gap-2"}>{<SegmentedControl<string> value={e} onChange={t} options={[{
                        value: "list",
                        label: "活动"
                    }, {
                        value: "stats",
                        label: "统计"
                    }]} />}{<ConsoleButton variant={"primary"} onClick={K}>{"新建活动"}</ConsoleButton>}</div>}</header>}{loadError && r.length > 0 && <LoadError message={loadError} onRetry={() => void R()} compact />}{e === "list" ? <div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<ConsoleTable rows={r} columns={Y} loading={i && !loaded} error={loadError} onRetry={() => void R()} emptyLabel={"暂无活动。点击右上角新建。"} />}</div> : <div className={"space-y-4"}>{i && !loaded && <DataPanelSkeleton label="加载活动列表" formFields={1} rows={0} />}{<div className={"flex items-center gap-3"}>{<FieldLabel label={"选择活动"} className={"min-w-[280px]"}>{<ConsoleSelect value={S} onChange={W => E(W.target.value)}>{<option value={""}>{"—"}</option>}{r.map(W => <option value={W.id} key={W.id}>{W.name}</option>)}</ConsoleSelect>}</FieldLabel>}{V && <div className={"text-[12.5px] text-[var(--ink-3)] flex items-center gap-2"}>{<ConsoleBadge tone={VT(V.status)}>{V.status}</ConsoleBadge>}{<span>{"截止 "}{J0(V.end_at)}</span>}</div>}</div>}{loadError && r.length === 0 && <LoadError message={loadError} onRetry={() => void R()} />}{statsError && M && <LoadError message={statsError} onRetry={() => setStatsReload(value => value + 1)} retrying={z} compact />}{S ? statsError && !M ? <LoadError message={statsError} onRetry={() => setStatsReload(value => value + 1)} /> : !M ? <DataPanelSkeleton label="加载活动统计" cards={3} columns={3} /> : M ? <Fragment>{<div className={"grid grid-cols-3 gap-3"}>{<CampaignStatistic label={"邀请码总数"} value={M.total_codes} />}{<CampaignStatistic label={"总使用次数"} value={M.total_uses} />}{<CampaignStatistic label={"已发放奖励"} value={M.total_rewards_issued} />}</div>}{<div className={"border border-[var(--rule)] rounded-2xl overflow-hidden bg-[var(--surface)] shadow-[var(--shadow-xs)]"}>{<div className={"px-3 py-2 border-b border-[var(--rule)] text-[12px] text-[var(--ink-3)]"}>{"Top 邀请人"}</div>}{<ConsoleTable rows={M.top_inviters.map((W, X) => ({
                            id: `${X}-${W.user}`,
                            ...W
                        }))} columns={[{
                            key: "user",
                            header: "用户",
                            render: W => <span className={"text-[var(--ink)]"}>{W.user}</span>
                        }, {
                            key: "count",
                            header: <span className={"block text-right"}>{"绑定数"}</span>,
                            render: W => <span className={"tabular-nums text-[var(--ink-2)] block text-right"}>{W.count}</span>,
                            className: "text-right"
                        }]} emptyLabel={"暂无邀请记录。"} />}</div>}</Fragment> : <div className={"p-6 text-[13px] text-[var(--err)] border border-[var(--rule)] bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-xs)]"}>{"统计加载失败。"}</div> : <div className={"p-6 text-[13px] text-[var(--ink-3)] border border-[var(--rule)] bg-[var(--surface)] rounded-2xl shadow-[var(--shadow-xs)]"}>{"请选择活动查看统计。"}</div>}</div>}{<ConsoleModal open={d} title={m ? `编辑 ${m.name}` : "新建活动"} onClose={() => h(!1)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => h(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} onClick={I} disabled={y || !g.name.trim() || !g.end_at}>{y ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-3"}>{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"名称"}>{<ConsoleInput autoFocus={!0} value={g.name} onChange={W => {
                                B(X => ({
                                    ...X,
                                    name: W.target.value
                                })), b("")
                            }} placeholder={"春季邀请活动"} />}</FieldLabel>}{<FieldLabel label={"类型"}>{<ConsoleSelect value={g.type} onChange={W => B(X => ({
                                ...X,
                                type: W.target.value
                            }))}>{<option value={"invite"}>{"邀请"}</option>}{<option value={"promotion"}>{"推广"}</option>}{<option value={"referral"}>{"推荐"}</option>}{<option value={"other"}>{"其他"}</option>}</ConsoleSelect>}</FieldLabel>}</div>}{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"状态"}>{<ConsoleSelect value={g.status} onChange={W => B(X => ({
                                ...X,
                                status: W.target.value
                            }))}>{<option value={"active"}>{"active"}</option>}{<option value={"paused"}>{"paused"}</option>}{<option value={"ended"}>{"ended"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"名额上限 (max_uses)"} hint={"不允许无上限"}>{<ConsoleInput type={"number"} min={1} value={g.max_uses} onChange={W => B(X => ({
                                ...X,
                                max_uses: Number(W.target.value)
                            }))} />}</FieldLabel>}</div>}{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"开始日期"}>{<ConsoleInput type={"date"} value={g.start_at} onChange={W => B(X => ({
                                ...X,
                                start_at: W.target.value
                            }))} />}</FieldLabel>}{<FieldLabel label={"截止日期"} hint={"必填"}>{<ConsoleInput type={"date"} value={g.end_at} onChange={W => {
                                B(X => ({
                                    ...X,
                                    end_at: W.target.value
                                })), b("")
                            }} />}</FieldLabel>}</div>}{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"邀请码前缀"}>{<ConsoleInput value={g.code_prefix} onChange={W => B(X => ({
                                ...X,
                                code_prefix: W.target.value
                            }))} placeholder={"SPR"} />}</FieldLabel>}{<FieldLabel label={"每人码数 (codes_per_user)"}>{<ConsoleInput type={"number"} min={1} value={g.codes_per_user} onChange={W => B(X => ({
                                ...X,
                                codes_per_user: Number(W.target.value)
                            }))} />}</FieldLabel>}</div>}{<FieldLabel label={"绑定窗口 (bind_window)"} hint={"PostgreSQL interval, 默认 5 days"}>{<ConsoleInput value={g.bind_window} onChange={W => B(X => ({
                            ...X,
                            bind_window: W.target.value
                        }))} placeholder={"5 days"} />}</FieldLabel>}{<ConsoleCheckbox label={"需要邀请码"} checked={g.invite_required} onChange={W => B(X => ({
                        ...X,
                        invite_required: W.target.checked
                    }))} />}{<FieldLabel label={"邀请人奖励 (JSON)"} hint={'可选，例如 {"type":"balance","amount":10}'}>{<textarea value={g.inviter_rewards_text} onChange={W => B(X => ({
                            ...X,
                            inviter_rewards_text: W.target.value
                        }))} rows={3} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] transition-shadow resize-y"} />}</FieldLabel>}{<FieldLabel label={"被邀请人奖励 (JSON)"} hint={"可选"}>{<textarea value={g.invitee_rewards_text} onChange={W => B(X => ({
                            ...X,
                            invitee_rewards_text: W.target.value
                        }))} rows={3} className={"border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] transition-shadow resize-y"} />}</FieldLabel>}{_ && <div className={"text-[12.5px]"} style={{
                        color: "var(--err)"
                    }}>{_}</div>}</div>}</ConsoleModal>}{<ConsoleModal open={!!k} title={"删除活动"} onClose={() => D(null)} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => D(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"danger"} onClick={$} disabled={O}>{O ? "删除中…" : "删除"}</ConsoleButton>}</Fragment>}>{k && <p className={"text-[13px] text-[var(--ink-2)] leading-relaxed"}>{"确定删除活动「"}{<span className={"text-[var(--ink)]"}>{k.name}</span>}{"」？ 如该活动已生成邀请码，需先撤销全部邀请码后才能删除。"}</p>}</ConsoleModal>}</div>
}
export function CampaignToast({
    toast: e,
    onClose: t
}: {toast: CampaignToastValue | null;onClose(): void}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return <div className={"fixed top-6 right-6 z-[60]"}>{<div className={"flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[13px]"} style={{
                borderColor: r,
                color: r
            }}>{<span>{e.message}</span>}{<button onClick={t} className={"text-[var(--ink-3)] hover:text-[var(--ink)]"}>{"×"}</button>}</div>}</div>
}
export function CampaignStatistic({
    label: e,
    value: t
}: {label: p.ReactNode;value: p.ReactNode}) {
    return <div className={"border border-[var(--rule)] bg-[var(--surface)] px-4 py-3 rounded-2xl shadow-[var(--shadow-xs)]"}>{<div className={"text-[12px] text-[var(--ink-3)]"}>{e}</div>}{<div className={"mt-1 text-[22px] font-semibold tracking-tight tabular-nums text-[var(--ink)]"}>{t}</div>}</div>
}
