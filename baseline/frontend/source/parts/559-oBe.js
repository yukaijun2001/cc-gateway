function oBe(e) {
    var {
        x: t,
        y: r,
        width: s,
        height: i,
        orientation: a,
        mirror: o,
        axisLine: u,
        otherSvgProps: d
    } = e;
    if (!u) return null;
    var h = ns(ns(ns({}, d), Bo(u)), {}, {
        fill: "none"
    });
    if (a === "top" || a === "bottom") {
        var m = +(a === "top" && !o || a === "bottom" && o);
        h = ns(ns({}, h), {}, {
            x1: t,
            y1: r + m * i,
            x2: t + s,
            y2: r + m * i
        })
    } else {
        var x = +(a === "left" && !o || a === "right" && o);
        h = ns(ns({}, h), {}, {
            x1: t + x * s,
            y1: r,
            x2: t + x * s,
            y2: r + i
        })
    }
    return p.createElement("line", $d({}, h, {
        className: bn("recharts-cartesian-axis-line", Sy(u, "className"))
    }))
}

