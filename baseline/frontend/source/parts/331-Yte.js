function Yte() {
    const [e, t] = p.useState([]), [r, s] = p.useState([]), [i, a] = p.useState([]), [o, u] = p.useState(!0), [d, h] = p.useState(null), [m, x] = p.useState(!1), [g, B] = p.useState({
        user_id: "",
        plan_id: "",
        balance: "",
        expires_at: ""
    }), [_, b] = p.useState(null), [y, j] = p.useState(!1), k = p.useCallback(async () => {
        u(!0), h(null);
        try {
            const [E, M, A] = await Promise.all([Q("/admin/plans/subscriptions"), Q("/admin/plans"), Q("/admin/users?limit=200")]);
            t(Array.isArray(E) ? E : []), s(Array.isArray(M) ? M : []), a(A.users ?? [])
        } catch (E) {
            h((E == null ? void 0 : E.message) ?? "加载失败")
        } finally {
            u(!1)
        }
    }, []);
    p.useEffect(() => {
        k()
    }, [k]);
    async function D() {
        if (!(!g.user_id || !g.plan_id)) {
            j(!0);
            try {
                const E = {
                    user_id: g.user_id,
                    plan_id: g.plan_id
                };
                g.balance !== "" && (E.balance = Number(g.balance)), g.expires_at !== "" && (E.expires_at = g.expires_at), await Q("/admin/plans/subscriptions/grant", {
                    method: "POST",
                    body: JSON.stringify(E)
                }), x(!1), B({
                    user_id: "",
                    plan_id: "",
                    balance: "",
                    expires_at: ""
                }), await k()
            } catch (E) {
                await At.alert((E == null ? void 0 : E.message) ?? "授予失败")
            } finally {
                j(!1)
            }
        }
    }
    async function O(E) {
        if (await At.confirm(`撤销 ${E.username??E.user_id} 的订阅 ${E.plan_name??""}？`, {
                danger: !0
            })) try {
            await Q(`/admin/plans/subscriptions/${E.id}`, {
                method: "DELETE"
            }), await k()
        } catch (M) {
            await At.alert((M == null ? void 0 : M.message) ?? "撤销失败")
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
            await Q(`/admin/users/${_.user_id}/balance/adjust`, {
                method: "POST",
                body: JSON.stringify({
                    amount: E,
                    note: _.note
                })
            }), b(null), await k()
        } catch (M) {
            await At.alert((M == null ? void 0 : M.message) ?? "调整失败")
        } finally {
            j(!1)
        }
    }
    const S = [{
        key: "user",
        header: "用户",
        render: E => n.jsxs("div", {
            className: "flex flex-col",
            children: [n.jsx("span", {
                className: "text-[var(--ink)] font-medium",
                children: E.username ?? "-"
            }), n.jsx("span", {
                className: "text-[10px] text-[var(--ink-3)] font-mono",
                children: E.email ?? ""
            })]
        })
    }, {
        key: "plan",
        header: "套餐",
        render: E => n.jsxs("div", {
            className: "flex items-center gap-2",
            children: [n.jsx("span", {
                className: "font-mono",
                children: E.plan_name ?? "-"
            }), n.jsx(he, {
                tone: E.plan_type === "quota" ? "info" : "warn",
                children: E.plan_type === "quota" ? "按量" : "订阅"
            })]
        })
    }, {
        key: "balance",
        header: "余额",
        render: E => n.jsxs("span", {
            className: "font-mono tabular-nums",
            children: ["$", Number(E.balance ?? 0).toFixed(2)]
        })
    }, {
        key: "expires",
        header: "到期",
        render: E => n.jsx("span", {
            className: "font-mono text-[11px]",
            children: E.expires_at ? new Date(E.expires_at).toLocaleDateString() : "永久"
        })
    }, {
        key: "status",
        header: "状态",
        render: E => n.jsx(he, {
            tone: Vte(E.status),
            children: E.status
        })
    }, {
        key: "actions",
        header: "",
        render: E => n.jsxs("div", {
            className: "flex gap-1",
            children: [E.plan_type === "quota" && E.status === "active" && n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => b({
                    user_id: E.user_id,
                    username: E.username ?? E.user_id,
                    amount: "",
                    note: ""
                }),
                children: "调余额"
            }), E.status === "active" && n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => O(E),
                children: "撤销"
            })]
        })
    }];
    return n.jsxs("div", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between",
            children: [n.jsxs("div", {
                className: "text-[12px] text-[var(--ink-3)]",
                children: ["共 ", e.length, " 个活跃订阅"]
            }), n.jsx(F, {
                variant: "primary",
                size: "sm",
                onClick: () => x(!0),
                children: "手动授予"
            })]
        }), d && n.jsx("div", {
            className: "border border-[var(--err)] text-[var(--err)] text-[12px] px-3 py-2 rounded",
            children: d
        }), n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden",
            children: o ? n.jsx("div", {
                className: "p-6 text-center text-[12px] text-[var(--ink-3)]",
                children: "加载中…"
            }) : n.jsx(Sr, {
                rows: e,
                columns: S,
                emptyLabel: "暂无订阅。"
            })
        }), n.jsx(ir, {
            open: m,
            onClose: () => x(!1),
            title: "手动授予订阅",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => x(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: y || !g.user_id || !g.plan_id,
                    onClick: D,
                    children: y ? "处理中…" : "授予"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(te, {
                    label: "用户",
                    children: n.jsxs(nt, {
                        value: g.user_id,
                        onChange: E => B({
                            ...g,
                            user_id: E.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "选择…"
                        }), i.map(E => n.jsxs("option", {
                            value: E.id,
                            children: [E.username, " (", E.email, ")"]
                        }, E.id))]
                    })
                }), n.jsx(te, {
                    label: "套餐",
                    children: n.jsxs(nt, {
                        value: g.plan_id,
                        onChange: E => B({
                            ...g,
                            plan_id: E.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "选择…"
                        }), r.filter(E => E.enabled).map(E => n.jsxs("option", {
                            value: E.id,
                            children: [E.name, " — ", E.type]
                        }, E.id))]
                    })
                }), n.jsx(te, {
                    label: "初始余额（可选，留空使用 plan.quota_amount）",
                    children: n.jsx(ge, {
                        type: "number",
                        step: "0.01",
                        value: g.balance,
                        onChange: E => B({
                            ...g,
                            balance: E.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "到期时间（可选，留空使用 plan.duration_days）",
                    children: n.jsx(ge, {
                        type: "date",
                        value: g.expires_at,
                        onChange: E => B({
                            ...g,
                            expires_at: E.target.value
                        })
                    })
                })]
            })
        }), n.jsx(ir, {
            open: _ !== null,
            onClose: () => b(null),
            title: _ ? `调整余额 — ${_.username}` : "调整余额",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => b(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: y || !(_ != null && _.amount),
                    onClick: N,
                    children: y ? "处理中…" : "确认"
                })]
            }),
            children: _ && n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(te, {
                    label: "金额 ($)（正数为充值，负数为扣款）",
                    children: n.jsx(ge, {
                        type: "number",
                        step: "0.01",
                        value: _.amount,
                        onChange: E => b({
                            ..._,
                            amount: E.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "备注",
                    children: n.jsx(ge, {
                        value: _.note,
                        onChange: E => b({
                            ..._,
                            note: E.target.value
                        }),
                        placeholder: "管理员手动调账"
                    })
                })]
            })
        })]
    })
}
const Xte = [{
    value: "plans",
    label: "套餐"
}, {
    value: "pricing",
    label: "模型定价"
}, {
    value: "subs",
    label: "订阅"
}];

