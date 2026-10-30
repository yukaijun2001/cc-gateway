function Ck({
    content: e,
    children: t
}) {
    const [r, s] = p.useState(!1);
    return p.isValidElement(t) ? n.jsxs("span", {
        className: "relative inline-block",
        onMouseEnter: () => s(!0),
        onMouseLeave: () => s(!1),
        children: [t, r && n.jsx("span", {
            className: "absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full bg-[var(--ink)] text-[var(--bg)] font-mono text-[10px] px-2 py-1 rounded whitespace-nowrap z-50 shadow-[var(--shadow-pop)]",
            children: e
        })]
    }) : t
}

