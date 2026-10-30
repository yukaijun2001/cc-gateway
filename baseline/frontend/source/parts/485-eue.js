function eue(e, t, r) {
    if (!(!r && t == null)) {
        if (typeof e == "function" && t != null) try {
            var s = e(t, r);
            if (po(s)) return pR(s, t, r)
        } catch {}
        if (Array.isArray(e) && e.length === 2) {
            var [i, a] = e, o, u;
            if (i === "auto") t != null && (o = Math.min(...t));
            else if (Mt(i)) o = i;
            else if (typeof i == "function") try {
                t != null && (o = i(t == null ? void 0 : t[0]))
            } catch {} else if (typeof i == "string" && aL.test(i)) {
                var d = aL.exec(i);
                if (d == null || d[1] == null || t == null) o = void 0;
                else {
                    var h = +d[1];
                    o = t[0] - h
                }
            } else o = t == null ? void 0 : t[0];
            if (a === "auto") t != null && (u = Math.max(...t));
            else if (Mt(a)) u = a;
            else if (typeof a == "function") try {
                t != null && (u = a(t == null ? void 0 : t[1]))
            } catch {} else if (typeof a == "string" && lL.test(a)) {
                var m = lL.exec(a);
                if (m == null || m[1] == null || t == null) u = void 0;
                else {
                    var x = +m[1];
                    u = t[1] + x
                }
            } else u = t == null ? void 0 : t[1];
            var g = [o, u];
            if (po(g)) return t == null ? g : pR(g, t, r)
        }
    }
}
var Ff = 1e9,
    tue = {
        precision: 20,
        rounding: 4,
        toExpNeg: -7,
        toExpPos: 21,
        LN10: "2.302585092994045684017991454684364207601101488628772976033327900967572609677352480235997205089598298341967784042286"
    },
    SN, zn = !0,
    bl = "[DecimalError] ",
    Sd = bl + "Invalid argument: ",
    jN = bl + "Exponent out of range: ",
    $f = Math.floor,
    od = Math.pow,
    rue = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i,
    Pa, Zs = 1e7,
    Rn = 7,
    T8 = 9007199254740991,
    P_ = $f(T8 / Rn),
    vt = {};
vt.absoluteValue = vt.abs = function() {
    var e = new this.constructor(this);
    return e.s && (e.s = 1), e
};
vt.comparedTo = vt.cmp = function(e) {
    var t, r, s, i, a = this;
    if (e = new a.constructor(e), a.s !== e.s) return a.s || -e.s;
    if (a.e !== e.e) return a.e > e.e ^ a.s < 0 ? 1 : -1;
    for (s = a.d.length, i = e.d.length, t = 0, r = s < i ? s : i; t < r; ++t)
        if (a.d[t] !== e.d[t]) return a.d[t] > e.d[t] ^ a.s < 0 ? 1 : -1;
    return s === i ? 0 : s > i ^ a.s < 0 ? 1 : -1
};
vt.decimalPlaces = vt.dp = function() {
    var e = this,
        t = e.d.length - 1,
        r = (t - e.e) * Rn;
    if (t = e.d[t], t)
        for (; t % 10 == 0; t /= 10) r--;
    return r < 0 ? 0 : r
};
vt.dividedBy = vt.div = function(e) {
    return ic(this, new this.constructor(e))
};
vt.dividedToIntegerBy = vt.idiv = function(e) {
    var t = this,
        r = t.constructor;
    return yn(ic(t, new r(e), 0, 1), r.precision)
};
vt.equals = vt.eq = function(e) {
    return !this.cmp(e)
};
vt.exponent = function() {
    return As(this)
};
vt.greaterThan = vt.gt = function(e) {
    return this.cmp(e) > 0
};
vt.greaterThanOrEqualTo = vt.gte = function(e) {
    return this.cmp(e) >= 0
};
vt.isInteger = vt.isint = function() {
    return this.e > this.d.length - 2
};
vt.isNegative = vt.isneg = function() {
    return this.s < 0
};
vt.isPositive = vt.ispos = function() {
    return this.s > 0
};
vt.isZero = function() {
    return this.s === 0
};
vt.lessThan = vt.lt = function(e) {
    return this.cmp(e) < 0
};
vt.lessThanOrEqualTo = vt.lte = function(e) {
    return this.cmp(e) < 1
};
vt.logarithm = vt.log = function(e) {
    var t, r = this,
        s = r.constructor,
        i = s.precision,
        a = i + 5;
    if (e === void 0) e = new s(10);
    else if (e = new s(e), e.s < 1 || e.eq(Pa)) throw Error(bl + "NaN");
    if (r.s < 1) throw Error(bl + (r.s ? "NaN" : "-Infinity"));
    return r.eq(Pa) ? new s(0) : (zn = !1, t = ic(kx(r, a), kx(e, a), a), zn = !0, yn(t, i))
};
vt.minus = vt.sub = function(e) {
    var t = this;
    return e = new t.constructor(e), t.s == e.s ? L8(t, e) : P8(t, (e.s = -e.s, e))
};
vt.modulo = vt.mod = function(e) {
    var t, r = this,
        s = r.constructor,
        i = s.precision;
    if (e = new s(e), !e.s) throw Error(bl + "NaN");
    return r.s ? (zn = !1, t = ic(r, e, 0, 1).times(e), zn = !0, r.minus(t)) : yn(new s(r), i)
};
vt.naturalExponential = vt.exp = function() {
    return M8(this)
};
vt.naturalLogarithm = vt.ln = function() {
    return kx(this)
};
vt.negated = vt.neg = function() {
    var e = new this.constructor(this);
    return e.s = -e.s || 0, e
};
vt.plus = vt.add = function(e) {
    var t = this;
    return e = new t.constructor(e), t.s == e.s ? P8(t, e) : L8(t, (e.s = -e.s, e))
};
vt.precision = vt.sd = function(e) {
    var t, r, s, i = this;
    if (e !== void 0 && e !== !!e && e !== 1 && e !== 0) throw Error(Sd + e);
    if (t = As(i) + 1, s = i.d.length - 1, r = s * Rn + 1, s = i.d[s], s) {
        for (; s % 10 == 0; s /= 10) r--;
        for (s = i.d[0]; s >= 10; s /= 10) r++
    }
    return e && t > r ? t : r
};
vt.squareRoot = vt.sqrt = function() {
    var e, t, r, s, i, a, o, u = this,
        d = u.constructor;
    if (u.s < 1) {
        if (!u.s) return new d(0);
        throw Error(bl + "NaN")
    }
    for (e = As(u), zn = !1, i = Math.sqrt(+u), i == 0 || i == 1 / 0 ? (t = co(u.d), (t.length + e) % 2 == 0 && (t += "0"), i = Math.sqrt(t), e = $f((e + 1) / 2) - (e < 0 || e % 2), i == 1 / 0 ? t = "5e" + e : (t = i.toExponential(), t = t.slice(0, t.indexOf("e") + 1) + e), s = new d(t)) : s = new d(i.toString()), r = d.precision, i = o = r + 3;;)
        if (a = s, s = a.plus(ic(u, a, o + 2)).times(.5), co(a.d).slice(0, o) === (t = co(s.d)).slice(0, o)) {
            if (t = t.slice(o - 3, o + 1), i == o && t == "4999") {
                if (yn(a, r + 1, 0), a.times(a).eq(u)) {
                    s = a;
                    break
                }
            } else if (t != "9999") break;
            o += 4
        } return zn = !0, yn(s, r)
};
vt.times = vt.mul = function(e) {
    var t, r, s, i, a, o, u, d, h, m = this,
        x = m.constructor,
        g = m.d,
        B = (e = new x(e)).d;
    if (!m.s || !e.s) return new x(0);
    for (e.s *= m.s, r = m.e + e.e, d = g.length, h = B.length, d < h && (a = g, g = B, B = a, o = d, d = h, h = o), a = [], o = d + h, s = o; s--;) a.push(0);
    for (s = h; --s >= 0;) {
        for (t = 0, i = d + s; i > s;) u = a[i] + B[s] * g[i - s - 1] + t, a[i--] = u % Zs | 0, t = u / Zs | 0;
        a[i] = (a[i] + t) % Zs | 0
    }
    for (; !a[--o];) a.pop();
    return t ? ++r : a.shift(), e.d = a, e.e = r, zn ? yn(e, x.precision) : e
};
vt.toDecimalPlaces = vt.todp = function(e, t) {
    var r = this,
        s = r.constructor;
    return r = new s(r), e === void 0 ? r : (bo(e, 0, Ff), t === void 0 ? t = s.rounding : bo(t, 0, 8), yn(r, e + As(r) + 1, t))
};
vt.toExponential = function(e, t) {
    var r, s = this,
        i = s.constructor;
    return e === void 0 ? r = Id(s, !0) : (bo(e, 0, Ff), t === void 0 ? t = i.rounding : bo(t, 0, 8), s = yn(new i(s), e + 1, t), r = Id(s, !0, e + 1)), r
};
vt.toFixed = function(e, t) {
    var r, s, i = this,
        a = i.constructor;
    return e === void 0 ? Id(i) : (bo(e, 0, Ff), t === void 0 ? t = a.rounding : bo(t, 0, 8), s = yn(new a(i), e + As(i) + 1, t), r = Id(s.abs(), !1, e + As(s) + 1), i.isneg() && !i.isZero() ? "-" + r : r)
};
vt.toInteger = vt.toint = function() {
    var e = this,
        t = e.constructor;
    return yn(new t(e), As(e) + 1, t.rounding)
};
vt.toNumber = function() {
    return +this
};
vt.toPower = vt.pow = function(e) {
    var t, r, s, i, a, o, u = this,
        d = u.constructor,
        h = 12,
        m = +(e = new d(e));
    if (!e.s) return new d(Pa);
    if (u = new d(u), !u.s) {
        if (e.s < 1) throw Error(bl + "Infinity");
        return u
    }
    if (u.eq(Pa)) return u;
    if (s = d.precision, e.eq(Pa)) return yn(u, s);
    if (t = e.e, r = e.d.length - 1, o = t >= r, a = u.s, o) {
        if ((r = m < 0 ? -m : m) <= T8) {
            for (i = new d(Pa), t = Math.ceil(s / Rn + 4), zn = !1; r % 2 && (i = i.times(u), gR(i.d, t)), r = $f(r / 2), r !== 0;) u = u.times(u), gR(u.d, t);
            return zn = !0, e.s < 0 ? new d(Pa).div(i) : yn(i, s)
        }
    } else if (a < 0) throw Error(bl + "NaN");
    return a = a < 0 && e.d[Math.max(t, r)] & 1 ? -1 : 1, u.s = 1, zn = !1, i = e.times(kx(u, s + h)), zn = !0, i = M8(i), i.s = a, i
};
vt.toPrecision = function(e, t) {
    var r, s, i = this,
        a = i.constructor;
    return e === void 0 ? (r = As(i), s = Id(i, r <= a.toExpNeg || r >= a.toExpPos)) : (bo(e, 1, Ff), t === void 0 ? t = a.rounding : bo(t, 0, 8), i = yn(new a(i), e, t), r = As(i), s = Id(i, e <= r || r <= a.toExpNeg, e)), s
};
vt.toSignificantDigits = vt.tosd = function(e, t) {
    var r = this,
        s = r.constructor;
    return e === void 0 ? (e = s.precision, t = s.rounding) : (bo(e, 1, Ff), t === void 0 ? t = s.rounding : bo(t, 0, 8)), yn(new s(r), e, t)
};
vt.toString = vt.valueOf = vt.val = vt.toJSON = vt[Symbol.for("nodejs.util.inspect.custom")] = function() {
    var e = this,
        t = As(e),
        r = e.constructor;
    return Id(e, t <= r.toExpNeg || t >= r.toExpPos)
};

