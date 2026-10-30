function rq(e, {
    relative: t
} = {}) {
    Gn(Af(), "useHref() may be used only in the context of a <Router> component.");
    let {
        basename: r,
        navigator: s
    } = p.useContext(Ua), {
        hash: i,
        pathname: a,
        search: o
    } = $x(e, {
        relative: t
    }), u = a;
    return r !== "/" && (u = a === "/" ? r : ho([r, a])), s.createHref({
        pathname: u,
        search: o,
        hash: i
    })
}

function Af() {
    return p.useContext(Fx) != null
}

function za() {
    return Gn(Af(), "useLocation() may be used only in the context of a <Router> component."), p.useContext(Fx).location
}
var JI = "You should call navigate() in a React.useEffect(), not when your component is first rendered.";

function VI(e) {
    p.useContext(Ua).static || p.useLayoutEffect(e)
}

function ai() {
    let {
        isDataRoute: e
    } = p.useContext(Cl);
    return e ? gq() : nq()
}

