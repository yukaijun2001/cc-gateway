function YI(e, t, r) {
    var y;
    Gn(Af(), "useRoutes() may be used only in the context of a <Router> component.");
    let {
        navigator: s
    } = p.useContext(Ua), {
        matches: i
    } = p.useContext(Cl), a = i[i.length - 1], o = a ? a.params : {}, u = a ? a.pathname : "/", d = a ? a.pathnameBase : "/", h = a && a.route;
    {
        let j = h && h.path || "";
        QI(u, !h || j.endsWith("*") || j.endsWith("*?"), `You rendered descendant <Routes> (or called \`useRoutes()\`) at "${u}" (under <Route path="${j}">) but the parent route path has no trailing "*". This means if you navigate deeper, the parent won't match anymore and therefore the child routes will never render.

Please change the parent <Route path="${j}"> to <Route path="${j==="/"?"*":`${j}/*`}">.`)
    }
    let m = za(),
        x;
    if (t) {
        let j = typeof t == "string" ? Df(t) : t;
        Gn(d === "/" || ((y = j.pathname) == null ? void 0 : y.startsWith(d)), `When overriding the location using \`<Routes location>\` or \`useRoutes(routes, location)\`, the location pathname must begin with the portion of the URL pathname that was matched by all parent routes. The current pathname base is "${d}" but pathname "${j.pathname}" was given in the \`location\` prop.`), x = j
    } else x = m;
    let g = x.pathname || "/",
        B = g;
    if (d !== "/") {
        let j = d.replace(/^\//, "").split("/");
        B = "/" + g.replace(/^\//, "").split("/").slice(j.length).join("/")
    }
    let _ = FI(e, {
        pathname: B
    });
    _l(h || _ != null, `No routes matched location "${x.pathname}${x.search}${x.hash}" `), _l(_ == null || _[_.length - 1].route.element !== void 0 || _[_.length - 1].route.Component !== void 0 || _[_.length - 1].route.lazy !== void 0, `Matched leaf route at location "${x.pathname}${x.search}${x.hash}" does not have an element or Component. This means it will render an <Outlet /> with a null value by default resulting in an "empty" page.`);
    let b = dq(_ && _.map(j => Object.assign({}, j, {
        params: Object.assign({}, o, j.params),
        pathname: ho([d, s.encodeLocation ? s.encodeLocation(j.pathname.replace(/%/g, "%25").replace(/\?/g, "%3F").replace(/#/g, "%23")).pathname : j.pathname]),
        pathnameBase: j.pathnameBase === "/" ? d : ho([d, s.encodeLocation ? s.encodeLocation(j.pathnameBase.replace(/%/g, "%25").replace(/\?/g, "%3F").replace(/#/g, "%23")).pathname : j.pathnameBase])
    })), i, r);
    return t && b ? p.createElement(Fx.Provider, {
        value: {
            location: {
                pathname: "/",
                search: "",
                hash: "",
                state: null,
                key: "default",
                unstable_mask: void 0,
                ...x
            },
            navigationType: "POP"
        }
    }, b) : b
}

