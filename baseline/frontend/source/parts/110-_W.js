function _W({
    clientId: e,
    mode: t,
    text: r,
    onModeChange: s,
    onTextChange: i
}) {
    const [a, o] = p.useState(null);
    p.useEffect(() => {
        let y = !1;
        return Q(`/clients/${e}/ips?days=30`).then(j => {
            y || o({
                clientId: e,
                rows: Array.isArray(j == null ? void 0 : j.ips) ? j.ips : [],
                error: ""
            })
        }).catch(j => {
            y || o({
                clientId: e,
                rows: [],
                error: j instanceof Error ? j.message : "加载失败"
            })
        }), () => {
            y = !0
        }
    }, [e]);
    const u = (a == null ? void 0 : a.clientId) !== e,
        d = u ? [] : a.rows,
        h = u ? "" : a.error,
        m = p.useMemo(() => A4(r), [r]),
        x = p.useMemo(() => new Set(m.map(y => y.replace(/\/(32|128)$/, ""))), [m]),
        g = y => y.in_allowlist || x.has(y.ip),
        B = d.filter(y => !g(y)),
        _ = y => {
            const j = [...m, y];
            i(j.join(`
`))
        },
        b = () => {
            const y = [...m, ...B.map(j => j.ip)];
            i(y.join(`
`))
        };
    return n.jsx(te, {
        label: "IP 白名单",
        hint: vW[t],
        children: n.jsxs("div", {
            className: "space-y-2",
            children: [n.jsx(_r, {
                value: t,
                onChange: s,
                options: [{
                    value: "off",
                    label: "关闭"
                }, {
                    value: "monitor",
                    label: "观察"
                }, {
                    value: "enforce",
                    label: "强制"
                }]
            }), n.jsx("textarea", {
                rows: 4,
                value: r,
                onChange: y => i(y.target.value),
                placeholder: `每行一个 IP 或网段，例如
47.85.5.52
47.79.0.0/16`,
                className: "w-full px-3 py-1.5 font-mono text-[12px] bg-[var(--surface)] border border-[var(--rule)] rounded text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
            }), n.jsxs("div", {
                className: "text-[11px] text-[var(--ink-3)]",
                children: ["共 ", m.length, " 项；支持 IPv4 / IPv6 和 CIDR 网段，最多 256 项。"]
            }), t === "enforce" && B.length > 0 && n.jsxs("div", {
                className: "text-[11px] leading-relaxed",
                style: {
                    color: "var(--warn)"
                },
                children: ["最近 30 天有 ", B.length, " 个调用 IP 不在名单内，保存后它们的请求会被拒绝。"]
            }), n.jsxs("div", {
                className: "border border-[var(--rule)] rounded",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between px-3 py-2 border-b border-[var(--rule)]",
                    children: [n.jsx("span", {
                        className: "text-[12px] text-[var(--ink-2)]",
                        children: "最近 30 天的调用 IP"
                    }), B.length > 0 && n.jsxs("button", {
                        type: "button",
                        onClick: b,
                        className: "text-[11px] text-[var(--accent)] hover:underline",
                        children: ["全部加入（", B.length, "）"]
                    })]
                }), n.jsx("div", {
                    className: "max-h-[220px] overflow-auto",
                    children: u ? n.jsx("div", {
                        className: "px-3 py-2 text-[12px] text-[var(--mute)]",
                        children: "加载中…"
                    }) : h ? n.jsx("div", {
                        className: "px-3 py-2 text-[12px]",
                        style: {
                            color: "var(--err)"
                        },
                        children: h
                    }) : d.length === 0 ? n.jsx("div", {
                        className: "px-3 py-2 text-[12px] text-[var(--mute)]",
                        children: "暂无记录。网关约每 30 秒写入一次，升级后才开始统计。"
                    }) : n.jsxs("table", {
                        className: "w-full text-[12px]",
                        children: [n.jsx("thead", {
                            children: n.jsxs("tr", {
                                className: "text-left text-[11px] text-[var(--ink-3)]",
                                children: [n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal",
                                    children: "IP"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal",
                                    children: "最近使用"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal text-right",
                                    children: "请求"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal text-right",
                                    children: "拦截"
                                }), n.jsx("th", {
                                    className: "px-3 py-1.5 font-normal"
                                })]
                            })
                        }), n.jsx("tbody", {
                            children: d.map(y => n.jsxs("tr", {
                                className: "border-t border-[var(--rule)]",
                                children: [n.jsx("td", {
                                    className: "px-3 py-1.5 font-mono",
                                    children: y.ip
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-[var(--ink-2)]",
                                    children: BW(y.last_seen_at)
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-right",
                                    children: y.request_count.toLocaleString()
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 tabular-nums text-right",
                                    title: "已拦截 / 观察模式下本应拦截",
                                    children: y.blocked_count > 0 || y.would_block_count > 0 ? `${y.blocked_count} / ${y.would_block_count}` : "—"
                                }), n.jsx("td", {
                                    className: "px-3 py-1.5 text-right",
                                    children: g(y) ? n.jsx(he, {
                                        tone: "ok",
                                        children: "已在名单"
                                    }) : n.jsx("button", {
                                        type: "button",
                                        onClick: () => _(y.ip),
                                        className: "text-[11px] text-[var(--accent)] hover:underline",
                                        children: "加入"
                                    })
                                })]
                            }, y.ip))
                        })]
                    })
                })]
            })]
        })
    })
}

function EA(e) {
    return new Date(e).toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })
}

function ud(e, t = 4) {
    const r = Number(e ?? 0);
    return Number.isFinite(r) ? `$${r.toFixed(t)}` : "$0.0000"
}

