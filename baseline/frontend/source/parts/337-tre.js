function tre() {
    const [e, t] = p.useState("list"), [r, s] = p.useState([]), [i, a] = p.useState(!0), [o, u] = p.useState(null), [d, h] = p.useState(!1), [m, x] = p.useState(null), [g, B] = p.useState(YT()), [_, b] = p.useState(""), [y, j] = p.useState(!1), [k, D] = p.useState(null), [O, N] = p.useState(!1), [S, E] = p.useState(""), [M, A] = p.useState(null), [z, G] = p.useState(!1), R = p.useCallback(async () => {
        try {
            const W = await Q("/admin/campaigns");
            s(Array.isArray(W == null ? void 0 : W.campaigns) ? W.campaigns : [])
        } catch (W) {
            u({
                message: W instanceof Error ? W.message : "加载失败",
                tone: "err"
            }), s([])
        }
    }, []);
    p.useEffect(() => {
        R().finally(() => a(!1))
    }, [R]), p.useEffect(() => {
        e === "stats" && !S && r.length > 0 && E(r[0].id)
    }, [e, r, S]), p.useEffect(() => {
        if (e !== "stats" || !S) {
            A(null);
            return
        }
        let W = !1;
        return G(!0), Q(`/admin/campaigns/${S}/stats`).then(X => {
            W || A(X)
        }).catch(X => {
            W || (A(null), u({
                message: X instanceof Error ? X.message : "加载统计失败",
                tone: "err"
            }))
        }).finally(() => {
            W || G(!1)
        }), () => {
            W = !0
        }
    }, [e, S]);
    const K = () => {
            x(null), B(YT()), b(""), h(!0)
        },
        P = W => {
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
                m ? (await Q(`/admin/campaigns/${m.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(ue)
                }), u({
                    message: `已更新 ${W}`,
                    tone: "ok"
                })) : (await Q("/admin/campaigns", {
                    method: "POST",
                    body: JSON.stringify(ue)
                }), u({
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
                    await Q(`/admin/campaigns/${k.id}`, {
                        method: "DELETE"
                    }), u({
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
        }, Y = p.useMemo(() => [{
            key: "name",
            header: "活动",
            render: W => n.jsxs("span", {
                className: "inline-flex items-center gap-2",
                children: [n.jsx("span", {
                    className: "text-[13px] text-[var(--ink)]",
                    children: W.name
                }), n.jsx(he, {
                    tone: "info",
                    children: W.type
                })]
            })
        }, {
            key: "status",
            header: "状态",
            render: W => n.jsx(he, {
                tone: VT(W.status),
                children: W.status
            })
        }, {
            key: "uses",
            header: "已用 / 名额",
            render: W => n.jsxs("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: [W.current_uses, " / ", W.max_uses ?? "—"]
            })
        }, {
            key: "codes_per_user",
            header: "每人码数",
            render: W => n.jsx("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: W.codes_per_user
            })
        }, {
            key: "start_at",
            header: "开始",
            render: W => n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: J0(W.start_at)
            })
        }, {
            key: "end_at",
            header: "截止",
            render: W => n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: J0(W.end_at)
            })
        }, {
            key: "actions",
            header: n.jsx("span", {
                className: "block text-right",
                children: "操作"
            }),
            render: W => n.jsxs("div", {
                className: "flex items-center gap-1.5 justify-end",
                children: [n.jsx(F, {
                    size: "sm",
                    variant: "default",
                    onClick: () => {
                        E(W.id), t("stats")
                    },
                    children: "统计"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "default",
                    onClick: () => P(W),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    onClick: () => D(W),
                    children: "删除"
                })]
            }),
            className: "text-right"
        }], []), V = r.find(W => W.id === S) ?? null;
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-6",
        children: [n.jsx(Zte, {
            toast: o,
            onClose: () => u(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "推广活动"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "邀请 / 奖励活动配置与统计。创建活动必须设定截止时间与名额上限。"
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2",
                children: [n.jsx(_r, {
                    value: e,
                    onChange: t,
                    options: [{
                        value: "list",
                        label: "活动"
                    }, {
                        value: "stats",
                        label: "统计"
                    }]
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: K,
                    children: "新建活动"
                })]
            })]
        }), i ? n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }) : e === "list" ? n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: r,
                columns: Y,
                emptyLabel: "暂无活动。点击右上角新建。"
            })
        }) : n.jsxs("div", {
            className: "space-y-4",
            children: [n.jsxs("div", {
                className: "flex items-center gap-3",
                children: [n.jsx(te, {
                    label: "选择活动",
                    className: "min-w-[280px]",
                    children: n.jsxs(nt, {
                        value: S,
                        onChange: W => E(W.target.value),
                        children: [n.jsx("option", {
                            value: "",
                            children: "—"
                        }), r.map(W => n.jsx("option", {
                            value: W.id,
                            children: W.name
                        }, W.id))]
                    })
                }), V && n.jsxs("div", {
                    className: "text-[11px] font-mono text-[var(--ink-3)] flex items-center gap-2",
                    children: [n.jsx(he, {
                        tone: VT(V.status),
                        children: V.status
                    }), n.jsxs("span", {
                        children: ["截止 ", J0(V.end_at)]
                    })]
                })]
            }), S ? z ? n.jsx("div", {
                className: "text-[13px] text-[var(--mute)]",
                children: "Loading…"
            }) : M ? n.jsxs(n.Fragment, {
                children: [n.jsxs("div", {
                    className: "grid grid-cols-3 gap-3",
                    children: [n.jsx(V0, {
                        label: "邀请码总数",
                        value: M.total_codes
                    }), n.jsx(V0, {
                        label: "总使用次数",
                        value: M.total_uses
                    }), n.jsx(V0, {
                        label: "已发放奖励",
                        value: M.total_rewards_issued
                    })]
                }), n.jsxs("div", {
                    className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
                    children: [n.jsx("div", {
                        className: "px-3 py-2 border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-3)]",
                        children: "Top 邀请人"
                    }), n.jsx(Sr, {
                        rows: M.top_inviters.map((W, X) => ({
                            id: `${X}-${W.user}`,
                            ...W
                        })),
                        columns: [{
                            key: "user",
                            header: "用户",
                            render: W => n.jsx("span", {
                                className: "text-[var(--ink)]",
                                children: W.user
                            })
                        }, {
                            key: "count",
                            header: n.jsx("span", {
                                className: "block text-right",
                                children: "绑定数"
                            }),
                            render: W => n.jsx("span", {
                                className: "tabular-nums text-[var(--ink-2)] block text-right",
                                children: W.count
                            }),
                            className: "text-right"
                        }],
                        emptyLabel: "暂无邀请记录。"
                    })]
                })]
            }) : n.jsx("div", {
                className: "p-6 text-[12px] text-[var(--err)] border border-[var(--rule)] rounded bg-[var(--surface)]",
                children: "统计加载失败。"
            }) : n.jsx("div", {
                className: "p-6 text-[12px] text-[var(--ink-3)] border border-[var(--rule)] rounded bg-[var(--surface)]",
                children: "请选择活动查看统计。"
            })]
        }), n.jsx(ir, {
            open: d,
            title: m ? `编辑 ${m.name}` : "新建活动",
            onClose: () => h(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => h(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: I,
                    disabled: y || !g.name.trim() || !g.end_at,
                    children: y ? "保存中…" : "保存"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "名称",
                        children: n.jsx(ge, {
                            autoFocus: !0,
                            value: g.name,
                            onChange: W => {
                                B(X => ({
                                    ...X,
                                    name: W.target.value
                                })), b("")
                            },
                            placeholder: "春季邀请活动"
                        })
                    }), n.jsx(te, {
                        label: "类型",
                        children: n.jsxs(nt, {
                            value: g.type,
                            onChange: W => B(X => ({
                                ...X,
                                type: W.target.value
                            })),
                            children: [n.jsx("option", {
                                value: "invite",
                                children: "邀请"
                            }), n.jsx("option", {
                                value: "promotion",
                                children: "推广"
                            }), n.jsx("option", {
                                value: "referral",
                                children: "推荐"
                            }), n.jsx("option", {
                                value: "other",
                                children: "其他"
                            })]
                        })
                    })]
                }), n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "状态",
                        children: n.jsxs(nt, {
                            value: g.status,
                            onChange: W => B(X => ({
                                ...X,
                                status: W.target.value
                            })),
                            children: [n.jsx("option", {
                                value: "active",
                                children: "active"
                            }), n.jsx("option", {
                                value: "paused",
                                children: "paused"
                            }), n.jsx("option", {
                                value: "ended",
                                children: "ended"
                            })]
                        })
                    }), n.jsx(te, {
                        label: "名额上限 (max_uses)",
                        hint: "不允许无上限",
                        children: n.jsx(ge, {
                            type: "number",
                            min: 1,
                            value: g.max_uses,
                            onChange: W => B(X => ({
                                ...X,
                                max_uses: Number(W.target.value)
                            }))
                        })
                    })]
                }), n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "开始日期",
                        children: n.jsx(ge, {
                            type: "date",
                            value: g.start_at,
                            onChange: W => B(X => ({
                                ...X,
                                start_at: W.target.value
                            }))
                        })
                    }), n.jsx(te, {
                        label: "截止日期",
                        hint: "必填",
                        children: n.jsx(ge, {
                            type: "date",
                            value: g.end_at,
                            onChange: W => {
                                B(X => ({
                                    ...X,
                                    end_at: W.target.value
                                })), b("")
                            }
                        })
                    })]
                }), n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "邀请码前缀",
                        children: n.jsx(ge, {
                            value: g.code_prefix,
                            onChange: W => B(X => ({
                                ...X,
                                code_prefix: W.target.value
                            })),
                            placeholder: "SPR"
                        })
                    }), n.jsx(te, {
                        label: "每人码数 (codes_per_user)",
                        children: n.jsx(ge, {
                            type: "number",
                            min: 1,
                            value: g.codes_per_user,
                            onChange: W => B(X => ({
                                ...X,
                                codes_per_user: Number(W.target.value)
                            }))
                        })
                    })]
                }), n.jsx(te, {
                    label: "绑定窗口 (bind_window)",
                    hint: "PostgreSQL interval, 默认 5 days",
                    children: n.jsx(ge, {
                        value: g.bind_window,
                        onChange: W => B(X => ({
                            ...X,
                            bind_window: W.target.value
                        })),
                        placeholder: "5 days"
                    })
                }), n.jsx(bt, {
                    label: "需要邀请码",
                    checked: g.invite_required,
                    onChange: W => B(X => ({
                        ...X,
                        invite_required: W.target.checked
                    }))
                }), n.jsx(te, {
                    label: "邀请人奖励 (JSON)",
                    hint: '可选，例如 {"type":"balance","amount":10}',
                    children: n.jsx("textarea", {
                        value: g.inviter_rewards_text,
                        onChange: W => B(X => ({
                            ...X,
                            inviter_rewards_text: W.target.value
                        })),
                        rows: 3,
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] transition-shadow resize-y"
                    })
                }), n.jsx(te, {
                    label: "被邀请人奖励 (JSON)",
                    hint: "可选",
                    children: n.jsx("textarea", {
                        value: g.invitee_rewards_text,
                        onChange: W => B(X => ({
                            ...X,
                            invitee_rewards_text: W.target.value
                        })),
                        rows: 3,
                        className: "border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] transition-shadow resize-y"
                    })
                }), _ && n.jsx("div", {
                    className: "text-[11px]",
                    style: {
                        color: "var(--err)"
                    },
                    children: _
                })]
            })
        }), n.jsx(ir, {
            open: !!k,
            title: "删除活动",
            onClose: () => D(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => D(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "danger",
                    onClick: $,
                    disabled: O,
                    children: O ? "删除中…" : "删除"
                })]
            }),
            children: k && n.jsxs("p", {
                className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
                children: ["确定删除活动「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: k.name
                }), "」？ 如该活动已生成邀请码，需先撤销全部邀请码后才能删除。"]
            })
        })]
    })
}

