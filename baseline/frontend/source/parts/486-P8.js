function P8(e, t) {
    var r, s, i, a, o, u, d, h, m = e.constructor,
        x = m.precision;
    if (!e.s || !t.s) return t.s || (t = new m(e)), zn ? yn(t, x) : t;
    if (d = e.d, h = t.d, o = e.e, i = t.e, d = d.slice(), a = o - i, a) {
        for (a < 0 ? (s = d, a = -a, u = h.length) : (s = h, i = o, u = d.length), o = Math.ceil(x / Rn), u = o > u ? o + 1 : u + 1, a > u && (a = u, s.length = 1), s.reverse(); a--;) s.push(0);
        s.reverse()
    }
    for (u = d.length, a = h.length, u - a < 0 && (a = u, s = h, h = d, d = s), r = 0; a;) r = (d[--a] = d[a] + h[a] + r) / Zs | 0, d[a] %= Zs;
    for (r && (d.unshift(r), ++i), u = d.length; d[--u] == 0;) d.pop();
    return t.d = d, t.e = i, zn ? yn(t, x) : t
}

function bo(e, t, r) {
    if (e !== ~~e || e < t || e > r) throw Error(Sd + e)
}

function co(e) {
    var t, r, s, i = e.length - 1,
        a = "",
        o = e[0];
    if (i > 0) {
        for (a += o, t = 1; t < i; t++) s = e[t] + "", r = Rn - s.length, r && (a += pu(r)), a += s;
        o = e[t], s = o + "", r = Rn - s.length, r && (a += pu(r))
    } else if (o === 0) return "0";
    for (; o % 10 === 0;) o /= 10;
    return a + o
}
var ic = (function() {
    function e(s, i) {
        var a, o = 0,
            u = s.length;
        for (s = s.slice(); u--;) a = s[u] * i + o, s[u] = a % Zs | 0, o = a / Zs | 0;
        return o && s.unshift(o), s
    }

    function t(s, i, a, o) {
        var u, d;
        if (a != o) d = a > o ? 1 : -1;
        else
            for (u = d = 0; u < a; u++)
                if (s[u] != i[u]) {
                    d = s[u] > i[u] ? 1 : -1;
                    break
                } return d
    }

    function r(s, i, a) {
        for (var o = 0; a--;) s[a] -= o, o = s[a] < i[a] ? 1 : 0, s[a] = o * Zs + s[a] - i[a];
        for (; !s[0] && s.length > 1;) s.shift()
    }
    return function(s, i, a, o) {
        var u, d, h, m, x, g, B, _, b, y, j, k, D, O, N, S, E, M, A = s.constructor,
            z = s.s == i.s ? 1 : -1,
            G = s.d,
            R = i.d;
        if (!s.s) return new A(s);
        if (!i.s) throw Error(bl + "Division by zero");
        for (d = s.e - i.e, E = R.length, N = G.length, B = new A(z), _ = B.d = [], h = 0; R[h] == (G[h] || 0);) ++h;
        if (R[h] > (G[h] || 0) && --d, a == null ? k = a = A.precision : o ? k = a + (As(s) - As(i)) + 1 : k = a, k < 0) return new A(0);
        if (k = k / Rn + 2 | 0, h = 0, E == 1)
            for (m = 0, R = R[0], k++;
                (h < N || m) && k--; h++) D = m * Zs + (G[h] || 0), _[h] = D / R | 0, m = D % R | 0;
        else {
            for (m = Zs / (R[0] + 1) | 0, m > 1 && (R = e(R, m), G = e(G, m), E = R.length, N = G.length), O = E, b = G.slice(0, E), y = b.length; y < E;) b[y++] = 0;
            M = R.slice(), M.unshift(0), S = R[0], R[1] >= Zs / 2 && ++S;
            do m = 0, u = t(R, b, E, y), u < 0 ? (j = b[0], E != y && (j = j * Zs + (b[1] || 0)), m = j / S | 0, m > 1 ? (m >= Zs && (m = Zs - 1), x = e(R, m), g = x.length, y = b.length, u = t(x, b, g, y), u == 1 && (m--, r(x, E < g ? M : R, g))) : (m == 0 && (u = m = 1), x = R.slice()), g = x.length, g < y && x.unshift(0), r(b, x, y), u == -1 && (y = b.length, u = t(R, b, E, y), u < 1 && (m++, r(b, E < y ? M : R, y))), y = b.length) : u === 0 && (m++, b = [0]), _[h++] = m, u && b[0] ? b[y++] = G[O] || 0 : (b = [G[O]], y = 1); while ((O++ < N || b[0] !== void 0) && k--)
        }
        return _[0] || _.shift(), B.e = d, yn(B, o ? a + As(B) + 1 : a)
    }
})();

