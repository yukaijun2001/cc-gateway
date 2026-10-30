function Rte() {
    const [e, t] = p.useState([]), [r, s] = p.useState(!0), [i, a] = p.useState(null), [o, u] = p.useState(() => new Set), [d, h] = p.useState(!1), [m, x] = p.useState(null), [g, B] = p.useState(""), [_, b] = p.useState(""), [y, j] = p.useState("1.000"), [k, D] = p.useState(""), [O, N] = p.useState(""), [S, E] = p.useState(!1), [M, A] = p.useState(null), [z, G] = p.useState(!1), R = p.useCallback(async () => {
        try {
            const W = await Q("/admin/groups");
            t(Array.isArray(W == null ? void 0 : W.items) ? W.items : [])
        } catch (W) {
            a({
                message: W instanceof Error ? W.message : "加载失败",
                tone: "err"
            }), t([])
        }
    }, []);
    p.useEffect(() => {
        R().finally(() => s(!1))
    }, [R]);
    const K = () => {
            x(null), B(""), b(""), j("1.000"), D(""), N(""), h(!0)
        },
        P = W => {
            x(W), B(W.name), b(W.description ?? ""), j(W0(W.cost_multiplier)), D(W.color ?? ""), N(""), h(!0)
        },
        I = async () => {
            const W = g.trim();
            if (!W) {
                N("请填写名称");
                return
            }
            const X = y.trim(),
                L = X === "" ? 1 : Number(X);
            if (!Number.isFinite(L) || L < .1 || L > 10) {
                N("倍率必须是 0.1 ~ 10 之间的数字");
                return
            }
            E(!0), N("");
            try {
                const H = JSON.stringify({
                    name: W,
                    description: _.trim() || null,
                    cost_multiplier: L,
                    color: k === "" ? null : k
                });
                m ? (await Q(`/admin/groups/${m.id}`, {
                    method: "PATCH",
                    body: H
                }), a({
                    message: `已更新 ${W}`,
                    tone: "ok"
                })) : (await Q("/admin/groups", {
                    method: "POST",
                    body: H
                }), a({
                    message: `已创建 ${W}`,
                    tone: "ok"
                })), h(!1), await R()
            } catch (H) {
                N(H instanceof Error ? H.message : "保存失败")
            } finally {
                E(!1)
            }
        }, $ = async () => {
            if (M) {
                G(!0);
                try {
                    await Q(`/admin/groups/${M.id}`, {
                        method: "DELETE"
                    }), a({
                        message: `已删除 ${M.name}`,
                        tone: "ok"
                    }), A(null), await R()
                } catch (W) {
                    a({
                        message: W instanceof Error ? W.message : "删除失败",
                        tone: "err"
                    }), A(null)
                } finally {
                    G(!1)
                }
            }
        }, Y = async W => {
            const X = !W.vendor_assignable;
            u(L => new Set(L).add(W.id));
            try {
                await Q(`/admin/groups/${W.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        vendor_assignable: X
                    })
                }), t(L => L.map(H => H.id === W.id ? {
                    ...H,
                    vendor_assignable: X
                } : H)), a({
                    message: X ? `已开放 ${W.name}；仍需在供应商管理中单独授权` : `已暂停所有供应商使用 ${W.name}`,
                    tone: "ok"
                })
            } catch (L) {
                a({
                    message: L instanceof Error ? L.message : "更新供应商可分配性失败",
                    tone: "err"
                })
            } finally {
                u(L => {
                    const H = new Set(L);
                    return H.delete(W.id), H
                })
            }
        }, V = [{
            key: "name",
            header: "名称",
            render: W => n.jsxs("span", {
                className: "inline-flex items-center gap-2",
                children: [n.jsx(Su, {
                    id: W.id,
                    name: W.name,
                    color: W.color
                }), W.is_default && n.jsx(he, {
                    tone: "info",
                    children: "默认"
                }), n.jsxs("span", {
                    className: "font-mono text-[10px] text-[var(--ink-3)] tabular-nums",
                    children: ["倍率 ", W0(W.cost_multiplier)]
                })]
            })
        }, {
            key: "description",
            header: "描述",
            render: W => W.description ? n.jsx("span", {
                className: "text-[var(--ink-2)]",
                children: W.description
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "multiplier",
            header: "成本倍率",
            render: W => n.jsx("span", {
                className: "font-mono tabular-nums text-[var(--ink)]",
                children: W0(W.cost_multiplier)
            })
        }, {
            key: "vendor_assignable",
            header: n.jsxs("span", {
                className: "block max-w-[220px] normal-case tracking-normal leading-relaxed",
                children: ["供应商可分配", n.jsx("span", {
                    className: "block text-[10px] text-[var(--ink-3)] font-normal",
                    children: "全局开关；开启后仍需在供应商管理中逐个授权"
                })]
            }),
            render: W => n.jsx(bt, {
                checked: W.vendor_assignable,
                disabled: o.has(W.id),
                onChange: () => void Y(W),
                "aria-label": `${W.vendor_assignable?"关闭":"开启"} ${W.name} 的供应商可分配权限`
            })
        }, {
            key: "account_count",
            header: "成员账号",
            render: W => n.jsx("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: W.account_count
            })
        }, {
            key: "client_count",
            header: "绑定客户端",
            render: W => n.jsx("span", {
                className: "tabular-nums text-[var(--ink-2)]",
                children: W.client_count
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
                    onClick: () => P(W),
                    children: "编辑"
                }), n.jsx(F, {
                    size: "sm",
                    variant: "danger",
                    disabled: W.is_default,
                    onClick: () => A(W),
                    children: "删除"
                })]
            }),
            className: "text-right"
        }];
    return n.jsxs("div", {
        className: "max-w-[1040px] mx-auto space-y-6",
        children: [n.jsx(Lte, {
            toast: i,
            onClose: () => a(null)
        }), n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "账号组"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: "调度隔离单位 — 默认组由唯一索引保证，如需切换默认请先新建组再删除旧默认。"
                })]
            }), n.jsx(F, {
                variant: "primary",
                onClick: K,
                children: "新建组"
            })]
        }), r ? n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }) : n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: e,
                columns: V,
                emptyLabel: "暂无账号组。"
            })
        }), n.jsx(ir, {
            open: d,
            title: m ? `编辑 ${m.name}` : "新建账号组",
            onClose: () => h(!1),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => h(!1),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    onClick: I,
                    disabled: S || !g.trim(),
                    children: S ? "保存中…" : "保存"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx(te, {
                    label: "名称",
                    hint: "调度分组名，唯一",
                    children: n.jsx(ge, {
                        autoFocus: !0,
                        value: g,
                        onChange: W => {
                            B(W.target.value), N("")
                        },
                        placeholder: "default / team-a / internal"
                    })
                }), n.jsx(te, {
                    label: "描述",
                    children: n.jsx(ge, {
                        value: _,
                        onChange: W => b(W.target.value),
                        placeholder: "用途说明（可选）"
                    })
                }), n.jsx(te, {
                    label: "成本倍率 (cost_multiplier)",
                    hint: "用于计费的分组倍率；建议 0.1 ~ 10，默认 1.000",
                    children: n.jsx(ge, {
                        type: "number",
                        step: "0.001",
                        min: "0.1",
                        max: "10",
                        value: y,
                        onChange: W => {
                            j(W.target.value), N("")
                        },
                        placeholder: "1.000"
                    })
                }), n.jsx(te, {
                    label: "颜色",
                    hint: "日志和列表里这个组用的 pill 颜色;选「自动」则按组名哈希分配。",
                    children: n.jsxs("div", {
                        className: "flex flex-wrap gap-1.5",
                        children: [n.jsx("button", {
                            type: "button",
                            onClick: () => D(""),
                            className: `px-2 py-1 rounded text-[11px] font-mono border transition-colors ${k===""?"border-[var(--ink)] text-[var(--ink)] bg-[var(--surface)]":"border-[var(--rule)] text-[var(--ink-3)] hover:text-[var(--ink-2)]"}`,
                            children: "自动"
                        }), HB.map(W => {
                            const X = k === W.key;
                            return n.jsxs("button", {
                                type: "button",
                                onClick: () => D(W.key),
                                title: W.label,
                                className: `inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono border transition-colors ${X?"border-[var(--ink)]":"border-[var(--rule)] hover:border-[var(--ink-3)]"}`,
                                style: {
                                    background: W.bg,
                                    color: W.fg
                                },
                                children: [n.jsx("span", {
                                    className: "inline-block w-2.5 h-2.5 rounded-full shrink-0",
                                    style: {
                                        background: W.dot
                                    }
                                }), W.label]
                            }, W.key)
                        })]
                    })
                }), O && n.jsx("div", {
                    className: "text-[11px]",
                    style: {
                        color: "var(--err)"
                    },
                    children: O
                })]
            })
        }), n.jsx(ir, {
            open: !!M,
            title: "删除账号组",
            onClose: () => A(null),
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: () => A(null),
                    children: "取消"
                }), n.jsx(F, {
                    variant: "danger",
                    onClick: $,
                    disabled: z,
                    children: z ? "删除中…" : "删除"
                })]
            }),
            children: M && n.jsxs("p", {
                className: "text-[12px] text-[var(--ink-2)] leading-relaxed",
                children: ["确定删除账号组「", n.jsx("span", {
                    className: "text-[var(--ink)]",
                    children: M.name
                }), "」？ 其下 ", n.jsx("span", {
                    className: "tabular-nums",
                    children: M.client_count
                }), " 个客户端会被迁回默认组，", n.jsx("span", {
                    className: "tabular-nums",
                    children: M.account_count
                }), " 个账号会被设为共享池（group_id = NULL）。 此操作不可撤销。"]
            })
        })]
    })
}
const Ite = ["low", "medium", "high", "xhigh", "max"];

