function EW() {
    const e = Or(le => le.user),
        t = (e == null ? void 0 : e.role) === "admin",
        [r, s] = p.useState([]),
        [i, a] = p.useState([]),
        [o, u] = p.useState(!0),
        [d, h] = p.useState("mine"),
        [m, x] = p.useState(null),
        [g, B] = p.useState(!1),
        [_, b] = p.useState(""),
        [y, j] = p.useState(""),
        [k, D] = p.useState(!1),
        [O, N] = p.useState(null),
        [S, E] = p.useState(null),
        [M, A] = p.useState(!1),
        [z, G] = p.useState(null),
        [R, K] = p.useState(!1),
        [P, I] = p.useState(null),
        [$, Y] = p.useState(null),
        [V, W] = p.useState([]),
        X = p.useRef(!0),
        L = p.useCallback(async () => {
            try {
                const le = await Q("/clients");
                s(Array.isArray(le) ? le : [])
            } catch {
                s([])
            }
        }, []),
        H = p.useCallback(async () => {
            if (t) try {
                const le = await Q("/admin/clients/pending");
                a(Array.isArray(le) ? le : [])
            } catch {
                a([])
            }
        }, [t]),
        re = p.useCallback(async () => {
            try {
                const le = await Q("/groups");
                W(Array.isArray(le == null ? void 0 : le.items) ? le.items : [])
            } catch {
                W([])
            }
        }, []);
    p.useEffect(() => {
        Promise.all([L(), H(), re()]).finally(() => {
            u(!1), X.current = !1
        })
    }, [L, H, re]);
    const ue = () => {
            b(""), j(""), B(!0)
        },
        ye = async () => {
            const le = _.trim();
            if (!le) {
                j("请填写客户端名称");
                return
            }
            D(!0), j("");
            try {
                const Ue = await Q("/clients", {
                    method: "POST",
                    body: JSON.stringify({
                        name: le
                    })
                });
                B(!1), N({
                    title: "令牌创建成功",
                    description: "请立即保存下方令牌（以 sk- 开头），这是唯一一次完整明文展示的机会。新令牌状态为 pending，需管理员审核通过后才能使用。",
                    token: Ue.token ?? ""
                }), await L(), await H()
            } catch (Ue) {
                j(Ue instanceof Error ? Ue.message : "创建失败")
            } finally {
                D(!1)
            }
        }, Me = async () => {
            if (S) {
                A(!0);
                try {
                    await Q(`/clients/${S.id}`, {
                        method: "DELETE"
                    }), x({
                        message: `已删除 ${S.name}`,
                        tone: "ok"
                    }), E(null), await L()
                } catch (le) {
                    x({
                        message: le instanceof Error ? le.message : "删除失败",
                        tone: "err"
                    }), E(null)
                } finally {
                    A(!1)
                }
            }
        }, Re = async le => {
            if (le.status !== "active" && le.status !== "disabled") return;
            const Ue = le.status === "disabled";
            I(le.id);
            try {
                await Q(`/clients/${le.id}/${Ue?"enable":"disable"}`, {
                    method: "POST"
                }), x({
                    message: `已${Ue?"启用":"禁用"} ${le.name}`,
                    tone: "ok"
                }), await L()
            } catch (Ze) {
                x({
                    message: Ze instanceof Error ? Ze.message : `${Ue?"启用":"禁用"}失败`,
                    tone: "err"
                })
            } finally {
                I(null)
            }
        }, We = async () => {
            if (z) {
                K(!0);
                try {
                    const le = await Q(`/clients/${z.id}/rotate`, {
                            method: "POST"
                        }),
                        Ue = z.name;
                    G(null), N({
                        title: "令牌轮换成功",
                        description: `客户端 ${Ue} 的旧令牌已立即失效。请立即保存下方新令牌，关闭后将无法再次查看。`,
                        token: le.token
                    }), await L()
                } catch (le) {
                    x({
                        message: le instanceof Error ? le.message : "轮换失败",
                        tone: "err"
                    }), G(null)
                } finally {
                    K(!1)
                }
            }
        }, _e = async le => {
            try {
                await Q(`/admin/clients/${le}/approve`, {
                    method: "POST"
                }), x({
                    message: "已通过审核",
                    tone: "ok"
                }), await Promise.all([L(), H()])
            } catch (Ue) {
                x({
                    message: Ue instanceof Error ? Ue.message : "操作失败",
                    tone: "err"
                })
            }
        }, Te = async le => {
            try {
                await Q(`/admin/clients/${le}/reject`, {
                    method: "POST"
                }), x({
                    message: "已拒绝申请",
                    tone: "ok"
                }), await H()
            } catch (Ue) {
                x({
                    message: Ue instanceof Error ? Ue.message : "操作失败",
                    tone: "err"
                })
            }
        }, De = [{
            key: "name",
            header: "名称",
            render: le => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[13px] text-[var(--ink)]",
                    children: le.name
                }), t && le.owner_username && n.jsxs("div", {
                    className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                    children: [le.owner_username, le.owner_email && n.jsxs("span", {
                        className: "ml-1",
                        children: ["(", le.owner_email, ")"]
                    })]
                })]
            })
        }, {
            key: "token",
            header: "令牌",
            render: le => n.jsx(CW, {
                preview: le.token_preview
            })
        }, {
            key: "ip_allowlist",
            header: "IP 白名单",
            render: le => wW(le)
        }, {
            key: "quota",
            header: "额度",
            render: le => n.jsx(yW, {
                used: le.used_usd,
                quota: le.quota_usd,
                quota5h: le.quota_5h_usd,
                quota7d: le.quota_7d_usd
            })
        }, {
            key: "group",
            header: "调度组",
            render: le => le.group_name ? n.jsx(he, {
                tone: "info",
                children: le.group_name
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "created_at",
            header: "创建时间",
            render: le => n.jsx("span", {
                className: "text-[var(--ink-2)] tabular-nums",
                children: EA(le.created_at)
            })
        }, {
            key: "status",
            header: "状态",
            render: le => bW(le.status)
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: le => n.jsx(kW, {
                client: le,
                statusBusy: P === le.id,
                onEdit: Y,
                onToggleStatus: Re,
                onRotate: G,
                onDelete: E
            }),
            className: "text-right"
        }], Z = [{
            key: "name",
            header: "名称",
            render: le => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[13px] text-[var(--ink)]",
                    children: le.name
                }), le.owner_username && n.jsxs("div", {
                    className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                    children: [le.owner_username, le.owner_email && n.jsxs("span", {
                        className: "ml-1",
                        children: ["(", le.owner_email, ")"]
                    })]
                })]
            })
        }, {
            key: "group",
            header: "调度组",
            render: le => le.group_name ? n.jsx(he, {
                tone: "info",
                children: le.group_name
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "created_at",
            header: "申请时间",
            render: le => n.jsx("span", {
                className: "text-[var(--ink-2)] tabular-nums",
                children: EA(le.created_at)
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: le => n.jsxs("div", {
                className: "flex items-center gap-1.5 justify-end",
                children: [n.jsx(F, {
                    size: "sm",
                    variant: "primary",
                    onClick: () => _e(le.id),
                    children: "通过"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    onClick: () => Te(le.id),
                    children: "拒绝"
                })]
            }),
            className: "text-right"
        }];
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsx(jW, {
            toast: m,
            onClose: () => x(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "令牌管理"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "管理接入网关的 API 令牌"
                })]
            }), n.jsx(F, {
                variant: "primary",
                onClick: ue,
                children: "新建令牌"
            })]
        }), t && n.jsx("div", {
            className: "flex items-center gap-3",
            children: n.jsx(_r, {
                value: d,
                onChange: h,
                options: [{
                    value: "mine",
                    label: "我的"
                }, {
                    value: "pending",
                    label: i.length > 0 ? `待审核 (${i.length})` : "待审核"
                }]
            })
        }), o ? n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }) : d === "pending" && t ? n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: i,
                columns: Z,
                emptyLabel: "没有待审核的客户端。"
            })
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: r,
                columns: De,
                emptyLabel: "还没有客户端，点击右上角创建。"
            })
        }), n.jsx(ir, {
            open: g,
            title: "新建令牌",
            onClose: () => B(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => B(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: ye,
                    disabled: k || !_.trim(),
                    children: k ? "创建中…" : "创建"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx("p", {
                    className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
                    children: "每个 client 代表一台设备的凭证。创建后初始为 pending 状态，需管理员审核通过后方可使用。"
                }), n.jsx(te, {
                    label: "名称",
                    hint: "建议使用设备名，如 alice-macbook",
                    children: n.jsx(ge, {
                        autoFocus: !0,
                        value: _,
                        onChange: le => {
                            b(le.target.value), j("")
                        },
                        onKeyDown: le => {
                            le.key === "Enter" && ye()
                        },
                        placeholder: "my-macbook"
                    })
                }), y && n.jsx("div", {
                    className: "text-[11px]",
                    style: {
                        color: "var(--err)"
                    },
                    children: y
                })]
            })
        }), n.jsx(SW, {
            state: O,
            onClose: () => N(null)
        }), n.jsx(NW, {
            client: $,
            groups: V,
            onClose: () => Y(null),
            onSaved: le => {
                x({
                    message: le,
                    tone: "ok"
                }), L()
            }
        }), n.jsx(ir, {
            open: !!S,
            title: "删除客户端",
            onClose: () => E(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => E(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "danger",
                    onClick: Me,
                    disabled: M,
                    children: M ? "删除中…" : "删除"
                })]
            }),
            children: n.jsxs("p", {
                className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
                children: ["确定删除客户端「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: S == null ? void 0 : S.name
                }), "」？ 该客户端的令牌将立即失效，此操作不可撤销。"]
            })
        }), n.jsx(ir, {
            open: !!z,
            title: "轮换令牌",
            onClose: () => G(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => G(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: We,
                    disabled: R,
                    children: R ? "轮换中…" : "确认轮换"
                })]
            }),
            children: n.jsxs("p", {
                className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
                children: ["将为客户端「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: z == null ? void 0 : z.name
                }), "」生成一条新的令牌， 旧令牌立即失效。轮换后请在客户端配置中手动替换令牌。"]
            })
        })]
    })
}

