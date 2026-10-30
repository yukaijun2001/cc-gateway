function uW() {
    const e = ai(),
        [t, r] = p.useState("24h"),
        [s, i] = p.useState(null),
        [a, o] = p.useState(!1),
        [u, d] = p.useState(""),
        [h, m] = p.useState(0),
        [x, g] = p.useState("count"),
        [B, _] = p.useState("count");
    p.useEffect(() => {
        let k = !1;
        return o(!0), d(""), Q(`/me/dashboard?window=${t}`).then(D => !k && i(D)).catch(D => !k && d(D instanceof Error ? D.message : "统计暂不可用")).finally(() => !k && o(!1)), () => {
            k = !0
        }
    }, [t, h]);
    const b = p.useMemo(() => s ? NA(s.modelTrend, "count") : null, [s]),
        y = p.useMemo(() => s ? NA(s.modelTrend, "tokens") : null, [s]);
    if (!s) return n.jsxs("div", {
        className: "text-[13px] text-[var(--mute)]",
        role: "status",
        children: [a ? "加载中…" : u || "统计暂不可用", !a && n.jsx("button", {
            type: "button",
            className: "ml-3 underline",
            onClick: () => m(k => k + 1),
            children: "刷新统计"
        })]
    });
    const j = oW[s.window];
    return n.jsxs("div", {
        className: "max-w-[1280px] mx-auto space-y-7",
        children: [n.jsxs("header", {
            className: "flex items-start justify-between gap-4",
            children: [n.jsxs("div", {
                children: [n.jsx("h1", {
                    className: "text-[26px] font-serif",
                    children: "总览"
                }), n.jsxs("p", {
                    className: "text-[13px] text-[var(--mute)] mt-1",
                    children: [j, "使用情况"]
                })]
            }), n.jsx(_r, {
                value: t,
                onChange: r,
                options: [{
                    value: "24h",
                    label: "24h"
                }, {
                    value: "7d",
                    label: "7d"
                }, {
                    value: "30d",
                    label: "30d"
                }]
            })]
        }), n.jsx(Ok, {
            report: s
        }), u && n.jsxs("p", {
            role: "alert",
            className: "text-xs text-[var(--ink-3)]",
            children: [u, " · 正在显示上次统计"]
        }), n.jsx("button", {
            type: "button",
            className: "text-xs underline",
            disabled: a,
            onClick: () => m(k => k + 1),
            children: "刷新统计"
        }), n.jsx(Ak, {
            wallet: s.wallet,
            compact: !0,
            onSubscribe: () => e("/plans"),
            onRecharge: () => e("/plans")
        }), n.jsx(qn, {
            items: [{
                label: "请求数",
                value: s.kpis.requestCount.toLocaleString()
            }, {
                label: "成功率",
                value: (s.kpis.successRate * 100).toFixed(1) + "%"
            }, {
                label: "被拦截",
                value: s.kpis.blockedCount.toLocaleString()
            }, {
                label: "Token 消耗",
                value: Hm(s.kpis.tokenCount)
            }]
        }), n.jsxs("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between mb-3",
                children: [n.jsx("h2", {
                    className: "text-[14px] font-medium",
                    children: "模型请求趋势"
                }), n.jsxs("span", {
                    className: "text-[11px] text-[var(--ink-3)] font-mono",
                    children: [s.bucket === "hour" ? "每小时" : "每天", " · 按请求数"]
                })]
            }), b && b.series.length > 0 ? n.jsx(xf, {
                series: b.series,
                xLabels: b.xAxis,
                height: 220,
                formatX: k => kA(k, s.bucket),
                formatValue: k => Hm(k)
            }) : n.jsx("div", {
                className: "h-[220px] flex items-center justify-center text-[12px] text-[var(--ink-3)]",
                children: "暂无数据"
            })]
        }), n.jsxs("section", {
            className: "border border-[var(--rule)] bg-[var(--surface)] rounded p-4",
            children: [n.jsxs("div", {
                className: "flex items-baseline justify-between mb-3",
                children: [n.jsx("h2", {
                    className: "text-[14px] font-medium",
                    children: "模型消耗趋势"
                }), n.jsxs("span", {
                    className: "text-[11px] text-[var(--ink-3)] font-mono",
                    children: [s.bucket === "hour" ? "每小时" : "每天", " · 按 Token"]
                })]
            }), y && y.series.length > 0 ? n.jsx(xf, {
                series: y.series,
                xLabels: y.xAxis,
                height: 220,
                formatX: k => kA(k, s.bucket),
                formatValue: k => Hm(k)
            }) : n.jsx("div", {
                className: "h-[220px] flex items-center justify-center text-[12px] text-[var(--ink-3)]",
                children: "暂无数据"
            })]
        }), n.jsxs("div", {
            className: "grid md:grid-cols-2 gap-6",
            children: [n.jsxs("section", {
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between mb-3",
                    children: [n.jsx("h2", {
                        className: "text-[14px] font-medium",
                        children: "Top 客户端"
                    }), n.jsx(_r, {
                        value: x,
                        onChange: g,
                        options: [{
                            value: "count",
                            label: "请求数"
                        }, {
                            value: "tokens",
                            label: "Token"
                        }]
                    })]
                }), n.jsx(hA, {
                    items: s.topClients.map(k => ({
                        label: k.name,
                        value: x === "count" ? k.count : k.tokens
                    })),
                    formatValue: k => x === "tokens" ? Hm(k) : k.toLocaleString(),
                    emptyLabel: `${j}没有请求。`
                })]
            }), n.jsxs("section", {
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between mb-3",
                    children: [n.jsx("h2", {
                        className: "text-[14px] font-medium",
                        children: "Top 模型"
                    }), n.jsx(_r, {
                        value: B,
                        onChange: _,
                        options: [{
                            value: "count",
                            label: "请求数"
                        }, {
                            value: "tokens",
                            label: "Token"
                        }]
                    })]
                }), n.jsx(hA, {
                    items: s.topModels.map(k => ({
                        label: k.model,
                        value: B === "count" ? k.count : k.tokens
                    })),
                    formatValue: k => B === "tokens" ? Hm(k) : k.toLocaleString(),
                    emptyLabel: `${j}没有识别到模型。`
                })]
            })]
        }), n.jsxs("section", {
            children: [n.jsx("h2", {
                className: "text-[14px] font-medium mb-2",
                children: "最近被拦截"
            }), n.jsx(Sr, {
                columns: [{
                    key: "created_at",
                    header: "时间",
                    render: k => new Date(k.created_at).toLocaleString()
                }, {
                    key: "client_name",
                    header: "客户端",
                    render: k => k.client_name
                }, {
                    key: "request_model",
                    header: "模型",
                    render: k => k.request_model ?? "-"
                }, {
                    key: "block_reason",
                    header: "原因",
                    render: k => k.block_reason ? n.jsx(he, {
                        tone: "warn",
                        children: k.block_reason
                    }) : "-"
                }, {
                    key: "block_source",
                    header: "来源",
                    render: k => k.block_source === "gw" ? "网关" : k.block_source ? "上游" : "-"
                }],
                rows: s.recentBlocks,
                emptyLabel: `${j}没有被拦截的请求。`
            })]
        }), a && n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)]",
            children: "刷新中…"
        })]
    })
}
const dW = {
        awaiting_headers: "等待上游响应头",
        awaiting_body: "已有响应头，等待响应字节",
        awaiting_decoded_body: "已有响应字节，等待解码",
        awaiting_content: "已有事件，等待有效内容",
        awaiting_event: "已解码，等待完整 SSE 事件",
        gate_released: "已放行内容或终止事件"
    },
    Sh = e => typeof e == "number" && Number.isFinite(e) ? `${e.toLocaleString()} ms` : "未收到";

