function Ete({
    toast: e,
    onClose: t
}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "err" ? "var(--err)" : "var(--ok)";
    return n.jsx("div", {
        className: "fixed top-6 right-6 z-[60]",
        children: n.jsxs("div", {
            className: "flex items-center gap-3 bg-[var(--surface)] border px-4 py-2.5 rounded text-[12px]",
            style: {
                borderColor: r,
                color: r
            },
            children: [n.jsx("span", {
                children: e.message
            }), n.jsx("button", {
                onClick: t,
                className: "text-[var(--ink-3)] hover:text-[var(--ink)]",
                children: "×"
            })]
        })
    })
}

function Dte(e) {
    if (!e) return "—";
    const t = Date.now() - new Date(e).getTime(),
        r = Math.floor(t / 6e4);
    if (r < 1) return "刚刚";
    if (r < 60) return `${r}分钟前`;
    const s = Math.floor(r / 60);
    return s < 24 ? `${s}小时前` : `${Math.floor(s/24)}天前`
}

