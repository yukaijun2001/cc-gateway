function Gre() {
    const [e, t] = p.useState("today"), [r, s] = p.useState(""), [i, a] = p.useState(""), [o, u] = p.useState(""), [d, h] = p.useState("all"), [m, x] = p.useState("cost"), [g, B] = p.useState("desc"), [_, b] = p.useState(1), [y, j] = p.useState(null), [k, D] = p.useState(!1), [O, N] = p.useState(null), S = p.useMemo(() => {
        if (e === "custom" && (!r || !i)) return null;
        const R = new URLSearchParams;
        return R.set("range", e), R.set("page", String(_)), R.set("limit", "50"), R.set("sort", m), R.set("direction", g), o.trim() && R.set("q", o.trim()), d !== "all" && R.set("status", d), e === "custom" && (r && R.set("from", new Date(r).toISOString()), i && R.set("to", new Date(i).toISOString())), R.toString()
    }, [g, r, _, o, e, m, d, i]), E = p.useCallback(async () => {
        if (!S) {
            j(null), N("请选择完整的自定义时间范围");
            return
        }
        D(!0), N(null);
        try {
            const R = await Q(`/admin/usage/keys?${S}`);
            j(R)
        } catch (R) {
            N(R instanceof Error ? R.message : "Failed to load key usage")
        } finally {
            D(!1)
        }
    }, [S]);
    p.useEffect(() => {
        E()
    }, [E]);

    function M(R) {
        m === R ? B(K => K === "desc" ? "asc" : "desc") : (x(R), B("desc")), b(1)
    }

    function A(R, K) {
        const P = m === R;
        return n.jsxs("button", {
            type: "button",
            onClick: () => M(R),
            className: `inline-flex items-center gap-1 bg-transparent border-0 p-0 font-mono text-[10px] uppercase tracking-wider ${P?"text-[var(--ink)]":"text-[var(--ink-3)] hover:text-[var(--ink)]"}`,
            children: [K, n.jsx("span", {
                className: "text-[9px]",
                children: P ? g === "desc" ? "↓" : "↑" : "↕"
            })]
        })
    }
    const z = [{
            key: "name",
            header: A("name", "Key"),
            render: R => n.jsxs("div", {
                className: "flex flex-col min-w-0",
                children: [n.jsx("span", {
                    className: "font-medium text-[13px] text-[var(--ink)] truncate",
                    children: R.name
                }), n.jsx("span", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    children: R.token_mask
                })]
            })
        }, {
            key: "owner",
            header: A("owner", "用户"),
            render: R => n.jsxs("div", {
                className: "flex flex-col min-w-0",
                children: [n.jsx("span", {
                    className: "text-[12px] text-[var(--ink)] truncate",
                    children: R.email
                }), n.jsx("span", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    children: R.username
                })]
            })
        }, {
            key: "status",
            header: A("status", "状态"),
            render: R => n.jsx(he, {
                tone: Ure(R.status),
                children: zre(R.status)
            })
        }, {
            key: "requests",
            header: A("requests", "请求"),
            className: "text-right",
            render: R => n.jsx("span", {
                className: "font-mono tabular-nums",
                children: R.request_count.toLocaleString()
            })
        }, {
            key: "tokens",
            header: A("tokens", "Tokens"),
            className: "text-right",
            render: R => n.jsx("span", {
                className: "font-mono tabular-nums",
                title: R.total_tokens.toLocaleString(),
                children: oP(R.total_tokens)
            })
        }, {
            key: "cost",
            header: A("cost", "费用"),
            className: "text-right",
            render: R => n.jsx("span", {
                className: "font-mono tabular-nums",
                children: cP(R.total_cost)
            })
        }, {
            key: "last_used",
            header: A("last_used", "最近使用"),
            render: R => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: uP(R.last_used_at)
            })
        }, {
            key: "created_at",
            header: A("created_at", "创建时间"),
            render: R => n.jsx("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: uP(R.created_at)
            })
        }],
        G = y == null ? void 0 : y.summary;
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsx("header", {
            className: "flex items-end justify-between gap-4 flex-wrap",
            children: n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "font-serif text-[26px] text-[var(--ink)]",
                    children: "Key 用量"
                }), n.jsx("p", {
                    className: "text-[13px] text-[var(--ink-3)] mt-1",
                    children: "按接入 Key 查询请求量、Token 和费用。"
                })]
            })
        }), n.jsx(qn, {
            cols: 4,
            items: [{
                label: "Key 数量",
                value: ((G == null ? void 0 : G.total_keys) ?? 0).toLocaleString(),
                sub: "当前筛选"
            }, {
                label: "请求数",
                value: ((G == null ? void 0 : G.total_requests) ?? 0).toLocaleString(),
                sub: "时间范围内"
            }, {
                label: "Tokens",
                value: oP((G == null ? void 0 : G.total_tokens) ?? 0),
                sub: ((G == null ? void 0 : G.total_tokens) ?? 0).toLocaleString()
            }, {
                label: "费用",
                value: cP((G == null ? void 0 : G.total_cost) ?? 0),
                sub: "计费价"
            }]
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "时间",
                children: n.jsxs(nt, {
                    value: e,
                    onChange: R => {
                        t(R.target.value), b(1)
                    },
                    children: [n.jsx("option", {
                        value: "today",
                        children: "今天"
                    }), n.jsx("option", {
                        value: "24h",
                        children: "最近 24 小时"
                    }), n.jsx("option", {
                        value: "7d",
                        children: "最近 7 天"
                    }), n.jsx("option", {
                        value: "30d",
                        children: "最近 30 天"
                    }), n.jsx("option", {
                        value: "all",
                        children: "全部历史"
                    }), n.jsx("option", {
                        value: "custom",
                        children: "自定义"
                    })]
                })
            }), e === "custom" && n.jsxs(n.Fragment, {
                children: [n.jsx(te, {
                    label: "开始",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: r,
                        onChange: R => {
                            s(R.target.value), b(1)
                        }
                    })
                }), n.jsx(te, {
                    label: "结束",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: i,
                        onChange: R => {
                            a(R.target.value), b(1)
                        }
                    })
                })]
            }), n.jsx(te, {
                label: "状态",
                children: n.jsxs(nt, {
                    value: d,
                    onChange: R => {
                        h(R.target.value), b(1)
                    },
                    children: [n.jsx("option", {
                        value: "all",
                        children: "全部"
                    }), n.jsx("option", {
                        value: "active",
                        children: "启用"
                    }), n.jsx("option", {
                        value: "approved",
                        children: "已批准"
                    }), n.jsx("option", {
                        value: "pending",
                        children: "待审核"
                    }), n.jsx("option", {
                        value: "disabled",
                        children: "已停用"
                    }), n.jsx("option", {
                        value: "suspended",
                        children: "已暂停"
                    })]
                })
            }), n.jsx(te, {
                label: "搜索",
                children: n.jsx(ge, {
                    value: o,
                    onChange: R => {
                        u(R.target.value), b(1)
                    },
                    placeholder: "Key 名称 / 用户 / 邮箱 / token 前缀"
                })
            }), n.jsxs("div", {
                className: "ml-auto flex items-center gap-2",
                children: [n.jsxs("span", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: ["共 ", (y == null ? void 0 : y.total) ?? 0]
                }), n.jsx(F, {
                    variant: "default",
                    size: "sm",
                    onClick: () => void E(),
                    disabled: k,
                    children: "刷新"
                })]
            })]
        }), O && n.jsx("div", {
            className: "border border-[var(--err)] text-[var(--err)] p-2 text-[12px] rounded",
            children: O
        }), n.jsx("div", {
            className: "border border-[var(--rule)] rounded overflow-hidden bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: (y == null ? void 0 : y.items) ?? [],
                columns: z,
                emptyLabel: k ? "加载中..." : "没有匹配的 Key。"
            })
        }), n.jsxs("div", {
            className: "flex justify-end items-center gap-2",
            children: [n.jsx(F, {
                size: "sm",
                variant: "ghost",
                disabled: _ <= 1 || k,
                onClick: () => b(R => Math.max(1, R - 1)),
                children: "上一页"
            }), n.jsxs("span", {
                className: "font-mono text-[11px] text-[var(--ink-3)]",
                children: [_, " / ", (y == null ? void 0 : y.pages) ?? 1]
            }), n.jsx(F, {
                size: "sm",
                variant: "ghost",
                disabled: _ >= ((y == null ? void 0 : y.pages) ?? 1) || k,
                onClick: () => b(R => R + 1),
                children: "下一页"
            })]
        })]
    })
}
const qre = [{
    value: "1h",
    label: "近 1h"
}, {
    value: "24h",
    label: "近 24h"
}, {
    value: "7d",
    label: "近 7d"
}];

function Lh(e) {
    return e == null ? "样本不足" : e >= 1e3 ? `${(e/1e3).toFixed(2)} s` : `${e} ms`
}

function Z0(e) {
    return `${(e*100).toFixed(2)}%`
}

function ha(e) {
    return e.toLocaleString()
}

