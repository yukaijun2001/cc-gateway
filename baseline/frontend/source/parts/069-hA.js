function hA({
    items: e,
    emptyLabel: t = "近期没有数据。",
    formatValue: r
}) {
    if (e.length === 0) return n.jsx("div", {
        className: "text-[12px] text-[var(--ink-3)] py-4",
        children: t
    });
    const s = Math.max(...e.map(i => i.value), 1);
    return n.jsx("ul", {
        className: "space-y-2 text-[12px]",
        children: e.map(i => {
            const a = Math.round(i.value / s * 100);
            return n.jsxs("li", {
                className: "flex items-center gap-3",
                children: [n.jsx("span", {
                    className: "w-[40%] truncate text-[var(--ink-2)]",
                    children: i.label
                }), n.jsx("div", {
                    className: "flex-1 h-[6px] bg-[var(--rule-2)] rounded-[2px] overflow-hidden",
                    children: n.jsx("div", {
                        className: "h-full bg-[var(--ink)]",
                        style: {
                            width: `${Math.max(a,2)}%`
                        }
                    })
                }), n.jsx("span", {
                    className: "w-14 tabular-nums text-right text-[var(--ink-3)] font-mono",
                    children: r ? r(i.value) : i.value.toLocaleString()
                })]
            }, i.label)
        })
    })
}

