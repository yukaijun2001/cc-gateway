function Uq({
    page: e,
    matches: t,
    ...r
}) {
    let s = za(),
        {
            future: i,
            manifest: a,
            routeModules: o
        } = vk(),
        {
            basename: u
        } = xk(),
        {
            loaderData: d,
            matches: h
        } = Rq(),
        m = p.useMemo(() => eA(e, t, h, a, s, "data"), [e, t, h, a, s]),
        x = p.useMemo(() => eA(e, t, h, a, s, "assets"), [e, t, h, a, s]),
        g = p.useMemo(() => {
            if (e === s.pathname + s.search + s.hash) return [];
            let b = new Set,
                y = !1;
            if (t.forEach(k => {
                    var O;
                    let D = a.routes[k.route.id];
                    !D || !D.hasLoader || (!m.some(N => N.route.id === k.route.id) && k.route.id in d && ((O = o[k.route.id]) != null && O.shouldRevalidate) || D.hasClientLoader ? y = !0 : b.add(k.route.id))
                }), b.size === 0) return [];
            let j = ZI(e, u, i.unstable_trailingSlashAwareDataRequests, "data");
            return y && b.size > 0 && j.searchParams.set("_routes", t.filter(k => b.has(k.route.id)).map(k => k.route.id).join(",")), [j.pathname + j.search]
        }, [u, i.unstable_trailingSlashAwareDataRequests, d, s, a, m, t, e, o]),
        B = p.useMemo(() => Tq(x, a), [x, a]),
        _ = $q(x);
    return p.createElement(p.Fragment, null, g.map(b => p.createElement("link", {
        key: b,
        rel: "prefetch",
        as: "fetch",
        href: b,
        ...r
    })), B.map(b => p.createElement("link", {
        key: b,
        rel: "modulepreload",
        href: b,
        ...r
    })), _.map(({
        key: b,
        link: y
    }) => p.createElement("link", {
        key: b,
        nonce: r.nonce,
        ...y,
        crossOrigin: y.crossOrigin ?? r.crossOrigin
    })))
}

function zq(...e) {
    return t => {
        e.forEach(r => {
            typeof r == "function" ? r(t) : r != null && (r.current = t)
        })
    }
}
var Gq = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";
try {
    Gq && (window.__reactRouterVersion = "7.14.0")
} catch {}

