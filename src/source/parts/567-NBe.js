function NBe(e) {
    var {
        vertical: t = !0,
        verticalFill: r,
        fillOpacity: s,
        x: i,
        y: a,
        width: o,
        height: u,
        verticalPoints: d
    } = e;
    if (!t || !r || !r.length) return null;
    var h = d.map(x => Math.round(x + i - i)).sort((x, g) => x - g);
    i !== h[0] && h.unshift(0);
    var m = h.map((x, g) => {
        var B = h[g + 1],
            _ = B == null,
            b = _ ? i + o - x : B - x;
        if (b <= 0) return null;
        var y = g % r.length;
        return p.createElement("rect", {
            key: "react-".concat(g),
            x,
            y: a,
            width: b,
            height: u,
            stroke: "none",
            fill: r[y],
            fillOpacity: s,
            className: "recharts-cartesian-grid-bg"
        })
    });
    return p.createElement("g", {
        className: "recharts-cartesian-gridstripes-vertical"
    }, m)
}
var EBe = (e, t) => {
        var {
            xAxis: r,
            width: s,
            height: i,
            offset: a
        } = e;
        return Z$(SE(Ti(Ti(Ti({}, ac), r), {}, {
            ticks: e8(r),
            viewBox: {
                x: 0,
                y: 0,
                width: s,
                height: i
            }
        })), a.left, a.left + a.width, t)
    },
    DBe = (e, t) => {
        var {
            yAxis: r,
            width: s,
            height: i,
            offset: a
        } = e;
        return Z$(SE(Ti(Ti(Ti({}, ac), r), {}, {
            ticks: e8(r),
            viewBox: {
                x: 0,
                y: 0,
                width: s,
                height: i
            }
        })), a.top, a.top + a.height, t)
    },
    OBe = {
        horizontal: !0,
        vertical: !0,
        horizontalPoints: [],
        verticalPoints: [],
        stroke: "#ccc",
        fill: "none",
        verticalFill: [],
        horizontalFill: [],
        xAxisId: 0,
        yAxisId: 0,
        syncWithTicks: !1,
        zIndex: Ki.grid
    };

