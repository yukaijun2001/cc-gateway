function Ql({
    label: e,
    value: t,
    tone: r
}) {
    const s = r === "err" ? "text-[var(--err)]" : r === "warn" ? "text-[var(--warn)]" : r === "ok" ? "text-[var(--ok)]" : "text-[var(--ink)]";
    return n.jsxs("div", {
        className: "min-w-0 px-4 py-3 first:pl-0",
        children: [n.jsx("div", {
            className: "text-[10px] font-mono uppercase tracking-wider text-[var(--ink-3)]",
            children: e
        }), n.jsx("div", {
            className: `mt-1 font-mono text-[22px] leading-none ${s}`,
            children: t.toLocaleString()
        })]
    })
}

