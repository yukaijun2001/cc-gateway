function uve(e) {
    var {
        option: t,
        dotProps: r,
        className: s
    } = e;
    if (p.isValidElement(t)) return p.cloneElement(t, r);
    if (typeof t == "function") return t(r);
    var i = bn(s, typeof t != "boolean" ? t.className : ""),
        a = r ?? {},
        {
            points: o
        } = a,
        u = ove(a, sve);
    return p.createElement(iz, Z_({}, u, {
        className: i
    }))
}

function dve(e, t) {
    return e == null ? !1 : t ? !0 : e.length === 1
}

