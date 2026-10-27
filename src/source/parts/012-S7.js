function S7(e, t, r, s) {
    let i = typeof t == "string" ? Df(t) : t,
        a = lc(i.pathname || "/", r);
    if (a == null) return null;
    let o = $I(e);
    k7(o);
    let u = null;
    for (let d = 0; u == null && d < o.length; ++d) {
        let h = I7(a);
        u = L7(o[d], h, s)
    }
    return u
}

