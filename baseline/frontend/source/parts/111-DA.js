function DA({
    label: e,
    value: t
}) {
    const r = Number(t ?? 0);
    return n.jsxs("div", {
        className: "flex items-center justify-between gap-3 text-[10px] text-[var(--ink-3)] tabular-nums",
        children: [n.jsx("span", {
            children: e
        }), n.jsx("span", {
            children: Number.isFinite(r) && r > 0 ? ud(r) : "不限制"
        })]
    })
}

