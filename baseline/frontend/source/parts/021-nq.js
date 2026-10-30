function nq() {
    Gn(Af(), "useNavigate() may be used only in the context of a <Router> component.");
    let e = p.useContext(Of),
        {
            basename: t,
            navigator: r
        } = p.useContext(Ua),
        {
            matches: s
        } = p.useContext(Cl),
        {
            pathname: i
        } = za(),
        a = JSON.stringify(uk(s)),
        o = p.useRef(!1);
    return VI(() => {
        o.current = !0
    }), p.useCallback((d, h = {}) => {
        if (_l(o.current, JI), !o.current) return;
        if (typeof d == "number") {
            r.go(d);
            return
        }
        let m = ly(d, JSON.parse(a), i, h.relative === "path");
        e == null && t !== "/" && (m.pathname = m.pathname === "/" ? t : ho([t, m.pathname])), (h.replace ? r.replace : r.push)(m, h.state, h)
    }, [t, r, a, i, e])
}
var sq = p.createContext(null);

function iq(e) {
    let t = p.useContext(Cl).outlet;
    return p.useMemo(() => t && p.createElement(sq.Provider, {
        value: e
    }, t), [t, e])
}

function hk() {
    let {
        matches: e
    } = p.useContext(Cl), t = e[e.length - 1];
    return t ? t.params : {}
}

function $x(e, {
    relative: t
} = {}) {
    let {
        matches: r
    } = p.useContext(Cl), {
        pathname: s
    } = za(), i = JSON.stringify(uk(r));
    return p.useMemo(() => ly(e, JSON.parse(i), s, t === "path"), [e, i, s, t])
}

function aq(e, t) {
    return YI(e, t)
}

