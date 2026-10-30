function vp({
    label: e,
    value: t,
    sub: r,
    tone: s = ""
}) {
    const i = s === "ok" ? "text-[var(--ok)]" : s === "warn" ? "text-[var(--warn)]" : s === "err" ? "text-[var(--err)]" : "";
    return n.jsxs("div", {
        className: "min-w-0 bg-[var(--surface)] border border-[var(--rule)] p-3.5",
        children: [n.jsx("div", {
            className: "font-mono text-[10px] uppercase text-[var(--ink-3)]",
            children: e
        }), n.jsx("div", {
            className: `font-serif leading-tight mt-1 tabular-nums break-words ${i}`,
            children: t
        }), r && n.jsx("div", {
            className: "text-[11px] text-[var(--ink-3)] mt-0.5 break-words",
            children: r
        })]
    })
}

