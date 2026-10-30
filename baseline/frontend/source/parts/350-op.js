function op({
    title: e,
    description: t,
    aside: r,
    children: s
}) {
    return n.jsxs("section", {
        className: "overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)]",
        children: [n.jsxs("div", {
            className: "flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] px-4 py-3",
            children: [n.jsxs("div", {
                children: [n.jsx("h2", {
                    className: "text-[14px] font-medium text-[var(--ink)]",
                    children: e
                }), t && n.jsx("p", {
                    className: "mt-1 text-[11px] leading-5 text-[var(--ink-3)]",
                    children: t
                })]
            }), r]
        }), n.jsx("div", {
            className: "p-4",
            children: s
        })]
    })
}

