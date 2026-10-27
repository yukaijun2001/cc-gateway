function IB(e) {
    var {
        valueAccessor: t = gge
    } = e, r = $5(e, mge), {
        dataKey: s,
        clockWise: i,
        id: a,
        textBreakAll: o,
        zIndex: u
    } = r, d = $5(r, pge), h = Bge(), m = _ge(), x = h || m;
    return !x || !x.length ? null : p.createElement(wc, {
        zIndex: u ?? Ki.label
    }, p.createElement(oc, {
        className: "recharts-label-list"
    }, x.map((g, B) => {
        var _, b = ii(s) ? t(g, B) : ni(g.payload, s),
            y = ii(a) ? {} : {
                id: "".concat(a, "-").concat(B)
            };
        return p.createElement(xu, Y_({
            key: "label-".concat(B)
        }, Ji(g), d, y, {
            fill: (_ = r.fill) !== null && _ !== void 0 ? _ : g.fill,
            parentViewBox: g.parentViewBox,
            value: b,
            textBreakAll: o,
            viewBox: g.viewBox,
            index: B,
            zIndex: 0
        }))
    })))
}
IB.displayName = "LabelList";

