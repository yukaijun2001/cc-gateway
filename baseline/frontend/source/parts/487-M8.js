function M8(e, t) {
    var r, s, i, a, o, u, d = 0,
        h = 0,
        m = e.constructor,
        x = m.precision;
    if (As(e) > 16) throw Error(jN + As(e));
    if (!e.s) return new m(Pa);
    for (zn = !1, u = x, o = new m(.03125); e.abs().gte(.1);) e = e.times(o), h += 5;
    for (s = Math.log(od(2, h)) / Math.LN10 * 2 + 5 | 0, u += s, r = i = a = new m(Pa), m.precision = u;;) {
        if (i = yn(i.times(e), u), r = r.times(++d), o = a.plus(ic(i, r, u)), co(o.d).slice(0, u) === co(a.d).slice(0, u)) {
            for (; h--;) a = yn(a.times(a), u);
            return m.precision = x, t == null ? (zn = !0, yn(a, x)) : a
        }
        a = o
    }
}

function As(e) {
    for (var t = e.e * Rn, r = e.d[0]; r >= 10; r /= 10) t++;
    return t
}

function ww(e, t, r) {
    if (t > e.LN10.sd()) throw zn = !0, r && (e.precision = r), Error(bl + "LN10 precision limit exceeded");
    return yn(new e(e.LN10), t)
}

function pu(e) {
    for (var t = ""; e--;) t += "0";
    return t
}

