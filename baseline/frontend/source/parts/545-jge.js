function jge() {
    return H5 || (H5 = 1, (function(e) {
        Object.defineProperty(e, Symbol.toStringTag, {
            value: "Module"
        });

        function t(r) {
            var i;
            if (typeof r != "object" || r == null) return !1;
            if (Object.getPrototypeOf(r) === null) return !0;
            if (Object.prototype.toString.call(r) !== "[object Object]") {
                const a = r[Symbol.toStringTag];
                return a == null || !((i = Object.getOwnPropertyDescriptor(r, Symbol.toStringTag)) != null && i.writable) ? !1 : r.toString() === `[object ${a}]`
            }
            let s = r;
            for (; Object.getPrototypeOf(s) !== null;) s = Object.getPrototypeOf(s);
            return Object.getPrototypeOf(r) === s
        }
        e.isPlainObject = t
    })(Mw)), Mw
}
var Lw, U5;

function Sge() {
    return U5 || (U5 = 1, Lw = jge().isPlainObject), Lw
}
var kge = Sge();
const Nge = Nu(kge);
var z5, G5, q5, K5, W5;

function J5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function V5(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? J5(Object(r), !0).forEach(function(s) {
            Ege(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : J5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Ege(e, t, r) {
    return (t = Dge(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Dge(e) {
    var t = Oge(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Oge(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function X_() {
    return X_ = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, X_.apply(null, arguments)
}

function kp(e, t) {
    return t || (t = e.slice(0)), Object.freeze(Object.defineProperties(e, {
        raw: {
            value: Object.freeze(t)
        }
    }))
}
var Y5 = (e, t, r, s, i) => {
        var a = r - s,
            o;
        return o = is(z5 || (z5 = kp(["M ", ",", ""])), e, t), o += is(G5 || (G5 = kp(["L ", ",", ""])), e + r, t), o += is(q5 || (q5 = kp(["L ", ",", ""])), e + r - a / 2, t + i), o += is(K5 || (K5 = kp(["L ", ",", ""])), e + r - a / 2 - s, t + i), o += is(W5 || (W5 = kp(["L ", ",", " Z"])), e, t), o
    },
    Age = {
        x: 0,
        y: 0,
        upperWidth: 0,
        lowerWidth: 0,
        height: 0,
        isUpdateAnimationActive: !1,
        animationBegin: 0,
        animationDuration: 1500,
        animationEasing: "ease"
    },
    Tge = e => {
        var t = va(e, Age),
            {
                x: r,
                y: s,
                upperWidth: i,
                lowerWidth: a,
                height: o,
                className: u
            } = t,
            {
                animationEasing: d,
                animationDuration: h,
                animationBegin: m,
                isUpdateAnimationActive: x
            } = t,
            g = p.useRef(null),
            [B, _] = p.useState(-1),
            b = p.useRef(i),
            y = p.useRef(a),
            j = p.useRef(o),
            k = p.useRef(r),
            D = p.useRef(s),
            O = wN(e, "trapezoid-");
        if (p.useEffect(() => {
                if (g.current && g.current.getTotalLength) try {
                    var P = g.current.getTotalLength();
                    P && _(P)
                } catch {}
            }, []), r !== +r || s !== +s || i !== +i || a !== +a || o !== +o || i === 0 && a === 0 || o === 0) return null;
        var N = bn("recharts-trapezoid", u);
        if (!x) return p.createElement("g", null, p.createElement("path", X_({}, Ji(t), {
            className: N,
            d: Y5(r, s, i, a, o)
        })));
        var S = b.current,
            E = y.current,
            M = j.current,
            A = k.current,
            z = D.current,
            G = "0px ".concat(B === -1 ? 1 : B, "px"),
            R = "".concat(B, "px ").concat(B, "px"),
            K = b8(["strokeDasharray"], h, d);
        return p.createElement(CN, {
            animationId: O,
            key: O,
            canBegin: B > 0,
            duration: h,
            easing: d,
            isActive: x,
            begin: m
        }, P => {
            var I = ma(S, i, P),
                $ = ma(E, a, P),
                Y = ma(M, o, P),
                V = ma(A, r, P),
                W = ma(z, s, P);
            g.current && (b.current = I, y.current = $, j.current = Y, k.current = V, D.current = W);
            var X = P > 0 ? {
                transition: K,
                strokeDasharray: R
            } : {
                strokeDasharray: G
            };
            return p.createElement("path", X_({}, Ji(t), {
                className: N,
                d: Y5(V, W, I, $, Y),
                ref: g,
                style: V5(V5({}, X), t.style)
            }))
        })
    },
    Pge = ["option", "shapeType", "activeClassName", "inActiveClassName"];

function Mge(e, t) {
    if (e == null) return {};
    var r, s, i = Lge(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function Lge(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function X5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Q_(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? X5(Object(r), !0).forEach(function(s) {
            Rge(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : X5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Rge(e, t, r) {
    return (t = Ige(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Ige(e) {
    var t = Fge(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Fge(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function $ge(e, t) {
    return Q_(Q_({}, t), e)
}

function Hge(e, t) {
    return e === "symbols"
}

