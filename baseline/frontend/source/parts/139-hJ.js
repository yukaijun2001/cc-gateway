function hJ() {
    const e = Or(D => D.user),
        t = Or(D => D.fetchMe),
        r = Or(D => D.logout),
        s = ai(),
        [i, a] = p.useState((e == null ? void 0 : e.username) ?? ""),
        [o, u] = p.useState(!1),
        [d, h] = p.useState(null),
        [m, x] = p.useState(null),
        g = i.trim(),
        B = cJ.test(g),
        _ = g !== ((e == null ? void 0 : e.username) ?? ""),
        b = !o && _ && B,
        y = p.useMemo(() => dJ(e == null ? void 0 : e.created_at), [e]),
        j = async () => {
            if (h(null), x(null), !B) {
                h("用户名需为 4-32 个字符，仅限字母、数字、下划线或中文");
                return
            }
            u(!0);
            try {
                await Q("/auth/me", {
                    method: "PATCH",
                    body: JSON.stringify({
                        username: g
                    })
                }), await t(), x("已保存")
            } catch (D) {
                h((D == null ? void 0 : D.message) ?? "保存失败")
            } finally {
                u(!1)
            }
        }, k = async () => {
            await r(), s("/auth")
        };
    return n.jsxs("div", {
        className: "max-w-[720px] mx-auto space-y-8",
        children: [n.jsxs("div", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif text-[var(--ink)]",
                children: "设置"
            }), n.jsx("p", {
                className: "mt-1 text-[13px] text-[var(--mute)]",
                children: "账户与偏好"
            })]
        }), n.jsxs("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-5 space-y-4",
            children: [n.jsx("div", {
                children: n.jsx("h2", {
                    className: "text-[14px] font-mono uppercase tracking-wider text-[var(--ink-2)]",
                    children: "账户信息"
                })
            }), n.jsxs("div", {
                className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
                children: [n.jsx(te, {
                    label: "邮箱",
                    children: n.jsx(ge, {
                        type: "email",
                        value: (e == null ? void 0 : e.email) ?? "",
                        disabled: !0
                    })
                }), n.jsx(te, {
                    label: "角色",
                    children: n.jsx(ge, {
                        type: "text",
                        value: uJ(e == null ? void 0 : e.role),
                        disabled: !0
                    })
                }), n.jsx(te, {
                    label: "用户名",
                    hint: "4-32 字符，仅限字母、数字、下划线或中文",
                    children: n.jsx(ge, {
                        type: "text",
                        value: i,
                        onChange: D => a(D.target.value),
                        placeholder: "输入新的用户名",
                        autoComplete: "off"
                    })
                }), y && n.jsx(te, {
                    label: "注册时间",
                    children: n.jsx(ge, {
                        type: "text",
                        value: y,
                        disabled: !0
                    })
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-3 pt-1",
                children: [n.jsx(F, {
                    variant: "primary",
                    onClick: j,
                    disabled: !b,
                    children: o ? "保存中…" : "保存更改"
                }), m && n.jsx("span", {
                    className: "text-[12px] font-mono text-[var(--ok)]",
                    children: m
                }), d && n.jsx("span", {
                    className: "text-[12px] font-mono text-[var(--err)]",
                    children: d
                })]
            })]
        }), n.jsxs("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-5 space-y-4",
            children: [n.jsx("h2", {
                className: "text-[14px] font-mono uppercase tracking-wider text-[var(--ink-2)]",
                children: "偏好"
            }), n.jsx(te, {
                label: "语言",
                children: n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx(bk, {
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded hover:bg-[var(--rule-2)] transition-colors"
                    }), n.jsx("span", {
                        className: "text-[11px] text-[var(--ink-3)]",
                        children: "点击切换中英文"
                    })]
                })
            })]
        }), n.jsxs("section", {
            className: "border border-[var(--err)] bg-[var(--surface)] rounded p-5 space-y-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h2", {
                    className: "text-[14px] font-mono uppercase tracking-wider text-[var(--err)]",
                    children: "危险区域"
                }), n.jsx("p", {
                    className: "mt-1 text-[12px] text-[var(--mute)]",
                    children: "以下操作不可逆。如需处理请联系管理员。"
                })]
            }), n.jsxs("div", {
                className: "flex flex-wrap gap-2",
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: !0,
                    children: "清空请求日志"
                }), n.jsx(F, {
                    variant: "ghost",
                    disabled: !0,
                    children: "撤销所有 client"
                }), n.jsx(F, {
                    variant: "ghost",
                    disabled: !0,
                    children: "注销账户"
                })]
            })]
        }), n.jsx("div", {
            className: "pt-2",
            children: n.jsx(F, {
                variant: "ghost",
                onClick: k,
                children: "退出登录"
            })
        })]
    })
}

function zm(e) {
    return Number(e ?? 0).toLocaleString()
}

