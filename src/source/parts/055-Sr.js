function Sr({
    rows: e,
    columns: t,
    onRowClick: r,
    emptyLabel: s = "No rows.",
    density: i = "default"
}) {
    if (e.length === 0) return n.jsx("div", {
        className: "p-6 text-center text-[var(--ink-3)] text-[12px]",
        children: s
    });
    const a = i === "comfortable" ? "px-3 py-3.5" : "px-3 py-2";
    return n.jsx("div", {
        className: "w-full overflow-x-auto",
        children: n.jsxs("table", {
            className: "w-full border-collapse text-[12px]",
            children: [n.jsx("thead", {
                children: n.jsx("tr", {
                    className: "border-b border-[var(--rule)] text-left font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                    children: t.map(o => n.jsx("th", {
                        className: `px-3 py-2 whitespace-nowrap ${o.className??""}`,
                        style: o.style,
                        children: o.header
                    }, o.key))
                })
            }), n.jsx("tbody", {
                children: e.map((o, u) => n.jsx("tr", {
                    onClick: r ? () => r(o) : void 0,
                    className: `border-b border-[var(--rule)] ${r?"cursor-pointer hover:bg-[var(--rule-2)]":""}`,
                    children: t.map(d => n.jsx("td", {
                        className: `${a} ${d.className??""}`,
                        children: d.render(o)
                    }, d.key))
                }, o.id ?? u))
            })]
        })
    })
}

