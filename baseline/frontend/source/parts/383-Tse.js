function Tse() {
    var e = Nn([]),
        t = _S,
        r = Td,
        s = Ose;

    function i(a) {
        var o = Array.from(e.apply(this, arguments), Ase),
            u, d = o.length,
            h = -1,
            m;
        for (const x of a)
            for (u = 0, ++h; u < d; ++u)(o[u][h] = [0, +s(x, o[u].key, h, a)]).data = x;
        for (u = 0, m = iN(t(o)); u < d; ++u) o[m[u]].index = u;
        return r(o, m), o
    }
    return i.keys = function(a) {
        return arguments.length ? (e = typeof a == "function" ? a : Nn(Array.from(a)), i) : e
    }, i.value = function(a) {
        return arguments.length ? (s = typeof a == "function" ? a : Nn(+a), i) : s
    }, i.order = function(a) {
        return arguments.length ? (t = a == null ? _S : typeof a == "function" ? a : Nn(Array.from(a)), i) : t
    }, i.offset = function(a) {
        return arguments.length ? (r = a ?? Td, i) : r
    }, i
}

function Pse(e, t) {
    if ((s = e.length) > 0) {
        for (var r, s, i = 0, a = e[0].length, o; i < a; ++i) {
            for (o = r = 0; r < s; ++r) o += e[r][i][1] || 0;
            if (o)
                for (r = 0; r < s; ++r) e[r][i][1] /= o
        }
        Td(e, t)
    }
}

function Mse(e, t) {
    if ((i = e.length) > 0) {
        for (var r = 0, s = e[t[0]], i, a = s.length; r < a; ++r) {
            for (var o = 0, u = 0; o < i; ++o) u += e[o][r][1] || 0;
            s[r][1] += s[r][0] = -u / 2
        }
        Td(e, t)
    }
}

