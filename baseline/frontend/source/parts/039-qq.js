function qq({
    basename: e,
    children: t,
    unstable_useTransitions: r,
    window: s
}) {
    let i = p.useRef();
    i.current == null && (i.current = b7({
        window: s,
        v5Compat: !0
    }));
    let a = i.current,
        [o, u] = p.useState({
            action: a.action,
            location: a.location
        }),
        d = p.useCallback(h => {
            r === !1 ? u(h) : p.startTransition(() => u(h))
        }, [r]);
    return p.useLayoutEffect(() => a.listen(d), [a, d]), p.createElement(Bq, {
        basename: e,
        children: t,
        location: o.location,
        navigationType: o.action,
        navigator: a,
        unstable_useTransitions: r
    })
}
var e4 = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,
    Hx = p.forwardRef(function({
        onClick: t,
        discover: r = "render",
        prefetch: s = "none",
        relative: i,
        reloadDocument: a,
        replace: o,
        unstable_mask: u,
        state: d,
        target: h,
        to: m,
        preventScrollReset: x,
        viewTransition: g,
        unstable_defaultShouldRevalidate: B,
        ..._
    }, b) {
        let {
            basename: y,
            navigator: j,
            unstable_useTransitions: k
        } = p.useContext(Ua), D = typeof m == "string" && e4.test(m), O = zI(m, y);
        m = O.to;
        let N = rq(m, {
                relative: i
            }),
            S = za(),
            E = null;
        if (u) {
            let I = ly(u, [], S.unstable_mask ? S.unstable_mask.pathname : "/", !0);
            y !== "/" && (I.pathname = I.pathname === "/" ? y : ho([y, I.pathname])), E = j.createHref(I)
        }
        let [M, A, z] = Iq(s, _), G = Jq(m, {
            replace: o,
            unstable_mask: u,
            state: d,
            target: h,
            preventScrollReset: x,
            relative: i,
            viewTransition: g,
            unstable_defaultShouldRevalidate: B,
            unstable_useTransitions: k
        });

        function R(I) {
            t && t(I), I.defaultPrevented || G(I)
        }
        let K = !(O.isExternal || a),
            P = p.createElement("a", {
                ..._,
                ...z,
                href: (K ? E : void 0) || O.absoluteURL || N,
                onClick: K ? R : t,
                ref: zq(b, A),
                target: h,
                "data-discover": !D && r === "render" ? "true" : void 0
            });
        return M && !D ? p.createElement(p.Fragment, null, P, p.createElement(Fq, {
            page: N
        })) : P
    });
Hx.displayName = "Link";
var t4 = p.forwardRef(function({
    "aria-current": t = "page",
    caseSensitive: r = !1,
    className: s = "",
    end: i = !1,
    style: a,
    to: o,
    viewTransition: u,
    children: d,
    ...h
}, m) {
    let x = $x(o, {
            relative: h.relative
        }),
        g = za(),
        B = p.useContext(oy),
        {
            navigator: _,
            basename: b
        } = p.useContext(Ua),
        y = B != null && Zq(x) && u === !0,
        j = _.encodeLocation ? _.encodeLocation(x).pathname : x.pathname,
        k = g.pathname,
        D = B && B.navigation && B.navigation.location ? B.navigation.location.pathname : null;
    r || (k = k.toLowerCase(), D = D ? D.toLowerCase() : null, j = j.toLowerCase()), D && b && (D = lc(D, b) || D);
    const O = j !== "/" && j.endsWith("/") ? j.length - 1 : j.length;
    let N = k === j || !i && k.startsWith(j) && k.charAt(O) === "/",
        S = D != null && (D === j || !i && D.startsWith(j) && D.charAt(j.length) === "/"),
        E = {
            isActive: N,
            isPending: S,
            isTransitioning: y
        },
        M = N ? t : void 0,
        A;
    typeof s == "function" ? A = s(E) : A = [s, N ? "active" : null, S ? "pending" : null, y ? "transitioning" : null].filter(Boolean).join(" ");
    let z = typeof a == "function" ? a(E) : a;
    return p.createElement(Hx, {
        ...h,
        "aria-current": M,
        className: A,
        ref: m,
        style: z,
        to: o,
        viewTransition: u
    }, typeof d == "function" ? d(E) : d)
});
t4.displayName = "NavLink";
var Kq = p.forwardRef(({
    discover: e = "render",
    fetcherKey: t,
    navigate: r,
    reloadDocument: s,
    replace: i,
    state: a,
    method: o = CB,
    action: u,
    onSubmit: d,
    relative: h,
    preventScrollReset: m,
    viewTransition: x,
    unstable_defaultShouldRevalidate: g,
    ...B
}, _) => {
    let {
        unstable_useTransitions: b
    } = p.useContext(Ua), y = Xq(), j = Qq(u, {
        relative: h
    }), k = o.toLowerCase() === "get" ? "get" : "post", D = typeof u == "string" && e4.test(u), O = N => {
        if (d && d(N), N.defaultPrevented) return;
        N.preventDefault();
        let S = N.nativeEvent.submitter,
            E = (S == null ? void 0 : S.getAttribute("formmethod")) || o,
            M = () => y(S || N.currentTarget, {
                fetcherKey: t,
                method: E,
                navigate: r,
                replace: i,
                state: a,
                relative: h,
                preventScrollReset: m,
                viewTransition: x,
                unstable_defaultShouldRevalidate: g
            });
        b && r !== !1 ? p.startTransition(() => M()) : M()
    };
    return p.createElement("form", {
        ref: _,
        method: k,
        action: j,
        onSubmit: s ? d : O,
        ...B,
        "data-discover": !D && e === "render" ? "true" : void 0
    })
});
Kq.displayName = "Form";

function Wq(e) {
    return `${e} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`
}

function r4(e) {
    let t = p.useContext(Of);
    return Gn(t, Wq(e)), t
}

