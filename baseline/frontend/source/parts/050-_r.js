function _r({
    options: e,
    value: t,
    onChange: r,
    className: s = ""
}) {
    return n.jsx("div", {
        className: `inline-flex border border-[var(--rule)] rounded-[3px] overflow-hidden font-mono text-[11px] ${s}`,
        children: e.map((i, a) => n.jsx("button", {
            type: "button",
            "aria-pressed": t === i.value,
            onClick: () => r(i.value),
            className: `px-3 py-1 transition-colors ${t===i.value?"bg-[var(--ink)] text-[var(--bg)]":"bg-[var(--surface)] text-[var(--ink-2)] hover:bg-[var(--rule-2)]"} ${a<e.length-1?"border-r border-[var(--rule)]":""}`,
            children: i.label
        }, i.value))
    })
}

