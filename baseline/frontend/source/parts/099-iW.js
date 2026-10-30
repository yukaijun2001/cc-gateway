function iW({
    compact: e
}) {
    return n.jsxs("div", {
        className: "flex md:flex-col items-center justify-center gap-2 md:gap-1 py-1 md:py-0",
        children: [n.jsxs("div", {
            className: "text-[14px] font-mono select-none",
            style: {
                color: "var(--ink-3)"
            },
            "aria-hidden": "true",
            children: [n.jsx("span", {
                className: "hidden md:inline",
                children: "→"
            }), n.jsx("span", {
                className: "md:hidden",
                children: "↓"
            })]
        }), !e && n.jsxs("div", {
            className: "text-[10px] font-mono leading-tight text-center text-[var(--ink-3)] uppercase tracking-[0.08em]",
            children: [n.jsx("span", {
                className: "md:block",
                children: "pool"
            }), n.jsx("span", {
                className: "md:block",
                children: " fallback"
            }), n.jsx("span", {
                className: "md:block",
                children: "quota"
            })]
        })]
    })
}

