function bd({
    open: e,
    title: t,
    onClose: r,
    children: s,
    footer: i,
    width: a = 520
}) {
    return p.useEffect(() => {
        if (!e) return;
        const o = u => u.key === "Escape" && r();
        return window.addEventListener("keydown", o), () => window.removeEventListener("keydown", o)
    }, [e, r]), n.jsxs(n.Fragment, {
        children: [n.jsx("div", {
            className: `fixed inset-0 bg-[var(--scrim)] z-40 transition-opacity ${e?"opacity-100":"opacity-0 pointer-events-none"}`,
            onClick: r
        }), n.jsxs("aside", {
            style: {
                width: `min(100vw, ${a}px)`
            },
            "aria-hidden": !e,
            inert: !e,
            className: `fixed top-0 right-0 bottom-0 max-w-full bg-[var(--surface)] border-l border-[var(--rule)] z-50 flex flex-col transition-transform ${e?"translate-x-0":"translate-x-full pointer-events-none"}`,
            children: [n.jsxs("div", {
                className: "flex items-center border-b border-[var(--rule)] px-4 py-3",
                children: [n.jsx("strong", {
                    className: "flex-1 font-serif font-normal text-[16px]",
                    children: t
                }), n.jsx("button", {
                    type: "button",
                    "aria-label": "关闭",
                    onClick: r,
                    className: "grid size-11 place-items-center text-[var(--ink-3)] hover:text-[var(--ink)] sm:size-8",
                    children: "×"
                })]
            }), n.jsx("div", {
                className: "overflow-auto p-4 flex-1",
                children: s
            }), i && n.jsx("div", {
                className: "border-t border-[var(--rule)] px-4 py-3 flex gap-2 justify-end",
                children: i
            })]
        })]
    })
}
let k9 = 0;
const hy = [],
    rj = new Set;

function d4() {
    for (const e of rj) e([...hy])
}

