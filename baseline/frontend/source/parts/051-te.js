function te({
    label: e,
    hint: t,
    children: r,
    className: s = ""
}) {
    return n.jsxs("div", {
        className: `flex flex-col gap-1 ${s}`,
        children: [n.jsx("span", {
            className: "text-[10px] uppercase tracking-wider font-mono text-muted-foreground",
            children: e
        }), r, t && n.jsx("span", {
            className: "text-[10px] text-muted-foreground",
            children: t
        })]
    })
}

function ge(e) {
    return n.jsx("input", {
        ...e,
        className: `border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow ${e.className??""}`
    })
}

