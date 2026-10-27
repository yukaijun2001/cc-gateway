function FW({
    title: e,
    children: t
}) {
    return n.jsxs("section", {
        className: "p-5 rounded-[6px] border border-[var(--rule)] bg-[var(--surface)]",
        children: [n.jsx("h2", {
            className: "text-[14px] font-medium mb-4 text-[var(--ink)]",
            children: e
        }), t]
    })
}

