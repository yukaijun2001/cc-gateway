function ir({
    open: e,
    title: t,
    onClose: r,
    children: s,
    footer: i,
    size: a = "md"
}) {
    const o = a === "full" ? "max-w-none h-full max-h-none" : a === "lg" ? "max-w-3xl max-h-[85vh] sm:max-h-[80vh]" : "max-w-xl max-h-[85vh] sm:max-h-[80vh]";
    return p.useEffect(() => {
        if (!e) return;
        const u = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const d = h => {
            h.key === "Escape" && (h.preventDefault(), h.stopPropagation(), r())
        };
        return window.addEventListener("keydown", d, !0), () => {
            window.removeEventListener("keydown", d, !0), document.body.style.overflow = u
        }
    }, [e, r]), e ? uy.createPortal(n.jsxs(n.Fragment, {
        children: [n.jsx("div", {
            className: "fixed inset-0 bg-[var(--scrim)] z-[60]",
            onClick: r
        }), n.jsx("div", {
            className: "fixed inset-0 z-[70] flex items-center justify-center pointer-events-none p-2 sm:p-3",
            children: n.jsxs("div", {
                role: "dialog",
                "aria-modal": "true",
                className: `bg-card border border-border shadow-[var(--shadow-pop)] w-full ${o} flex flex-col pointer-events-auto rounded`,
                children: [n.jsxs("div", {
                    className: "flex items-center border-b border-border px-4 py-3",
                    children: [n.jsx("strong", {
                        className: "flex-1 font-serif font-normal text-[16px]",
                        children: t
                    }), n.jsx("button", {
                        type: "button",
                        "aria-label": "关闭",
                        onClick: r,
                        className: "text-muted-foreground hover:text-foreground w-8 h-8 grid place-items-center",
                        children: "×"
                    })]
                }), n.jsx("div", {
                    className: "min-h-0 overflow-auto p-4 flex-1",
                    children: s
                }), i && n.jsx("div", {
                    className: "border-t border-border px-4 py-3 flex gap-2 justify-end",
                    children: i
                })]
            })
        })]
    }), document.body) : null
}

