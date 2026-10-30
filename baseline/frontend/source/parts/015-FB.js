function FB(e, t) {
    typeof e == "string" && (e = {
        path: e,
        caseSensitive: !1,
        end: !0
    });
    let [r, s] = R7(e.path, e.caseSensitive, e.end), i = t.match(r);
    if (!i) return null;
    let a = i[0],
        o = a.replace(/(.)\/+$/, "$1"),
        u = i.slice(1);
    return {
        params: s.reduce((h, {
            paramName: m,
            isOptional: x
        }, g) => {
            if (m === "*") {
                let _ = u[g] || "";
                o = a.slice(0, a.length - _.length).replace(/(.)\/+$/, "$1")
            }
            const B = u[g];
            return x && !B ? h[m] = void 0 : h[m] = (B || "").replace(/%2F/g, "/"), h
        }, {}),
        pathname: a,
        pathnameBase: o,
        pattern: e
    }
}

