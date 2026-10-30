function L7(e, t, r = !1) {
    let {
        routesMeta: s
    } = e, i = {}, a = "/", o = [];
    for (let u = 0; u < s.length; ++u) {
        let d = s[u],
            h = u === s.length - 1,
            m = a === "/" ? t : t.slice(a.length) || "/",
            x = FB({
                path: d.relativePath,
                caseSensitive: d.caseSensitive,
                end: h
            }, m),
            g = d.route;
        if (!x && h && r && !s[s.length - 1].route.index && (x = FB({
                path: d.relativePath,
                caseSensitive: d.caseSensitive,
                end: !1
            }, m)), !x) return null;
        Object.assign(i, x.params), o.push({
            params: i,
            pathname: ho([a, x.pathname]),
            pathnameBase: U7(ho([a, x.pathnameBase])),
            route: g
        }), x.pathnameBase !== "/" && (a = ho([a, x.pathnameBase]))
    }
    return o
}

