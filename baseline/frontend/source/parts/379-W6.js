function W6(e, t) {
    var r = Nn(!0),
        s = null,
        i = wy,
        a = null,
        o = sN(u);
    e = typeof e == "function" ? e : e === void 0 ? q6 : Nn(e), t = typeof t == "function" ? t : t === void 0 ? K6 : Nn(t);

    function u(d) {
        var h, m = (d = iN(d)).length,
            x, g = !1,
            B;
        for (s == null && (a = i(B = o())), h = 0; h <= m; ++h) !(h < m && r(x = d[h], h, d)) === g && ((g = !g) ? a.lineStart() : a.lineEnd()), g && a.point(+e(x, h, d), +t(x, h, d));
        if (B) return a = null, B + "" || null
    }
    return u.x = function(d) {
        return arguments.length ? (e = typeof d == "function" ? d : Nn(+d), u) : e
    }, u.y = function(d) {
        return arguments.length ? (t = typeof d == "function" ? d : Nn(+d), u) : t
    }, u.defined = function(d) {
        return arguments.length ? (r = typeof d == "function" ? d : Nn(!!d), u) : r
    }, u.curve = function(d) {
        return arguments.length ? (i = d, s != null && (a = i(s)), u) : i
    }, u.context = function(d) {
        return arguments.length ? (d == null ? s = a = null : a = i(s = d), u) : s
    }, u
}

