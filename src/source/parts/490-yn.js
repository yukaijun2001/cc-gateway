function yn(e, t, r) {
    var s, i, a, o, u, d, h, m, x = e.d;
    for (o = 1, a = x[0]; a >= 10; a /= 10) o++;
    if (s = t - o, s < 0) s += Rn, i = t, h = x[m = 0];
    else {
        if (m = Math.ceil((s + 1) / Rn), a = x.length, m >= a) return e;
        for (h = a = x[m], o = 1; a >= 10; a /= 10) o++;
        s %= Rn, i = s - Rn + o
    }
    if (r !== void 0 && (a = od(10, o - i - 1), u = h / a % 10 | 0, d = t < 0 || x[m + 1] !== void 0 || h % a, d = r < 4 ? (u || d) && (r == 0 || r == (e.s < 0 ? 3 : 2)) : u > 5 || u == 5 && (r == 4 || d || r == 6 && (s > 0 ? i > 0 ? h / od(10, o - i) : 0 : x[m - 1]) % 10 & 1 || r == (e.s < 0 ? 8 : 7))), t < 1 || !x[0]) return d ? (a = As(e), x.length = 1, t = t - a - 1, x[0] = od(10, (Rn - t % Rn) % Rn), e.e = $f(-t / Rn) || 0) : (x.length = 1, x[0] = e.e = e.s = 0), e;
    if (s == 0 ? (x.length = m, a = 1, m--) : (x.length = m + 1, a = od(10, Rn - s), x[m] = i > 0 ? (h / od(10, o - i) % od(10, i) | 0) * a : 0), d)
        for (;;)
            if (m == 0) {
                (x[0] += a) == Zs && (x[0] = 1, ++e.e);
                break
            } else {
                if (x[m] += a, x[m] != Zs) break;
                x[m--] = 0, a = 1
            } for (s = x.length; x[--s] === 0;) x.pop();
    if (zn && (e.e > P_ || e.e < -P_)) throw Error(jN + As(e));
    return e
}

