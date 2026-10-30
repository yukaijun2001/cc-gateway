function O9({
    points: e,
    width: t = 600,
    height: r = 100,
    color: s = "var(--ink)"
}) {
    if (e.length < 2) return null;
    const i = Math.max(...e),
        a = Math.min(...e),
        o = i - a || 1,
        u = t / (e.length - 1),
        d = e.map((h, m) => `${m===0?"M":"L"}${(m*u).toFixed(1)},${(r-(h-a)/o*(r-10)-4).toFixed(1)}`).join(" ");
    return n.jsxs("svg", {
        viewBox: `0 0 ${t} ${r}`,
        preserveAspectRatio: "none",
        className: "w-full",
        style: {
            height: r
        },
        children: [
            [0, .25, .5, .75, 1].map(h => n.jsx("line", {
                x1: 0,
                x2: t,
                y1: h * r,
                y2: h * r,
                stroke: "var(--rule-2)",
                strokeWidth: .5
            }, h)), n.jsx("path", {
                d,
                stroke: s,
                strokeWidth: 1.5,
                fill: "none"
            })
        ]
    })
}

