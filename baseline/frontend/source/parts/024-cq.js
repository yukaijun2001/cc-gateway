function cq({
    children: e,
    error: t
}) {
    let {
        basename: r
    } = p.useContext(Ua);
    if (typeof t == "object" && t && "digest" in t && typeof t.digest == "string") {
        let s = eq(t.digest);
        if (s) {
            let i = s0.get(t);
            if (i) throw i;
            let a = zI(s.location, r);
            if (UI && !s0.get(t))
                if (a.isExternal || s.reloadDocument) window.location.href = a.absoluteURL || a.to;
                else {
                    const o = Promise.resolve().then(() => window.__reactRouterDataRouter.navigate(a.to, {
                        replace: s.replace
                    }));
                    throw s0.set(t, o), o
                } return p.createElement("meta", {
                httpEquiv: "refresh",
                content: `0;url=${a.absoluteURL||a.to}`
            })
        }
    }
    return e
}

function uq({
    routeContext: e,
    match: t,
    children: r
}) {
    let s = p.useContext(Of);
    return s && s.static && s.staticContext && (t.route.errorElement || t.route.ErrorBoundary) && (s.staticContext._deepestRenderedBoundaryId = t.route.id), p.createElement(Cl.Provider, {
        value: e
    }, r)
}

