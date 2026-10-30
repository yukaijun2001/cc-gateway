function Wre() {
    const [e, t] = p.useState("24h"), [r, s] = p.useState({}), [i, a] = p.useState(0), o = e, u = r[o] ?? null, [d, h] = p.useState(!0), [m, x] = p.useState(null);
    const checkedMetrics = value => {
        const object = item => item && typeof item === "object" && !Array.isArray(item),
            count = item => Number.isSafeInteger(item) && item >= 0,
            sample = item => item === null || typeof item === "number" && Number.isFinite(item) && item >= 0,
            ratio = item => typeof item === "number" && Number.isFinite(item) && item >= 0 && item <= 1,
            distribution = item => object(item) && count(item.n) && sample(item.p50) && sample(item.p95)
                && Array.isArray(item.byModel) && item.byModel.every(row => object(row) && typeof row.model === "string" && count(row.n) && sample(row.p50) && sample(row.p95)),
            volume = items => Array.isArray(items) && items.every(row => object(row) && typeof row.label === "string" && count(row.n));
        if (!object(value) || value.window !== e || !Number.isFinite(Date.parse(value.since)) || !Number.isFinite(Date.parse(value.until))
            || !object(value.errorRate) || !["total", "ok", "gw", "up"].every(key => count(value.errorRate[key]))
            || !ratio(value.errorRate.gwRate) || !ratio(value.errorRate.upRate)
            || !Array.isArray(value.errorRate.byReason) || !value.errorRate.byReason.every(row => object(row) && typeof row.reason === "string" && (row.source == null || typeof row.source === "string") && count(row.n))
            || !distribution(value.latency) || !distribution(value.firstToken)
            || !object(value.volume) || !volume(value.volume.byModel) || !volume(value.volume.byAccount)) throw Error("指标响应格式无效，请检查服务端统计接口后重试");
        return value
    };
    p.useEffect(() => {
        let y = !1;
        return h(!0), x(null), Q(`/admin/metrics?window=${e}`).then(j => {
            if (y) return;
            const metrics = checkedMetrics(j);
            s(k => ({
                ...k,
                [o]: metrics
            })), h(!1)
        }).catch(j => {
            y || (s(k => ({ ...k, [o]: null })), x(typeof j?.message === "string" ? j.message : "指标加载失败，请重试"), h(!1))
        }), () => {
            y = !0
        }
    }, [e, i, o]);
    const g = p.useMemo(() => {
            if (!u) return null;
            const y = u.errorRate.total;
            if (y === 0) return null;
            const j = u.errorRate.ok,
                k = u.errorRate.gw,
                D = u.errorRate.up,
                O = Math.max(0, y - j - k - D);
            return {
                labels: [u.window],
                series: [{
                    label: "成功",
                    color: "var(--ok)",
                    values: [j]
                }, {
                    label: "网关拦截",
                    color: "var(--warn)",
                    values: [k]
                }, {
                    label: "上游错误",
                    color: "var(--err)",
                    values: [D]
                }, {
                    label: "其他",
                    color: "var(--ink-3)",
                    values: [O]
                }]
            }
        }, [u]),
        B = p.useMemo(() => u ? u.latency.byModel.map((y, j) => ({
            ...y,
            id: `lat-${y.model}-${j}`
        })) : [], [u]),
        _ = p.useMemo(() => u ? u.firstToken.byModel.map((y, j) => ({
            ...y,
            id: `ft-${y.model}-${j}`
        })) : [], [u]),
        b = [{
            key: "model",
            header: "模型",
            render: y => n.jsx("span", {
                className: "font-mono text-[11px]",
                children: y.model
            })
        }, {
            key: "p50",
            header: "P50",
            render: y => n.jsx("span", {
                className: "font-mono text-[11px] tabular-nums",
                children: Lh(y.p50)
            }),
            className: "text-right"
        }, {
            key: "p95",
            header: "P95",
            render: y => n.jsx("span", {
                className: "font-mono text-[11px] tabular-nums",
                children: Lh(y.p95)
            }),
            className: "text-right"
        }, {
            key: "n",
            header: "样本",
            render: y => n.jsx("span", {
                className: "font-mono text-[11px] tabular-nums",
                children: ha(y.n)
            }),
            className: "text-right"
        }];
    return n.jsxs("div", {
        className: "max-w-[1200px] mx-auto space-y-7",
        children: [n.jsxs("header", {
            children: [n.jsx("h1", {
                className: "text-[26px] font-serif",
                children: "指标"
            }), n.jsx("p", {
                className: "text-[13px] text-[var(--mute)] mt-1",
                children: "延迟 · 首 token · 错误分布"
            })]
        }), n.jsx(Ok, {
            report: u
        }), n.jsx("button", {
            type: "button",
            disabled: d,
            onClick: () => a(y => y + 1),
            className: "border border-[var(--rule)] px-3 py-1.5 text-[12px] disabled:opacity-50",
            children: d ? "正在获取统计…" : m ? "重试统计" : "刷新统计"
        }), n.jsxs("div", {
            className: "flex items-center gap-3",
            children: [n.jsx(_r, {
                value: e,
                onChange: t,
                options: qre
            }), u && n.jsxs("span", {
                className: "font-mono text-[10px] text-[var(--ink-3)]",
                children: [new Date(u.since).toLocaleString(), " → ", new Date(u.until).toLocaleString()]
            })]
        }), m && n.jsx("div", {
            role: "alert",
            className: "border border-[var(--err)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--err)]",
            children: m
        }), d && !u && n.jsx("div", {
            className: "text-[13px] text-[var(--mute)]",
            children: "Loading…"
        }), u && n.jsxs(n.Fragment, {
            children: [n.jsx(qn, {
                cols: 5,
                items: [{
                    label: "总请求",
                    value: ha(u.errorRate.total),
                    sub: `成功 ${ha(u.errorRate.ok)}`
                }, {
                    label: "延迟 P50",
                    value: Lh(u.latency.p50),
                    sub: `样本 ${ha(u.latency.n)}`
                }, {
                    label: "延迟 P95",
                    value: Lh(u.latency.p95),
                    sub: u.latency.note ?? " ",
                    tone: u.latency.p95 != null && u.latency.p95 > 1e4 ? "warn" : ""
                }, {
                    label: "首 token P50",
                    value: Lh(u.firstToken.p50),
                    sub: `流式样本 ${ha(u.firstToken.n)}`
                }, {
                    label: "首 token P95",
                    value: Lh(u.firstToken.p95),
                    sub: u.firstToken.note ?? " ",
                    tone: u.firstToken.p95 != null && u.firstToken.p95 > 5e3 ? "warn" : ""
                }]
            }), n.jsx(qn, {
                cols: 3,
                items: [{
                    label: "错误率 (网关)",
                    value: Z0(u.errorRate.gwRate),
                    sub: `${ha(u.errorRate.gw)} / ${ha(u.errorRate.total)}`,
                    tone: u.errorRate.gwRate > .05 ? "warn" : ""
                }, {
                    label: "错误率 (上游)",
                    value: Z0(u.errorRate.upRate),
                    sub: `${ha(u.errorRate.up)} / ${ha(u.errorRate.total)}`,
                    tone: u.errorRate.upRate > .05 ? "err" : ""
                }, {
                    label: "成功率",
                    value: u.errorRate.total === 0 ? "—" : Z0(u.errorRate.ok / u.errorRate.total),
                    sub: `窗口 ${u.window}`,
                    tone: "ok"
                }]
            }), n.jsxs("section", {
                className: "space-y-3",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "请求结果构成"
                }), n.jsxs("div", {
                    className: "bg-[var(--surface)] border border-[var(--rule)] p-4",
                    children: [g ? n.jsx(h4, {
                        labels: g.labels,
                        series: g.series,
                        width: 600,
                        height: 140
                    }) : n.jsx("div", {
                        className: "text-[12px] text-[var(--ink-3)] py-8 text-center",
                        children: "窗口内无请求"
                    }), n.jsxs("div", {
                        className: "mt-3 flex flex-wrap gap-2",
                        children: [n.jsxs(he, {
                            tone: "ok",
                            children: ["成功 ", ha(u.errorRate.ok)]
                        }), n.jsxs(he, {
                            tone: "warn",
                            children: ["网关拦截 ", ha(u.errorRate.gw)]
                        }), n.jsxs(he, {
                            tone: "err",
                            children: ["上游错误 ", ha(u.errorRate.up)]
                        })]
                    })]
                })]
            }), n.jsxs("section", {
                className: "grid md:grid-cols-2 gap-6",
                children: [n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx("h3", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "按模型 · 延迟 (2xx)"
                    }), n.jsx("div", {
                        className: "bg-[var(--surface)] border border-[var(--rule)]",
                        children: n.jsx(Sr, {
                            rows: B,
                            columns: b,
                            emptyLabel: "窗口内无成功样本"
                        })
                    })]
                }), n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx("h3", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "按模型 · 首 token (流式)"
                    }), n.jsx("div", {
                        className: "bg-[var(--surface)] border border-[var(--rule)]",
                        children: n.jsx(Sr, {
                            rows: _,
                            columns: b,
                            emptyLabel: "窗口内无流式样本"
                        })
                    })]
                })]
            }), n.jsxs("section", {
                className: "grid md:grid-cols-2 gap-6",
                children: [n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx("h3", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "请求量 · 按模型"
                    }), n.jsx("div", {
                        className: "bg-[var(--surface)] border border-[var(--rule)] p-2",
                        children: n.jsx(dP, {
                            rows: u.volume.byModel,
                            labelHeader: "模型",
                            emptyLabel: "窗口内无请求"
                        })
                    })]
                }), n.jsxs("div", {
                    className: "space-y-2",
                    children: [n.jsx("h3", {
                        className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                        children: "请求量 · 按 OAuth 账号"
                    }), n.jsx("div", {
                        className: "bg-[var(--surface)] border border-[var(--rule)] p-2",
                        children: n.jsx(dP, {
                            rows: u.volume.byAccount,
                            labelHeader: "账号",
                            emptyLabel: "窗口内无请求"
                        })
                    })]
                })]
            }), n.jsxs("section", {
                className: "space-y-2",
                children: [n.jsx("h3", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: "拦截原因 Top 12"
                }), n.jsx("div", {
                    className: "bg-[var(--surface)] border border-[var(--rule)]",
                    children: n.jsx(Sr, {
                        rows: u.errorRate.byReason.map((y, j) => ({
                            ...y,
                            id: `${y.reason}-${y.source??"na"}-${j}`
                        })),
                        columns: [{
                            key: "reason",
                            header: "原因",
                            render: y => n.jsx("span", {
                                className: "font-mono text-[11px]",
                                children: y.reason
                            })
                        }, {
                            key: "source",
                            header: "来源",
                            render: y => {
                                if (!y.source) return n.jsx(he, {
                                    tone: "mute",
                                    children: "—"
                                });
                                const j = y.source === "gw" ? "warn" : y.source === "up" ? "err" : "info";
                                return n.jsx(he, {
                                    tone: j,
                                    children: y.source
                                })
                            },
                            style: {
                                width: "100px"
                            }
                        }, {
                            key: "n",
                            header: "次数",
                            render: y => n.jsx("span", {
                                className: "font-mono text-[11px] tabular-nums",
                                children: ha(y.n)
                            }),
                            className: "text-right",
                            style: {
                                width: "120px"
                            }
                        }],
                        emptyLabel: "窗口内无拦截"
                    })
                })]
            })]
        })]
    })
}
const Jre = 1440 * 60 * 1e3;

function hP(e) {
    const t = r => String(r).padStart(2, "0");
    return [e.getFullYear(), t(e.getMonth() + 1), t(e.getDate())].join("-") + `T${t(e.getHours())}:${t(e.getMinutes())}`
}

