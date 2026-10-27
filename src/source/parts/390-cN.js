function cN() {
    return JP || (JP = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });
        const t = Rse(),
            r = s$(),
            s = lN(),
            i = oN();

        function a(u, d, h) {
            if (u == null) return h;
            switch (typeof d) {
                case "string": {
                    if (t.isUnsafeProperty(d)) return h;
                    const m = u[d];
                    return m === void 0 ? r.isDeepKey(d) ? a(u, i.toPath(d), h) : h : m
                }
                case "number":
                case "symbol": {
                    typeof d == "number" && (d = s.toKey(d));
                    const m = u[d];
                    return m === void 0 ? h : m
                }
                default: {
                    if (Array.isArray(d)) return o(u, d, h);
                    if (Object.is(d == null ? void 0 : d.valueOf(), -0) ? d = "-0" : d = String(d), t.isUnsafeProperty(d)) return h;
                    const m = u[d];
                    return m === void 0 ? h : m
                }
            }
        }

        function o(u, d, h) {
            if (d.length === 0) return h;
            let m = u;
            for (let x = 0; x < d.length; x++) {
                if (m == null || t.isUnsafeProperty(d[x])) return h;
                m = m[d[x]]
            }
            return m === void 0 ? h : m
        }
        e.get = a
    })(h1)), h1
}
var v1, VP;

function Fse() {
    return VP || (VP = 1, v1 = cN().get), v1
}
var $se = Fse();
const Sy = Nu($se);
var Hse = 4;

function _u(e) {
    var t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Hse,
        r = 10 ** t,
        s = Math.round(e * r) / r;
    return Object.is(s, -0) ? 0 : s
}

function is(e) {
    for (var t = arguments.length, r = new Array(t > 1 ? t - 1 : 0), s = 1; s < t; s++) r[s - 1] = arguments[s];
    return e.reduce((i, a, o) => {
        var u = r[o - 1];
        return typeof u == "string" ? i + u + a : u !== void 0 ? i + _u(u) + a : i + a
    }, "")
}
var xl = e => e === 0 ? 0 : e > 0 ? 1 : -1,
    cc = e => typeof e == "number" && e != +e,
    Pd = e => typeof e == "string" && e.indexOf("%") === e.length - 1,
    Mt = e => (typeof e == "number" || e instanceof Number) && !cc(e),
    _o = e => Mt(e) || typeof e == "string",
    Use = 0,
    Bx = e => {
        var t = ++Use;
        return "".concat(e || "").concat(t)
    },
    ku = function(t, r) {
        var s = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 0,
            i = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : !1;
        if (!Mt(t) && typeof t != "string") return s;
        var a;
        if (Pd(t)) {
            if (r == null) return s;
            var o = t.indexOf("%");
            a = r * parseFloat(t.slice(0, o)) / 100
        } else a = +t;
        return cc(a) && (a = s), i && r != null && a > r && (a = r), a
    },
    i$ = e => {
        if (!Array.isArray(e)) return !1;
        for (var t = e.length, r = {}, s = 0; s < t; s++)
            if (!r[String(e[s])]) r[String(e[s])] = !0;
            else return !0;
        return !1
    };

function ma(e, t, r) {
    return Mt(e) && Mt(t) ? _u(e + r * (t - e)) : t
}

function a$(e, t, r) {
    if (!(!e || !e.length)) return e.find(s => s && (typeof t == "function" ? t(s) : Sy(s, t)) === r)
}
var ii = e => e === null || typeof e > "u",
    Jx = e => ii(e) ? e : "".concat(e.charAt(0).toUpperCase()).concat(e.slice(1));

function pa(e) {
    return e != null
}

function Rf() {}
var zse = ["type", "size", "sizeType"];

function yS() {
    return yS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, yS.apply(null, arguments)
}

function YP(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function XP(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? YP(Object(r), !0).forEach(function(s) {
            Gse(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : YP(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Gse(e, t, r) {
    return (t = qse(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function qse(e) {
    var t = Kse(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Kse(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Wse(e, t) {
    if (e == null) return {};
    var r, s, i = Jse(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function Jse(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var l$ = {
        symbolCircle: aN,
        symbolCross: cse,
        symbolDiamond: dse,
        symbolSquare: hse,
        symbolStar: xse,
        symbolTriangle: gse,
        symbolWye: Bse
    },
    Vse = Math.PI / 180,
    Yse = e => {
        var t = "symbol".concat(Jx(e));
        return l$[t] || aN
    },
    Xse = (e, t, r) => {
        if (t === "area") return e;
        switch (r) {
            case "cross":
                return 5 * e * e / 9;
            case "diamond":
                return .5 * e * e / Math.sqrt(3);
            case "square":
                return e * e;
            case "star": {
                var s = 18 * Vse;
                return 1.25 * e * e * (Math.tan(s) - Math.tan(s * 2) * Math.tan(s) ** 2)
            }
            case "triangle":
                return Math.sqrt(3) * e * e / 4;
            case "wye":
                return (21 - 10 * Math.sqrt(3)) * e * e / 8;
            default:
                return Math.PI * e * e / 4
        }
    },
    Qse = (e, t) => {
        l$["symbol".concat(Jx(e))] = t
    },
    o$ = e => {
        var {
            type: t = "circle",
            size: r = 64,
            sizeType: s = "area"
        } = e, i = Wse(e, zse), a = XP(XP({}, i), {}, {
            type: t,
            size: r,
            sizeType: s
        }), o = "circle";
        typeof t == "string" && (o = t);
        var u = () => {
                var g = Yse(o),
                    B = _se().type(g).size(Xse(r, s, o)),
                    _ = B();
                if (_ !== null) return _
            },
            {
                className: d,
                cx: h,
                cy: m
            } = a,
            x = Ji(a);
        return Mt(h) && Mt(m) && Mt(r) ? p.createElement("path", yS({}, x, {
            className: bn("recharts-symbols", d),
            transform: "translate(".concat(h, ", ").concat(m, ")"),
            d: u()
        })) : null
    };
o$.registerSymbol = Qse;
var c$ = e => "radius" in e && "startAngle" in e && "endAngle" in e,
    uN = (e, t) => {
        if (!e || typeof e == "function" || typeof e == "boolean") return null;
        var r = e;
        if (p.isValidElement(e) && (r = e.props), typeof r != "object" && typeof r != "function") return null;
        var s = {};
        return Object.keys(r).forEach(i => {
            nN(i) && typeof r[i] == "function" && (s[i] = (a => r[i](r, a)))
        }), s
    },
    Zse = (e, t, r) => s => (e(t, r, s), null),
    eie = (e, t, r) => {
        if (e === null || typeof e != "object" && typeof e != "function") return null;
        var s = null;
        return Object.keys(e).forEach(i => {
            var a = e[i];
            nN(i) && typeof a == "function" && (s || (s = {}), s[i] = Zse(a, t, r))
        }), s
    };

function QP(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function tie(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? QP(Object(r), !0).forEach(function(s) {
            rie(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : QP(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function rie(e, t, r) {
    return (t = nie(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function nie(e) {
    var t = sie(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function sie(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function va(e, t) {
    var r = tie({}, e),
        s = t,
        i = Object.keys(t),
        a = i.reduce((o, u) => (o[u] === void 0 && s[u] !== void 0 && (o[u] = s[u]), o), r);
    return a
}
var B1 = {},
    _1 = {},
    ZP;

