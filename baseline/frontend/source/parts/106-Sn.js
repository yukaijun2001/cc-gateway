function Sn({
    label: e,
    children: t
}) {
    return n.jsxs("div", {
        className: "flex items-baseline gap-3 py-1 border-b border-[var(--rule-2)] last:border-b-0",
        children: [n.jsx("span", {
            className: "w-20 shrink-0 text-[11px] uppercase tracking-wider text-[var(--ink-3)] font-mono",
            children: e
        }), n.jsx("span", {
            className: "flex-1 text-[13px] text-[var(--ink)] break-all",
            children: t
        })]
    })
}

