function eH(e, t, r = 0, s = 1 / 0, i) {
    if (t = Math.floor(t), r = Math.floor(Math.max(0, r)), s = Math.floor(Math.min(e.length - 1, s)), !(r <= t && t <= s)) return e;
    for (i = i === void 0 ? Z8 : yue(i); s > r;) {
        if (s - r > 600) {
            const d = s - r + 1,
                h = t - r + 1,
                m = Math.log(d),
                x = .5 * Math.exp(2 * m / 3),
                g = .5 * Math.sqrt(m * x * (d - x) / d) * (h - d / 2 < 0 ? -1 : 1),
                B = Math.max(r, Math.floor(t - h * x / d + g)),
                _ = Math.min(s, Math.floor(t + (d - h) * x / d + g));
            eH(e, t, B, _, i)
        }
        const a = e[t];
        let o = r,
            u = s;
        for (Cp(e, r, t), i(e[s], a) > 0 && Cp(e, r, s); o < u;) {
            for (Cp(e, o, u), ++o, --u; i(e[o], a) < 0;) ++o;
            for (; i(e[u], a) > 0;) --u
        }
        i(e[r], a) === 0 ? Cp(e, r, u) : (++u, Cp(e, u, s)), u <= t && (r = u + 1), t <= u && (s = u - 1)
    }
    return e
}

function Cp(e, t, r) {
    const s = e[t];
    e[t] = e[r], e[r] = s
}

function jue(e, t, r) {
    if (e = Float64Array.from(xue(e)), !(!(s = e.length) || isNaN(t = +t))) {
        if (t <= 0 || s < 2) return SR(e);
        if (t >= 1) return jR(e);
        var s, i = (s - 1) * t,
            a = Math.floor(i),
            o = jR(eH(e, a).subarray(0, a + 1)),
            u = SR(e.subarray(a + 1));
        return o + (u - o) * (i - a)
    }
}

function Sue(e, t, r = Q8) {
    if (!(!(s = e.length) || isNaN(t = +t))) {
        if (t <= 0 || s < 2) return +r(e[0], 0, e);
        if (t >= 1) return +r(e[s - 1], s - 1, e);
        var s, i = (s - 1) * t,
            a = Math.floor(i),
            o = +r(e[a], a, e),
            u = +r(e[a + 1], a + 1, e);
        return o + (u - o) * (i - a)
    }
}

function kue(e, t, r) {
    e = +e, t = +t, r = (i = arguments.length) < 2 ? (t = e, e = 0, 1) : i < 3 ? 1 : +r;
    for (var s = -1, i = Math.max(0, Math.ceil((t - e) / r)) | 0, a = new Array(i); ++s < i;) a[s] = e + s * r;
    return a
}

