function L8(e, t) {
    var r, s, i, a, o, u, d, h, m, x, g = e.constructor,
        B = g.precision;
    if (!e.s || !t.s) return t.s ? t.s = -t.s : t = new g(e), zn ? yn(t, B) : t;
    if (d = e.d, x = t.d, s = t.e, h = e.e, d = d.slice(), o = h - s, o) {
        for (m = o < 0, m ? (r = d, o = -o, u = x.length) : (r = x, s = h, u = d.length), i = Math.max(Math.ceil(B / Rn), u) + 2, o > i && (o = i, r.length = 1), r.reverse(), i = o; i--;) r.push(0);
        r.reverse()
    } else {
        for (i = d.length, u = x.length, m = i < u, m && (u = i), i = 0; i < u; i++)
            if (d[i] != x[i]) {
                m = d[i] < x[i];
                break
            } o = 0
    }
    for (m && (r = d, d = x, x = r, t.s = -t.s), u = d.length, i = x.length - u; i > 0; --i) d[u++] = 0;
    for (i = x.length; i > o;) {
        if (d[--i] < x[i]) {
            for (a = i; a && d[--a] === 0;) d[a] = Zs - 1;
            --d[a], d[i] += Zs
        }
        d[i] -= x[i]
    }
    for (; d[--u] === 0;) d.pop();
    for (; d[0] === 0; d.shift()) --s;
    return d[0] ? (t.d = d, t.e = s, zn ? yn(t, B) : t) : new g(0)
}

function Id(e, t, r) {
    var s, i = As(e),
        a = co(e.d),
        o = a.length;
    return t ? (r && (s = r - o) > 0 ? a = a.charAt(0) + "." + a.slice(1) + pu(s) : o > 1 && (a = a.charAt(0) + "." + a.slice(1)), a = a + (i < 0 ? "e" : "e+") + i) : i < 0 ? (a = "0." + pu(-i - 1) + a, r && (s = r - o) > 0 && (a += pu(s))) : i >= o ? (a += pu(i + 1 - o), r && (s = r - i - 1) > 0 && (a = a + "." + pu(s))) : ((s = i + 1) < o && (a = a.slice(0, s) + "." + a.slice(s)), r && (s = r - o) > 0 && (i + 1 === o && (a += "."), a += pu(s))), e.s < 0 ? "-" + a : a
}

function gR(e, t) {
    if (e.length > t) return e.length = t, !0
}

