function gI(e) {
    var {
        zIndex: t,
        isPanorama: r
    } = e, s = p.useRef(null), i = Ts();
    return p.useLayoutEffect(() => (s.current && i(Ape({
        zIndex: t,
        element: s.current,
        isPanorama: r
    })), () => {
        i(Tpe({
            zIndex: t,
            isPanorama: r
        }))
    }), [i, t, r]), p.createElement("g", {
        tabIndex: -1,
        ref: s,
        className: "recharts-zIndex-layer_".concat(t)
    })
}

