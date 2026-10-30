function Ap({
    label: e,
    value: t,
    hint: r
}) {
    return n.jsxs("div", {
        className: "border-r border-[var(--rule)] px-4 py-3 last:border-r-0",
        children: [n.jsx("div", {
            className: "font-mono text-[10px] text-[var(--ink-3)]",
            children: e
        }), n.jsx("div", {
            className: "mt-1 font-mono text-[22px] tabular-nums text-[var(--ink)]",
            children: t
        }), n.jsx("div", {
            className: "mt-0.5 text-[10px] text-[var(--ink-3)]",
            children: r
        })]
    })
}

