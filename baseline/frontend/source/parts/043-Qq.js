function Qq(e, {
    relative: t
} = {}) {
    let {
        basename: r
    } = p.useContext(Ua), s = p.useContext(Cl);
    Gn(s, "useFormAction must be used inside a RouteContext");
    let [i] = s.matches.slice(-1), a = {
        ...$x(e || ".", {
            relative: t
        })
    }, o = za();
    if (e == null) {
        a.search = o.search;
        let u = new URLSearchParams(a.search),
            d = u.getAll("index");
        if (d.some(m => m === "")) {
            u.delete("index"), d.filter(x => x).forEach(x => u.append("index", x));
            let m = u.toString();
            a.search = m ? `?${m}` : ""
        }
    }
    return (!e || e === ".") && i.route.index && (a.search = a.search ? a.search.replace(/^\?/, "?index&") : "?index"), r !== "/" && (a.pathname = a.pathname === "/" ? r : ho([r, a.pathname])), lx(a)
}

