function U0({
    label: e,
    value: t,
    sub: r,
    tone: s
}) {
    const i = s === "warn" ? "text-[var(--warn)]" : s === "err" ? "text-[var(--err)]" : "text-[var(--ink)]";
    return n.jsxs("div", {
        className: "flex flex-col items-start bg-[var(--rule-2)] rounded px-2 py-1",
        children: [n.jsx("span", {
            className: "font-mono text-[9px] uppercase tracking-wider text-[var(--ink-3)]",
            children: e
        }), n.jsxs("span", {
            className: "flex items-baseline gap-0.5",
            children: [n.jsx("span", {
                className: `font-mono tabular-nums text-[14px] leading-tight ${i}`,
                children: t
            }), r && n.jsx("span", {
                className: "font-mono text-[9px] text-[var(--ink-3)] tabular-nums",
                children: r
            })]
        })]
    })
}

