function jBe(e) {
    var {
        x: t,
        width: r,
        horizontal: s = !0,
        horizontalPoints: i
    } = e;
    if (!s || !i || !i.length) return null;
    var {
        xAxisId: a,
        yAxisId: o
    } = e, u = ey(e, vBe), d = i.map((h, m) => {
        var x = Ti(Ti({}, u), {}, {
            x1: t,
            y1: h,
            x2: t + r,
            y2: h,
            key: "line-".concat(m),
            index: m
        });
        return p.createElement(mz, {
            key: "line-".concat(m),
            option: s,
            lineItemProps: x
        })
    });
    return p.createElement("g", {
        className: "recharts-cartesian-grid-horizontal"
    }, d)
}

