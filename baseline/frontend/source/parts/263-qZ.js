function qZ({
    slots: e,
    max: t,
    history: r,
    policyVisible: s = !0
}) {
    const [i, a] = p.useState(null);
    if (t === 0 && s) return n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)]",
        children: "未配置 max_sessions；当前走共享调度"
    });
    const o = t > 0 ? t : e.length;
    return n.jsxs("div", {
        children: [n.jsxs("div", {
            className: "flex justify-between items-center mb-2",
            children: [n.jsxs("span", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: ["使用中 ", e.length, t > 0 && ` / ${t}`]
            }), n.jsxs("span", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: ["最近事件 ", r.length]
            })]
        }), n.jsx("div", {
            className: "flex gap-[3px] h-[4px] mb-3 rounded overflow-hidden",
            children: Array.from({
                length: o
            }, (u, d) => {
                const h = e[d],
                    m = h ? h.status === "active" ? "var(--ok)" : "var(--warn)" : "var(--rule)";
                return n.jsx("div", {
                    className: "flex-1 rounded",
                    style: {
                        background: m
                    }
                }, d)
            })
        }), e.length === 0 && n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)] mb-2",
            children: "暂无活跃会话槽"
        }), e.map(u => {
            const d = i === u.slot_index,
                h = r.filter(m => m.slot_index === u.slot_index);
            return n.jsxs("div", {
                className: "mb-1",
                children: [n.jsxs("button", {
                    type: "button",
                    onClick: () => a(d ? null : u.slot_index),
                    className: `w-full text-left rounded px-2 py-1.5 flex items-center gap-2 transition-colors ${d?"bg-[var(--surface-2)] border border-[var(--rule)]":"bg-[var(--mute-bg)] hover:bg-[var(--surface-2)]"}`,
                    children: [n.jsx("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)] border border-[var(--rule)] rounded w-[18px] h-[18px] flex items-center justify-center bg-[var(--surface)] shrink-0",
                        children: u.slot_index
                    }), n.jsx("span", {
                        className: "w-[6px] h-[6px] rounded-full shrink-0",
                        style: {
                            background: u.status === "active" ? "var(--ok)" : "var(--warn)"
                        }
                    }), n.jsx("span", {
                        className: "font-mono text-[11px] text-[var(--ink-2)] flex-1 truncate",
                        children: u.derived_session_id ?? "-"
                    }), n.jsxs("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)] tabular-nums shrink-0",
                        children: ["复用×", u.reuse_count]
                    }), n.jsx("span", {
                        className: "font-mono text-[10px] shrink-0",
                        style: {
                            color: u.status === "active" ? "var(--ok)" : "var(--ink-3)"
                        },
                        children: fo(u.last_used_at)
                    }), n.jsx("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)] shrink-0",
                        children: d ? "▾" : "▸"
                    })]
                }), d && n.jsxs("div", {
                    className: "mt-1 pl-[26px] pr-2 pb-2 space-y-1 text-[11px]",
                    children: [n.jsxs("div", {
                        className: "flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[var(--ink-3)]",
                        children: [n.jsxs("span", {
                            children: ["创建 ", fo(u.created_at)]
                        }), n.jsxs("span", {
                            children: ["状态 ", u.status]
                        })]
                    }), u.bound_clients.length > 0 ? n.jsx("div", {
                        className: "flex flex-wrap gap-1",
                        children: u.bound_clients.map((m, x) => n.jsx("span", {
                            className: "font-mono text-[10px] bg-[var(--mute-bg)] text-[var(--ink-2)] px-1.5 py-0.5 rounded",
                            children: m
                        }, x))
                    }) : n.jsx("div", {
                        className: "text-[var(--ink-3)]",
                        children: "无绑定客户端"
                    }), h.length > 0 ? n.jsxs("div", {
                        className: "border-t border-[var(--rule)] pt-1 space-y-0.5",
                        children: [n.jsx("div", {
                            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                            children: "历史事件"
                        }), h.slice(0, 10).map((m, x) => n.jsxs("div", {
                            className: "flex gap-2 font-mono text-[10px] text-[var(--ink-2)]",
                            children: [n.jsx("span", {
                                className: "text-[var(--ink-3)] w-[70px] shrink-0",
                                children: fo(m.created_at)
                            }), n.jsx("span", {
                                className: "font-medium w-[60px] shrink-0",
                                children: m.action
                            }), n.jsxs("span", {
                                className: "truncate flex-1",
                                children: [m.client_name ?? "", m.evicted_client ? ` ← ${m.evicted_client}` : "", m.reuse_number ? ` · reuse#${m.reuse_number}` : "", m.idle_duration_ms ? ` · idle ${(m.idle_duration_ms/1e3).toFixed(1)}s` : ""]
                            })]
                        }, x))]
                    }) : n.jsx("div", {
                        className: "text-[var(--ink-3)]",
                        children: "无历史事件"
                    })]
                })]
            }, u.slot_index)
        })]
    })
}

