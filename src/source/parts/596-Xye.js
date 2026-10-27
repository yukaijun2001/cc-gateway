function Xye({
    perCore: e
}) {
    return e.length === 0 ? null : n.jsx("div", {
        className: "grid gap-1.5 grid-cols-4 sm:grid-cols-6 lg:grid-cols-8",
        children: e.map((t, r) => {
            const s = t >= 90 ? "var(--err)" : t >= 70 ? "var(--warn)" : "var(--ok)";
            return n.jsxs("div", {
                className: "border border-[var(--rule)] bg-[var(--surface)] px-2 py-1.5",
                children: [n.jsxs("div", {
                    className: "flex items-baseline justify-between",
                    children: [n.jsxs("span", {
                        className: "font-mono text-[10px] text-[var(--ink-3)]",
                        children: ["cpu", r]
                    }), n.jsxs("span", {
                        className: "font-mono text-[11px] tabular-nums",
                        style: {
                            color: s
                        },
                        children: [t.toFixed(0), "%"]
                    })]
                }), n.jsx("div", {
                    className: "mt-1 h-[3px] bg-[var(--rule)] overflow-hidden",
                    children: n.jsx("div", {
                        style: {
                            width: `${Math.min(100,Math.max(0,t))}%`,
                            background: s,
                            height: "100%"
                        }
                    })
                })]
            }, r)
        })
    })
}

