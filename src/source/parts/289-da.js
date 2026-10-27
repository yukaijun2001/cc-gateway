function da({
    label: e,
    value: t,
    hint: r,
    tone: s,
    onClick: i,
    title: a
}) {
    const o = s === "warn" ? "text-[var(--warn)]" : s === "err" ? "text-[var(--err)]" : "text-[var(--ink)]",
        u = `border border-[var(--rule)] bg-[var(--surface)] rounded px-3 py-2 min-w-[120px] flex flex-col ${i?"cursor-pointer hover:border-[var(--accent)] transition-colors":""}`,
        d = n.jsxs(n.Fragment, {
            children: [n.jsx("span", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: e
            }), n.jsx("span", {
                className: `font-mono tabular-nums text-[20px] leading-tight ${o}`,
                children: t
            }), r && n.jsx("span", {
                className: "font-mono text-[9px] uppercase tracking-wider text-[var(--ink-3)] mt-0.5",
                children: r
            })]
        });
    return i ? n.jsx("button", {
        type: "button",
        className: `${u} text-left`,
        onClick: i,
        title: a,
        children: d
    }) : n.jsx("div", {
        className: u,
        title: a,
        children: d
    })
}

