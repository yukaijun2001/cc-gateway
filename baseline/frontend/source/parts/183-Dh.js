function Dh({
    label: e,
    percentage: t,
    color: r,
    resetIn: s,
    emptyLabel: i = "暂无用量数据"
}) {
    const a = RV(t, s, i),
        o = 2 * Math.PI * 34,
        u = o - a.percentage / 100 * o,
        d = tF(a.percentage, r);
    return n.jsxs("div", {
        className: "text-center p-3 bg-[var(--mute-bg)] rounded-lg",
        children: [n.jsxs("svg", {
            width: "84",
            height: "84",
            viewBox: "0 0 84 84",
            className: "mx-auto",
            children: [n.jsx("circle", {
                cx: "42",
                cy: "42",
                r: "34",
                fill: "none",
                stroke: "var(--rule)",
                strokeWidth: "7"
            }), a.available && n.jsx("circle", {
                cx: "42",
                cy: "42",
                r: "34",
                fill: "none",
                stroke: d,
                strokeWidth: "7",
                strokeLinecap: "round",
                strokeDasharray: o,
                strokeDashoffset: u,
                transform: "rotate(-90 42 42)"
            }), n.jsx("text", {
                x: "42",
                y: "40",
                textAnchor: "middle",
                dominantBaseline: "middle",
                fontSize: "17",
                fontWeight: "700",
                fill: "var(--ink)",
                children: a.valueLabel
            }), n.jsx("text", {
                x: "42",
                y: "55",
                textAnchor: "middle",
                fontSize: "9",
                fill: "var(--ink-3)",
                children: e
            })]
        }), n.jsx("div", {
            className: "text-[10px] text-[var(--ink-3)] mt-1",
            children: a.caption
        })]
    })
}

