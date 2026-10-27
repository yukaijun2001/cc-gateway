function Eh({
    label: e,
    percentage: t,
    color: r,
    valueLabel: s
}) {
    const i = Math.min(100, Math.max(0, t ?? 0)),
        a = tF(i, r);
    return n.jsxs("div", {
        children: [n.jsxs("div", {
            className: "flex justify-between text-[10px] mb-1",
            children: [n.jsx("span", {
                className: "text-[var(--ink-3)]",
                children: e
            }), n.jsx("span", {
                className: "text-[var(--ink)] font-semibold tabular-nums",
                children: s ?? `${i.toFixed(1)}%`
            })]
        }), n.jsx("div", {
            className: "h-[3px] bg-[var(--rule-2)] rounded-full overflow-hidden",
            children: n.jsx("div", {
                className: "h-full rounded-full transition-all",
                style: {
                    width: `${i}%`,
                    background: a
                }
            })
        })]
    })
}

function RV(e, t, r = "暂无用量数据") {
    const s = typeof e == "number" && Number.isFinite(e),
        i = s ? Math.min(100, Math.max(0, e)) : 0;
    return {
        available: s,
        percentage: i,
        valueLabel: s ? `${i.toFixed(1)}%` : "—",
        caption: s ? t || "重置时间未知" : r
    }
}

