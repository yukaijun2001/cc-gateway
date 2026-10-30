function il({
    label: e,
    children: t
}) {
    return n.jsxs("div", {
        className: "flex items-start justify-between gap-3 py-2.5",
        children: [n.jsx("dt", {
            className: "text-[13px] text-muted-foreground flex-shrink-0",
            children: e
        }), n.jsx("dd", {
            className: "text-[13px] text-foreground text-right break-all",
            children: t
        })]
    })
}

