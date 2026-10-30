function qm({
    label: e,
    value: t
}) {
    return n.jsxs("div", {
        className: "flex items-center justify-between text-[12px]",
        children: [n.jsx("span", {
            className: "text-[var(--ink-3)]",
            children: e
        }), n.jsx("span", {
            className: "tabular-nums font-medium text-[var(--ink)]",
            children: t
        })]
    })
}

