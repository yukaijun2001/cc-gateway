function IW({
    daily: e,
    maxDailySpend: t,
    currency: r
}) {
    const [s, i] = p.useState(null), a = p.useRef(null), o = s !== null ? e[s] : null;
    return n.jsxs("div", {
        className: "relative",
        ref: a,
        children: [n.jsx("div", {
            className: "flex items-end gap-[2px] h-[80px]",
            onMouseLeave: () => i(null),
            children: e.map((u, d) => {
                const h = t > 0 ? Math.max(2, Math.round(u.spend_usd / t * 76)) : 2,
                    m = u.topup_cny > 0,
                    x = s === d;
                return n.jsxs("div", {
                    onMouseEnter: () => i(d),
                    className: "flex-1 flex flex-col justify-end items-center gap-[2px] cursor-crosshair group",
                    children: [m && n.jsx("div", {
                        className: "w-[60%] rounded-sm",
                        style: {
                            height: "4px",
                            background: x ? "var(--ink)" : "var(--info)"
                        }
                    }), n.jsx("div", {
                        className: `w-full rounded-t-sm transition-colors ${u.spend_usd>0?x?"bg-[var(--ink)]":"bg-[var(--accent)]":"bg-[var(--rule)]"}`,
                        style: {
                            height: `${h}px`
                        }
                    })]
                }, u.day)
            })
        }), o && a.current && n.jsxs("div", {
            className: "pointer-events-none absolute -top-2 z-10 min-w-[160px] rounded border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[11px] shadow-[var(--shadow-pop)]",
            style: {
                left: `${(s+.5)/e.length*100}%`,
                transform: `translate(${s/e.length>.65?"-100%":"0"}, -100%)`
            },
            children: [n.jsx("div", {
                className: "mb-1 text-[var(--ink-3)] font-mono tabular-nums",
                children: o.day
            }), n.jsxs("div", {
                className: "space-y-0.5 font-mono tabular-nums",
                children: [n.jsxs("div", {
                    className: "flex items-center justify-between gap-3",
                    children: [n.jsxs("span", {
                        className: "inline-flex items-center gap-1 text-[var(--ink-2)]",
                        children: [n.jsx("span", {
                            className: "inline-block w-2 h-2 rounded-sm",
                            style: {
                                background: "var(--accent)"
                            }
                        }), "消耗"]
                    }), n.jsxs("span", {
                        children: ["$ ", o.spend_usd.toFixed(4)]
                    })]
                }), n.jsxs("div", {
                    className: "flex items-center justify-between gap-3",
                    children: [n.jsxs("span", {
                        className: "inline-flex items-center gap-1 text-[var(--ink-2)]",
                        children: [n.jsx("span", {
                            className: "inline-block w-2 h-2 rounded-sm",
                            style: {
                                background: "var(--info)"
                            }
                        }), "充值"]
                    }), n.jsx("span", {
                        children: Pp(o.topup_cny, r)
                    })]
                })]
            })]
        })]
    })
}

