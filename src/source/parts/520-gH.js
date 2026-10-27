function gH(e, t, r, s, i, a) {
    const o = [
        [vd, 1, nc],
        [vd, 5, 5 * nc],
        [vd, 15, 15 * nc],
        [vd, 30, 30 * nc],
        [a, 1, vl],
        [a, 5, 5 * vl],
        [a, 15, 15 * vl],
        [a, 30, 30 * vl],
        [i, 1, sc],
        [i, 3, 3 * sc],
        [i, 6, 6 * sc],
        [i, 12, 12 * sc],
        [s, 1, dc],
        [s, 2, 2 * dc],
        [r, 1, VN],
        [t, 1, VR],
        [t, 3, 3 * VR],
        [e, 1, Ew]
    ];

    function u(h, m, x) {
        const g = m < h;
        g && ([h, m] = [m, h]);
        const B = x && typeof x.range == "function" ? x : d(h, m, x),
            _ = B ? B.range(h, +m + 1) : [];
        return g ? _.reverse() : _
    }

    function d(h, m, x) {
        const g = Math.abs(m - h) / x,
            B = LN(([, , y]) => y).right(o, g);
        if (B === o.length) return e.every(KS(h / Ew, m / Ew, x));
        if (B === 0) return z_.every(Math.max(KS(h, m, x), 1));
        const [_, b] = o[g / o[B - 1][2] < o[B][2] / g ? B - 1 : B];
        return _.every(b)
    }
    return [u, d]
}
const [Ode, Ade] = gH(fc, tE, rb, xH, ZN, XN), [Tde, Pde] = gH(hc, eE, tb, ig, QN, YN);

function Dw(e) {
    if (0 <= e.y && e.y < 100) {
        var t = new Date(-1, e.m, e.d, e.H, e.M, e.S, e.L);
        return t.setFullYear(e.y), t
    }
    return new Date(e.y, e.m, e.d, e.H, e.M, e.S, e.L)
}

function Ow(e) {
    if (0 <= e.y && e.y < 100) {
        var t = new Date(Date.UTC(-1, e.m, e.d, e.H, e.M, e.S, e.L));
        return t.setUTCFullYear(e.y), t
    }
    return new Date(Date.UTC(e.y, e.m, e.d, e.H, e.M, e.S, e.L))
}

function wp(e, t, r) {
    return {
        y: e,
        m: t,
        d: r,
        H: 0,
        M: 0,
        S: 0,
        L: 0
    }
}

