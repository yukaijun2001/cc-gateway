function Gee({
    onToast: e
}) {
    const [t, r] = p.useState(null), [s, i] = p.useState("basic"), [a, o] = p.useState("7"), [u, d] = p.useState(!1), [h, m] = p.useState("24h"), [x, g] = p.useState(""), [B, _] = p.useState(""), [b, y] = p.useState(null), [j, k] = p.useState(!1), D = ai(), O = p.useCallback(async () => {
        try {
            const G = await Q("/admin/proxy-error-events/settings");
            r(G), i(G.level), o(String(G.retention_days))
        } catch (G) {
            e == null || e({
                message: G instanceof Error ? G.message : "加载代理错误日志设置失败",
                tone: "err"
            })
        }
    }, [e]), N = p.useCallback(() => {
        const G = new URLSearchParams({
            window: h
        });
        return x && G.set("category", x), B && G.set("source", B), G
    }, [h, x, B]), S = p.useCallback(async () => {
        k(!0);
        try {
            y(await Q(`/admin/proxy-error-events/summary?${N()}`))
        } catch (G) {
            e == null || e({
                message: G instanceof Error ? G.message : "加载代理错误汇总失败",
                tone: "err"
            })
        } finally {
            k(!1)
        }
    }, [N, e]);
    p.useEffect(() => {
        O()
    }, [O]), p.useEffect(() => {
        S()
    }, [S]);
    const E = t !== null && a.trim() !== String(t.retention_days),
        M = t !== null && (s !== t.level || E),
        A = async () => {
            var R;
            const G = Number(a.trim());
            if (!Number.isInteger(G) || G < 1 || G > 90) {
                e == null || e({
                    message: "保留天数必须是 1-90 的整数",
                    tone: "err"
                });
                return
            }
            d(!0);
            try {
                const K = await Q("/admin/proxy-error-events/settings", {
                    method: "PUT",
                    body: JSON.stringify({
                        level: s,
                        retention_days: G
                    })
                });
                r(K), i(K.level), o(String(K.retention_days));
                const P = ((R = bT.find(I => I.value === K.level)) == null ? void 0 : R.label) ?? K.level;
                e == null || e({
                    message: K.gateway_reload_notified === !1 ? `已保存为${P}；网关通知失败，约 10 秒内自动生效` : `代理错误日志已切换为${P}`,
                    tone: "ok"
                })
            } catch (K) {
                e == null || e({
                    message: K instanceof Error ? K.message : "保存失败",
                    tone: "err"
                })
            } finally {
                d(!1)
            }
        }, z = [{
            key: "proxy",
            header: "代理",
            render: G => n.jsxs("div", {
                className: "min-w-[180px]",
                children: [n.jsx("div", {
                    className: "font-mono text-[12px] text-[var(--ink)] break-all",
                    children: zee(G)
                }), !G.proxy_exists && n.jsx("div", {
                    className: "mt-0.5",
                    children: n.jsx(he, {
                        tone: "mute",
                        children: "已删除"
                    })
                })]
            })
        }, {
            key: "total",
            header: "错误数",
            render: G => n.jsx("span", {
                className: "font-mono tabular-nums text-[var(--err)] font-semibold",
                children: G.total
            })
        }, {
            key: "accounts",
            header: "涉及账号",
            render: G => n.jsx("span", {
                className: "font-mono tabular-nums",
                children: G.account_count
            })
        }, {
            key: "categories",
            header: "错误类别",
            render: G => n.jsx("div", {
                className: "flex flex-wrap gap-1 max-w-[280px]",
                children: nx(G.categories).map(([R, K]) => n.jsxs(he, {
                    tone: nS(R),
                    children: [hf[R] ?? R, " ", K]
                }, R))
            })
        }, {
            key: "sources",
            header: "来源",
            render: G => n.jsx("div", {
                className: "text-[11px] text-[var(--ink-2)] space-y-0.5",
                children: nx(G.sources).map(([R, K]) => n.jsxs("div", {
                    children: [tx[R] ?? R, " · ", K]
                }, R))
            })
        }, {
            key: "last",
            header: "最近一次",
            render: G => n.jsxs("div", {
                className: "max-w-[320px]",
                children: [n.jsx("div", {
                    className: "font-mono text-[11px] text-[var(--ink-3)]",
                    children: rx(G.last_at)
                }), G.last_reason && n.jsx("div", {
                    className: "text-[11px] text-[var(--ink-2)] break-all line-clamp-2",
                    children: G.last_reason
                })]
            })
        }];
    return n.jsxs("section", {
        className: "space-y-3",
        children: [n.jsxs("header", {
            children: [n.jsx("h2", {
                className: "font-serif text-[20px] text-[var(--ink)]",
                children: "代理错误日志"
            }), n.jsx("p", {
                className: "text-[12px] text-[var(--ink-3)] mt-1",
                children: "普通记录只累计每个代理的失败次数和最后一条错误；详细记录会额外保存每次代理失败的明细，用于按代理聚合排查。"
            })]
        }), n.jsxs("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)] p-3",
            children: [n.jsxs("div", {
                className: "flex flex-wrap items-end gap-4",
                children: [n.jsx(te, {
                    label: "记录级别",
                    children: n.jsx(_r, {
                        options: bT,
                        value: s,
                        onChange: i
                    })
                }), n.jsx(te, {
                    label: "明细保留天数",
                    hint: "1-90 天，每天 03:45 清理过期明细。",
                    children: n.jsx("input", {
                        type: "number",
                        min: 1,
                        max: 90,
                        step: 1,
                        value: a,
                        onChange: G => o(G.target.value),
                        className: "w-28 border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)]"
                    })
                }), n.jsx(F, {
                    variant: "primary",
                    disabled: !M || u,
                    onClick: A,
                    children: u ? "保存中…" : "保存"
                }), (t == null ? void 0 : t.updated_at) && n.jsxs("span", {
                    className: "text-[11px] text-[var(--ink-3)] self-center",
                    children: ["更新于 ", rx(t.updated_at)]
                })]
            }), (t == null ? void 0 : t.level) === "basic" && n.jsx("p", {
                className: "mt-2 text-[11px] text-[var(--ink-3)]",
                children: "当前为普通记录，不会产生新明细；下方仅展示切换前保留的历史明细。"
            })]
        }), n.jsxs(Ga, {
            children: [n.jsx(_r, {
                options: u6,
                value: h,
                onChange: m
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(nt, {
                    value: x,
                    onChange: G => g(G.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部类别"
                    }), Object.entries(hf).map(([G, R]) => n.jsx("option", {
                        value: G,
                        children: R
                    }, G))]
                })
            }), n.jsx("div", {
                className: "w-40",
                children: n.jsxs(nt, {
                    value: B,
                    onChange: G => _(G.target.value),
                    children: [n.jsx("option", {
                        value: "",
                        children: "全部来源"
                    }), Object.entries(tx).map(([G, R]) => n.jsx("option", {
                        value: G,
                        children: R
                    }, G))]
                })
            }), n.jsx("div", {
                className: "ml-auto",
                children: n.jsx(F, {
                    size: "sm",
                    disabled: j,
                    onClick: () => void S(),
                    children: j ? "加载中…" : "刷新"
                })
            })]
        }), b && b.total > 0 && n.jsxs("div", {
            className: "flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-2)]",
            children: [n.jsxs("span", {
                children: ["窗口内共 ", n.jsx("span", {
                    className: "font-mono font-semibold text-[var(--ink)]",
                    children: b.total
                }), " 次："]
            }), nx(b.categories).map(([G, R]) => n.jsxs(he, {
                tone: G === "auth_failed" ? "err" : "mute",
                children: [hf[G] ?? G, " ", R]
            }, G))]
        }), n.jsx("div", {
            className: "border border-[var(--rule)] bg-[var(--surface)]",
            children: n.jsx(Sr, {
                rows: ((b == null ? void 0 : b.proxies) ?? []).map(G => ({
                    ...G,
                    id: G.proxy_id
                })),
                columns: z,
                onRowClick: G => D(d6(G.proxy_id), {
                    state: {
                        name: G.proxy_name,
                        endpoint: `${G.proxy_host}:${G.proxy_port}`
                    }
                }),
                emptyLabel: j ? "加载中…" : "该时间窗口内没有代理错误明细。"
            })
        })]
    })
}

