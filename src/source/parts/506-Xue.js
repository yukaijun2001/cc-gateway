function Xue(e, t) {
    var r = VS.lastIndex = Sw.lastIndex = 0,
        s, i, a, o = -1,
        u = [],
        d = [];
    for (e = e + "", t = t + "";
        (s = VS.exec(e)) && (i = Sw.exec(t));)(a = i.index) > r && (a = t.slice(r, a), u[o] ? u[o] += a : u[++o] = a), (s = s[0]) === (i = i[0]) ? u[o] ? u[o] += i : u[++o] = i : (u[++o] = null, d.push({
        i: o,
        x: F_(s, i)
    })), r = Sw.lastIndex;
    return r < t.length && (a = t.slice(r), u[o] ? u[o] += a : u[++o] = a), u.length < 2 ? d[0] ? Yue(d[0].x) : Vue(t) : (t = d.length, function(h) {
        for (var m = 0, x; m < t; ++m) u[(x = d[m]).i] = x.x(h);
        return u.join("")
    })
}

function Uf(e, t) {
    var r = typeof t,
        s;
    return t == null || r === "boolean" ? $N(t) : (r === "number" ? F_ : r === "string" ? (s = Dx(t)) ? (t = s, MR) : Xue : t instanceof Dx ? MR : t instanceof Date ? Wue : que(t) ? Gue : Array.isArray(t) ? Kue : typeof t.valueOf != "function" && typeof t.toString != "function" || isNaN(t) ? Jue : F_)(e, t)
}

function HN(e, t) {
    return e = +e, t = +t,
        function(r) {
            return Math.round(e * (1 - r) + t * r)
        }
}

function Que(e, t) {
    t === void 0 && (t = e, e = Uf);
    for (var r = 0, s = t.length - 1, i = t[0], a = new Array(s < 0 ? 0 : s); r < s;) a[r] = e(i, i = t[++r]);
    return function(o) {
        var u = Math.max(0, Math.min(s - 1, Math.floor(o *= s)));
        return a[u](o - u)
    }
}

function Zue(e) {
    return function() {
        return e
    }
}

function $_(e) {
    return +e
}
var LR = [0, 1];

function Wi(e) {
    return e
}

function YS(e, t) {
    return (t -= e = +e) ? function(r) {
        return (r - e) / t
    } : Zue(isNaN(t) ? NaN : .5)
}

function ede(e, t) {
    var r;
    return e > t && (r = e, e = t, t = r),
        function(s) {
            return Math.max(e, Math.min(t, s))
        }
}

function tde(e, t, r) {
    var s = e[0],
        i = e[1],
        a = t[0],
        o = t[1];
    return i < s ? (s = YS(i, s), a = r(o, a)) : (s = YS(s, i), a = r(a, o)),
        function(u) {
            return a(s(u))
        }
}

function rde(e, t, r) {
    var s = Math.min(e.length, t.length) - 1,
        i = new Array(s),
        a = new Array(s),
        o = -1;
    for (e[s] < e[0] && (e = e.slice().reverse(), t = t.slice().reverse()); ++o < s;) i[o] = YS(e[o], e[o + 1]), a[o] = r(t[o], t[o + 1]);
    return function(u) {
        var d = rg(e, u, 1, s) - 1;
        return a[d](i[d](u))
    }
}

function sg(e, t) {
    return t.domain(e.domain()).range(e.range()).interpolate(e.interpolate()).clamp(e.clamp()).unknown(e.unknown())
}

