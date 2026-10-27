function lu({
    title: e,
    open: t,
    onToggle: r,
    action: s,
    children: i
}) {
    return n.jsxs("section", {
        className: `border border-[var(--rule)] rounded bg-[var(--surface)] overflow-hidden flex flex-col min-h-0 ${t?"flex-1":"shrink-0"}`,
        children: [n.jsxs("div", {
            className: "flex items-center justify-between px-3 py-2 bg-[var(--rule-2)] border-b border-[var(--rule)] shrink-0",
            children: [n.jsxs("button", {
                type: "button",
                onClick: r,
                className: "flex items-center gap-2 text-left",
                children: [n.jsx("span", {
                    className: "text-[12px] font-medium text-[var(--ink)]",
                    children: e
                }), n.jsx("span", {
                    className: "text-[10px] text-[var(--ink-3)] font-mono uppercase",
                    children: t ? "收起" : "展开"
                })]
            }), s]
        }), t && n.jsx("div", {
            className: "p-3 flex-1 min-h-0 overflow-auto",
            children: i
        })]
    })
}

