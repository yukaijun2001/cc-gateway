function CN(e) {
    var t = va(e, Sce),
        {
            isActive: r,
            canBegin: s,
            duration: i,
            easing: a,
            begin: o,
            onAnimationEnd: u,
            onAnimationStart: d,
            children: h
        } = t,
        m = B8(),
        x = r === "auto" ? !eg.isSsr && !m : r,
        g = jce(t.animationId, t.animationManager),
        [B, _] = p.useState(x ? $L : Bw),
        b = p.useRef(null);
    return p.useEffect(() => {
        x || _(Bw)
    }, [x]), p.useEffect(() => {
        if (!x || !s) return Rf;
        var y = mce($L, Bw, _ce(a), i, _, g.getTimeoutController()),
            j = () => {
                b.current = y()
            };
        return g.start([d, o, j, i, u]), () => {
            g.stop(), b.current && b.current(), u()
        }
    }, [x, s, i, a, o, d, u, g]), h(B.t)
}

function wN(e) {
    var t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : "animation-",
        r = p.useRef(Bx(t)),
        s = p.useRef(e);
    return s.current !== e && (r.current = Bx(t), s.current = e), r.current
}
var kce = ["radius"],
    Nce = ["radius"],
    HL, UL, zL, GL, qL, KL, WL, JL, VL, YL;

function XL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function QL(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? XL(Object(r), !0).forEach(function(s) {
            Ece(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : XL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Ece(e, t, r) {
    return (t = Dce(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Dce(e) {
    var t = Oce(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Oce(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function A_() {
    return A_ = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, A_.apply(null, arguments)
}

function ZL(e, t) {
    if (e == null) return {};
    var r, s, i = Ace(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function Ace(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function Zl(e, t) {
    return t || (t = e.slice(0)), Object.freeze(Object.defineProperties(e, {
        raw: {
            value: Object.freeze(t)
        }
    }))
}
var eR = (e, t, r, s, i) => {
        var a = _u(r),
            o = _u(s),
            u = Math.min(Math.abs(a) / 2, Math.abs(o) / 2),
            d = o >= 0 ? 1 : -1,
            h = a >= 0 ? 1 : -1,
            m = o >= 0 && a >= 0 || o < 0 && a < 0 ? 1 : 0,
            x;
        if (u > 0 && Array.isArray(i)) {
            for (var g = [0, 0, 0, 0], B = 0, _ = 4; B < _; B++) {
                var b, y = (b = i[B]) !== null && b !== void 0 ? b : 0;
                g[B] = y > u ? u : y
            }
            x = is(HL || (HL = Zl(["M", ",", ""])), e, t + d * g[0]), g[0] > 0 && (x += is(UL || (UL = Zl(["A ", ",", ",0,0,", ",", ",", ""])), g[0], g[0], m, e + h * g[0], t)), x += is(zL || (zL = Zl(["L ", ",", ""])), e + r - h * g[1], t), g[1] > 0 && (x += is(GL || (GL = Zl(["A ", ",", ",0,0,", `,
        `, ",", ""])), g[1], g[1], m, e + r, t + d * g[1])), x += is(qL || (qL = Zl(["L ", ",", ""])), e + r, t + s - d * g[2]), g[2] > 0 && (x += is(KL || (KL = Zl(["A ", ",", ",0,0,", `,
        `, ",", ""])), g[2], g[2], m, e + r - h * g[2], t + s)), x += is(WL || (WL = Zl(["L ", ",", ""])), e + h * g[3], t + s), g[3] > 0 && (x += is(JL || (JL = Zl(["A ", ",", ",0,0,", `,
        `, ",", ""])), g[3], g[3], m, e, t + s - d * g[3])), x += "Z"
        } else if (u > 0 && i === +i && i > 0) {
            var j = Math.min(u, i);
            x = is(VL || (VL = Zl(["M ", ",", `
            A `, ",", ",0,0,", ",", ",", `
            L `, ",", `
            A `, ",", ",0,0,", ",", ",", `
            L `, ",", `
            A `, ",", ",0,0,", ",", ",", `
            L `, ",", `
            A `, ",", ",0,0,", ",", ",", " Z"])), e, t + d * j, j, j, m, e + h * j, t, e + r - h * j, t, j, j, m, e + r, t + d * j, e + r, t + s - d * j, j, j, m, e + r - h * j, t + s, e + h * j, t + s, j, j, m, e, t + s - d * j)
        } else x = is(YL || (YL = Zl(["M ", ",", " h ", " v ", " h ", " Z"])), e, t, r, s, -r);
        return x
    },
    tR = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        radius: 0,
        isAnimationActive: !1,
        isUpdateAnimationActive: !1,
        animationBegin: 0,
        animationDuration: 1500,
        animationEasing: "ease"
    },
    S8 = e => {
        var t = va(e, tR),
            r = p.useRef(null),
            [s, i] = p.useState(-1);
        p.useEffect(() => {
            if (r.current && r.current.getTotalLength) try {
                var Y = r.current.getTotalLength();
                Y && i(Y)
            } catch {}
        }, []);
        var {
            x: a,
            y: o,
            width: u,
            height: d,
            radius: h,
            className: m
        } = t, {
            animationEasing: x,
            animationDuration: g,
            animationBegin: B,
            isAnimationActive: _,
            isUpdateAnimationActive: b
        } = t, y = p.useRef(u), j = p.useRef(d), k = p.useRef(a), D = p.useRef(o), O = p.useMemo(() => ({
            x: a,
            y: o,
            width: u,
            height: d,
            radius: h
        }), [a, o, u, d, h]), N = wN(O, "rectangle-");
        if (a !== +a || o !== +o || u !== +u || d !== +d || u === 0 || d === 0) return null;
        var S = bn("recharts-rectangle", m);
        if (!b) {
            var E = Ji(t),
                {
                    radius: M
                } = E,
                A = ZL(E, kce);
            return p.createElement("path", A_({}, A, {
                x: _u(a),
                y: _u(o),
                width: _u(u),
                height: _u(d),
                radius: typeof h == "number" ? h : void 0,
                className: S,
                d: eR(a, o, u, d, h)
            }))
        }
        var z = y.current,
            G = j.current,
            R = k.current,
            K = D.current,
            P = "0px ".concat(s === -1 ? 1 : s, "px"),
            I = "".concat(s, "px ").concat(s, "px"),
            $ = b8(["strokeDasharray"], g, typeof x == "string" ? x : tR.animationEasing);
        return p.createElement(CN, {
            animationId: N,
            key: N,
            canBegin: s > 0,
            duration: g,
            easing: x,
            isActive: b,
            begin: B
        }, Y => {
            var V = ma(z, u, Y),
                W = ma(G, d, Y),
                X = ma(R, a, Y),
                L = ma(K, o, Y);
            r.current && (y.current = V, j.current = W, k.current = X, D.current = L);
            var H;
            _ ? Y > 0 ? H = {
                transition: $,
                strokeDasharray: I
            } : H = {
                strokeDasharray: P
            } : H = {
                strokeDasharray: I
            };
            var re = Ji(t),
                {
                    radius: ue
                } = re,
                ye = ZL(re, Nce);
            return p.createElement("path", A_({}, ye, {
                radius: typeof h == "number" ? h : void 0,
                className: S,
                d: eR(X, L, V, W, h),
                ref: r,
                style: QL(QL({}, H), t.style)
            }))
        })
    };

function rR(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function nR(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? rR(Object(r), !0).forEach(function(s) {
            Tce(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : rR(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Tce(e, t, r) {
    return (t = Pce(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Pce(e) {
    var t = Mce(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Mce(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var T_ = Math.PI / 180,
    Lce = e => e * 180 / Math.PI,
    wi = (e, t, r, s) => ({
        x: e + Math.cos(-T_ * s) * r,
        y: t + Math.sin(-T_ * s) * r
    }),
    Rce = function(t, r) {
        var s = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {
            top: 0,
            right: 0,
            bottom: 0,
            left: 0
        };
        return Math.min(Math.abs(t - (s.left || 0) - (s.right || 0)), Math.abs(r - (s.top || 0) - (s.bottom || 0))) / 2
    },
    Ice = (e, t) => {
        var {
            x: r,
            y: s
        } = e, {
            x: i,
            y: a
        } = t;
        return Math.sqrt((r - i) ** 2 + (s - a) ** 2)
    },
    Fce = (e, t) => {
        var {
            x: r,
            y: s
        } = e, {
            cx: i,
            cy: a
        } = t, o = Ice({
            x: r,
            y: s
        }, {
            x: i,
            y: a
        });
        if (o <= 0) return {
            radius: o,
            angle: 0
        };
        var u = (r - i) / o,
            d = Math.acos(u);
        return s > a && (d = 2 * Math.PI - d), {
            radius: o,
            angle: Lce(d),
            angleInRadian: d
        }
    },
    $ce = e => {
        var {
            startAngle: t,
            endAngle: r
        } = e, s = Math.floor(t / 360), i = Math.floor(r / 360), a = Math.min(s, i);
        return {
            startAngle: t - a * 360,
            endAngle: r - a * 360
        }
    },
    Hce = (e, t) => {
        var {
            startAngle: r,
            endAngle: s
        } = t, i = Math.floor(r / 360), a = Math.floor(s / 360), o = Math.min(i, a);
        return e + o * 360
    },
    Uce = (e, t) => {
        var {
            relativeX: r,
            relativeY: s
        } = e, {
            radius: i,
            angle: a
        } = Fce({
            x: r,
            y: s
        }, t), {
            innerRadius: o,
            outerRadius: u
        } = t;
        if (i < o || i > u || i === 0) return null;
        var {
            startAngle: d,
            endAngle: h
        } = $ce(t), m = a, x;
        if (d <= h) {
            for (; m > h;) m -= 360;
            for (; m < d;) m += 360;
            x = m >= d && m <= h
        } else {
            for (; m > d;) m -= 360;
            for (; m < h;) m += 360;
            x = m >= h && m <= d
        }
        return x ? nR(nR({}, t), {}, {
            radius: i,
            angle: Hce(m, t)
        }) : null
    };

