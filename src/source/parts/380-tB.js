function tB(e, t, r) {
    var s = null,
        i = Nn(!0),
        a = null,
        o = wy,
        u = null,
        d = sN(h);
    e = typeof e == "function" ? e : e === void 0 ? q6 : Nn(+e), t = typeof t == "function" ? t : Nn(t === void 0 ? 0 : +t), r = typeof r == "function" ? r : r === void 0 ? K6 : Nn(+r);

    function h(x) {
        var g, B, _, b = (x = iN(x)).length,
            y, j = !1,
            k, D = new Array(b),
            O = new Array(b);
        for (a == null && (u = o(k = d())), g = 0; g <= b; ++g) {
            if (!(g < b && i(y = x[g], g, x)) === j)
                if (j = !j) B = g, u.areaStart(), u.lineStart();
                else {
                    for (u.lineEnd(), u.lineStart(), _ = g - 1; _ >= B; --_) u.point(D[_], O[_]);
                    u.lineEnd(), u.areaEnd()
                } j && (D[g] = +e(y, g, x), O[g] = +t(y, g, x), u.point(s ? +s(y, g, x) : D[g], r ? +r(y, g, x) : O[g]))
        }
        if (k) return u = null, k + "" || null
    }

    function m() {
        return W6().defined(i).curve(o).context(a)
    }
    return h.x = function(x) {
        return arguments.length ? (e = typeof x == "function" ? x : Nn(+x), s = null, h) : e
    }, h.x0 = function(x) {
        return arguments.length ? (e = typeof x == "function" ? x : Nn(+x), h) : e
    }, h.x1 = function(x) {
        return arguments.length ? (s = x == null ? null : typeof x == "function" ? x : Nn(+x), h) : s
    }, h.y = function(x) {
        return arguments.length ? (t = typeof x == "function" ? x : Nn(+x), r = null, h) : t
    }, h.y0 = function(x) {
        return arguments.length ? (t = typeof x == "function" ? x : Nn(+x), h) : t
    }, h.y1 = function(x) {
        return arguments.length ? (r = x == null ? null : typeof x == "function" ? x : Nn(+x), h) : r
    }, h.lineX0 = h.lineY0 = function() {
        return m().x(e).y(t)
    }, h.lineY1 = function() {
        return m().x(e).y(r)
    }, h.lineX1 = function() {
        return m().x(s).y(t)
    }, h.defined = function(x) {
        return arguments.length ? (i = typeof x == "function" ? x : Nn(!!x), h) : i
    }, h.curve = function(x) {
        return arguments.length ? (o = x, a != null && (u = o(a)), h) : o
    }, h.context = function(x) {
        return arguments.length ? (x == null ? a = u = null : u = o(a = x), h) : a
    }, h
}
