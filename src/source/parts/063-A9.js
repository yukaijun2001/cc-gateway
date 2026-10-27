function A9({
    points: e,
    width: t = 600,
    height: r = 100,
    color: s = "var(--ink)"
}) {
    const i = Math.max(...e, 1),
        a = t / e.length - 2;
    return n.jsx("svg", {
        viewBox: `0 0 ${t} ${r}`,
        preserveAspectRatio: "none",
        className: "w-full",
        style: {
            height: r
        },
        children: e.map((o, u) => n.jsx("rect", {
            x: u * (a + 2),
            y: r - o / i * (r - 4),
            width: a,
            height: o / i * (r - 4),
            fill: s
        }, u))
    })
}

