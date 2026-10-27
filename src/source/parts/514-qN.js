function qN(e) {
    const t = e(UR, zR),
        r = t.domain;
    let s = 10,
        i, a;

    function o() {
        return i = vde(s), a = gde(s), r()[0] < 0 ? (i = GR(i), a = GR(a), e(mde, pde)) : e(UR, zR), t
    }
    return t.base = function(u) {
        return arguments.length ? (s = +u, o()) : s
    }, t.domain = function(u) {
        return arguments.length ? (r(u), o()) : r()
    }, t.ticks = u => {
        const d = r();
        let h = d[0],
            m = d[d.length - 1];
        const x = m < h;
        x && ([h, m] = [m, h]);
        let g = i(h),
            B = i(m),
            _, b;
        const y = u == null ? 10 : +u;
        let j = [];
        if (!(s % 1) && B - g < y) {
            if (g = Math.floor(g), B = Math.ceil(B), h > 0) {
                for (; g <= B; ++g)
                    for (_ = 1; _ < s; ++_)
                        if (b = g < 0 ? _ / a(-g) : _ * a(g), !(b < h)) {
                            if (b > m) break;
                            j.push(b)
                        }
            } else
                for (; g <= B; ++g)
                    for (_ = s - 1; _ >= 1; --_)
                        if (b = g > 0 ? _ / a(-g) : _ * a(g), !(b < h)) {
                            if (b > m) break;
                            j.push(b)
                        } j.length * 2 < y && (j = GS(h, m, y))
        } else j = GS(g, B, Math.min(B - g, y)).map(a);
        return x ? j.reverse() : j
    }, t.tickFormat = (u, d) => {
        if (u == null && (u = 10), d == null && (d = s === 10 ? "s" : ","), typeof d != "function" && (!(s % 1) && (d = Ox(d)).precision == null && (d.trim = !0), d = GN(d)), u === 1 / 0) return d;
        const h = Math.max(1, s * u / t.ticks().length);
        return m => {
            let x = m / a(Math.round(i(m)));
            return x * s < s - .5 && (x *= s), x <= h ? d(m) : ""
        }
    }, t.nice = () => r(cH(r(), {
        floor: u => a(Math.floor(i(u))),
        ceil: u => a(Math.ceil(i(u)))
    })), t
}

function uH() {
    const e = qN(Zy()).domain([1, 10]);
    return e.copy = () => sg(e, uH()).base(e.base()), wl.apply(e, arguments), e
}

function qR(e) {
    return function(t) {
        return Math.sign(t) * Math.log1p(Math.abs(t / e))
    }
}

function KR(e) {
    return function(t) {
        return Math.sign(t) * Math.expm1(Math.abs(t)) * e
    }
}

function KN(e) {
    var t = 1,
        r = e(qR(t), KR(t));
    return r.constant = function(s) {
        return arguments.length ? e(qR(t = +s), KR(t)) : t
    }, Ou(r)
}

function dH() {
    var e = KN(Zy());
    return e.copy = function() {
        return sg(e, dH()).constant(e.constant())
    }, wl.apply(e, arguments)
}

function WR(e) {
    return function(t) {
        return t < 0 ? -Math.pow(-t, e) : Math.pow(t, e)
    }
}

function Bde(e) {
    return e < 0 ? -Math.sqrt(-e) : Math.sqrt(e)
}

function _de(e) {
    return e < 0 ? -e * e : e * e
}

function WN(e) {
    var t = e(Wi, Wi),
        r = 1;

    function s() {
        return r === 1 ? e(Wi, Wi) : r === .5 ? e(Bde, _de) : e(WR(r), WR(1 / r))
    }
    return t.exponent = function(i) {
        return arguments.length ? (r = +i, s()) : r
    }, Ou(t)
}

function JN() {
    var e = WN(Zy());
    return e.copy = function() {
        return sg(e, JN()).exponent(e.exponent())
    }, wl.apply(e, arguments), e
}

function yde() {
    return JN.apply(null, arguments).exponent(.5)
}

function JR(e) {
    return Math.sign(e) * e * e
}

function bde(e) {
    return Math.sign(e) * Math.sqrt(Math.abs(e))
}

