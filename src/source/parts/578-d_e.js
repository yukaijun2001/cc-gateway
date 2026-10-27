function d_e(e) {
    var t = va(e, Cz),
        {
            activeDot: r,
            animateNewValues: s,
            animationBegin: i,
            animationDuration: a,
            animationEasing: o,
            connectNulls: u,
            dot: d,
            hide: h,
            isAnimationActive: m,
            label: x,
            legendType: g,
            xAxisId: B,
            yAxisId: _,
            id: b
        } = t,
        y = NE(t, VBe),
        {
            needClip: j
        } = gz(B, _),
        k = jE(),
        D = If(),
        O = Ba(),
        N = $t(z => qBe(z, B, _, O, b));
    if (D !== "horizontal" && D !== "vertical" || N == null || k == null) return null;
    var {
        height: S,
        width: E,
        x: M,
        y: A
    } = k;
    return p.createElement(u_e, Mx({}, y, {
        id: b,
        connectNulls: u,
        dot: d,
        activeDot: r,
        animateNewValues: s,
        animationBegin: i,
        animationDuration: a,
        animationEasing: o,
        isAnimationActive: m,
        hide: h,
        label: x,
        legendType: g,
        xAxisId: B,
        yAxisId: _,
        points: N,
        layout: D,
        height: S,
        width: E,
        left: M,
        top: A,
        needClip: j
    }))
}

