function i_e(e) {
    var {
        showLabels: t,
        children: r,
        points: s
    } = e, i = p.useMemo(() => s == null ? void 0 : s.map(a => {
        var o, u, d = {
            x: (o = a.x) !== null && o !== void 0 ? o : 0,
            y: (u = a.y) !== null && u !== void 0 ? u : 0,
            width: 0,
            lowerWidth: 0,
            upperWidth: 0,
            height: 0
        };
        return ao(ao({}, d), {}, {
            value: a.value,
            payload: a.payload,
            viewBox: d,
            parentViewBox: void 0,
            fill: void 0
        })
    }), [s]);
    return p.createElement(vge, {
        value: t ? i : void 0
    }, r)
}

