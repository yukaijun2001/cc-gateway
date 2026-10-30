function Bq({
    basename: e = "/",
    children: t = null,
    location: r,
    navigationType: s = "POP",
    navigator: i,
    static: a = !1,
    unstable_useTransitions: o
}) {
    Gn(!Af(), "You cannot render a <Router> inside another <Router>. You should never have more than one in your app.");
    let u = e.replace(/^\/*/, "/"),
        d = p.useMemo(() => ({
            basename: u,
            navigator: i,
            static: a,
            unstable_useTransitions: o,
            future: {}
        }), [u, i, a, o]);
    typeof r == "string" && (r = Df(r));
    let {
        pathname: h = "/",
        search: m = "",
        hash: x = "",
        state: g = null,
        key: B = "default",
        unstable_mask: _
    } = r, b = p.useMemo(() => {
        let y = lc(h, u);
        return y == null ? null : {
            location: {
                pathname: y,
                search: m,
                hash: x,
                state: g,
                key: B,
                unstable_mask: _
            },
            navigationType: s
        }
    }, [u, h, m, x, g, B, s, _]);
    return _l(b != null, `<Router basename="${u}"> is not able to match the URL "${h}${m}${x}" because it does not start with the basename, so the <Router> won't render anything.`), b == null ? null : p.createElement(Ua.Provider, {
        value: d
    }, p.createElement(Fx.Provider, {
        children: t,
        value: b
    }))
}

function _q({
    children: e,
    location: t
}) {
    return aq(Xw(e), t)
}

