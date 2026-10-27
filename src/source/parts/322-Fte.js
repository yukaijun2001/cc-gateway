function Fte({
    toast: e,
    onClose: t
}) {
    if (p.useEffect(() => {
            if (!e) return;
            const s = setTimeout(t, 3500);
            return () => clearTimeout(s)
        }, [e, t]), !e) return null;
    const r = e.tone === "ok" ? "var(--ok)" : "var(--err)";
    return n.jsx("div", {
        className: "fixed top-6 right-6 z-[60]",
        children: n.jsx("div", {
            className: "bg-[var(--surface)] border px-4 py-2.5 rounded text-[12px]",
            style: {
                borderColor: r,
                color: r
            },
            children: e.message
        })
    })
}

