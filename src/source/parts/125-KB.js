function KB({
    tone: e,
    children: t
}) {
    const r = {
        ok: "var(--ok)",
        mute: "var(--ink-3)",
        warn: "var(--warn)",
        err: "var(--err)",
        accent: "var(--accent)"
    } [e];
    return n.jsx("span", {
        className: "inline-flex items-center px-1.5 py-[1px] text-[10px] font-mono uppercase tracking-[0.08em] border rounded-sm",
        style: {
            color: r,
            borderColor: r
        },
        children: t
    })
}

