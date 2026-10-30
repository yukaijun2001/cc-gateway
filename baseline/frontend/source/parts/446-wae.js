function wae(e) {
    const t = bae(),
        {
            reducer: r = void 0,
            middleware: s,
            devTools: i = !0,
            preloadedState: a = void 0,
            enhancers: o = void 0
        } = e || {};
    let u;
    if (typeof r == "function") u = r;
    else if (fN(r)) u = w$(r);
    else throw new Error(Fa(1));
    let d;
    typeof s == "function" ? d = s(t) : d = t();
    let h = p_;
    i && (h = _ae({
        trace: !1,
        ...typeof i == "object" && i
    }));
    const m = nae(...d),
        x = Cae(m);
    let g = typeof o == "function" ? o(x) : x();
    const B = h(...g);
    return C$(u, a, B)
}

