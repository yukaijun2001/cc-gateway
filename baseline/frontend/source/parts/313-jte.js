function jte({
    items: e,
    loading: t
}) {
    return n.jsxs("div", {
        className: "space-y-2",
        children: [n.jsxs("div", {
            children: [n.jsx("h3", {
                className: "text-[12px] font-medium text-[var(--ink)]",
                children: "预绑定日志"
            }), n.jsx("p", {
                className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
                children: "代理测试、绑定结果和失败原因"
            })]
        }), n.jsx("div", {
            className: "hidden overflow-hidden rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] md:block",
            children: n.jsxs("table", {
                className: "w-full table-fixed text-[12px]",
                children: [n.jsx("thead", {
                    className: "bg-[var(--mute-bg)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: n.jsxs("tr", {
                        children: [n.jsx("th", {
                            className: "w-[14%] px-3 py-2 text-left",
                            children: "时间"
                        }), n.jsx("th", {
                            className: "w-[18%] px-3 py-2 text-left",
                            children: "Session Key"
                        }), n.jsx("th", {
                            className: "w-[18%] px-3 py-2 text-left",
                            children: "规则"
                        }), n.jsx("th", {
                            className: "w-[11%] px-3 py-2 text-left",
                            children: "结果"
                        }), n.jsx("th", {
                            className: "w-[16%] px-3 py-2 text-left",
                            children: "绑定 IP"
                        }), n.jsx("th", {
                            className: "px-3 py-2 text-left",
                            children: "日志"
                        })]
                    })
                }), n.jsx("tbody", {
                    children: t ? n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "h-32 text-center text-[var(--ink-3)]",
                            children: n.jsx(Pl, {
                                size: 18,
                                className: "mx-auto animate-spin"
                            })
                        })
                    }) : e.length === 0 ? n.jsx("tr", {
                        children: n.jsx("td", {
                            colSpan: 6,
                            className: "h-32 text-center text-[12px] text-[var(--ink-3)]",
                            children: "暂无预绑定日志"
                        })
                    }) : e.map(r => n.jsxs("tr", {
                        className: "border-t border-[var(--rule)] hover:bg-[var(--mute-bg)]/60",
                        children: [n.jsx("td", {
                            className: "px-3 py-3 font-mono text-[10px] text-[var(--ink-3)]",
                            children: Ml(r.created_at)
                        }), n.jsx("td", {
                            className: "px-3 py-3",
                            children: n.jsx(l_, {
                                hint: r.session_key_hint,
                                rows: LT(r)
                            })
                        }), n.jsx("td", {
                            className: "truncate px-3 py-3 text-[11px]",
                            title: r.task_name ?? "",
                            children: r.task_name ?? "未关联规则"
                        }), n.jsx("td", {
                            className: "px-3 py-3",
                            children: n.jsx(he, {
                                tone: r.outcome === "failed" ? "err" : r.outcome === "success" ? "ok" : "mute",
                                children: aS(r)
                            })
                        }), n.jsx("td", {
                            className: "truncate px-3 py-3 font-mono text-[11px]",
                            title: r.proxy_display ?? "",
                            children: r.proxy_display ?? "-"
                        }), n.jsx("td", {
                            className: `truncate px-3 py-3 text-[11px] ${r.outcome==="failed"?"text-[var(--err)]":"text-[var(--ink-2)]"}`,
                            title: r.message ?? "",
                            children: r.message ?? "-"
                        })]
                    }, r.id))
                })]
            })
        }), n.jsx("div", {
            className: "space-y-2 md:hidden",
            children: t ? n.jsx("div", {
                className: "grid h-28 place-items-center text-[var(--ink-3)]",
                children: n.jsx(Pl, {
                    size: 18,
                    className: "animate-spin"
                })
            }) : e.length === 0 ? n.jsx("div", {
                className: "grid h-28 place-items-center border-y border-[var(--rule)] text-[12px] text-[var(--ink-3)]",
                children: "暂无预绑定日志"
            }) : e.map(r => n.jsxs("article", {
                className: "rounded-[6px] border border-[var(--rule)] bg-[var(--surface)] p-3",
                children: [n.jsxs("div", {
                    className: "flex min-w-0 items-start justify-between gap-2",
                    children: [n.jsxs("div", {
                        className: "min-w-0",
                        children: [n.jsx(l_, {
                            hint: r.session_key_hint,
                            rows: LT(r)
                        }), n.jsxs("div", {
                            className: "mt-1 truncate font-mono text-[10px] text-[var(--ink-3)]",
                            children: [r.proxy_display ?? "-", " · ", Ml(r.created_at)]
                        })]
                    }), n.jsx(he, {
                        tone: r.outcome === "failed" ? "err" : r.outcome === "success" ? "ok" : "mute",
                        children: aS(r)
                    })]
                }), r.message && n.jsx("p", {
                    className: `mt-2 text-[11px] ${r.outcome==="failed"?"text-[var(--err)]":"text-[var(--ink-2)]"}`,
                    children: r.message
                })]
            }, r.id))
        })]
    })
}

