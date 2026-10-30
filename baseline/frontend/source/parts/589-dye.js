function dye() {
    var e = Ts(),
        [t, r] = p.useState(null),
        s = $t(fle);
    return p.useEffect(() => {
        if (t != null) {
            var i = t.getBoundingClientRect(),
                a = i.width / t.offsetWidth;
            Jr(a) && a !== s && e(Qae(a))
        }
    }, [t, e, s]), r
}

function _I(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function hye(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? _I(Object(r), !0).forEach(function(s) {
            fye(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : _I(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function fye(e, t, r) {
    return (t = mye(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function mye(e) {
    var t = pye(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function pye(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function ju() {
    return ju = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, ju.apply(null, arguments)
}
var xye = () => (lxe(), null);

function ry(e) {
    if (typeof e == "number") return e;
    if (typeof e == "string") {
        var t = parseFloat(e);
        if (!Number.isNaN(t)) return t
    }
    return 0
}
var gye = p.forwardRef((e, t) => {
        var r, s, i = p.useRef(null),
            [a, o] = p.useState({
                containerWidth: ry((r = e.style) === null || r === void 0 ? void 0 : r.width),
                containerHeight: ry((s = e.style) === null || s === void 0 ? void 0 : s.height)
            }),
            u = p.useCallback((h, m) => {
                o(x => {
                    var g = Math.round(h),
                        B = Math.round(m);
                    return x.containerWidth === g && x.containerHeight === B ? x : {
                        containerWidth: g,
                        containerHeight: B
                    }
                })
            }, []),
            d = p.useCallback(h => {
                if (typeof t == "function" && t(h), i.current != null && (i.current.disconnect(), i.current = null), h != null && typeof ResizeObserver < "u") {
                    var {
                        width: m,
                        height: x
                    } = h.getBoundingClientRect();
                    u(m, x);
                    var g = _ => {
                            var b = _[0];
                            if (b != null) {
                                var {
                                    width: y,
                                    height: j
                                } = b.contentRect;
                                u(y, j)
                            }
                        },
                        B = new ResizeObserver(g);
                    B.observe(h), i.current = B
                }
            }, [t, u]);
        return p.useEffect(() => () => {
            var h = i.current;
            h != null && h.disconnect()
        }, [u]), p.createElement(p.Fragment, null, p.createElement(Qx, {
            width: a.containerWidth,
            height: a.containerHeight
        }), p.createElement("div", ju({
            ref: d
        }, e)))
    }),
    vye = p.forwardRef((e, t) => {
        var {
            width: r,
            height: s
        } = e, [i, a] = p.useState({
            containerWidth: ry(r),
            containerHeight: ry(s)
        }), o = p.useCallback((d, h) => {
            a(m => {
                var x = Math.round(d),
                    g = Math.round(h);
                return m.containerWidth === x && m.containerHeight === g ? m : {
                    containerWidth: x,
                    containerHeight: g
                }
            })
        }, []), u = p.useCallback(d => {
            if (typeof t == "function" && t(d), d != null) {
                var {
                    width: h,
                    height: m
                } = d.getBoundingClientRect();
                o(h, m)
            }
        }, [t, o]);
        return p.createElement(p.Fragment, null, p.createElement(Qx, {
            width: i.containerWidth,
            height: i.containerHeight
        }), p.createElement("div", ju({
            ref: u
        }, e)))
    }),
    Bye = p.forwardRef((e, t) => {
        var {
            width: r,
            height: s
        } = e;
        return p.createElement(p.Fragment, null, p.createElement(Qx, {
            width: r,
            height: s
        }), p.createElement("div", ju({
            ref: t
        }, e)))
    }),
    _ye = p.forwardRef((e, t) => {
        var {
            width: r,
            height: s
        } = e;
        return typeof r == "string" || typeof s == "string" ? p.createElement(vye, ju({}, e, {
            ref: t
        })) : typeof r == "number" && typeof s == "number" ? p.createElement(Bye, ju({}, e, {
            width: r,
            height: s,
            ref: t
        })) : p.createElement(p.Fragment, null, p.createElement(Qx, {
            width: r,
            height: s
        }), p.createElement("div", ju({
            ref: t
        }, e)))
    });

function yye(e) {
    return e ? gye : _ye
}
var bye = p.forwardRef((e, t) => {
        var {
            children: r,
            className: s,
            height: i,
            onClick: a,
            onContextMenu: o,
            onDoubleClick: u,
            onMouseDown: d,
            onMouseEnter: h,
            onMouseLeave: m,
            onMouseMove: x,
            onMouseUp: g,
            onTouchEnd: B,
            onTouchMove: _,
            onTouchStart: b,
            style: y,
            width: j,
            responsive: k,
            dispatchTouchEvents: D = !0
        } = e, O = p.useRef(null), N = Ts(), [S, E] = p.useState(null), [M, A] = p.useState(null), z = dye(), G = BN(), R = (G == null ? void 0 : G.width) > 0 ? G.width : j, K = (G == null ? void 0 : G.height) > 0 ? G.height : i, P = p.useCallback(Te => {
            z(Te), typeof t == "function" && t(Te), E(Te), A(Te), Te != null && (O.current = Te)
        }, [z, t, E, A]), I = p.useCallback(Te => {
            N(Nz(Te)), N(dl({
                handler: a,
                reactEvent: Te
            }))
        }, [N, a]), $ = p.useCallback(Te => {
            N(ak(Te)), N(dl({
                handler: h,
                reactEvent: Te
            }))
        }, [N, h]), Y = p.useCallback(Te => {
            N(bU()), N(dl({
                handler: m,
                reactEvent: Te
            }))
        }, [N, m]), V = p.useCallback(Te => {
            N(ak(Te)), N(dl({
                handler: x,
                reactEvent: Te
            }))
        }, [N, x]), W = p.useCallback(() => {
            N(Pz())
        }, [N]), X = p.useCallback(() => {
            N(Mz())
        }, [N]), L = p.useCallback(Te => {
            N(Tz(Te.key))
        }, [N]), H = p.useCallback(Te => {
            N(dl({
                handler: o,
                reactEvent: Te
            }))
        }, [N, o]), re = p.useCallback(Te => {
            N(dl({
                handler: u,
                reactEvent: Te
            }))
        }, [N, u]), ue = p.useCallback(Te => {
            N(dl({
                handler: d,
                reactEvent: Te
            }))
        }, [N, d]), ye = p.useCallback(Te => {
            N(dl({
                handler: g,
                reactEvent: Te
            }))
        }, [N, g]), Me = p.useCallback(Te => {
            N(dl({
                handler: b,
                reactEvent: Te
            }))
        }, [N, b]), Re = p.useCallback(Te => {
            D && N(Iz(Te)), N(dl({
                handler: _,
                reactEvent: Te
            }))
        }, [N, D, _]), We = p.useCallback(Te => {
            N(dl({
                handler: B,
                reactEvent: Te
            }))
        }, [N, B]), _e = yye(k);
        return p.createElement(zU.Provider, {
            value: S
        }, p.createElement(nse.Provider, {
            value: M
        }, p.createElement(_e, {
            width: R ?? (y == null ? void 0 : y.width),
            height: K ?? (y == null ? void 0 : y.height),
            className: bn("recharts-wrapper", s),
            style: hye({
                position: "relative",
                cursor: "default",
                width: R,
                height: K
            }, y),
            onClick: I,
            onContextMenu: H,
            onDoubleClick: re,
            onFocus: W,
            onBlur: X,
            onKeyDown: L,
            onMouseDown: ue,
            onMouseEnter: $,
            onMouseLeave: Y,
            onMouseMove: V,
            onMouseUp: ye,
            onTouchEnd: We,
            onTouchMove: Re,
            onTouchStart: Me,
            ref: P
        }, p.createElement(xye, null), r)))
    }),
    Cye = ["width", "height", "responsive", "children", "className", "style", "compact", "title", "desc"];

function wye(e, t) {
    if (e == null) return {};
    var r, s, i = jye(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function jye(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var Sye = p.forwardRef((e, t) => {
    var {
        width: r,
        height: s,
        responsive: i,
        children: a,
        className: o,
        style: u,
        compact: d,
        title: h,
        desc: m
    } = e, x = wye(e, Cye), g = Bo(x);
    return d ? p.createElement(p.Fragment, null, p.createElement(Qx, {
        width: r,
        height: s
    }), p.createElement(BI, {
        otherAttributes: g,
        title: h,
        desc: m
    }, a)) : p.createElement(bye, {
        className: o,
        style: u,
        width: r,
        height: s,
        responsive: i ?? !1,
        onClick: e.onClick,
        onMouseLeave: e.onMouseLeave,
        onMouseEnter: e.onMouseEnter,
        onMouseMove: e.onMouseMove,
        onMouseDown: e.onMouseDown,
        onMouseUp: e.onMouseUp,
        onContextMenu: e.onContextMenu,
        onDoubleClick: e.onDoubleClick,
        onTouchStart: e.onTouchStart,
        onTouchMove: e.onTouchMove,
        onTouchEnd: e.onTouchEnd
    }, p.createElement(BI, {
        otherAttributes: g,
        title: h,
        desc: m,
        ref: t
    }, p.createElement($ve, null, a)))
});

function lk() {
    return lk = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, lk.apply(null, arguments)
}

function yI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function kye(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? yI(Object(r), !0).forEach(function(s) {
            Nye(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : yI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Nye(e, t, r) {
    return (t = Eye(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Eye(e) {
    var t = Dye(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Dye(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var Oye = {
        top: 5,
        right: 5,
        bottom: 5,
        left: 5
    },
    Aye = kye({
        accessibilityLayer: !0,
        barCategoryGap: "10%",
        barGap: 4,
        layout: "horizontal",
        margin: Oye,
        responsive: !1,
        reverseStackOrder: !1,
        stackOffset: "none",
        syncMethod: "index"
    }, $z),
    Tye = p.forwardRef(function(t, r) {
        var s, i = va(t.categoricalChartProps, Aye),
            {
                chartName: a,
                defaultTooltipEventType: o,
                validateTooltipEventTypes: u,
                tooltipPayloadSearcher: d,
                categoricalChartProps: h
            } = t,
            m = {
                chartName: a,
                defaultTooltipEventType: o,
                validateTooltipEventTypes: u,
                tooltipPayloadSearcher: d,
                eventEmitter: void 0
            };
        return p.createElement(Z_e, {
            preloadedState: {
                options: m
            },
            reduxStoreName: (s = h.id) !== null && s !== void 0 ? s : a
        }, p.createElement(Tve, {
            chartData: h.data
        }), p.createElement(tye, {
            layout: i.layout,
            margin: i.margin
        }), p.createElement(sye, {
            throttleDelay: i.throttleDelay,
            throttledEvents: i.throttledEvents
        }), p.createElement(rye, {
            baseValue: i.baseValue,
            accessibilityLayer: i.accessibilityLayer,
            barCategoryGap: i.barCategoryGap,
            maxBarSize: i.maxBarSize,
            stackOffset: i.stackOffset,
            barGap: i.barGap,
            barSize: i.barSize,
            syncId: i.syncId,
            syncMethod: i.syncMethod,
            className: i.className,
            reverseStackOrder: i.reverseStackOrder
        }), p.createElement(Sye, lk({}, i, {
            ref: r
        })))
    }),
    Pye = ["axis"],
    Mye = p.forwardRef((e, t) => p.createElement(Tye, {
        chartName: "LineChart",
        defaultTooltipEventType: "axis",
        validateTooltipEventTypes: Pye,
        tooltipPayloadSearcher: qpe,
        categoricalChartProps: e,
        ref: t
    }));

function Uz(e) {
    return new Date(e).toLocaleTimeString()
}

