function Tre({
    toast: e,
    onClose: t
}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = window.setTimeout(t, 3500);
            return () => window.clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return n.jsx("div", {
        className: "fixed right-6 top-6 z-[70] max-w-[calc(100vw-3rem)]",
        children: n.jsxs("div", {
            className: "flex items-center gap-3 rounded border bg-[var(--surface)] px-4 py-2.5 text-[12px]",
            style: {
                borderColor: r,
                color: r
            },
            children: [n.jsx("span", {
                children: e.message
            }), n.jsx("button", {
                type: "button",
                onClick: t,
                className: "text-[var(--ink-3)] hover:text-[var(--ink)]",
                children: "×"
            })]
        })
    })
}

