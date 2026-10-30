function LN(e) {
    let t, r, s;
    e.length !== 2 ? (t = wu, r = (u, d) => wu(e(u), d), s = (u, d) => e(u) - d) : (t = e === wu || e === mue ? e : pue, r = e, s = e);

    function i(u, d, h = 0, m = u.length) {
        if (h < m) {
            if (t(d, d) !== 0) return m;
            do {
                const x = h + m >>> 1;
                r(u[x], d) < 0 ? h = x + 1 : m = x
            } while (h < m)
        }
        return h
    }

    function a(u, d, h = 0, m = u.length) {
        if (h < m) {
            if (t(d, d) !== 0) return m;
            do {
                const x = h + m >>> 1;
                r(u[x], d) <= 0 ? h = x + 1 : m = x
            } while (h < m)
        }
        return h
    }

    function o(u, d, h = 0, m = u.length) {
        const x = i(u, d, h, m - 1);
        return x > h && s(u[x - 1], d) > -s(u[x], d) ? x - 1 : x
    }
    return {
        left: i,
        center: o,
        right: a
    }
}

function pue() {
    return 0
}

function Q8(e) {
    return e === null ? NaN : +e
}

function* xue(e, t) {
    for (let r of e) r != null && (r = +r) >= r && (yield r)
}
const gue = LN(wu),
    rg = gue.right;
LN(Q8).center;
