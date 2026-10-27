function Zte({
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

function JT(e) {
    if (!e) return "";
    const t = new Date(e);
    if (Number.isNaN(t.getTime())) return "";
    const r = t.getFullYear(),
        s = String(t.getMonth() + 1).padStart(2, "0"),
        i = String(t.getDate()).padStart(2, "0");
    return `${r}-${s}-${i}`
}

function J0(e) {
    if (!e) return "—";
    const t = new Date(e);
    return Number.isNaN(t.getTime()) ? "—" : t.toLocaleDateString("zh-CN")
}

