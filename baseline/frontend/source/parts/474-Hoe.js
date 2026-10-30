function Hoe(e) {
    var t, r, s, i, a, o, u = B8(),
        [d, h] = p.useState(() => ({
            dismissed: !1,
            dismissedAtCoordinate: {
                x: 0,
                y: 0
            }
        }));
    p.useEffect(() => {
        var _ = b => {
            if (b.key === "Escape") {
                var y, j, k, D;
                h({
                    dismissed: !0,
                    dismissedAtCoordinate: {
                        x: (y = (j = e.coordinate) === null || j === void 0 ? void 0 : j.x) !== null && y !== void 0 ? y : 0,
                        y: (k = (D = e.coordinate) === null || D === void 0 ? void 0 : D.y) !== null && k !== void 0 ? k : 0
                    }
                })
            }
        };
        return document.addEventListener("keydown", _), () => {
            document.removeEventListener("keydown", _)
        }
    }, [(t = e.coordinate) === null || t === void 0 ? void 0 : t.x, (r = e.coordinate) === null || r === void 0 ? void 0 : r.y]), d.dismissed && (((s = (i = e.coordinate) === null || i === void 0 ? void 0 : i.x) !== null && s !== void 0 ? s : 0) !== d.dismissedAtCoordinate.x || ((a = (o = e.coordinate) === null || o === void 0 ? void 0 : o.y) !== null && a !== void 0 ? a : 0) !== d.dismissedAtCoordinate.y) && h(Uh(Uh({}, d), {}, {
        dismissed: !1
    }));
    var {
        cssClasses: m,
        cssProperties: x
    } = Moe({
        allowEscapeViewBox: e.allowEscapeViewBox,
        coordinate: e.coordinate,
        offsetLeft: typeof e.offset == "number" ? e.offset : e.offset.x,
        offsetTop: typeof e.offset == "number" ? e.offset : e.offset.y,
        position: e.position,
        reverseDirection: e.reverseDirection,
        tooltipBox: {
            height: e.lastBoundingBox.height,
            width: e.lastBoundingBox.width
        },
        useTranslate3d: e.useTranslate3d,
        viewBox: e.viewBox
    }), g = e.hasPortalFromProps ? {} : Uh(Uh({
        transition: $oe({
            prefersReducedMotion: u,
            isAnimationActive: e.isAnimationActive,
            active: e.active,
            animationDuration: e.animationDuration,
            animationEasing: e.animationEasing
        })
    }, x), {}, {
        pointerEvents: "none",
        position: "absolute",
        top: 0,
        left: 0
    }), B = Uh(Uh({}, g), {}, {
        visibility: !d.dismissed && e.active && e.hasPayload ? "visible" : "hidden"
    }, e.wrapperStyle);
    return p.createElement("div", {
        xmlns: "http://www.w3.org/1999/xhtml",
        tabIndex: -1,
        className: m,
        style: B,
        ref: e.innerRef
    }, e.children)
}
var Uoe = p.memo(Hoe),
    _8 = () => {
        var e;
        return (e = $t(t => t.rootProps.accessibilityLayer)) !== null && e !== void 0 ? e : !0
    };

function $S() {
    return $S = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, $S.apply(null, arguments)
}

function EL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function DL(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? EL(Object(r), !0).forEach(function(s) {
            zoe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : EL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function zoe(e, t, r) {
    return (t = Goe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Goe(e) {
    var t = qoe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function qoe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var OL = {
        curveBasisClosed: bse,
        curveBasisOpen: Cse,
        curveBasis: yse,
        curveBumpX: lse,
        curveBumpY: ose,
        curveLinearClosed: wse,
        curveLinear: wy,
        curveMonotoneX: jse,
        curveMonotoneY: Sse,
        curveNatural: kse,
        curveStep: Nse,
        curveStepAfter: Dse,
        curveStepBefore: Ese
    },
    E_ = e => Jr(e.x) && Jr(e.y),
    AL = e => e.base != null && E_(e.base) && E_(e),
    yp = e => e.x,
    bp = e => e.y,
    Koe = (e, t) => {
        if (typeof e == "function") return e;
        var r = "curve".concat(Jx(e));
        if ((r === "curveMonotone" || r === "curveBump") && t) {
            var s = OL["".concat(r).concat(t === "vertical" ? "Y" : "X")];
            if (s) return s
        }
        return OL[r] || wy
    },
    TL = {
        connectNulls: !1,
        type: "linear"
    },
    Woe = e => {
        var {
            type: t = TL.type,
            points: r = [],
            baseLine: s,
            layout: i,
            connectNulls: a = TL.connectNulls
        } = e, o = Koe(t, i), u = a ? r.filter(E_) : r;
        if (Array.isArray(s)) {
            var d, h = r.map((_, b) => DL(DL({}, _), {}, {
                base: s[b]
            }));
            i === "vertical" ? d = tB().y(bp).x1(yp).x0(_ => _.base.x) : d = tB().x(yp).y1(bp).y0(_ => _.base.y);
            var m = d.defined(AL).curve(o),
                x = a ? h.filter(AL) : h;
            return m(x)
        }
        var g;
        i === "vertical" && Mt(s) ? g = tB().y(bp).x1(yp).x0(s) : Mt(s) ? g = tB().x(yp).y1(bp).y0(s) : g = W6().x(yp).y(bp);
        var B = g.defined(E_).curve(o);
        return B(u)
    },
    y8 = e => {
        var {
            className: t,
            points: r,
            path: s,
            pathRef: i
        } = e, a = If();
        if ((!r || !r.length) && !s) return null;
        var o = {
                type: e.type,
                points: e.points,
                baseLine: e.baseLine,
                layout: e.layout || a,
                connectNulls: e.connectNulls
            },
            u = r && r.length ? Woe(o) : s;
        return p.createElement("path", $S({}, Bo(e), uN(e), {
            className: bn("recharts-curve", t),
            d: u === null ? void 0 : u,
            ref: i
        }))
    },
    Joe = ["x", "y", "top", "left", "width", "height", "className"];

function HS() {
    return HS = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, HS.apply(null, arguments)
}

function PL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Voe(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? PL(Object(r), !0).forEach(function(s) {
            Yoe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : PL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Yoe(e, t, r) {
    return (t = Xoe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Xoe(e) {
    var t = Qoe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Qoe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Zoe(e, t) {
    if (e == null) return {};
    var r, s, i = ece(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function ece(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var tce = (e, t, r, s, i, a) => "M".concat(e, ",").concat(i, "v").concat(s, "M").concat(a, ",").concat(t, "h").concat(r),
    rce = e => {
        var {
            x: t = 0,
            y: r = 0,
            top: s = 0,
            left: i = 0,
            width: a = 0,
            height: o = 0,
            className: u
        } = e, d = Zoe(e, Joe), h = Voe({
            x: t,
            y: r,
            top: s,
            left: i,
            width: a,
            height: o
        }, d);
        return !Mt(t) || !Mt(r) || !Mt(a) || !Mt(o) || !Mt(s) || !Mt(i) ? null : p.createElement("path", HS({}, Ji(h), {
            className: bn("recharts-cross", u),
            d: tce(t, r, a, o, s, i)
        }))
    };

function nce(e, t, r, s) {
    var i = s / 2;
    return {
        stroke: "none",
        fill: "#ccc",
        x: e === "horizontal" ? t.x - i : r.left + .5,
        y: e === "horizontal" ? r.top + .5 : t.y - i,
        width: e === "horizontal" ? s : r.width - 1,
        height: e === "horizontal" ? r.height - 1 : s
    }
}

function ML(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function LL(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? ML(Object(r), !0).forEach(function(s) {
            sce(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : ML(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function sce(e, t, r) {
    return (t = ice(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function ice(e) {
    var t = ace(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function ace(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var lce = e => e.replace(/([A-Z])/g, t => "-".concat(t.toLowerCase())),
    b8 = (e, t, r) => e.map(s => "".concat(lce(s), " ").concat(t, "ms ").concat(r)).join(","),
    oce = (e, t) => [Object.keys(e), Object.keys(t)].reduce((r, s) => r.filter(i => s.includes(i))),
    Sx = (e, t) => Object.keys(t).reduce((r, s) => LL(LL({}, r), {}, {
        [s]: e(s, t[s])
    }), {});

function RL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function qs(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? RL(Object(r), !0).forEach(function(s) {
            cce(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : RL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function cce(e, t, r) {
    return (t = uce(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function uce(e) {
    var t = dce(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function dce(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var D_ = (e, t, r) => e + (t - e) * r,
    US = e => {
        var {
            from: t,
            to: r
        } = e;
        return t !== r
    },
    C8 = (e, t, r) => {
        var s = Sx((i, a) => {
            if (US(a)) {
                var [o, u] = e(a.from, a.to, a.velocity);
                return qs(qs({}, a), {}, {
                    from: o,
                    velocity: u
                })
            }
            return a
        }, t);
        return r < 1 ? Sx((i, a) => US(a) && s[i] != null ? qs(qs({}, a), {}, {
            velocity: D_(a.velocity, s[i].velocity, r),
            from: D_(a.from, s[i].from, r)
        }) : a, t) : C8(e, s, r - 1)
    };

