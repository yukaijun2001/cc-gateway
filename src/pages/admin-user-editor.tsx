import * as p from 'react';
import * as n from 'react/jsx-runtime';
import { createPortal } from 'react-dom';
import type { ChangeEvent, ReactNode } from 'react';
import { userResources } from '../api/resources.ts';
import { plansResources } from '../api/extended-resources.ts';
import type { SubscriptionRecord, SubscriptionInput, SubscriptionDecision } from '../api/users.ts';
import type { Plan } from './plan-types.ts';
import { userStatusBadge, formatUserCreatedAt, formatUserDateInput } from './admin-users.tsx';
import type { UserEditorProps } from './admin-users.tsx';
import { ConsoleDrawer } from '../components/console-overlays.tsx';
import { ConsoleButton } from '../components/console-buttons.tsx';
import { ConsoleBadge, FieldLabel, ConsoleSelect, ConsoleInput } from '../components/console-controls.tsx';
import { DataPanelSkeleton, LoadError } from '../components/skeleton.tsx';

export interface SubscriptionPreviewState {
    loading: boolean;
    decision: SubscriptionDecision | null;
    error: string | null;
    payload: SubscriptionInput;
}
export interface UserEditorDependencies {
    confirm(message: string, options: {danger: boolean}): Promise<boolean>;
    userRoleBadge(role?: string, vendorRole?: string | null): ReactNode;
    userPermissionBadges(permissions?: string[] | null): ReactNode;
    handleUserOperationError(error: unknown, callback?: (message: string) => void): void;
}

export const accountViewerDescription = "可查看脱敏账号身份与真实运行指标；仅限账号池列表，不能进入详情或执行任何操作。",
    subscriptionCapLabels: Record<string, string> = {
        "5h": "5 小时",
        "1d": "24 小时",
        "7d": "7 天",
        "30d": "30 天"
    },
    subscriptionDecisionLabels: Record<string, {text: string; tone: string}> = {
        new_pool: {
            text: "新开订阅",
            tone: "accent"
        },
        renew_pool: {
            text: "续期",
            tone: "ok"
        },
        upgrade_pool: {
            text: "升级 / 切换",
            tone: "info"
        },
        downgrade_pool: {
            text: "降级",
            tone: "warn"
        },
        new_quota: {
            text: "新开额度",
            tone: "info"
        },
        merge_quota: {
            text: "追加额度",
            tone: "ok"
        }
    },
    userRoleLabels: Record<string, string> = {
        user: "普通用户",
        account_viewer: "账号观察员",
        admin: "超级管理员",
        vendor: "供应商"
    },
    userPermissionOptions = [{
        value: "account_pool_view",
        label: "账号池只读",
        description: accountViewerDescription
    }],
    userPermissionLabels = Object.fromEntries(userPermissionOptions.map(e => [e.value, e.label]));

export function createUserEditor({confirm, userRoleBadge, userPermissionBadges, handleUserOperationError}: UserEditorDependencies) {
return function UserEditor({
    user: e,
    onClose: t,
    onChange: r,
    onError: s
}: UserEditorProps) {
    const [i, a] = p.useState<Plan[]>([]), [o, u] = p.useState<SubscriptionRecord[]>([]), [d, h] = p.useState(!0), [m, x] = p.useState(!1), [g, B] = p.useState<string | false>(""), [_, b] = p.useState(""), [y, j] = p.useState(""), [k, D] = p.useState(""), [O, N] = p.useState<SubscriptionPreviewState | null>(null);
    const [loaded, setLoaded] = p.useState(false);
    const [loadError, setLoadError] = p.useState<string | null>(null);
    const loadGeneration = p.useRef(0);
    async function S() {
        var I, $;
        const generation = ++loadGeneration.current;
        h(!0); setLoadError(null);
        try {
            const [Y, V] = await Promise.all([plansResources.list(), userResources.subscriptions(e.id)]);
            if (generation !== loadGeneration.current) return;
            setLoaded(true);
            a(Array.isArray(Y) ? Y : []), u(V.subscriptions ?? []);
            const W = (V.subscriptions ?? []).filter(L => L.status === "active"),
                X = W.find(L => L.plan_type === "quota") ?? null;
            D((X == null ? void 0 : X.balance) != null ? String(X!.balance) : ""), B(((I = W[0]) == null ? void 0 : I.plan_id) ?? (Array.isArray(Y) && (($ = Y[0]) == null ? void 0 : $.id)) ?? "")
        } catch (Y) {
            if (generation === loadGeneration.current) setLoadError(Y instanceof Error ? Y.message : '用户详情加载失败');
        } finally {
            if (generation === loadGeneration.current) h(!1)
        }
    }
    p.useEffect(() => {
        setLoaded(false); u([]); a([]); void S();
        return () => { loadGeneration.current += 1; };
    }, [e.id]);
    const E = o.find(I => I.status === "active" && I.plan_type === "quota") ?? null,
        M = o.find(I => I.status === "active" && I.plan_type !== "quota") ?? null;
    async function A(I: string) {
        if (I === e.role) return;
        const $ = userRoleLabels[I] ?? I,
            Y = e.role === "admin" || I === "user";
        if (await confirm(`将 ${e.email} 的角色设置为「${$}」？`, {
                danger: Y
            })) {
            x(!0);
            try {
                await userResources.setRole(e.id, {
                        role: I
                    }), r()
            } catch (V) {
                handleUserOperationError(V, s)
            } finally {
                x(!1)
            }
        }
    }
    async function z(I: string, $: boolean) {
        const Y = new Set<string>((e.permissions ?? []).filter(V => V === "account_pool_view"));
        $ ? Y.add(I) : Y.delete(I), x(!0);
        try {
            await userResources.setPermissions(e.id, {
                    permissions: Array.from(Y)
                }), r()
        } catch (V) {
            handleUserOperationError(V, s)
        } finally {
            x(!1)
        }
    }
    async function G() {
        if (!g) {
            handleUserOperationError(new Error("请选择套餐"), s);
            return
        }
        const I: SubscriptionInput = {
            plan_id: g
        };
        _.trim() !== "" && (I.balance = Number(_)), y.trim() !== "" && (I.expires_at = new Date(`${y}T23:59:59`).toISOString()), N({
            loading: !0,
            decision: null,
            error: null,
            payload: I
        });
        try {
            const $ = await userResources.previewSubscription(e.id, I);
            N(Y => Y && {
                ...Y,
                loading: !1,
                decision: $
            })
        } catch ($) {
            const Y = $ instanceof Error ? $.message : "预览失败";
            N(V => V && {
                ...V,
                loading: !1,
                error: Y
            })
        }
    }
    async function R() {
        if (!(!O || !O.decision)) {
            x(!0);
            try {
                await userResources.createSubscription(e.id, O.payload), b(""), j(""), N(null), r(), await S()
            } catch (I) {
                handleUserOperationError(I, s)
            } finally {
                x(!1)
            }
        }
    }
    async function K() {
        if (E) {
            if (k.trim() === "") {
                handleUserOperationError(new Error("余额不能为空"), s);
                return
            }
            x(!0);
            try {
                await plansResources.updateSubscriptionsById(E.id, {
                        balance: Number(k)
                    }), r(), await S()
            } catch (I) {
                handleUserOperationError(I, s)
            } finally {
                x(!1)
            }
        }
    }
    async function P(I: SubscriptionRecord) {
        const Y = I.plan_type === "quota" ? `清空 ${e.email} 的当前额度？
该额度记录将被置为 cancelled，用户无法继续使用。` : `取消 ${e.email} 的当前订阅？
该订阅将被标记为 cancelled。`;
        if (await confirm(Y, {
                danger: !0
            })) {
            x(!0);
            try {
                await plansResources.removeSubscriptionsById(I.id), r(), await S()
            } catch (V) {
                handleUserOperationError(V, s)
            } finally {
                x(!1)
            }
        }
    }
    return n.jsxs(ConsoleDrawer, {
        open: !0,
        onClose: t,
        title: `编辑用户 · ${e.email}`,
        width: 520,
        footer: n.jsx(ConsoleButton, {
            variant: "default",
            onClick: t,
            children: "关闭"
        }),
        children: [!loaded && d ? <DataPanelSkeleton label="正在加载用户详情" cards={4} rows={4} columns={3} formFields={4} /> : !loaded && loadError ? <LoadError message={loadError} onRetry={() => void S()} /> : n.jsxs("div", {
            className: "space-y-5",
            children: [loadError && <LoadError compact title="刷新失败" message={loadError} retrying={d} onRetry={() => void S()} />, n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "基本信息"
                }), n.jsxs("div", {
                    className: "grid grid-cols-2 gap-2 text-[13px]",
                    children: [n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("div", {
                            className: "text-[var(--ink-3)]",
                            children: "用户名"
                        }), n.jsx("div", {
                            className: "text-[var(--ink)]",
                            children: e.username
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("div", {
                            className: "text-[var(--ink-3)]",
                            children: "邮箱"
                        }), n.jsx("div", {
                            className: "text-[var(--ink)] truncate",
                            title: e.email,
                            children: e.email
                        })]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("div", {
                            className: "text-[var(--ink-3)]",
                            children: "角色"
                        }), n.jsx("div", {
                            className: "mt-0.5",
                            children: userRoleBadge(e.role, e.vendor_role)
                        }), userPermissionBadges(e.permissions)]
                    }), n.jsxs("div", {
                        className: "bg-[var(--rule-2)] px-3 py-2 rounded",
                        children: [n.jsx("div", {
                            className: "text-[var(--ink-3)]",
                            children: "账号状态"
                        }), n.jsx("div", {
                            className: "mt-0.5",
                            children: userStatusBadge(e.status)
                        })]
                    })]
                }), n.jsxs(FieldLabel, {
                    label: "修改角色",
                    children: [n.jsxs(ConsoleSelect, {
                        value: e.role,
                        disabled: m,
                        onChange: (I: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => void A(I.target.value),
                        children: [n.jsx("option", {
                            value: "user",
                            children: "普通用户"
                        }), n.jsx("option", {
                            value: "account_viewer",
                            children: "账号观察员"
                        }), n.jsx("option", {
                            value: "admin",
                            children: "超级管理员"
                        }), e.role === "vendor" && n.jsx("option", {
                            value: "vendor",
                            disabled: true,
                            children: "供应商"
                        })]
                    }), n.jsxs("div", {
                        className: "mt-1 text-[12.5px] leading-5 text-[var(--ink-3)]",
                        children: ["账号观察员：", accountViewerDescription]
                    })]
                })]
            }), n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "权限"
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] p-3 space-y-3 rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [userPermissionOptions.map(I => {
                        var Y;
                        const $ = !!((Y = e.permissions) != null && Y.includes(I.value));
                        return n.jsxs("label", {
                            className: "flex items-start gap-2 text-[13px]",
                            children: [n.jsx("input", {
                                type: "checkbox",
                                className: "mt-0.5",
                                checked: $,
                                disabled: m || e.role === "admin",
                                onChange: (V: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => void z(I.value, V.target.checked)
                            }), n.jsxs("span", {
                                children: [n.jsx("span", {
                                    className: "block text-[var(--ink)] font-medium",
                                    children: I.label
                                }), n.jsx("span", {
                                    className: "block text-[var(--ink-3)] mt-0.5",
                                    children: I.description
                                })]
                            })]
                        }, I.value)
                    }), e.role === "admin" && n.jsx("div", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: "管理员默认拥有全部权限，不需要单独勾选。"
                    })]
                })]
            }), E && n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "当前额度"
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] p-3 space-y-2 text-[13px] rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsxs("div", {
                        className: "flex items-baseline gap-2",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink)] font-medium",
                            children: E.plan_name ?? "—"
                        }), n.jsx(ConsoleBadge, {
                            tone: "info",
                            children: "额度"
                        }), n.jsx(ConsoleBadge, {
                            tone: "ok",
                            children: "active"
                        })]
                    }), n.jsxs("div", {
                        className: "text-[var(--ink-2)]",
                        children: ["剩余额度：", n.jsx("span", {
                            className: "text-[var(--ink)] tabular-nums",
                            children: E.balance ?? "—"
                        })]
                    }), n.jsxs("div", {
                        className: "pt-2 border-t border-[var(--rule)] flex items-end gap-2",
                        children: [n.jsx(FieldLabel, {
                            label: "直接设置余额",
                            className: "flex-1",
                            children: n.jsx(ConsoleInput, {
                                type: "number",
                                step: "0.01",
                                value: k,
                                onChange: (I: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => D(I.target.value)
                            })
                        }), n.jsx(ConsoleButton, {
                            size: "sm",
                            variant: "primary",
                            disabled: m,
                            onClick: K,
                            children: "保存"
                        }), n.jsx(ConsoleButton, {
                            size: "sm",
                            variant: "danger",
                            disabled: m,
                            onClick: () => P(E),
                            children: "清空额度"
                        })]
                    }), n.jsx("div", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: "额度型套餐：再次发放会自动合并到当前余额；也可在此直接增减。"
                    })]
                })]
            }), M && n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "当前订阅"
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] p-3 space-y-2 text-[13px] rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsxs("div", {
                        className: "flex items-baseline gap-2",
                        children: [n.jsx("span", {
                            className: "text-[var(--ink)] font-medium",
                            children: M.plan_name ?? "—"
                        }), n.jsx(ConsoleBadge, {
                            tone: "accent",
                            children: M.plan_type ?? "订阅"
                        }), M.usable === !1 ? n.jsx(ConsoleBadge, {
                            tone: "warn",
                            children: "capped"
                        }) : n.jsx(ConsoleBadge, {
                            tone: "ok",
                            children: "active"
                        })]
                    }), n.jsxs("div", {
                        className: "grid grid-cols-2 gap-2 text-[var(--ink-2)]",
                        children: [n.jsxs("div", {
                            children: ["到期：", n.jsx("span", {
                                className: "text-[var(--ink)] font-mono",
                                children: formatUserCreatedAt(M.expires_at)
                            })]
                        }), M.remaining_uses != null && n.jsxs("div", {
                            children: ["剩余次数：", n.jsx("span", {
                                className: "text-[var(--ink)] tabular-nums",
                                children: M.remaining_uses
                            })]
                        })]
                    }), M.caps && (() => {
                        const I = Object.entries(M.caps).filter(([, $]) => $ !== null);
                        return I.length === 0 ? n.jsx("div", {
                            className: "text-[12.5px] text-[var(--ink-3)]",
                            children: "此套餐未设置用量上限"
                        }) : n.jsxs("div", {
                            className: "pt-1 space-y-1",
                            children: [n.jsx("div", {
                                className: "text-[12px] text-[var(--ink-3)]",
                                children: "用量窗口"
                            }), I.map(([$, Y]) => {
                                const V = Math.min(100, Math.max(0, Y!.used / Y!.limit * 100)),
                                    W = Y!.used >= Y!.limit,
                                    X = V >= 80 && !W,
                                    L = W ? "var(--err)" : X ? "var(--warn)" : "var(--ok)";
                                return n.jsxs("div", {
                                    children: [n.jsxs("div", {
                                        className: "flex items-baseline justify-between text-[12.5px]",
                                        children: [n.jsx("span", {
                                            className: "text-[var(--ink-3)]",
                                            children: subscriptionCapLabels[$]
                                        }), n.jsxs("span", {
                                            className: `tabular-nums ${W?"text-[var(--err)]":"text-[var(--ink)]"}`,
                                            children: ["$", Y!.used.toFixed(4), " / $", Y!.limit.toFixed(2)]
                                        })]
                                    }), n.jsx("div", {
                                        className: "mt-0.5 h-[3px] rounded-full bg-[var(--rule)] overflow-hidden",
                                        children: n.jsx("div", {
                                            style: {
                                                width: `${V}%`,
                                                background: L,
                                                height: "100%",
                                                transition: "width 180ms ease"
                                            }
                                        })
                                    })]
                                }, $)
                            })]
                        })
                    })(), n.jsx("div", {
                        className: "pt-2 border-t border-[var(--rule)] flex justify-end",
                        children: n.jsx(ConsoleButton, {
                            size: "sm",
                            variant: "danger",
                            disabled: m,
                            onClick: () => P(M),
                            children: "取消订阅"
                        })
                    })]
                })]
            }), n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: (() => {
                        const I = i.find($ => $.id === g);
                        return I ? I.type === "quota" ? "发放额度" : "分配订阅" : "发放套餐"
                    })()
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] p-3 space-y-2 rounded-2xl shadow-[var(--shadow-xs)]",
                    children: [n.jsx(FieldLabel, {
                        label: "套餐",
                        children: n.jsxs(ConsoleSelect, {
                            value: g as string,
                            onChange: (I: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => B(I.target.value),
                            children: [n.jsx("optgroup", {
                                label: "额度型",
                                children: i.filter(I => I.type === "quota").map(I => n.jsxs("option", {
                                    value: I.id,
                                    children: [I.name, "（¥", I.price, "）"]
                                }, I.id))
                            }), n.jsx("optgroup", {
                                label: "订阅型",
                                children: i.filter(I => I.type !== "quota").map(I => n.jsxs("option", {
                                    value: I.id,
                                    children: [I.name, "（", I.type, " · ¥", I.price, "）"]
                                }, I.id))
                            })]
                        })
                    }), (() => {
                        const I = i.find($ => $.id === g);
                        return I ? I.type === "quota" ? n.jsx(FieldLabel, {
                            label: "发放额度（可选，留空使用套餐默认 quota_amount）",
                            children: n.jsx(ConsoleInput, {
                                type: "number",
                                step: "0.01",
                                placeholder: "¥",
                                value: _,
                                onChange: ($: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => b($.target.value)
                            })
                        }) : n.jsxs("div", {
                            className: "grid grid-cols-2 gap-2",
                            children: [n.jsx(FieldLabel, {
                                label: "初始余额（可选）",
                                children: n.jsx(ConsoleInput, {
                                    type: "number",
                                    step: "0.01",
                                    placeholder: "留空使用套餐默认",
                                    value: _,
                                    onChange: ($: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => b($.target.value)
                                })
                            }), n.jsx(FieldLabel, {
                                label: "到期日（可选，留空=按 duration_days）",
                                children: n.jsx(ConsoleInput, {
                                    type: "date",
                                    value: y,
                                    onChange: ($: ChangeEvent<HTMLInputElement & HTMLSelectElement>) => j($.target.value)
                                })
                            })]
                        }) : null
                    })(), n.jsx("div", {
                        className: "flex justify-end",
                        children: n.jsx(ConsoleButton, {
                            size: "sm",
                            variant: "primary",
                            disabled: m,
                            onClick: G,
                            children: "预览变更…"
                        })
                    }), n.jsx("div", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: "发放前会先计算变更方案（续期 / 升级 / 降级 / 合并 / 新开），确认后才执行。"
                    })]
                })]
            }), o.length > 1 && n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "历史记录"
                }), n.jsx("div", {
                    className: "border border-[var(--rule)] rounded-[12px] overflow-hidden",
                    children: n.jsxs("table", {
                        className: "w-full text-[12.5px] border-collapse",
                        children: [n.jsx("thead", {
                            children: n.jsxs("tr", {
                                className: "text-left text-[12px] text-[var(--ink-3)] bg-[var(--rule-2)]",
                                children: [n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "套餐"
                                }), n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "类型"
                                }), n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "状态"
                                }), n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "余额"
                                }), n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "到期"
                                }), n.jsx("th", {
                                    className: "px-2 py-1.5",
                                    children: "创建"
                                })]
                            })
                        }), n.jsx("tbody", {
                            children: o.map(I => n.jsxs("tr", {
                                className: "border-t border-[var(--rule)]",
                                children: [n.jsx("td", {
                                    className: "px-2 py-1.5",
                                    children: I.plan_name ?? "—"
                                }), n.jsx("td", {
                                    className: "px-2 py-1.5",
                                    children: n.jsx(ConsoleBadge, {
                                        tone: I.plan_type === "quota" ? "info" : "accent",
                                        children: I.plan_type === "quota" ? "额度" : I.plan_type ?? "订阅"
                                    })
                                }), n.jsx("td", {
                                    className: "px-2 py-1.5",
                                    children: n.jsx(ConsoleBadge, {
                                        tone: I.status === "active" ? "ok" : I.status === "merged" ? "info" : I.status === "cancelled" ? "mute" : "warn",
                                        children: I.status === "merged" ? "已合并" : I.status
                                    })
                                }), n.jsx("td", {
                                    className: "px-2 py-1.5 tabular-nums",
                                    children: I.balance ?? "—"
                                }), n.jsx("td", {
                                    className: "px-2 py-1.5 text-[var(--ink-3)]",
                                    children: formatUserDateInput(I.expires_at) || "—"
                                }), n.jsx("td", {
                                    className: "px-2 py-1.5 text-[var(--ink-3)]",
                                    children: formatUserDateInput(I.created_at) || "—"
                                })]
                            }, I.id))
                        })]
                    })
                })]
            })]
        }), O && createPortal(n.jsxs("div", {
            className: "fixed inset-0 z-[60] flex items-center justify-center",
            children: [n.jsx("div", {
                className: "absolute inset-0 bg-[var(--scrim)] backdrop-blur-[1px]",
                onClick: () => !m && N(null)
            }), n.jsxs("div", {
                className: "relative bg-[var(--surface)] border border-[var(--rule)] rounded shadow-[var(--shadow-pop)] w-full max-w-[480px] mx-4 overflow-hidden",
                children: [n.jsxs("div", {
                    className: "px-5 py-4 border-b border-[var(--rule)]",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("h3", {
                            className: "text-[14px] font-medium text-[var(--ink)]",
                            children: "发放变更预览"
                        }), O.decision && n.jsx(ConsoleBadge, {
                            tone: subscriptionDecisionLabels[O.decision.kind]!.tone,
                            children: subscriptionDecisionLabels[O.decision.kind]!.text
                        })]
                    }), n.jsxs("div", {
                        className: "text-[12.5px] text-[var(--ink-3)] mt-1",
                        children: ["用户：", e.email]
                    })]
                }), n.jsxs("div", {
                    className: "px-5 py-4 max-h-[380px] overflow-y-auto",
                    children: [O.loading && <DataPanelSkeleton label="正在计算方案" columns={2} rows={4} />, O.error && <LoadError message={O.error} onRetry={() => void G()} />, O.decision && n.jsxs("div", {
                        className: "space-y-3",
                        children: [n.jsx("p", {
                            className: "text-[13px] text-[var(--ink)] leading-relaxed",
                            children: O.decision.summary
                        }), n.jsx("dl", {
                            className: "divide-y divide-[var(--rule)] border-y border-[var(--rule)]",
                            children: O.decision.details.map((I, $) => n.jsxs("div", {
                                className: "flex items-center justify-between py-2 gap-3",
                                children: [n.jsx("dt", {
                                    className: "text-[12.5px] text-[var(--ink-3)] flex-shrink-0",
                                    children: I.label
                                }), n.jsx("dd", {
                                    className: "text-[13px] text-[var(--ink)] text-right tabular-nums",
                                    children: I.value
                                })]
                            }, $))
                        })]
                    })]
                }), n.jsxs("div", {
                    className: "px-5 py-3 border-t border-[var(--rule)] flex justify-end gap-2",
                    children: [n.jsx(ConsoleButton, {
                        size: "sm",
                        variant: "default",
                        disabled: m,
                        onClick: () => N(null),
                        children: "取消"
                    }), n.jsx(ConsoleButton, {
                        size: "sm",
                        variant: "primary",
                        disabled: m || O.loading || !!O.error || !O.decision,
                        onClick: R,
                        children: m ? "执行中…" : "确认发放"
                    })]
                })]
            })]
        }), document.body)]
    })
};
}
