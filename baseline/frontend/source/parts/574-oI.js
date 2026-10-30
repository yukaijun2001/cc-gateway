function oI(e) {
    var {
        clipPathId: t,
        pathRef: r,
        points: s,
        strokeDasharray: i,
        props: a
    } = e, {
        type: o,
        layout: u,
        connectNulls: d,
        needClip: h,
        shape: m
    } = a, x = NE(a, JBe), g = ao(ao({}, Ji(x)), {}, {
        fill: "none",
        className: "recharts-line-curve",
        clipPath: h ? "url(#clipPath-".concat(t, ")") : void 0,
        points: s,
        type: o,
        layout: u,
        connectNulls: d,
        strokeDasharray: i ?? a.strokeDasharray
    });
    return p.createElement(p.Fragment, null, (s == null ? void 0 : s.length) > 1 && p.createElement(zge, Mx({
        shapeType: "curve",
        option: m
    }, g, {
        pathRef: r
    })), p.createElement(s_e, {
        points: s,
        clipPathId: t,
        props: a
    }))
}

function a_e(e) {
    try {
        return e && e.getTotalLength && e.getTotalLength() || 0
    } catch {
        return 0
    }
}

