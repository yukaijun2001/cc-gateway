function dq(e, t = [], r) {
    let s = r == null ? void 0 : r.state;
    if (e == null) {
        if (!s) return null;
        if (s.errors) e = s.matches;
        else if (t.length === 0 && !s.initialized && s.matches.length > 0) e = s.matches;
        else return null
    }
    let i = e,
        a = s == null ? void 0 : s.errors;
    if (a != null) {
        let m = i.findIndex(x => x.route.id && (a == null ? void 0 : a[x.route.id]) !== void 0);
        Gn(m >= 0, `Could not find a matching route for errors on route IDs: ${Object.keys(a).join(",")}`), i = i.slice(0, Math.min(i.length, m + 1))
    }
    let o = !1,
        u = -1;
    if (r && s) {
        o = s.renderFallback;
        for (let m = 0; m < i.length; m++) {
            let x = i[m];
            if ((x.route.HydrateFallback || x.route.hydrateFallbackElement) && (u = m), x.route.id) {
                let {
                    loaderData: g,
                    errors: B
                } = s, _ = x.route.loader && !g.hasOwnProperty(x.route.id) && (!B || B[x.route.id] === void 0);
                if (x.route.lazy || _) {
                    r.isStatic && (o = !0), u >= 0 ? i = i.slice(0, u + 1) : i = [i[0]];
                    break
                }
            }
        }
    }
    let d = r == null ? void 0 : r.onError,
        h = s && d ? (m, x) => {
            var g, B;
            d(m, {
                location: s.location,
                params: ((B = (g = s.matches) == null ? void 0 : g[0]) == null ? void 0 : B.params) ?? {},
                unstable_pattern: W7(s.matches),
                errorInfo: x
            })
        } : void 0;
    return i.reduceRight((m, x, g) => {
        let B, _ = !1,
            b = null,
            y = null;
        s && (B = a && x.route.id ? a[x.route.id] : void 0, b = x.route.errorElement || oq, o && (u < 0 && g === 0 ? (QI("route-fallback", !1, "No `HydrateFallback` element provided to render during initial hydration"), _ = !0, y = null) : u === g && (_ = !0, y = x.route.hydrateFallbackElement || null)));
        let j = t.concat(i.slice(0, g + 1)),
            k = () => {
                let D;
                return B ? D = b : _ ? D = y : x.route.Component ? D = p.createElement(x.route.Component, null) : x.route.element ? D = x.route.element : D = m, p.createElement(uq, {
                    match: x,
                    routeContext: {
                        outlet: m,
                        matches: j,
                        isDataRoute: s != null
                    },
                    children: D
                })
            };
        return s && (x.route.ErrorBoundary || x.route.errorElement || g === 0) ? p.createElement(XI, {
            location: s.location,
            revalidation: s.revalidation,
            component: b,
            error: B,
            children: k(),
            routeContext: {
                outlet: null,
                matches: j,
                isDataRoute: !0
            },
            onError: h
        }) : k()
    }, null)
}

function fk(e) {
    return `${e} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`
}

function hq(e) {
    let t = p.useContext(Of);
    return Gn(t, fk(e)), t
}

function fq(e) {
    let t = p.useContext(oy);
    return Gn(t, fk(e)), t
}

function mq(e) {
    let t = p.useContext(Cl);
    return Gn(t, fk(e)), t
}

function mk(e) {
    let t = mq(e),
        r = t.matches[t.matches.length - 1];
    return Gn(r.route.id, `${e} can only be used on routes that contain a unique "id"`), r.route.id
}

function pq() {
    return mk("useRouteId")
}

function xq() {
    var s;
    let e = p.useContext(dk),
        t = fq("useRouteError"),
        r = mk("useRouteError");
    return e !== void 0 ? e : (s = t.errors) == null ? void 0 : s[r]
}

