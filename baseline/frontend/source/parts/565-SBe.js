function SBe(e) {
    var {
        y: t,
        height: r,
        vertical: s = !0,
        verticalPoints: i
    } = e;
    if (!s || !i || !i.length) return null;
    var {
        xAxisId: a,
        yAxisId: o
    } = e, u = ey(e, BBe), d = i.map((h, m) => {
        var x = Ti(Ti({}, u), {}, {
            x1: h,
            y1: t,
            x2: h,
            y2: t + r,
            key: "line-".concat(m),
            index: m
        });
        return p.createElement(mz, {
            option: s,
            lineItemProps: x,
            key: "line-".concat(m)
        })
    });
    return p.createElement("g", {
        className: "recharts-cartesian-grid-vertical"
    }, d)
}

