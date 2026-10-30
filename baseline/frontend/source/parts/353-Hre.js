function Hre() {
    const [e, t] = p.useState(Vv), [r, s] = p.useState(Vv), [i, a] = p.useState(null), [o, u] = p.useState([]), [d, h] = p.useState({
        items: [],
        limit: lS,
        has_more: !1,
        next_cursor: null
    }), [m, x] = p.useState(!0), [g, B] = p.useState(!1), [_, b] = p.useState(null), [y, j] = p.useState(0), k = p.useMemo(() => JSON.stringify(r), [r]), D = i ? `${i.at}\0${i.id}` : "first";
    p.useEffect(() => {
        let A = !1;
        return (async () => {
            x(!0), b(null);
            try {
                const G = $re(r, i),
                    R = await Q(`/admin/moderation-logs?${G.toString()}`);
                A || (h(R), B(!0))
            } catch (G) {
                A || (b(G instanceof Error ? G.message : "加载审核日志失败"), B(!0))
            } finally {
                A || x(!1)
            }
        })(), () => {
            A = !0
        }
    }, [k, D, y]);
    const O = () => {
            s({
                ...e
            }), a(null), u([]), j(A => A + 1)
        },
        N = () => {
            t(Vv), s(Vv), a(null), u([]), j(A => A + 1)
        },
        S = () => {
            !d.has_more || !d.next_cursor || (u(A => [...A, i]), a(d.next_cursor))
        },
        E = () => {
            if (o.length === 0) return;
            const A = o[o.length - 1] ?? null;
            u(z => z.slice(0, -1)), a(A)
        },
        M = [{
            key: "created_at",
            header: "时间",
            className: "whitespace-nowrap tabular-nums text-[var(--ink-2)]",
            render: A => Lre(A.created_at)
        }, {
            key: "decision",
            header: "结果",
            render: A => n.jsx(he, {
                tone: Rre(A.decision),
                children: Ire(A)
            })
        }, {
            key: "client",
            header: "客户端",
            className: "min-w-[150px]",
            render: A => n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "text-[var(--ink)]",
                    children: A.client_name ?? "—"
                }), A.client_id && n.jsx("div", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    title: A.client_id,
                    children: lP(A.client_id)
                })]
            })
        }, {
            key: "model",
            header: "模型",
            className: "max-w-[180px]",
            render: A => n.jsx("span", {
                className: "block truncate font-mono text-[11px]",
                title: A.model,
                children: A.model
            })
        }, {
            key: "categories",
            header: "策略命中",
            className: "max-w-[220px]",
            render: A => {
                const z = Fre(A.matched_categories.length > 0 ? A.matched_categories : A.categories);
                return n.jsxs("div", {
                    children: [n.jsx("span", {
                        className: "block truncate",
                        title: z,
                        children: z
                    }), A.policy_reason && n.jsx("span", {
                        className: "block truncate font-mono text-[10px] text-[var(--ink-3)]",
                        title: A.policy_reason,
                        children: A.policy_reason
                    })]
                })
            }
        }, {
            key: "latency_ms",
            header: "耗时",
            className: "whitespace-nowrap tabular-nums",
            render: A => `${A.latency_ms} ms`
        }, {
            key: "upstream_status",
            header: "上游状态",
            className: "whitespace-nowrap tabular-nums",
            render: A => A.upstream_status ?? "—"
        }, {
            key: "cache_hit",
            header: "缓存命中",
            className: "whitespace-nowrap",
            render: A => A.cache_hit ? n.jsx(he, {
                tone: "info",
                children: "是"
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "否"
            })
        }, {
            key: "error_code",
            header: "错误码",
            className: "max-w-[190px]",
            render: A => A.error_code ? n.jsx("span", {
                className: "block truncate font-mono text-[11px] text-[var(--err)]",
                title: A.error_code,
                children: A.error_code
            }) : n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "—"
            })
        }, {
            key: "trace_id",
            header: "Trace",
            className: "whitespace-nowrap font-mono text-[11px]",
            render: A => n.jsx("span", {
                title: A.trace_id,
                children: lP(A.trace_id, 10, 8)
            })
        }];
    return n.jsxs("div", {
        className: "max-w-[1600px] mx-auto p-6 space-y-5",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[24px] font-semibold text-[var(--ink)]",
                children: "审核日志"
            }), n.jsx("p", {
                className: "mt-1 text-[13px] text-[var(--ink-3)]",
                children: "进入请求审核的安全元数据；仅显示决定、命中分类和运行状态，不保存也不展示请求原文、headers 或 API Key。"
            })]
        }), n.jsxs("div", {
            className: "flex gap-5 items-start",
            children: [n.jsxs("aside", {
                className: "w-[260px] shrink-0 sticky top-4 border border-[var(--rule)] bg-[var(--surface)] rounded p-4 space-y-4 text-[12px] max-h-[calc(100vh-2rem)] overflow-y-auto",
                children: [n.jsx("h2", {
                    className: "text-[10px] uppercase tracking-[0.14em] font-mono text-[var(--ink-3)]",
                    children: "过滤条件"
                }), n.jsx(te, {
                    label: "Trace ID（精确）",
                    children: n.jsx(ge, {
                        value: e.traceId,
                        onChange: A => t({
                            ...e,
                            traceId: A.target.value
                        }),
                        placeholder: "ccg-…"
                    })
                }), n.jsx(te, {
                    label: "客户端 ID（精确）",
                    children: n.jsx(ge, {
                        value: e.clientId,
                        onChange: A => t({
                            ...e,
                            clientId: A.target.value
                        }),
                        placeholder: "UUID"
                    })
                }), n.jsx(te, {
                    label: "模型（精确）",
                    children: n.jsx(ge, {
                        value: e.model,
                        onChange: A => t({
                            ...e,
                            model: A.target.value
                        }),
                        placeholder: "omni-moderation-latest"
                    })
                }), n.jsx(te, {
                    label: "结果",
                    children: n.jsxs(nt, {
                        value: e.decision,
                        onChange: A => t({
                            ...e,
                            decision: A.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部"
                        }), n.jsx("option", {
                            value: "allow",
                            children: "允许"
                        }), n.jsx("option", {
                            value: "block",
                            children: "拦截"
                        }), n.jsx("option", {
                            value: "error",
                            children: "错误"
                        })]
                    })
                }), n.jsx(te, {
                    label: "Flagged",
                    children: n.jsxs(nt, {
                        value: e.flagged,
                        onChange: A => t({
                            ...e,
                            flagged: A.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部"
                        }), n.jsx("option", {
                            value: "true",
                            children: "是"
                        }), n.jsx("option", {
                            value: "false",
                            children: "否"
                        })]
                    })
                }), n.jsx(te, {
                    label: "错误码",
                    children: n.jsxs(nt, {
                        value: e.errorCode,
                        onChange: A => t({
                            ...e,
                            errorCode: A.target.value
                        }),
                        children: [n.jsx("option", {
                            value: "",
                            children: "全部"
                        }), Mre.map(A => n.jsx("option", {
                            value: A,
                            children: A
                        }, A))]
                    })
                }), n.jsx(te, {
                    label: "上游状态码",
                    children: n.jsx(ge, {
                        type: "number",
                        min: 100,
                        max: 599,
                        value: e.upstreamStatus,
                        onChange: A => t({
                            ...e,
                            upstreamStatus: A.target.value
                        }),
                        placeholder: "例如 401"
                    })
                }), n.jsx(te, {
                    label: "开始时间",
                    hint: "都留空时默认最近 24 小时",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: e.dateFrom,
                        onChange: A => t({
                            ...e,
                            dateFrom: A.target.value
                        })
                    })
                }), n.jsx(te, {
                    label: "结束时间",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: e.dateTo,
                        onChange: A => t({
                            ...e,
                            dateTo: A.target.value
                        })
                    })
                }), n.jsxs("div", {
                    className: "flex flex-col gap-2 pt-1",
                    children: [n.jsx(F, {
                        variant: "primary",
                        onClick: O,
                        disabled: m,
                        children: "搜索"
                    }), n.jsx(F, {
                        variant: "ghost",
                        onClick: N,
                        disabled: m,
                        children: "重置"
                    })]
                })]
            }), n.jsxs("main", {
                className: "flex-1 min-w-0 space-y-4",
                children: [_ && n.jsxs("div", {
                    className: "flex items-center justify-between gap-3 border border-[var(--err)] bg-[var(--err-weak)] text-[var(--err)] px-3 py-2 rounded text-[12px]",
                    children: [n.jsxs("span", {
                        children: ["加载审核日志失败：", _]
                    }), n.jsx(F, {
                        variant: "ghost",
                        onClick: () => j(A => A + 1),
                        disabled: m,
                        children: "重试"
                    })]
                }), n.jsx("div", {
                    className: "bg-[var(--surface)] border border-[var(--rule)] rounded",
                    children: n.jsx(Sr, {
                        rows: d.items,
                        columns: M,
                        emptyLabel: m ? "加载中…" : g && !_ ? "暂无审核日志" : "加载审核日志失败"
                    })
                }), n.jsxs("div", {
                    className: "flex items-center justify-between text-[12px] text-[var(--ink-3)]",
                    children: [n.jsxs("span", {
                        children: ["本页 ", d.items.length, " 条 · 每页最多 ", d.limit || lS, " 条"]
                    }), n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx(F, {
                            variant: "ghost",
                            onClick: E,
                            disabled: m || o.length === 0,
                            children: "上一页"
                        }), n.jsx(F, {
                            variant: "ghost",
                            onClick: S,
                            disabled: m || !d.has_more || !d.next_cursor,
                            children: "下一页"
                        })]
                    })]
                })]
            })]
        })]
    })
}

function oP(e) {
    const t = Math.abs(e);
    return t >= 1e6 ? `${(e/1e6).toFixed(1).replace(/\.0$/,"")}M` : t >= 1e3 ? `${(e/1e3).toFixed(1).replace(/\.0$/,"")}k` : String(Math.round(e))
}

function cP(e) {
    return `$${e.toFixed(e>=10?2:4).replace(/\.?0+$/,"")}`
}

function uP(e) {
    if (!e) return "-";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "-" : t.toLocaleString("zh-CN", {
        hour12: !1
    })
}

function Ure(e) {
    return e === "active" || e === "approved" ? "ok" : e === "pending" ? "warn" : e === "disabled" || e === "suspended" ? "mute" : "err"
}

function zre(e) {
    return e === "active" ? "启用" : e === "approved" ? "已批准" : e === "pending" ? "待审核" : e === "disabled" ? "已停用" : e === "suspended" ? "已暂停" : e
}

