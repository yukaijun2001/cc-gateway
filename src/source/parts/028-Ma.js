function Ma({
    to: e,
    replace: t,
    state: r,
    relative: s
}) {
    Gn(Af(), "<Navigate> may be used only in the context of a <Router> component.");
    let {
        static: i
    } = p.useContext(Ua);
    _l(!i, "<Navigate> must not be used on the initial render in a <StaticRouter>. This is a no-op, but you should modify your code so the <Navigate> is only ever rendered in response to some user interaction or state change.");
    let {
        matches: a
    } = p.useContext(Cl), {
        pathname: o
    } = za(), u = ai(), d = ly(e, uk(a), o, s === "path"), h = JSON.stringify(d);
    return p.useEffect(() => {
        u(JSON.parse(h), {
            replace: t,
            state: r,
            relative: s
        })
    }, [u, h, s, t, r]), null
}

function mc(e) {
    return iq(e.context)
}

function Lt(e) {
    Gn(!1, "A <Route> is only ever to be used as the child of <Routes> element, never rendered directly. Please wrap your <Route> in a <Routes>.")
}

