function kx(e, t) {
    var r, s, i, a, o, u, d, h, m, x = 1,
        g = 10,
        B = e,
        _ = B.d,
        b = B.constructor,
        y = b.precision;
    if (B.s < 1) throw Error(bl + (B.s ? "NaN" : "-Infinity"));
    if (B.eq(Pa)) return new b(0);
    if (t == null ? (zn = !1, h = y) : h = t, B.eq(10)) return t == null && (zn = !0), ww(b, h);
    if (h += g, b.precision = h, r = co(_), s = r.charAt(0), a = As(B), Math.abs(a) < 15e14) {
        for (; s < 7 && s != 1 || s == 1 && r.charAt(1) > 3;) B = B.times(e), r = co(B.d), s = r.charAt(0), x++;
        a = As(B), s > 1 ? (B = new b("0." + r), a++) : B = new b(s + "." + r.slice(1))
    } else return d = ww(b, h + 2, y).times(a + ""), B = kx(new b(s + "." + r.slice(1)), h - g).plus(d), b.precision = y, t == null ? (zn = !0, yn(B, y)) : B;
    for (u = o = B = ic(B.minus(Pa), B.plus(Pa), h), m = yn(B.times(B), h), i = 3;;) {
        if (o = yn(o.times(m), h), d = u.plus(ic(o, new b(i), h)), co(d.d).slice(0, h) === co(u.d).slice(0, h)) return u = u.times(2), a !== 0 && (u = u.plus(ww(b, h + 2, y).times(a + ""))), u = ic(u, new b(x), h), b.precision = y, t == null ? (zn = !0, yn(u, y)) : u;
        u = d, i += 2
    }
}

