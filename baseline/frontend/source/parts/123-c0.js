function c0({
    label: e,
    value: t,
    hint: r,
    emphasize: s
}) {
    return n.jsxs("div", {
        children: [n.jsx("div", {
            className: "text-[11px] font-mono uppercase tracking-wider text-[var(--ink-3)]",
            children: e
        }), n.jsx("div", {
            className: `mt-1 tabular-nums ${s?"text-[20px] font-medium text-[var(--ink)]":"text-[14px] text-[var(--ink-2)]"}`,
            children: t
        }), r && n.jsx("div", {
            className: "mt-1 text-[11px] text-[var(--mute)]",
            children: r
        })]
    })
}

