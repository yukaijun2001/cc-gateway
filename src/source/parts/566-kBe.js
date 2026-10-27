function kBe(e) {
    var {
        horizontalFill: t,
        fillOpacity: r,
        x: s,
        y: i,
        width: a,
        height: o,
        horizontalPoints: u,
        horizontal: d = !0
    } = e;
    if (!d || !t || !t.length || u == null) return null;
    var h = u.map(x => Math.round(x + i - i)).sort((x, g) => x - g);
    i !== h[0] && h.unshift(0);
    var m = h.map((x, g) => {
        var B = h[g + 1],
            _ = B == null,
            b = _ ? i + o - x : B - x;
        if (b <= 0) return null;
        var y = g % t.length;
        return p.createElement("rect", {
            key: "react-".concat(g),
            y: x,
            x: s,
            height: b,
            width: a,
            stroke: "none",
            fill: t[y],
            fillOpacity: r,
            className: "recharts-cartesian-grid-bg"
        })
    });
    return p.createElement("g", {
        className: "recharts-cartesian-gridstripes-horizontal"
    }, m)
}

