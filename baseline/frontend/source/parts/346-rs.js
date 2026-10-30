function rs({
    label: e,
    children: t,
    wide: r
}) {
    return n.jsxs("div", {
        className: `flex flex-col gap-0.5 px-3 py-1.5 rounded bg-[var(--rule-2)] ${r?"min-w-[340px] max-w-[520px]":"min-w-[120px]"}`,
        children: [n.jsx("span", {
            className: "text-[10px] text-[var(--ink-3)] uppercase tracking-wide font-mono",
            children: e
        }), n.jsx("div", {
            className: "text-[12px] text-[var(--ink)] min-w-0",
            children: t
        })]
    })
}

