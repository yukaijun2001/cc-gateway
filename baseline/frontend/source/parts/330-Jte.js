function Jte() {
    const [e, t] = p.useState([]), [r, s] = p.useState(!0), [i, a] = p.useState(null), [o, u] = p.useState(null), [d, h] = p.useState(!1), [m, x] = p.useState(WT), [g, B] = p.useState(!1), [_, b] = p.useState('{"p":100000,"c":1000,"len":100000,"cr":0,"cc":0,"cc1h":0}'), [y, j] = p.useState(""), [k, D] = p.useState(null), O = p.useCallback(async () => {
        s(!0), a(null);
        try {
            const P = await Q("/admin/invoices/model-pricing");
            t(P.model_pricing ?? [])
        } catch (P) {
            a((P == null ? void 0 : P.message) ?? "加载失败")
        } finally {
            s(!1)
        }
    }, []);
    p.useEffect(() => {
        O()
    }, [O]);

    function N() {
        u(null), h(!0), x(WT)
    }

    function S(P) {
        var I;
        u(P), h(!1), x({
            billing_expression: P.billing_expression ?? "",
            model_pattern: P.model_pattern,
            input_mtok: String(P.input_mtok),
            output_mtok: String(P.output_mtok),
            cache_read_mtok: String(P.cache_read_mtok),
            cache_write_mtok: String(P.cache_write_mtok),
            cache_write_1h_mtok: String(P.cache_write_1h_mtok),
            effective_from: ((I = P.effective_from) == null ? void 0 : I.slice(0, 10)) ?? S6(),
            effort_enabled: P.effort_enabled === !0,
            effort_levels: Array.isArray(P.effort_levels) ? P.effort_levels : [],
            default_effort: P.default_effort ?? null,
            inject_default_effort: P.inject_default_effort === !0
        })
    }

    function E() {
        u(null), h(!1)
    }

    function M(P) {
        const I = e.find($ => $.model_pattern === P.trim());
        x($ => ({
            ...$,
            model_pattern: P,
            ...I ? {
                effort_enabled: I.effort_enabled,
                effort_levels: I.effort_levels,
                default_effort: I.default_effort,
                inject_default_effort: I.inject_default_effort
            } : {
                effort_enabled: !1,
                effort_levels: [],
                default_effort: null,
                inject_default_effort: !1
            }
        }))
    }
    async function A() {
        if (m.effort_enabled && m.effort_levels.length === 0) {
            await At.alert("请至少选择一个 Effort 等级");
            return
        }
        if (m.inject_default_effort && !m.default_effort) {
            await At.alert("自动补齐时必须选择缺省 Effort");
            return
        }
        B(!0);
        try {
            const P = {
                billing_expression: m.billing_expression.trim() || null,
                effort_enabled: m.effort_enabled,
                effort_levels: m.effort_levels,
                default_effort: m.default_effort,
                inject_default_effort: m.inject_default_effort
            };
            o ? await Q(`/admin/invoices/model-pricing/${o.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    input_mtok: Number(m.input_mtok),
                    output_mtok: Number(m.output_mtok),
                    cache_read_mtok: Number(m.cache_read_mtok),
                    cache_write_mtok: Number(m.cache_write_mtok),
                    cache_write_1h_mtok: Number(m.cache_write_1h_mtok),
                    effective_from: m.effective_from,
                    ...P
                })
            }) : await Q("/admin/invoices/model-pricing", {
                method: "POST",
                body: JSON.stringify({
                    model_pattern: m.model_pattern,
                    input_mtok: Number(m.input_mtok),
                    output_mtok: Number(m.output_mtok),
                    cache_read_mtok: Number(m.cache_read_mtok),
                    cache_write_mtok: Number(m.cache_write_mtok),
                    cache_write_1h_mtok: Number(m.cache_write_1h_mtok),
                    effective_from: m.effective_from,
                    ...P
                })
            }), E(), await O()
        } catch (P) {
            await At.alert((P == null ? void 0 : P.message) ?? "保存失败")
        } finally {
            B(!1)
        }
    }
    async function z(P) {
        var Y, V;
        const $ = e.filter(W => W.model_pattern === P.model_pattern).length === 1 ? `删除 ${P.model_pattern} 在 ${(Y=P.effective_from)==null?void 0:Y.slice(0,10)} 的定价？这是该模型最后一条定价，Effort 能力配置会一并删除。` : `删除 ${P.model_pattern} 在 ${(V=P.effective_from)==null?void 0:V.slice(0,10)} 的定价？`;
        if (await At.confirm($, {
                danger: !0
            })) try {
            await Q(`/admin/invoices/model-pricing/${P.id}`, {
                method: "DELETE"
            }), await O()
        } catch (W) {
            await At.alert((W == null ? void 0 : W.message) ?? "删除失败")
        }
    }

    function G(P) {
        x(I => ({
            ...I,
            effort_enabled: P,
            effort_levels: P && I.effort_levels.length === 0 ? ["low", "medium", "high"] : P ? I.effort_levels : [],
            default_effort: P ? I.default_effort ?? "high" : null,
            inject_default_effort: P ? I.inject_default_effort : !1
        }))
    }

    function R(P, I) {
        x($ => {
            const Y = I ? KT.filter(W => W === P || $.effort_levels.includes(W)) : $.effort_levels.filter(W => W !== P),
                V = $.default_effort && Y.includes($.default_effort) ? $.default_effort : Y.includes("high") ? "high" : Y[0] ?? null;
            return {
                ...$,
                effort_levels: Y,
                default_effort: V,
                inject_default_effort: Y.length > 0 && $.inject_default_effort
            }
        })
    }
    const K = [{
        key: "model_pattern",
        header: "模型",
        render: P => n.jsxs("div", {
            className: "flex items-center gap-1.5 whitespace-nowrap",
            children: [n.jsx("span", {
                className: "font-mono text-[var(--ink)]",
                children: P.model_pattern
            }), P.billing_expression && n.jsx(he, {
                tone: "info",
                children: "表达式计费"
            }), P.source === "license" && n.jsx(he, {
                tone: "info",
                children: "授权中心"
            })]
        })
    }, {
        key: "effort",
        header: "Effort",
        render: P => P.effort_enabled ? n.jsxs("div", {
            className: "flex items-center gap-1.5 whitespace-nowrap",
            children: [n.jsx(he, {
                tone: "ok",
                children: P.effort_levels.join(" / ")
            }), P.inject_default_effort && P.default_effort && n.jsxs(he, {
                tone: "info",
                children: ["缺省 ", P.default_effort]
            })]
        }) : n.jsx(he, {
            tone: "mute",
            children: "未启用"
        })
    }, {
        key: "input_mtok",
        header: "Input / MTok",
        render: P => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(P.input_mtok).toFixed(4)
        })
    }, {
        key: "output_mtok",
        header: "Output / MTok",
        render: P => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(P.output_mtok).toFixed(4)
        })
    }, {
        key: "cache_read_mtok",
        header: "CacheR / MTok",
        render: P => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(P.cache_read_mtok).toFixed(4)
        })
    }, {
        key: "cache_write_mtok",
        header: "CacheW / MTok",
        render: P => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(P.cache_write_mtok).toFixed(4)
        })
    }, {
        key: "cache_write_1h_mtok",
        header: "CacheW1h / MTok",
        render: P => n.jsx("span", {
            className: "font-mono tabular-nums",
            children: Number(P.cache_write_1h_mtok).toFixed(4)
        })
    }, {
        key: "effective_from",
        header: "生效日",
        render: P => {
            var I;
            return n.jsx("span", {
                className: "font-mono",
                children: ((I = P.effective_from) == null ? void 0 : I.slice(0, 10)) ?? "-"
            })
        }
    }, {
        key: "actions",
        header: "",
        render: P => n.jsxs("div", {
            className: "flex items-center gap-1 whitespace-nowrap",
            children: [n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => S(P),
                children: "编辑"
            }), n.jsx(F, {
                size: "sm",
                variant: "ghost",
                className: "text-[var(--err)]",
                disabled: P.source === "license",
                title: P.source === "license" ? "授权中心发布的费率，请在价格中心停用" : void 0,
                onClick: () => z(P),
                children: "删除"
            })]
        })
    }];
    return n.jsxs("div", {
        className: "space-y-3",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between",
            children: [n.jsxs("div", {
                className: "text-[12px] text-[var(--ink-3)]",
                children: ["共 ", e.length, " 条定价记录"]
            }), n.jsxs("div", {
                className: "flex gap-2",
                children: [n.jsx(F, {
                    size: "sm",
                    onClick: async () => {
                        try {
                            const P = await Q("/admin/invoices/billing-evaluation-failures");
                            D(P.failures.map(I => ({
                                ...I,
                                id: I.trace_id
                            })))
                        } catch (P) {
                            await At.alert((P == null ? void 0 : P.message) ?? "加载待核对计费失败")
                        }
                    },
                    children: "待核对计费"
                }), n.jsx(F, {
                    variant: "primary",
                    size: "sm",
                    onClick: N,
                    children: "新建定价"
                })]
            })]
        }), i && n.jsx("div", {
            className: "border border-[var(--err)] text-[var(--err)] text-[12px] px-3 py-2 rounded",
            children: i
        }), n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden",
            children: r ? n.jsx("div", {
                className: "p-6 text-center text-[12px] text-[var(--ink-3)]",
                children: "加载中…"
            }) : n.jsx(Sr, {
                rows: e,
                columns: K,
                emptyLabel: "暂无定价。"
            })
        }), n.jsxs(ir, {
            open: k !== null,
            onClose: () => D(null),
            title: "待核对计费（最近 100 条）",
            size: "lg",
            children: [n.jsx("p", {
                className: "mb-3 text-xs",
                children: "这些请求的费用尚未最终结算。请根据请求用量、预扣金额和原规则核对；修正规则不会自动再次扣费。"
            }), n.jsx(Sr, {
                rows: k ?? [],
                columns: [{
                    key: "trace_id",
                    header: "请求",
                    render: P => n.jsx("span", {
                        className: "font-mono text-xs",
                        children: P.trace_id
                    })
                }, {
                    key: "model",
                    header: "模型",
                    render: P => {
                        var I;
                        return ((I = P.usage_snapshot) == null ? void 0 : I.model) ?? "—"
                    }
                }, {
                    key: "prebill_usd",
                    header: "已预扣",
                    render: P => `$${P.prebill_usd}`
                }, {
                    key: "error",
                    header: "原因",
                    render: P => P.error
                }],
                emptyLabel: "没有待核对计费。"
            })]
        }), n.jsx(ir, {
            open: o !== null || d,
            onClose: E,
            title: o ? `编辑 ${o.model_pattern}` : "新建模型配置",
            size: "lg",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: E,
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: g || !m.model_pattern,
                    onClick: A,
                    children: g ? "保存中…" : "保存"
                })]
            }),
            children: n.jsxs("div", {
                className: "space-y-5",
                children: [n.jsxs("section", {
                    className: "space-y-3",
                    children: [n.jsx(te, {
                        label: "计费表达式（留空使用固定单价）",
                        children: n.jsx("textarea", {
                            className: "w-full rounded border p-2 font-mono text-xs",
                            rows: 5,
                            maxLength: 4096,
                            value: m.billing_expression,
                            onChange: P => {
                                x(I => ({
                                    ...I,
                                    billing_expression: P.target.value
                                })), j("")
                            },
                            placeholder: 'v1:len <= 100000 ? tier("standard", p*2+c*10) : tier("long", p*4+c*20)'
                        })
                    }), n.jsx("p", {
                        className: "text-xs text-[var(--ink-3)]",
                        children: "表达式独立决定价格，单价单位为美元/百万 token。p 为未缓存输入，c 为输出，cr 为缓存读，cc/cc1h 为两类缓存写；len 为完整输入长度。支持条件判断、min/max 和白名单参数 speed、service_tier、stream、output_config.effort、thinking.type。"
                    }), n.jsx(te, {
                        label: "试算 token JSON",
                        children: n.jsx("textarea", {
                            className: "w-full rounded border p-2 font-mono text-xs",
                            rows: 2,
                            value: _,
                            onChange: P => b(P.target.value)
                        })
                    }), n.jsx(F, {
                        size: "sm",
                        disabled: !m.billing_expression.trim(),
                        onClick: async () => {
                            try {
                                const P = JSON.parse(_),
                                    I = await Q("/admin/invoices/model-pricing/preview", {
                                        method: "POST",
                                        body: JSON.stringify({
                                            billing_expression: m.billing_expression,
                                            tokens: P.tokens ?? P,
                                            request: P.request
                                        })
                                    });
                                j(`金额 $${I.cost}；档位 ${I.tier??"未标记"}（未乘分组倍率）`)
                            } catch (P) {
                                j((P == null ? void 0 : P.message) ?? "试算失败")
                            }
                        },
                        children: "试算表达式"
                    }), y && n.jsx("p", {
                        className: "text-xs",
                        children: y
                    })]
                }), n.jsxs("section", {
                    className: "space-y-3",
                    children: [n.jsx("div", {
                        className: "text-[12px] font-medium text-[var(--ink)]",
                        children: "模型能力"
                    }), n.jsxs("div", {
                        className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
                        children: [n.jsx(te, {
                            label: "模型 Pattern",
                            children: n.jsx(ge, {
                                value: m.model_pattern,
                                disabled: !!o,
                                onChange: P => M(P.target.value),
                                placeholder: "claude-sonnet-4-6"
                            })
                        }), n.jsx("div", {
                            className: "flex items-end pb-1",
                            children: n.jsx(bi, {
                                label: "支持 Effort",
                                checked: m.effort_enabled,
                                onChange: P => G(P.target.checked)
                            })
                        }), n.jsx(te, {
                            label: "支持等级",
                            className: "sm:col-span-2",
                            children: n.jsx("div", {
                                className: "flex min-h-8 flex-wrap items-center gap-3",
                                children: KT.map(P => n.jsx(bt, {
                                    label: P,
                                    disabled: !m.effort_enabled,
                                    checked: m.effort_levels.includes(P),
                                    onChange: I => R(P, I.target.checked)
                                }, P))
                            })
                        }), n.jsx(te, {
                            label: "缺省 Effort",
                            children: n.jsxs(nt, {
                                disabled: !m.effort_enabled || m.effort_levels.length === 0,
                                value: m.default_effort ?? "",
                                onChange: P => {
                                    const I = P.target.value || null;
                                    x($ => ({
                                        ...$,
                                        default_effort: I,
                                        inject_default_effort: I ? $.inject_default_effort : !1
                                    }))
                                },
                                children: [n.jsx("option", {
                                    value: "",
                                    children: "不设置"
                                }), m.effort_levels.map(P => n.jsx("option", {
                                    value: P,
                                    children: P
                                }, P))]
                            })
                        }), n.jsx("div", {
                            className: "flex items-end pb-1",
                            children: n.jsx(bi, {
                                label: "缺失时自动补齐",
                                disabled: !m.effort_enabled || !m.default_effort,
                                checked: m.inject_default_effort,
                                onChange: P => x({
                                    ...m,
                                    inject_default_effort: P.target.checked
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
                                value: m.effective_from,
                                onChange: P => x({
                                    ...m,
                                    effective_from: P.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Input / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                disabled: !!m.billing_expression.trim(),
                                value: m.input_mtok,
                                onChange: P => x({
                                    ...m,
                                    input_mtok: P.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Output / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                disabled: !!m.billing_expression.trim(),
                                value: m.output_mtok,
                                onChange: P => x({
                                    ...m,
                                    output_mtok: P.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Read / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                disabled: !!m.billing_expression.trim(),
                                value: m.cache_read_mtok,
                                onChange: P => x({
                                    ...m,
                                    cache_read_mtok: P.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Write / MTok",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                disabled: !!m.billing_expression.trim(),
                                value: m.cache_write_mtok,
                                onChange: P => x({
                                    ...m,
                                    cache_write_mtok: P.target.value
                                })
                            })
                        }), n.jsx(te, {
                            label: "Cache Write 1h / MTok",
                            hint: "通常 = Input×2",
                            children: n.jsx(ge, {
                                type: "number",
                                min: "0",
                                step: "0.0001",
                                disabled: !!m.billing_expression.trim(),
                                value: m.cache_write_1h_mtok,
                                onChange: P => x({
                                    ...m,
                                    cache_write_1h_mtok: P.target.value
                                })
                            })
                        })]
                    })]
                })]
            })
        })]
    })
}

function Vte(e) {
    return e === "active" ? "ok" : e === "pending" ? "warn" : e === "cancelled" ? "mute" : "err"
}

