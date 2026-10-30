function sW({
    kind: e,
    limit: t,
    used: r,
    windowStart: s
}) {
    const i = Math.min(100, Math.max(0, r / t * 100)),
        a = r >= t,
        o = i >= 80 && !a,
        u = a ? "var(--err)" : o ? "var(--warn)" : "var(--accent)",
        d = a ? "var(--err)" : "var(--ink)";
    return n.jsxs("div", {
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between text-[11px]",
            children: [n.jsx("span", {
                className: "text-[var(--ink-3)] font-mono",
                children: E4[e]
            }), n.jsxs("span", {
                className: "font-mono tabular-nums",
                style: {
                    color: d
                },
                children: [aj(r, r >= .01 ? 2 : 4), " / ", aj(t)]
            })]
        }), n.jsx("div", {
            className: "mt-1 h-[3px] bg-[var(--rule)] overflow-hidden rounded-sm",
            children: n.jsx("div", {
                style: {
                    width: `${i}%`,
                    background: u,
                    height: "100%",
                    transition: "width 200ms ease"
                }
            })
        }), n.jsx("div", {
            className: "mt-1 text-[10px] font-mono text-[var(--ink-3)]",
            children: rW(s, e)
        })]
    })
}

