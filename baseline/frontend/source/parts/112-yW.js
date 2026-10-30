function yW({
    used: e,
    quota: t,
    quota5h: r,
    quota7d: s
}) {
    const i = Number(e ?? 0),
        a = t == null || t === "" ? null : Number(t),
        o = n.jsxs("div", {
            className: "mt-2 space-y-0.5",
            children: [n.jsx(DA, {
                label: "5小时",
                value: r
            }), n.jsx(DA, {
                label: "周",
                value: s
            })]
        });
    if (a === null || !Number.isFinite(a)) return n.jsxs("div", {
        className: "text-[12px]",
        children: [n.jsxs("div", {
            className: "flex items-center gap-2 mb-1",
            children: [n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: "已用"
            }), n.jsx("span", {
                className: "tabular-nums text-[var(--ink)]",
                children: ud(i)
            }), n.jsx(he, {
                tone: "info",
                children: "无限"
            })]
        }), n.jsx("div", {
            className: "h-1.5 bg-[var(--rule-2)] rounded overflow-hidden",
            children: n.jsx("div", {
                className: "h-full",
                style: {
                    width: "0%",
                    background: "var(--accent)"
                }
            })
        }), o]
    });
    const u = a > 0 ? Math.min(100, i / a * 100) : 100,
        d = Math.max(0, a - i),
        h = u >= 100 ? "var(--err)" : u >= 80 ? "var(--warn)" : "var(--ok)";
    return n.jsxs("div", {
        className: "text-[12px]",
        children: [n.jsxs("div", {
            className: "flex items-center justify-between mb-1 tabular-nums",
            children: [n.jsxs("span", {
                className: "text-[var(--ink)]",
                children: [ud(d), " 剩余"]
            }), n.jsxs("span", {
                className: "text-[var(--ink-3)]",
                children: ["/ ", ud(a)]
            })]
        }), n.jsx("div", {
            className: "h-1.5 bg-[var(--rule-2)] rounded overflow-hidden",
            children: n.jsx("div", {
                className: "h-full",
                style: {
                    width: `${u}%`,
                    background: h
                }
            })
        }), n.jsxs("div", {
            className: "mt-0.5 text-[10px] text-[var(--ink-3)] tabular-nums",
            children: ["已用 ", ud(i), " · ", u.toFixed(1), "%"]
        }), o]
    })
}

