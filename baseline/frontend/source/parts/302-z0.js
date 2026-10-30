function z0({
    number: e,
    title: t,
    caption: r,
    children: s
}) {
    return n.jsx("section", {
        className: "border-t border-[var(--rule)] pt-4",
        children: n.jsxs("div", {
            className: "grid gap-4 md:grid-cols-[150px_minmax(0,1fr)]",
            children: [n.jsxs("div", {
                children: [n.jsx("div", {
                    className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: e
                }), n.jsx("h3", {
                    className: "mt-1 text-[13px] font-medium text-[var(--ink)]",
                    children: t
                }), n.jsx("p", {
                    className: "mt-1 text-[10px] leading-4 text-[var(--ink-3)]",
                    children: r
                })]
            }), n.jsx("div", {
                className: "min-w-0",
                children: s
            })]
        })
    })
}

