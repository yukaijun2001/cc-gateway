function qn({
    items: e,
    cols: t = 4
}) {
    const r = {
        2: "grid-cols-2",
        3: "grid-cols-3",
        4: "grid-cols-4",
        5: "grid-cols-5"
    } [t];
    return n.jsx("div", {
        className: `grid gap-2.5 ${r}`,
        children: e.map((s, i) => n.jsxs("div", {
            className: "bg-[var(--surface)] border border-[var(--rule)] p-3.5",
            children: [n.jsx("div", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: s.label
            }), n.jsx("div", {
                className: `font-serif text-[28px] leading-tight mt-1 tabular-nums ${s.tone==="ok"?"text-[var(--ok)]":s.tone==="warn"?"text-[var(--warn)]":s.tone==="err"?"text-[var(--err)]":""}`,
                children: s.value
            }), s.sub && n.jsx("div", {
                className: "text-[11px] text-[var(--ink-3)] mt-0.5",
                children: s.sub
            })]
        }, i))
    })
}

