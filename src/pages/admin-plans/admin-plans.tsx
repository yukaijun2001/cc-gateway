import * as p from 'react';
import {Fragment} from 'react';
import {LoadError, SkeletonText} from '../../components/skeleton.tsx';
import {plansResources} from '../../api/extended-resources.ts';
import {userResources} from '../../api/resources.ts';
import type {UserRecord} from '../../api/users.ts';
import {ConsoleButton,ConsoleCheckbox} from '../../components/console-buttons.tsx';
import {ConsoleTable,ConsoleBadge,FieldLabel,ConsoleInput,ConsoleSelect,ConsoleSmallTag,SegmentedControl} from '../../components/console-controls.tsx';
import type {ConsoleColumn} from '../../components/console-controls.tsx';
import {ConsoleModal} from '../../components/console-overlays.tsx';
import {qT,qv,Kv,Wv,Vte,Xte} from './admin-plans-helpers.ts';
import type {AdminPlan,AdminSubscription,BalanceDraft,SubscriptionGrant,AdminPlansDependencies} from './admin-plans-types.ts';
import {useConsoleHydration,useConsoleRefresh} from '../../api/use-console-read.ts';
export function createAdminPlansPages({At,Components}: AdminPlansDependencies) {
function AdminPlansPage() {
    const [loaded, setLoaded] = p.useState(false);
    const [e, t] = p.useState<AdminPlan[]>([]), [r, s] = p.useState(!0), [i, a] = p.useState<string | null>(null), [o, u] = p.useState<AdminPlan | null>(null), [d, h] = p.useState(!1), [m, x] = p.useState(qT), [g, B] = p.useState(!1), _ = p.useCallback(async () => {
        s(!0), a(null);
        try {
            const S = await plansResources.list<AdminPlan[]>();
            t(Array.isArray(S) ? S : []); setLoaded(true)
        } catch (S) {
            a((S as {message?: string} | null)?.message ?? "加载失败")
        } finally {
            s(!1)
        }
    }, []);
    p.useEffect(() => {
        _()
    }, [_]);
    useConsoleHydration(['/admin/plans'], ([value]) => { t(Array.isArray(value) ? value as AdminPlan[] : []); setLoaded(true); s(false); });
    useConsoleRefresh(_);

    function b() {
        u(null), h(!0), x(qT)
    }

    function y(S: AdminPlan) {
        u(S), h(!1), x({
            name: S.name,
            type: S.type,
            subtype: S.subtype ?? "monthly",
            price: S.price,
            currency: S.currency ?? "CNY",
            quota_amount: S.quota_amount ?? "0",
            duration_days: S.duration_days ?? 30,
            max_concurrent: S.max_concurrent ?? 1,
            sort_order: S.sort_order ?? 0,
            description: S.description ?? "",
            features: Array.isArray(S.features) ? S.features.join(", ") : "",
            enabled: S.enabled,
            recommended: !!S.recommended,
            limit_5h_usd: Wv(S.limit_5h_usd),
            limit_1d_usd: Wv(S.limit_1d_usd),
            limit_7d_usd: Wv(S.limit_7d_usd),
            limit_30d_usd: Wv(S.limit_30d_usd)
        })
    }

    function j() {
        u(null), h(!1)
    }
    async function k() {
        let S = !!m.recommended,
            E: string | null = null;
        if (S) {
            const M = e.find(A => A.type === m.type && A.recommended && A.id !== (o == null ? void 0 : o.id));
            if (M) {
                const A = m.type === "pool" ? "订阅" : "按量";
                await At.confirm(`${A} 类型下「${M.name}」当前已设为推荐。

确定：取消「${M.name}」的推荐，将本套餐设为推荐
取消：保持原推荐不变，本次保存不勾选推荐`, {
                    title: "替换推荐套餐"
                }) ? E = M.id : S = !1
            }
        }
        B(!0);
        try {
            E && await plansResources.updateById(E, {
                    recommended: !1
                });
            const M = {
                name: m.name,
                type: m.type,
                subtype: m.type === "pool" ? m.subtype : null,
                price: Number(m.price),
                currency: m.currency,
                quota_amount: m.type === "quota" ? Number(m.quota_amount) : null,
                duration_days: m.type === "pool" && Number(m.duration_days) || null,
                max_concurrent: Number(m.max_concurrent) || 1,
                sort_order: Number(m.sort_order) || 0,
                description: m.description || null,
                features: m.features ? m.features.split(",").map(A => A.trim()).filter(Boolean) : null,
                enabled: m.enabled,
                recommended: S,
                limit_5h_usd: m.type === "pool" ? qv(m.limit_5h_usd) : null,
                limit_1d_usd: m.type === "pool" ? qv(m.limit_1d_usd) : null,
                limit_7d_usd: m.type === "pool" ? qv(m.limit_7d_usd) : null,
                limit_30d_usd: m.type === "pool" ? qv(m.limit_30d_usd) : null
            };
            o ? await plansResources.updateById(o.id, M) : await plansResources.create(M), j(), await _()
        } catch (M) {
            await At.alert((M as {message?: string} | null)?.message ?? "保存失败")
        } finally {
            B(!1)
        }
    }
    async function D(S: AdminPlan) {
        if (await At.confirm(`删除套餐 ${S.name}？若存在活跃订阅将被拒绝。`, {
                danger: !0
            })) try {
            await plansResources.removeById(S.id), await _()
        } catch (E) {
            await At.alert((E as {message?: string} | null)?.message ?? "删除失败")
        }
    }
    async function O(S: AdminPlan) {
        try {
            await plansResources.updateById(S.id, {
                    enabled: !S.enabled
                }), await _()
        } catch (E) {
            await At.alert((E as {message?: string} | null)?.message ?? "切换失败")
        }
    }
    const N: ConsoleColumn<AdminPlan>[] = [{
        key: "name",
        header: "名称",
        render: S => <span className={"text-[var(--ink)] font-medium"}>{S.name}</span>
    }, {
        key: "type",
        header: "类型",
        render: S => <ConsoleBadge tone={S.type === "quota" ? "info" : "warn"}>{S.type === "quota" ? "按量" : "订阅"}</ConsoleBadge>
    }, {
        key: "price",
        header: "价格",
        render: S => <span className={"tabular-nums"}>{Number(S.price).toFixed(2)}{" "}{S.currency}</span>
    }, {
        key: "quota",
        header: "额度/周期",
        render: S => S.type === "quota" ? <span className={"font-mono"}>{"$"}{Number(S.quota_amount ?? 0).toFixed(2)}</span> : <span className={"font-mono"}>{S.duration_days ?? "-"}{" 天"}</span>
    }, {
        key: "caps",
        header: "额度上限",
        render: S => S.type === "pool" ? <span className={"text-[12.5px] text-[var(--ink-2)] tabular-nums"}>{"5h: "}{Kv(S.limit_5h_usd)}{" · 1d: "}{Kv(S.limit_1d_usd)}{" · 7d: "}{Kv(S.limit_7d_usd)}{" · 30d: "}{Kv(S.limit_30d_usd)}</span> : <span className={"text-[var(--ink-3)]"}>{"—"}</span>
    }, {
        key: "features",
        header: "特性",
        render: S => {
            var E, M;
            return <div className={"flex flex-wrap gap-1"}>{(S.features ?? []).slice(0, 3).map((A, z) => <ConsoleSmallTag key={z}>{A}</ConsoleSmallTag>)}{(((E = S.features) == null ? void 0 : E.length) ?? 0) > 3 && <ConsoleSmallTag>{"+"}{(((M = S.features) == null ? void 0 : M.length) ?? 0) - 3}</ConsoleSmallTag>}</div>
        }
    }, {
        key: "enabled",
        header: "状态",
        render: S => <div className={"flex items-center gap-1"}>{<ConsoleBadge tone={S.enabled ? "ok" : "mute"}>{S.enabled ? "启用" : "停用"}</ConsoleBadge>}{S.recommended && <ConsoleBadge tone={"warn"}>{"推荐"}</ConsoleBadge>}</div>
    }, {
        key: "actions",
        header: "",
        render: S => <div className={"flex gap-1"}>{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => y(S)}>{"编辑"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => O(S)}>{S.enabled ? "停用" : "启用"}</ConsoleButton>}{<ConsoleButton size={"sm"} variant={"ghost"} onClick={() => D(S)}>{"删除"}</ConsoleButton>}</div>
    }];
    return <div className={"space-y-3"} aria-busy={r}>{<div className={"flex items-center justify-between"}>{<div className={"text-[13px] text-[var(--ink-3)]"}>{"共 "}{r && !loaded ? <SkeletonText width="3em" /> : i && e.length === 0 ? "—" : e.length}{" 个套餐"}</div>}{<ConsoleButton variant={"primary"} size={"sm"} onClick={b}>{"新建套餐"}</ConsoleButton>}</div>}{i && e.length > 0 && <LoadError message={i} onRetry={() => void _()} compact />}{<div className={"border border-[var(--rule)] rounded-[12px] overflow-hidden"}>{<ConsoleTable rows={e} columns={N} loading={r && !loaded} error={i} onRetry={() => void _()} emptyLabel={"暂无套餐。"} />}</div>}{<ConsoleModal open={o !== null || d} onClose={j} title={o ? `编辑 ${o.name}` : "新建套餐"} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={j}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={g || !m.name} onClick={k}>{g ? "保存中…" : "保存"}</ConsoleButton>}</Fragment>}>{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"名称"}>{<ConsoleInput value={m.name} onChange={S => x({
                            ...m,
                            name: S.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"类型"}>{<ConsoleSelect value={m.type} onChange={S => x({
                            ...m,
                            type: S.target.value
                        })}>{<option value={"quota"}>{"按量 (quota)"}</option>}{<option value={"pool"}>{"订阅 (pool)"}</option>}</ConsoleSelect>}</FieldLabel>}{m.type === "pool" && <FieldLabel label={"子类型"}>{<ConsoleSelect value={m.subtype} onChange={S => x({
                            ...m,
                            subtype: S.target.value
                        })}>{<option value={"monthly"}>{"月卡"}</option>}{<option value={"daily"}>{"日卡"}</option>}{<option value={"per_use"}>{"次卡"}</option>}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"价格"}>{<ConsoleInput type={"number"} step={"0.01"} value={m.price} onChange={S => x({
                            ...m,
                            price: S.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"币种"}>{<ConsoleSelect value={m.currency} onChange={S => x({
                            ...m,
                            currency: S.target.value
                        })}>{<option value={"CNY"}>{"CNY"}</option>}{<option value={"USD"}>{"USD"}</option>}</ConsoleSelect>}</FieldLabel>}{m.type === "quota" && <FieldLabel label={"充值额度 ($)"}>{<ConsoleInput type={"number"} step={"0.01"} value={m.quota_amount} onChange={S => x({
                            ...m,
                            quota_amount: S.target.value
                        })} />}</FieldLabel>}{m.type === "pool" && <FieldLabel label={"有效天数"}>{<ConsoleInput type={"number"} value={m.duration_days} onChange={S => x({
                            ...m,
                            duration_days: Number(S.target.value)
                        })} />}</FieldLabel>}{<FieldLabel label={"最大并发 / 客户端"}>{<ConsoleInput type={"number"} value={m.max_concurrent} onChange={S => x({
                            ...m,
                            max_concurrent: Number(S.target.value)
                        })} />}</FieldLabel>}{<FieldLabel label={"排序"}>{<ConsoleInput type={"number"} value={m.sort_order} onChange={S => x({
                            ...m,
                            sort_order: Number(S.target.value)
                        })} />}</FieldLabel>}</div>}{m.type === "pool" && <div className={"mt-4 border-t border-[var(--rule)] pt-3 space-y-2"}>{<div className={"text-[12.5px] text-[var(--ink-3)]"}>{"额度上限 (USD)"}</div>}{<div className={"text-[12px] text-[var(--ink-3)]"}>{"窗口内累计 USD 达到上限即阻断；留空或填 0 表示不限。"}</div>}{<div className={"grid grid-cols-2 gap-3"}>{<FieldLabel label={"5 小时额度 (USD)"}>{<ConsoleInput type={"number"} step={"0.000001"} min={"0"} placeholder={"不限"} value={m.limit_5h_usd} onChange={S => x({
                                ...m,
                                limit_5h_usd: S.target.value
                            })} />}</FieldLabel>}{<FieldLabel label={"1 天额度 (USD)"}>{<ConsoleInput type={"number"} step={"0.000001"} min={"0"} placeholder={"不限"} value={m.limit_1d_usd} onChange={S => x({
                                ...m,
                                limit_1d_usd: S.target.value
                            })} />}</FieldLabel>}{<FieldLabel label={"7 天额度 (USD)"}>{<ConsoleInput type={"number"} step={"0.000001"} min={"0"} placeholder={"不限"} value={m.limit_7d_usd} onChange={S => x({
                                ...m,
                                limit_7d_usd: S.target.value
                            })} />}</FieldLabel>}{<FieldLabel label={"30 天额度 (USD)"}>{<ConsoleInput type={"number"} step={"0.000001"} min={"0"} placeholder={"不限"} value={m.limit_30d_usd} onChange={S => x({
                                ...m,
                                limit_30d_usd: S.target.value
                            })} />}</FieldLabel>}</div>}</div>}{<div className={"mt-4 space-y-3"}>{<FieldLabel label={"描述"}>{<ConsoleInput value={m.description} onChange={S => x({
                            ...m,
                            description: S.target.value
                        })} placeholder={"适合个人轻度使用"} />}</FieldLabel>}{<FieldLabel label={"特性标签（逗号分隔）"}>{<ConsoleInput value={m.features} onChange={S => x({
                            ...m,
                            features: S.target.value
                        })} placeholder={"不限速, 优先支持"} />}</FieldLabel>}{<div className={"flex items-center gap-4"}>{<ConsoleCheckbox label={"启用"} checked={m.enabled} onChange={S => x({
                            ...m,
                            enabled: S.target.checked
                        })} />}{<ConsoleCheckbox label={"推荐（/plans 页面展示 推荐 标签）"} checked={m.recommended} onChange={S => x({
                            ...m,
                            recommended: S.target.checked
                        })} />}</div>}</div>}</ConsoleModal>}</div>
}
function AdminSubscriptionsPage() {
    const [loaded, setLoaded] = p.useState(false);
    const [e, t] = p.useState<AdminSubscription[]>([]), [r, s] = p.useState<AdminPlan[]>([]), [i, a] = p.useState<UserRecord[]>([]), [o, u] = p.useState(!0), [d, h] = p.useState<string | null>(null), [m, x] = p.useState(!1), [g, B] = p.useState({
        user_id: "",
        plan_id: "",
        balance: "",
        expires_at: ""
    }), [_, b] = p.useState<BalanceDraft | null>(null), [y, j] = p.useState(!1), k = p.useCallback(async () => {
        u(!0), h(null);
        try {
            const [E, M, A] = await Promise.all([plansResources.listSubscriptions<AdminSubscription[]>(), plansResources.list<AdminPlan[]>(), userResources.list("limit=200")]);
            t(Array.isArray(E) ? E : []), s(Array.isArray(M) ? M : []), a(A.users ?? []); setLoaded(true)
        } catch (E) {
            h((E as {message?: string} | null)?.message ?? "加载失败")
        } finally {
            u(!1)
        }
    }, []);
    p.useEffect(() => {
        k()
    }, [k]);
    useConsoleHydration(['/admin/plans/subscriptions'], ([value]) => { t(Array.isArray(value) ? value as AdminSubscription[] : []); setLoaded(true); u(false); });
    useConsoleRefresh(k);
    async function D() {
        if (!(!g.user_id || !g.plan_id)) {
            j(!0);
            try {
                const E: SubscriptionGrant = {
                    user_id: g.user_id,
                    plan_id: g.plan_id
                };
                g.balance !== "" && (E.balance = Number(g.balance)), g.expires_at !== "" && (E.expires_at = g.expires_at), await plansResources.createSubscriptionsGrant(E), x(!1), B({
                    user_id: "",
                    plan_id: "",
                    balance: "",
                    expires_at: ""
                }), await k()
            } catch (E) {
                await At.alert((E as {message?: string} | null)?.message ?? "授予失败")
            } finally {
                j(!1)
            }
        }
    }
    async function O(E: AdminSubscription) {
        if (await At.confirm(`撤销 ${E.username??E.user_id} 的订阅 ${E.plan_name??""}？`, {
                danger: !0
            })) try {
            await plansResources.removeSubscriptionsById(E.id), await k()
        } catch (M) {
            await At.alert((M as {message?: string} | null)?.message ?? "撤销失败")
        }
    }
    async function N() {
        if (!_) return;
        const E = Number(_.amount);
        if (!Number.isFinite(E) || E === 0) {
            await At.alert("金额必须为非零数字");
            return
        }
        j(!0);
        try {
            await userResources.adjustBalance(_.user_id, {
                    amount: E,
                    note: _.note
                }), b(null), await k()
        } catch (M) {
            await At.alert((M as {message?: string} | null)?.message ?? "调整失败")
        } finally {
            j(!1)
        }
    }
    const S: ConsoleColumn<AdminSubscription>[] = [{
        key: "user",
        header: "用户",
        render: E => <div className={"flex flex-col"}>{<span className={"text-[var(--ink)] font-medium"}>{E.username ?? "-"}</span>}{<span className={"text-[12px] text-[var(--ink-3)]"}>{E.email ?? ""}</span>}</div>
    }, {
        key: "plan",
        header: "套餐",
        render: E => <div className={"flex items-center gap-2"}>{<span className={"font-mono"}>{E.plan_name ?? "-"}</span>}{<ConsoleBadge tone={E.plan_type === "quota" ? "info" : "warn"}>{E.plan_type === "quota" ? "按量" : "订阅"}</ConsoleBadge>}</div>
    }, {
        key: "balance",
        header: "余额",
        render: E => <span className={"tabular-nums"}>{"$"}{Number(E.balance ?? 0).toFixed(2)}</span>
    }, {
        key: "expires",
        header: "到期",
        render: E => <span className={"font-mono text-[12px]"}>{E.expires_at ? new Date(E.expires_at).toLocaleDateString() : "永久"}</span>
    }, {
        key: "status",
        header: "状态",
        render: E => <ConsoleBadge tone={Vte(E.status)}>{E.status}</ConsoleBadge>
    }, {
        key: "actions",
        header: "",
        render: E => <div className={"flex gap-1"}>{E.plan_type === "quota" && E.status === "active" && <ConsoleButton size={"sm"} variant={"ghost"} onClick={() => b({
                    user_id: E.user_id,
                    username: E.username ?? E.user_id,
                    amount: "",
                    note: ""
                })}>{"调余额"}</ConsoleButton>}{E.status === "active" && <ConsoleButton size={"sm"} variant={"ghost"} onClick={() => O(E)}>{"撤销"}</ConsoleButton>}</div>
    }];
    return <div className={"space-y-3"} aria-busy={o}>{<div className={"flex items-center justify-between"}>{<div className={"text-[13px] text-[var(--ink-3)]"}>{"共 "}{o && !loaded ? <SkeletonText width="3em" /> : d && e.length === 0 ? "—" : e.length}{" 个活跃订阅"}</div>}{<ConsoleButton variant={"primary"} size={"sm"} disabled={o || !!d} onClick={() => x(!0)}>{"手动授予"}</ConsoleButton>}</div>}{d && e.length > 0 && <LoadError message={d} onRetry={() => void k()} compact />}{<div className={"border border-[var(--rule)] rounded-[12px] overflow-hidden"}>{<ConsoleTable rows={e} columns={S} loading={o && !loaded} error={d} onRetry={() => void k()} emptyLabel={"暂无订阅。"} />}</div>}{<ConsoleModal open={m} onClose={() => x(!1)} title={"手动授予订阅"} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => x(!1)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={y || !g.user_id || !g.plan_id} onClick={D}>{y ? "处理中…" : "授予"}</ConsoleButton>}</Fragment>}>{<div className={"space-y-3"}>{<FieldLabel label={"用户"}>{<ConsoleSelect value={g.user_id} onChange={E => B({
                            ...g,
                            user_id: E.target.value
                        })}>{<option value={""}>{"选择…"}</option>}{i.map(E => <option value={E.id} key={E.id}>{E.username}{" ("}{E.email}{")"}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"套餐"}>{<ConsoleSelect value={g.plan_id} onChange={E => B({
                            ...g,
                            plan_id: E.target.value
                        })}>{<option value={""}>{"选择…"}</option>}{r.filter(E => E.enabled).map(E => <option value={E.id} key={E.id}>{E.name}{" — "}{E.type}</option>)}</ConsoleSelect>}</FieldLabel>}{<FieldLabel label={"初始余额（可选，留空使用 plan.quota_amount）"}>{<ConsoleInput type={"number"} step={"0.01"} value={g.balance} onChange={E => B({
                            ...g,
                            balance: E.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"到期时间（可选，留空使用 plan.duration_days）"}>{<ConsoleInput type={"date"} value={g.expires_at} onChange={E => B({
                            ...g,
                            expires_at: E.target.value
                        })} />}</FieldLabel>}</div>}</ConsoleModal>}{<ConsoleModal open={_ !== null} onClose={() => b(null)} title={_ ? `调整余额 — ${_.username}` : "调整余额"} footer={<Fragment>{<ConsoleButton variant={"ghost"} onClick={() => b(null)}>{"取消"}</ConsoleButton>}{<ConsoleButton variant={"primary"} disabled={y || !(_ != null && _.amount)} onClick={N}>{y ? "处理中…" : "确认"}</ConsoleButton>}</Fragment>}>{_ && <div className={"space-y-3"}>{<FieldLabel label={"金额 ($)（正数为充值，负数为扣款）"}>{<ConsoleInput type={"number"} step={"0.01"} value={_.amount} onChange={E => b({
                            ..._,
                            amount: E.target.value
                        })} />}</FieldLabel>}{<FieldLabel label={"备注"}>{<ConsoleInput value={_.note} onChange={E => b({
                            ..._,
                            note: E.target.value
                        })} placeholder={"管理员手动调账"} />}</FieldLabel>}</div>}</ConsoleModal>}</div>
}
function PlansPricingPage() {
    const [e, t] = p.useState("plans");
    return <div className={"max-w-[1200px] mx-auto space-y-6"}>{<header>{<h1 className={"text-[26px] font-semibold tracking-tight text-[var(--ink)]"}>{"套餐与价格"}</h1>}{<p className={"text-[13px] text-[var(--ink-3)] mt-1"}>{"Plans · Model Pricing · Subscriptions"}</p>}</header>}{<SegmentedControl<string> value={e} options={Xte} onChange={t} />}{e === "plans" && <AdminPlansPage />}{e === "pricing" && <Components.Jte />}{e === "subs" && <AdminSubscriptionsPage />}</div>
}
return {AdminPlansPage,AdminSubscriptionsPage,PlansPricingPage};
}
