function Z_e(e) {
    var {
        preloadedState: t,
        children: r,
        reduxStoreName: s
    } = e, i = Ba(), a = p.useRef(null);
    if (i) return r;
    a.current == null && (a.current = Q_e(t, s));
    var o = hN;
    return p.createElement(Coe, {
        context: o,
        store: a.current
    }, r)
}

function eye(e) {
    var {
        layout: t,
        margin: r
    } = e, s = Ts(), i = Ba();
    return p.useEffect(() => {
        i || (s(Yae(t)), s(Vae(r)))
    }, [s, i, t, r]), null
}
var tye = p.memo(eye, qy);

function rye(e) {
    var t = Ts();
    return p.useEffect(() => {
        t(z_e(e))
    }, [t, e]), null
}
var nye = e => {
        var t = Ts();
        return p.useEffect(() => {
            t(V_e(e))
        }, [t, e]), null
    },
    sye = p.memo(nye, qy);

