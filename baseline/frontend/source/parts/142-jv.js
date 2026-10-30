function jv({
    title: e,
    rows: t,
    emptyLabel: r
}) {
    const s = t.reduce((a, o) => Math.max(a, Number(o.v) || 0), 0) || 1,
        i = t.map((a, o) => ({
            ...a,
            id: `${a.label}-${o}`
        }));
    return n.jsxs("section", {
        className: "border border-[var(--rule)] bg-[var(--surface)] p-4",
        children: [n.jsx("h3", {
            className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)] mb-3",
            children: e
        }), n.jsx(Sr, {
            rows: i,
            emptyLabel: r,
            columns: [{
                key: "label",
                header: "名称",
                render: a => n.jsxs("div", {
                    className: "flex items-center gap-2",
                    children: [n.jsx("span", {
                        className: "truncate max-w-[240px]",
                        title: a.label,
                        children: a.label || "(空)"
                    }), n.jsx("span", {
                        className: "inline-block h-[6px] bg-[var(--ink-2)] opacity-40",
                        style: {
                            width: `${Math.max(4,Number(a.v)/s*80)}px`
                        }
                    })]
                })
            }, {
                key: "v",
                header: "次数",
                className: "text-right tabular-nums text-[var(--ink-2)]",
                render: a => Number(a.v).toLocaleString()
            }]
        })]
    })
}

