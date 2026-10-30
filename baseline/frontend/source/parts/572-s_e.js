function s_e(e) {
    var {
        clipPathId: t,
        points: r,
        props: s
    } = e, {
        dot: i,
        dataKey: a,
        needClip: o
    } = s, {
        id: u
    } = s, d = NE(s, WBe), h = Bo(d);
    return p.createElement(hve, {
        points: r,
        dot: i,
        className: "recharts-line-dots",
        dotClassName: "recharts-line-dot",
        dataKey: a,
        baseProps: h,
        needClip: o,
        clipPathId: t
    })
}

