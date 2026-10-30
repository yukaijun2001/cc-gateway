function kne({
    open: e,
    onClose: t,
    revision: r
}) {
    const [s, i] = p.useState([]), [a, o] = p.useState(!1), [u, d] = p.useState(null), [h, m] = p.useState(null), [x, g] = p.useState(null), [B, _] = p.useState(!1), [b, y] = p.useState(null), j = p.useCallback(async () => {
        o(!0), d(null);
        try {
            const A = await Q("/admin/invoices/model-pricing?source=license");
            i(A.model_pricing ?? [])
        } catch (A) {
            i([]), d(A instanceof Error ? A.message : "同步模型配置加载失败")
        } finally {
            o(!1)
        }
    }, []);
    p.useEffect(() => {
        e && j()
    }, [j, e]);

    function k() {
        B || (m(null), g(null), y(null), t())
    }

    function D(A) {
        m(A), g(Sne(A)), y(null)
    }

    function O() {
        B || (m(null), g(null), y(null))
    }

    function N(A) {
        g(z => z && {
            ...z,
            effort_enabled: A,
            effort_levels: A && z.effort_levels.length === 0 ? ["low", "medium", "high"] : A ? z.effort_levels : [],
            default_effort: A ? z.default_effort ?? "high" : null,
            inject_default_effort: A ? z.inject_default_effort : !1
        })
    }

    function S(A, z) {
        g(G => {
            if (!G) return G;
            const R = z ? jP.filter(P => P === A || G.effort_levels.includes(P)) : G.effort_levels.filter(P => P !== A),
                K = G.default_effort && R.includes(G.default_effort) ? G.default_effort : R.includes("high") ? "high" : R[0] ?? null;
            return {
                ...G,
                effort_levels: R,
                default_effort: K,
                inject_default_effort: R.length > 0 && G.inject_default_effort
            }
        })
    }
    async function E() {
        if (!(!h || !x)) {
            if (x.effort_enabled && x.effort_levels.length === 0) {
                y("请至少选择一个 Effort 等级");
                return
            }
            if (x.inject_default_effort && !x.default_effort) {
                y("自动补齐时必须选择缺省 Effort");
                return
            }
            _(!0), y(null);
            try {
                await Q(`/admin/invoices/model-pricing/${h.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        enabled: x.enabled,
                        input_mtok: Number(x.input_mtok),
                        output_mtok: Number(x.output_mtok),
                        cache_read_mtok: Number(x.cache_read_mtok),
                        cache_write_mtok: Number(x.cache_write_mtok),
                        cache_write_1h_mtok: Number(x.cache_write_1h_mtok),
                        effective_from: x.effective_from,
                        effort_enabled: x.effort_enabled,
                        effort_levels: x.effort_levels,
                        default_effort: x.default_effort,
                        inject_default_effort: x.inject_default_effort
                    })
                }), m(null), g(null), y(null), await j()
            } catch (A) {
                y(A instanceof Error ? A.message : "保存失败")
            } finally {
                _(!1)
            }
        }
    }
    const M = [{
        key: "model_pattern",
        header: "模型",
        render: A => n.jsxs("div", {
            className: "flex items-center gap-1.5 whitespace-nowrap",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink)]",
                children: A.model_pattern
            }), n.jsx(he, {
                tone: "info",
                children: "授权中心"
            }), !A.enabled && n.jsx(he, {
                tone: "warn",
                children: "停用"
            })]
        })
    }, {
        key: "effort",
        header: "Effort",
        render: A => A.effort_enabled ? n.jsxs("div", {
            className: "flex items-center gap-1.5 whitespace-nowrap",
            children: [n.jsx(he, {
                tone: "ok",
                children: A.effort_levels.join(" / ")
            }), A.inject_default_effort && A.default_effort && n.jsxs(he, {
                tone: "accent",
                children: ["缺省 ", A.default_effort]
            })]
        }) : n.jsx(he, {
            tone: "mute",
            children: "未启用"
        })
    }, {
        key: "input_mtok",
        header: "Input / MTok",
        render: A => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(A.input_mtok).toFixed(4)
        })
    }, {
        key: "output_mtok",
        header: "Output / MTok",
        render: A => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(A.output_mtok).toFixed(4)
        })
    }, {
        key: "effective_from",
        header: "生效日",
        render: A => n.jsx("span", {
            className: "font-mono",
            children: A.effective_from.slice(0, 10)
        })
    }, {
        key: "source_revision",
        header: "Revision",
        render: A => n.jsx("span", {
            className: "font-mono",
            children: A.source_revision ?? "—"
        })
    }, {
        key: "actions",
        header: "",
        render: A => n.jsx(F, {
            size: "sm",
            variant: "ghost",
            onClick: () => D(A),
            children: "编辑"
        })
    }];
    return n.jsxs(n.Fragment, {
        children: [n.jsx(ir, {
            open: e,
            onClose: k,
            title: `已同步模型配置${r==null?"":` · revision ${r}`}`,
            size: "full",
            footer: n.jsx(F, {
                variant: "ghost",
                disabled: B,
                onClick: k,
                children: "关闭"
            }),
            children: n.jsxs("div", {
                className: "space-y-3",
                children: [n.jsx("div", {
                    className: "rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[12px] leading-5 text-[var(--ink-2)]",
                    children: "仅显示授权中心同步到本机的模型。保存会立即热加载价格与 Effort 能力；下一次授权中心发布新的价格 revision 时会覆盖本地价格修改及模型启用状态，能力配置保留本地设置。"
                }), n.jsxs("div", {
                    className: "flex items-center justify-between gap-3",
                    children: [n.jsxs("span", {
                        className: "text-[12px] text-[var(--ink-3)]",
                        children: ["共 ", s.length, " 条同步配置"]
                    }), n.jsx(F, {
                        size: "sm",
                        variant: "default",
                        disabled: a,
                        onClick: () => void j(),
                        children: a ? "加载中…" : "重新加载"
                    })]
                }), u && n.jsx("div", {
                    className: "rounded border border-[var(--err)] px-3 py-2 text-[12px] text-[var(--err)]",
                    children: u
                }), n.jsx("div", {
                    className: "overflow-hidden rounded border border-[var(--rule)]",
                    children: a ? n.jsx("div", {
                        className: "p-6 text-center text-[12px] text-[var(--ink-3)]",
                        children: "加载中…"
                    }) : n.jsx(Sr, {
                        rows: s,
                        columns: M,
                        emptyLabel: "当前没有授权中心同步的模型配置。"
                    })
                })]
            })
        }), n.jsx(ir, {
            open: h !== null && x !== null,
            onClose: O,
            title: `编辑模型配置 · ${(h==null?void 0:h.model_pattern)??""}`,
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    disabled: B,
                    onClick: O,
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: B,
                    onClick: () => void E(),
                    children: B ? "保存中…" : "保存并热加载"
                })]
            }),
            children: x && n.jsxs("div", {
                className: "space-y-5",
                children: [n.jsx("div", {
                    className: "rounded border border-[var(--warn)] bg-[var(--warn-weak)] px-3 py-2 text-[12px] leading-5 text-[var(--ink-2)]",
                    children: "该模型价格来自授权中心。此处修改作为本地即时调整，下一次授权中心发布新的价格 revision 时会覆盖本地价格修改及模型启用状态。"
                }), b && n.jsx("div", {
                    className: "rounded border border-[var(--err)] px-3 py-2 text-[12px] text-[var(--err)]",
                    children: b
                }), n.jsxs("section", {
                    className: "space-y-3",
                    children: [n.jsxs("div", {
                        className: "flex items-center justify-between gap-3",
                        children: [n.jsxs("div", {
                            children: [n.jsx("div", {
                                className: "text-[12px] font-medium text-[var(--ink)]",
                                children: "模型能力"
                            }), n.jsx("div", {
                                className: "mt-1 font-mono text-[11px] text-[var(--ink-3)]",
                                children: h == null ? void 0 : h.model_pattern
                            })]
                        }), n.jsx(bi, {
                            label: "启用模型",
                            checked: x.enabled,
                            onChange: A => g(z => z && {
                                ...z,
                                enabled: A.target.checked
                            })
                        })]
                    }), n.jsxs("div", {
                        className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
                        children: [n.jsx("div", {
                            className: "flex items-end pb-1",
                            children: n.jsx(bi, {
                                label: "支持 Effort",
                                checked: x.effort_enabled,
                                onChange: A => N(A.target.checked)
                            })
                        }), n.jsx("div", {}), n.jsx(te, {
                            label: "支持等级",
                            className: "sm:col-span-2",
                            children: n.jsx("div", {
                                className: "flex min-h-8 flex-wrap items-center gap-3",
                                children: jP.map(A => n.jsx(bt, {
                                    label: A,
                                    disabled: !x.effort_enabled,
                                    checked: x.effort_levels.includes(A),
                                    onChange: z => S(A, z.target.checked)
                                }, A))
                            })
                        }), n.jsx(te, {
                            label: "缺省 Effort",
                            children: n.jsxs(nt, {
                                disabled: !x.effort_enabled || x.effort_levels.length === 0,
                                value: x.default_effort ?? "",
                                onChange: A => g(z => z && {
                                    ...z,
                                    default_effort: A.target.value || null,
                                    inject_default_effort: A.target.value ? z.inject_default_effort : !1
                                }),
                                children: [n.jsx("option", {
                                    value: "",
                                    children: "不设置"
                                }), x.effort_levels.map(A => n.jsx("option", {
                                    value: A,
                                    children: A
                                }, A))]
                            })
                        }), n.jsx("div", {
                            className: "flex items-end pb-1",
                            children: n.jsx(bi, {
                                label: "缺失时自动补齐",
                                disabled: !x.effort_enabled || !x.default_effort,
                                checked: x.inject_default_effort,
                                onChange: A => g(z => z && {
                                    ...z,
                                    inject_default_effort: A.target.checked
                                })
                            })
                        })]
                    })]
                }), n.jsxs("section", {
                    className: "space-y-3 border-t border-[var(--rule)] pt-4",
                    children: [n.jsx("div", {
                        className: "text-[12px] font-medium text-[var(--ink)]",
                        children: "模型价格"
                    }), n.jsxs("div", {
                        className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
                        children: [n.jsx(te, {
                            label: "生效日",
                            children: n.jsx(ge, {
                                type: "date",
                                value: x.effective_from,
                                onChange: A => g(z => z && {
                                    ...z,
                                    effective_from: A.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Input / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                value: x.input_mtok,
                                onChange: A => g(z => z && {
                                    ...z,
                                    input_mtok: A.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Output / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                value: x.output_mtok,
                                onChange: A => g(z => z && {
                                    ...z,
                                    output_mtok: A.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Read / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                value: x.cache_read_mtok,
                                onChange: A => g(z => z && {
                                    ...z,
                                    cache_read_mtok: A.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Write / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                value: x.cache_write_mtok,
                                onChange: A => g(z => z && {
                                    ...z,
                                    cache_write_mtok: A.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Write 1h / MTok",
                            hint: "通常 = Input×2",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                value: x.cache_write_1h_mtok,
                                onChange: A => g(z => z && {
                                    ...z,
                                    cache_write_1h_mtok: A.target.value
                                })
                            })
                        })]
                    })]
                })]
            })
        })]
    })
}
const SP = {
        always: "始终记录详细日志",
        errors_only: "仅错误记录详细日志",
        errors_only_no_success: "仅错误记录详细日志，不记录成功日志",
        basic: "仅基础日志",
        full: "完全详细（开发者模式，慎选）"
    },
    kP = {
        magic_code: "邮箱验证码 / 魔法链接",
        password_login: "密码登录",
        password_register: "密码注册"
    },
    oS = ["magic_code", "password_login", "password_register"],
    Nne = [1, 2, 4, 8, 12, 16, 24, 32, 48, 64],
    cS = "basic",
    hp = "0",
    uS = 3650,
    s1 = !0,
    fp = "10",
    M6 = 1,
    L6 = 1440,
    mp = "1",
    i1 = 3,
    pp = "1",
    a1 = 3,
    l1 = "120",
    xp = "900",
    o1 = 1190,
    NP = !0,
    sf = "1",
    TB = 3,
    gp = "100",
    dS = "passthrough",
    Zv = !1,
    eB = !1,
    ou = "claude-haiku-4-5-20251001",
    Ene = {
        switch_account: "本次请求临时换号重试",
        fail_fast: "直接抛出异常"
    },
    EP = {
        reject: "拒绝缺省 stream",
        fill_false: "自动补 stream=false",
        passthrough: "原样放行"
    },
    Dne = "/api/subscription/notify",
    One = "/checkout/result";

