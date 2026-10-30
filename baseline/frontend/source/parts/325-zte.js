function zte({
    user: e,
    groups: t,
    onChange: r,
    onError: s
}) {
    const [i, a] = p.useState(!1), [o, u] = p.useState(!1), [d, h] = p.useState(!1);
    async function m() {
        if (await At.confirm(`封禁 ${e.email}？
该用户名下所有 client 将立刻失效。`, {
                danger: !0
            })) {
            u(!0);
            try {
                await Q(`/admin/users/${e.id}/ban`, {
                    method: "POST"
                }), r()
            } catch (k) {
                zi(k, s)
            } finally {
                u(!1)
            }
        }
    }
    async function x() {
        u(!0);
        try {
            await Q(`/admin/users/${e.id}/unban`, {
                method: "POST"
            }), r()
        } catch (k) {
            zi(k, s)
        } finally {
            u(!1)
        }
    }
    async function g(k, D) {
        u(!0);
        try {
            const O = D === "" || D === "auto" ? null : D;
            await Q(`/admin/groups/clients/${k}`, {
                method: "POST",
                body: JSON.stringify({
                    groupId: O
                })
            }), r()
        } catch (O) {
            zi(O, s)
        } finally {
            u(!1)
        }
    }
    async function B(k) {
        u(!0);
        try {
            await Q(`/admin/clients/${k}/approve`, {
                method: "POST"
            }), r()
        } catch (D) {
            zi(D, s)
        } finally {
            u(!1)
        }
    }
    async function _(k, D) {
        if (await At.confirm(`驳回并删除客户端「${D}」？此操作不可恢复。`, {
                danger: !0
            })) {
            u(!0);
            try {
                await Q(`/admin/clients/${k}/reject`, {
                    method: "POST"
                }), r()
            } catch (O) {
                zi(O, s)
            } finally {
                u(!1)
            }
        }
    }
    async function b(k, D) {
        if (await At.confirm(`停用客户端「${D}」？用户将无法继续使用该 client。`, {
                danger: !0
            })) {
            u(!0);
            try {
                await Q(`/clients/${k}/suspend`, {
                    method: "POST"
                }), r()
            } catch (O) {
                zi(O, s)
            } finally {
                u(!1)
            }
        }
    }
    async function y(k) {
        u(!0);
        try {
            await Q(`/clients/${k}/activate`, {
                method: "POST"
            }), r()
        } catch (D) {
            zi(D, s)
        } finally {
            u(!1)
        }
    }
    const j = e.clients ?? [];
    return n.jsxs(n.Fragment, {
        children: [n.jsxs("tr", {
            className: "border-b border-[var(--rule)]",
            children: [n.jsx("td", {
                className: "px-3 py-2 text-[var(--ink)]",
                children: e.email
            }), n.jsx("td", {
                className: "px-3 py-2 text-[var(--ink-2)]",
                children: e.username
            }), n.jsxs("td", {
                className: "px-3 py-2",
                children: [b6(e.role), C6(e.permissions)]
            }), n.jsx("td", {
                className: "px-3 py-2",
                children: w6(e.status)
            }), n.jsx("td", {
                className: "px-3 py-2 tabular-nums text-[var(--ink-2)]",
                children: j.length
            }), n.jsx("td", {
                className: "px-3 py-2",
                children: n.jsxs("div", {
                    className: "flex flex-wrap gap-1.5 justify-end",
                    children: [n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        onClick: () => a(k => !k),
                        children: i ? "收起" : "展开"
                    }), n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        disabled: o,
                        onClick: () => h(!0),
                        children: "编辑"
                    }), e.status === "active" ? n.jsx(F, {
                        size: "sm",
                        variant: "danger",
                        disabled: o,
                        onClick: m,
                        children: "封禁"
                    }) : n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        disabled: o,
                        onClick: x,
                        children: "解封"
                    })]
                })
            })]
        }), i && n.jsx("tr", {
            children: n.jsx("td", {
                colSpan: 6,
                className: "bg-[var(--rule-2)] px-4 py-3",
                children: j.length === 0 ? n.jsx("div", {
                    className: "text-[12px] text-[var(--ink-3)]",
                    children: "该用户没有 client。"
                }) : n.jsxs("table", {
                    className: "w-full text-[12px] border-collapse",
                    children: [n.jsx("thead", {
                        children: n.jsxs("tr", {
                            className: "text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: [n.jsx("th", {
                                className: "px-2 py-1.5",
                                children: "名称"
                            }), n.jsx("th", {
                                className: "px-2 py-1.5",
                                children: "状态"
                            }), n.jsx("th", {
                                className: "px-2 py-1.5",
                                children: "账号组"
                            }), n.jsx("th", {
                                className: "px-2 py-1.5",
                                children: "创建时间"
                            }), n.jsx("th", {
                                className: "px-2 py-1.5 text-right",
                                children: "操作"
                            })]
                        })
                    }), n.jsx("tbody", {
                        children: j.map(k => n.jsxs("tr", {
                            className: "border-t border-[var(--rule)]",
                            children: [n.jsx("td", {
                                className: "px-2 py-1.5 text-[var(--ink)]",
                                children: k.name
                            }), n.jsx("td", {
                                className: "px-2 py-1.5",
                                children: Ute(k.status)
                            }), n.jsx("td", {
                                className: "px-2 py-1.5",
                                children: n.jsxs(nt, {
                                    value: k.group_id ?? "",
                                    disabled: o,
                                    onChange: D => g(k.id, D.target.value),
                                    children: [n.jsx("option", {
                                        value: "",
                                        children: "自动（auto）"
                                    }), t.map(D => n.jsx("option", {
                                        value: D.id,
                                        children: D.name
                                    }, D.id))]
                                })
                            }), n.jsx("td", {
                                className: "px-2 py-1.5 text-[var(--ink-3)] tabular-nums",
                                children: j6(k.created_at)
                            }), n.jsx("td", {
                                className: "px-2 py-1.5",
                                children: n.jsxs("div", {
                                    className: "flex flex-wrap gap-1 justify-end",
                                    children: [k.status === "pending" && n.jsxs(n.Fragment, {
                                        children: [n.jsx(F, {
                                            size: "sm",
                                            variant: "primary",
                                            disabled: o,
                                            onClick: () => B(k.id),
                                            children: "审核通过"
                                        }), n.jsx(F, {
                                            size: "sm",
                                            variant: "danger",
                                            disabled: o,
                                            onClick: () => _(k.id, k.name),
                                            children: "驳回"
                                        })]
                                    }), k.status === "active" && n.jsx(F, {
                                        size: "sm",
                                        variant: "danger",
                                        disabled: o,
                                        onClick: () => b(k.id, k.name),
                                        children: "停用"
                                    }), k.status === "suspended" && n.jsx(F, {
                                        size: "sm",
                                        variant: "default",
                                        disabled: o,
                                        onClick: () => y(k.id),
                                        children: "启用"
                                    })]
                                })
                            })]
                        }, k.id))
                    })]
                })
            })
        }), d && n.jsx(Gte, {
            user: e,
            onClose: () => h(!1),
            onChange: r,
            onError: s
        })]
    })
}

