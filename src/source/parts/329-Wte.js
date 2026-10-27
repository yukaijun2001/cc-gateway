function Wte() {
    const [e, t] = p.useState([]), [r, s] = p.useState(!0), [i, a] = p.useState(null), [o, u] = p.useState(null), [d, h] = p.useState(!1), [m, x] = p.useState(qT), [g, B] = p.useState(!1), _ = p.useCallback(async () => {
        s(!0), a(null);
        try {
            const S = await Q("/admin/plans");
            t(Array.isArray(S) ? S : [])
        } catch (S) {
            a((S == null ? void 0 : S.message) ?? "加载失败")
        } finally {
            s(!1)
        }
    }, []);
    p.useEffect(() => {
        _()
    }, [_]);

    function b() {
        u(null), h(!0), x(qT)
    }

    function y(S) {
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
            E = null;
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
            E && await Q(`/admin/plans/${E}`, {
                method: "PATCH",
                body: JSON.stringify({
                    recommended: !1
                })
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
            o ? await Q(`/admin/plans/${o.id}`, {
                method: "PATCH",
                body: JSON.stringify(M)
            }) : await Q("/admin/plans", {
                method: "POST",
                body: JSON.stringify(M)
            }), j(), await _()
        } catch (M) {
            await At.alert((M == null ? void 0 : M.message) ?? "保存失败")
        } finally {
            B(!1)
        }
    }
    async function D(S) {
        if (await At.confirm(`删除套餐 ${S.name}？若存在活跃订阅将被拒绝。`, {
                danger: !0
            })) try {
            await Q(`/admin/plans/${S.id}`, {
                method: "DELETE"
            }), await _()
        } catch (E) {
            await At.alert((E == null ? void 0 : E.message) ?? "删除失败")
        }
    }
    async function O(S) {
        try {
            await Q(`/admin/plans/${S.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    enabled: !S.enabled
                })
            }), await _()
        } catch (E) {
            await At.alert((E == null ? void 0 : E.message) ?? "切换失败")
        }
    }
    const N = [{
        key: "name",
        header: "名称",
        render: S => n.jsx("span", {
            className: "text-[var(--ink)] font-medium",
            children: S.name
        })
    }, {
        key: "type",
        header: "类型",
        render: S => n.jsx(he, {
            tone: S.type === "quota" ? "info" : "warn",
            children: S.type === "quota" ? "按量" : "订阅"
        })
    }, {
        key: "price",
        header: "价格",
        render: S => n.jsxs("span", {
            className: "font-mono tabular-nums",
            children: [Number(S.price).toFixed(2), " ", S.currency]
        })
    }, {
        key: "quota",
        header: "额度/周期",
        render: S => S.type === "quota" ? n.jsxs("span", {
            className: "font-mono",
            children: ["$", Number(S.quota_amount ?? 0).toFixed(2)]
        }) : n.jsxs("span", {
            className: "font-mono",
            children: [S.duration_days ?? "-", " 天"]
        })
    }, {
        key: "caps",
        header: "额度上限",
        render: S => S.type === "pool" ? n.jsxs("span", {
            className: "font-mono text-[11px] text-[var(--ink-2)] tabular-nums",
            children: ["5h: ", Kv(S.limit_5h_usd), " · 1d: ", Kv(S.limit_1d_usd), " · 7d: ", Kv(S.limit_7d_usd), " · 30d: ", Kv(S.limit_30d_usd)]
        }) : n.jsx("span", {
            className: "text-[var(--ink-3)]",
            children: "—"
        })
    }, {
        key: "features",
        header: "特性",
        render: S => {
            var E, M;
            return n.jsxs("div", {
                className: "flex flex-wrap gap-1",
                children: [(S.features ?? []).slice(0, 3).map((A, z) => n.jsx(tj, {
                    children: A
                }, z)), (((E = S.features) == null ? void 0 : E.length) ?? 0) > 3 && n.jsxs(tj, {
                    children: ["+", (((M = S.features) == null ? void 0 : M.length) ?? 0) - 3]
                })]
            })
        }
    }, {
        key: "enabled",
        header: "状态",
        render: S => n.jsxs("div", {
            className: "flex items-center gap-1",
            children: [n.jsx(he, {
                tone: S.enabled ? "ok" : "mute",
                children: S.enabled ? "启用" : "停用"
            }), S.recommended && n.jsx(he, {
                tone: "warn",
                children: "推荐"
            })]
        })
    }, {
        key: "actions",
        header: "",
        render: S => n.jsxs("div", {
            className: "flex gap-1",
            children: [n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => y(S),
                children: "编辑"
            }), n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => O(S),
                children: S.enabled ? "停用" : "启用"
            }), n.jsx(F, {
                size: "sm",
                variant: "ghost",
                onClick: () => D(S),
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
                children: ["共 ", e.length, " 个套餐"]
            }), n.jsx(F, {
                variant: "primary",
                size: "sm",
                onClick: b,
                children: "新建套餐"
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
                columns: N,
                emptyLabel: "暂无套餐。"
            })
        }), n.jsxs(ir, {
            open: o !== null || d,
            onClose: j,
            title: o ? `编辑 ${o.name}` : "新建套餐",
            footer: n.jsxs(n.Fragment, {
                children: [n.jsx(F, {
                    variant: "ghost",
                    onClick: j,
                    children: "取消"
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: g || !m.name,
                    onClick: k,
                    children: g ? "保存中…" : "保存"
                })]
            }),
            children: [n.jsxs("div", {
                className: "grid grid-cols-2 gap-3",
                children: [n.jsx(te, {
                    label: "名称",
                    children: n.jsx(ge, {
                        value: m.name,
                        onChange: S => x({
                            ...m,
                            name: S.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "类型",
                    children: n.jsxs(nt, {
                        value: m.type,
                        onChange: S => x({
                            ...m,
                            type: S.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "quota",
                            children: "按量 (quota)"
                        }), n.jsx("option", {
                            value: "pool",
                            children: "订阅 (pool)"
                        })]
                    })
                }), m.type === "pool" && n.jsx(te, {
                    label: "子类型",
                    children: n.jsxs(nt, {
                        value: m.subtype,
                        onChange: S => x({
                            ...m,
                            subtype: S.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "monthly",
                            children: "月卡"
                        }), n.jsx("option", {
                            value: "daily",
                            children: "日卡"
                        }), n.jsx("option", {
                            value: "per_use",
                            children: "次卡"
                        })]
                    })
                }), n.jsx(te, {
                    label: "价格",
                    children: n.jsx(ge, {
                        type: "number",
                        step: "0.01",
                        value: m.price,
                        onChange: S => x({
                            ...m,
                            price: S.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "币种",
                    children: n.jsxs(nt, {
                        value: m.currency,
                        onChange: S => x({
                            ...m,
                            currency: S.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "CNY",
                            children: "CNY"
                        }), n.jsx("option", {
                            value: "USD",
                            children: "USD"
                        })]
                    })
                }), m.type === "quota" && n.jsx(te, {
                    label: "充值额度 ($)",
                    children: n.jsx(ge, {
                        type: "number",
                        step: "0.01",
                        value: m.quota_amount,
                        onChange: S => x({
                            ...m,
                            quota_amount: S.target.value
                        })
                    })
                }), m.type === "pool" && n.jsx(te, {
                    label: "有效天数",
                    children: n.jsx(ge, {
                        type: "number",
                        value: m.duration_days,
                        onChange: S => x({
                            ...m,
                            duration_days: Number(S.target.value)
                        })
                    })
                }), n.jsx(te, {
                    label: "最大并发 / 客户端",
                    children: n.jsx(ge, {
                        type: "number",
                        value: m.max_concurrent,
                        onChange: S => x({
                            ...m,
                            max_concurrent: Number(S.target.value)
                        })
                    })
                }), n.jsx(te, {
                    label: "排序",
                    children: n.jsx(ge, {
                        type: "number",
                        value: m.sort_order,
                        onChange: S => x({
                            ...m,
                            sort_order: Number(S.target.value)
                        })
                    })
                })]
            }), m.type === "pool" && n.jsxs("div", {
                className: "mt-4 border-t border-[var(--rule)] pt-3 space-y-2",
                children: [n.jsx("div", {
                    className: "text-[11px] text-[var(--ink-3)] font-mono uppercase tracking-[0.14em]",
                    children: "额度上限 (USD)"
                }), n.jsx("div", {
                    className: "text-[10px] text-[var(--ink-3)]",
                    children: "窗口内累计 USD 达到上限即阻断；留空或填 0 表示不限。"
                }), n.jsxs("div", {
                    className: "grid grid-cols-2 gap-3",
                    children: [n.jsx(te, {
                        label: "5 小时额度 (USD)",
                        children: n.jsx(ge, {
                            type: "number",
                            step: "0.000001",
                            min: "0",
                            placeholder: "不限",
                            value: m.limit_5h_usd,
                            onChange: S => x({
                                ...m,
                                limit_5h_usd: S.target.value
                            })
                        })
                    }), n.jsx(te, {
                        label: "1 天额度 (USD)",
                        children: n.jsx(ge, {
                            type: "number",
                            step: "0.000001",
                            min: "0",
                            placeholder: "不限",
                            value: m.limit_1d_usd,
                            onChange: S => x({
                                ...m,
                                limit_1d_usd: S.target.value
                            })
                        })
                    }), n.jsx(te, {
                        label: "7 天额度 (USD)",
                        children: n.jsx(ge, {
                            type: "number",
                            step: "0.000001",
                            min: "0",
                            placeholder: "不限",
                            value: m.limit_7d_usd,
                            onChange: S => x({
                                ...m,
                                limit_7d_usd: S.target.value
                            })
                        })
                    }), n.jsx(te, {
                        label: "30 天额度 (USD)",
                        children: n.jsx(ge, {
                            type: "number",
                            step: "0.000001",
                            min: "0",
                            placeholder: "不限",
                            value: m.limit_30d_usd,
                            onChange: S => x({
                                ...m,
                                limit_30d_usd: S.target.value
                            })
                        })
                    })]
                })]
            }), n.jsxs("div", {
                className: "mt-4 space-y-3",
                children: [n.jsx(te, {
                    label: "描述",
                    children: n.jsx(ge, {
                        value: m.description,
                        onChange: S => x({
                            ...m,
                            description: S.target.value
                        }),
                        placeholder: "适合个人轻度使用"
                    })
                }), n.jsx(te, {
                    label: "特性标签（逗号分隔）",
                    children: n.jsx(ge, {
                        value: m.features,
                        onChange: S => x({
                            ...m,
                            features: S.target.value
                        }),
                        placeholder: "不限速, 优先支持"
                    })
                }), n.jsxs("div", {
                    className: "flex items-center gap-4",
                    children: [n.jsx(bt, {
                        label: "启用",
                        checked: m.enabled,
                        onChange: S => x({
                            ...m,
                            enabled: S.target.checked
                        })
                    }), n.jsx(bt, {
                        label: "推荐（/plans 页面展示 推荐 标签）",
                        checked: m.recommended,
                        onChange: S => x({
                            ...m,
                            recommended: S.target.checked
                        })
                    })]
                })]
            })]
        })]
    })
}
const KT = ["low", "medium", "high", "xhigh", "max"];

function S6() {
    return new Date().toISOString().slice(0, 10)
}
const WT = {
    billing_expression: "",
    model_pattern: "",
    input_mtok: "0",
    output_mtok: "0",
    cache_read_mtok: "0",
    cache_write_mtok: "0",
    cache_write_1h_mtok: "0",
    effective_from: S6(),
    effort_enabled: !1,
    effort_levels: [],
    default_effort: null,
    inject_default_effort: !1
};

