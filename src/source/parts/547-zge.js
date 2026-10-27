function zge(e) {
    var {
        option: t,
        shapeType: r,
        activeClassName: s = "recharts-active-shape",
        inActiveClassName: i = "recharts-shape"
    } = e, a = Mge(e, Pge), o;
    if (p.isValidElement(t)) o = p.cloneElement(t, Q_(Q_({}, a), Uge(t)));
    else if (typeof t == "function") o = t(a, a.index);
    else if (Nge(t) && typeof t != "boolean") {
        var u = $ge(t, a);
        o = p.createElement(Q5, {
            shapeType: r,
            elementProps: u
        })
    } else {
        var d = a;
        o = p.createElement(Q5, {
            shapeType: r,
            elementProps: d
        })
    }
    return a.isActive ? p.createElement(oc, {
        className: s
    }, o) : p.createElement(oc, {
        className: i
    }, o)
}

