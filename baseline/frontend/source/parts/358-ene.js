function ene() {
    const e = p.useMemo(() => Qre(), []),
        [t, r] = p.useState("7d"),
        [s, i] = p.useState(e.from),
        [a, o] = p.useState(e.to),
        [u, d] = p.useState(Zre),
        [h, m] = p.useState(0),
        [x, g] = p.useState(null),
        [B, _] = p.useState(null),
        [b, y] = p.useState(!0),
        [j, k] = p.useState(null);
    p.useEffect(() => {
        const M = new AbortController;
        return Q(Vre(u), {
            signal: M.signal
        }).then(A => g(A)).catch(A => {
            A instanceof Error && A.name === "AbortError" || k(A instanceof Error ? A.message : "加载账号生命周期数据失败")
        }).finally(() => {
            M.signal.aborted || y(!1)
        }), () => M.abort()
    }, [u, h]);
    const D = p.useMemo(() => ((x == null ? void 0 : x.groups) ?? []).map(M => ({
            ...M,
            id: O6(M.group_id)
        })), [x == null ? void 0 : x.groups]),
        O = B !== null ? D.find(M => M.id === B) ?? null : null,
        N = x ? Yre(x, B) : null;

    function S() {
        const M = D6(t, s, a);
        if (!M) {
            k("请选择有效的开始和结束时间，且开始时间必须早于结束时间。");
            return
        }
        y(!0), k(null), g(null), _(null), d(M), m(A => A + 1)
    }
    const E = [{
        key: "group",
        header: "分组",
        style: {
            minWidth: "150px"
        },
        render: M => n.jsxs("span", {
            className: "inline-flex items-center gap-1.5",
            children: [n.jsx(Su, {
                id: M.group_id,
                name: M.group_name
            }), B === M.id && n.jsx(he, {
                tone: "info",
                children: "当前"
            })]
        })
    }, {
        key: "new_accounts",
        header: "新增账号",
        className: "text-right whitespace-nowrap",
        render: M => ul(M.new_accounts)
    }, {
        key: "banned_accounts",
        header: "被封禁账号",
        className: "text-right whitespace-nowrap",
        render: M => ul(M.banned_accounts)
    }, {
        key: "token_error_accounts",
        header: "凭证失效账号",
        className: "text-right whitespace-nowrap",
        render: M => ul(M.token_error_accounts)
    }, {
        key: "avg_survival_ms",
        header: "平均存活时间",
        className: "text-right whitespace-nowrap",
        render: M => n.jsx(Xv, {
            value: Rh(M.avg_survival_ms, M.survival_sample_count),
            sample: Ih(M.survival_sample_count)
        })
    }, {
        key: "avg_first_rate_limit_ms",
        header: "平均限流时间",
        className: "text-right whitespace-nowrap",
        render: M => n.jsx(Xv, {
            value: Rh(M.avg_first_rate_limit_ms, M.first_rate_limit_sample_count),
            sample: Ih(M.first_rate_limit_sample_count)
        })
    }, {
        key: "avg_recovery_ms",
        header: "平均冷却恢复",
        className: "text-right whitespace-nowrap",
        render: M => n.jsx(Xv, {
            value: Rh(M.avg_recovery_ms, M.recovery_sample_count),
            sample: Ih(M.recovery_sample_count)
        })
    }, {
        key: "recovery_rate",
        header: "限流恢复率",
        className: "text-right whitespace-nowrap",
        render: M => n.jsx(Xv, {
            value: fP(M.recovery_rate, M.rate_limited_accounts),
            sample: `${ul(M.recovered_accounts)} / ${ul(M.rate_limited_accounts)}`
        })
    }];
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-6",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "font-serif text-[26px] text-[var(--ink)]",
                children: "账号生命周期"
            }), n.jsx("p", {
                className: "mt-1 text-[13px] text-[var(--ink-3)]",
                children: "查看账号新增、封禁、首次限流与冷却恢复情况。"
            })]
        }), n.jsxs(Ga, {
            children: [n.jsx(te, {
                label: "时间范围",
                children: n.jsx(_r, {
                    value: t,
                    options: Xre,
                    onChange: r
                })
            }), t === "custom" && n.jsxs(n.Fragment, {
                children: [n.jsx(te, {
                    label: "开始时间",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: s,
                        onChange: M => i(M.target.value)
                    })
                }), n.jsx(te, {
                    label: "结束时间",
                    children: n.jsx(ge, {
                        type: "datetime-local",
                        value: a,
                        onChange: M => o(M.target.value)
                    })
                })]
            }), n.jsx("div", {
                className: "ml-auto self-end",
                children: n.jsx(F, {
                    variant: "primary",
                    onClick: S,
                    disabled: b,
                    children: b ? "查询中…" : "查询"
                })
            })]
        }), j && n.jsx("div", {
            className: "rounded border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            role: "alert",
            children: j
        }), (x == null ? void 0 : x.partial) && n.jsxs("div", {
            className: "rounded border border-[var(--warn)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-relaxed text-[var(--warn)]",
            role: "status",
            children: ["精确生命周期追踪自 ", up(x.tracking_started_at), " 起生效；更早账号仅按现存记录回填，已删除历史无法补齐，因此新增、封禁、存活和首次限流数据为部分统计。"]
        }), (x == null ? void 0 : x.recovery_partial) && n.jsxs("div", {
            className: "rounded border border-[var(--warn)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-relaxed text-[var(--warn)]",
            role: "status",
            children: ["冷却恢复统计自 ", up(x.recovery_tracking_started_at), " 起重新校准；此前受并发请求影响的恢复样本已排除，恢复时间和恢复率只包含此后的完整首次限流样本。"]
        }), b && !x ? n.jsx("div", {
            className: "rounded border border-[var(--rule)] bg-[var(--surface)] p-8 text-center text-[12px] text-[var(--ink-3)]",
            children: "正在加载生命周期数据…"
        }) : x && N ? n.jsxs(n.Fragment, {
            children: [n.jsxs("section", {
                className: "space-y-2.5",
                children: [n.jsxs("div", {
                    className: "flex flex-wrap items-center justify-between gap-2",
                    children: [n.jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [n.jsx("h2", {
                            className: "text-[14px] font-medium",
                            children: O ? "分组汇总" : "整体汇总"
                        }), O && n.jsx(Su, {
                            id: O.group_id,
                            name: O.group_name
                        })]
                    }), O && n.jsx(F, {
                        size: "sm",
                        variant: "ghost",
                        onClick: () => _(null),
                        children: "清除分组"
                    })]
                }), n.jsx(qn, {
                    cols: 4,
                    items: [{
                        label: "新增账号数",
                        value: ul(N.new_accounts),
                        sub: "时间范围内新建"
                    }, {
                        label: "被封禁账号数",
                        value: ul(N.banned_accounts),
                        sub: "不可恢复停用",
                        tone: N.banned_accounts > 0 ? "warn" : ""
                    }, {
                        label: "凭证失效账号数",
                        value: ul(N.token_error_accounts),
                        sub: `未计入封禁 · 合计停用 ${ul(N.banned_accounts+N.token_error_accounts)}`,
                        tone: N.token_error_accounts > 0 ? "warn" : ""
                    }, {
                        label: "平均存活时间",
                        value: Rh(N.avg_survival_ms, N.survival_sample_count),
                        sub: Ih(N.survival_sample_count)
                    }]
                }), n.jsx(qn, {
                    cols: 3,
                    items: [{
                        label: "平均限流时间",
                        value: Rh(N.avg_first_rate_limit_ms, N.first_rate_limit_sample_count),
                        sub: `首次限流 · ${Ih(N.first_rate_limit_sample_count)}`
                    }, {
                        label: "平均冷却恢复时间",
                        value: Rh(N.avg_recovery_ms, N.recovery_sample_count),
                        sub: Ih(N.recovery_sample_count)
                    }, {
                        label: "限流恢复率",
                        value: fP(N.recovery_rate, N.rate_limited_accounts),
                        sub: `恢复 ${ul(N.recovered_accounts)} / 限流 ${ul(N.rate_limited_accounts)}`,
                        tone: N.rate_limited_accounts > 0 && N.recovery_rate === 0 ? "warn" : ""
                    }]
                }), n.jsxs("div", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    children: [up(x.from), " → ", up(x.to), " · ", "数据截至 ", up(x.as_of)]
                })]
            }), n.jsxs("section", {
                className: "space-y-2.5",
                children: [n.jsxs("div", {
                    children: [n.jsx("h2", {
                        className: "text-[14px] font-medium",
                        children: "分组明细"
                    }), n.jsx("p", {
                        className: "mt-0.5 text-[11px] text-[var(--ink-3)]",
                        children: "点击分组行可将该行切换为当前汇总。"
                    })]
                }), n.jsx("div", {
                    className: "overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]",
                    children: n.jsx(Sr, {
                        rows: D,
                        columns: E,
                        onRowClick: M => _(M.id),
                        emptyLabel: "当前时间范围内暂无分组数据。"
                    })
                })]
            })]
        }) : null]
    })
}

