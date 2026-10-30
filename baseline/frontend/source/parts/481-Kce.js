function Kce(e, t, r) {
    if (e === "horizontal") return [{
        x: t.x,
        y: r.top
    }, {
        x: t.x,
        y: r.top + r.height
    }];
    if (e === "vertical") return [{
        x: r.left,
        y: t.y
    }, {
        x: r.left + r.width,
        y: t.y
    }];
    if (c$(t)) {
        if (e === "centric") {
            var {
                cx: s,
                cy: i,
                innerRadius: a,
                outerRadius: o,
                angle: u
            } = t, d = wi(s, i, a, u), h = wi(s, i, o, u);
            return [{
                x: d.x,
                y: d.y
            }, {
                x: h.x,
                y: h.y
            }]
        }
        return k8(t)
    }
}
var _w = {},
    yw = {},
    bw = {},
    dR;

