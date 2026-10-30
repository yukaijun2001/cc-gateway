function d0({
    label: e,
    value: t,
    tone: r
}) {
    return n.jsxs("div", {
        className: "rounded-[10px] bg-muted px-4 py-3",
        children: [n.jsx("div", {
            className: "text-[12px] text-muted-foreground",
            children: e
        }), n.jsx("div", {
            className: "mt-1 text-[15px] font-semibold",
            style: {
                color: r || "var(--ink)"
            },
            children: t
        })]
    })
}

