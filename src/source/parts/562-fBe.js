function fBe(e) {
    var {
        ticks: t,
        axisType: r,
        axisId: s
    } = e, i = Ts();
    return p.useEffect(() => {
        if (s == null || r == null) return Rf;
        var a = t.map(o => ({
            value: o.value,
            coordinate: o.coordinate,
            offset: o.offset,
            index: o.index
        }));
        return i(Zve({
            ticks: a,
            axisId: s,
            axisType: r
        })), () => {
            i(eBe({
                axisId: s,
                axisType: r
            }))
        }
    }, [i, t, s, r]), null
}
var mBe = p.forwardRef((e, t) => {
        var {
            ticks: r = [],
            tick: s,
            tickLine: i,
            stroke: a,
            tickFormatter: o,
            unit: u,
            padding: d,
            tickTextProps: h,
            orientation: m,
            mirror: x,
            x: g,
            y: B,
            width: _,
            height: b,
            tickSize: y,
            tickMargin: j,
            fontSize: k,
            letterSpacing: D,
            getTicksConfig: O,
            events: N,
            axisType: S,
            axisId: E
        } = e, M = SE(ns(ns({}, O), {}, {
            ticks: r
        }), k, D), A = Bo(O), z = by(s), G = XU(A.textAnchor) ? A.textAnchor : uBe(m, x), R = dBe(m, x), K = {};
        typeof i == "object" && (K = i);
        var P = ns(ns({}, A), {}, {
                fill: "none"
            }, K),
            I = M.map(V => ns({
                entry: V
            }, cBe(V, g, B, _, b, m, y, x, j))),
            $ = I.map(V => {
                var {
                    entry: W,
                    line: X
                } = V;
                return p.createElement(oc, {
                    className: "recharts-cartesian-axis-tick",
                    key: "tick-".concat(W.value, "-").concat(W.coordinate, "-").concat(W.tickCoord)
                }, i && p.createElement("line", $d({}, P, X, {
                    className: bn("recharts-cartesian-axis-tick-line", Sy(i, "className"))
                })))
            }),
            Y = I.map((V, W) => {
                var X, L, {
                        entry: H,
                        tick: re
                    } = V,
                    ue = ns(ns(ns(ns({
                        verticalAnchor: R
                    }, A), {}, {
                        textAnchor: G,
                        stroke: "none",
                        fill: a
                    }, re), {}, {
                        index: W,
                        payload: H,
                        visibleTicksCount: M.length,
                        tickFormatter: o,
                        padding: d
                    }, h), {}, {
                        angle: (X = (L = h == null ? void 0 : h.angle) !== null && L !== void 0 ? L : A.angle) !== null && X !== void 0 ? X : 0
                    }),
                    ye = ns(ns({}, ue), z);
                return p.createElement(oc, $d({
                    className: "recharts-cartesian-axis-tick-label",
                    key: "tick-label-".concat(H.value, "-").concat(H.coordinate, "-").concat(H.tickCoord)
                }, eie(N, H, W)), s && p.createElement(hBe, {
                    option: s,
                    tickProps: ye,
                    value: "".concat(typeof o == "function" ? o(H.value, W) : H.value).concat(u || "")
                }))
            });
        return p.createElement("g", {
            className: "recharts-cartesian-axis-ticks recharts-".concat(S, "-ticks")
        }, p.createElement(fBe, {
            ticks: M,
            axisId: E,
            axisType: S
        }), Y.length > 0 && p.createElement(wc, {
            zIndex: Ki.label
        }, p.createElement("g", {
            className: "recharts-cartesian-axis-tick-labels recharts-".concat(S, "-tick-labels"),
            ref: t
        }, Y)), $.length > 0 && p.createElement("g", {
            className: "recharts-cartesian-axis-tick-lines recharts-".concat(S, "-tick-lines")
        }, $))
    }),
    pBe = p.forwardRef((e, t) => {
        var {
            axisLine: r,
            width: s,
            height: i,
            className: a,
            hide: o,
            ticks: u,
            axisType: d,
            axisId: h
        } = e, m = nBe(e, rBe), [x, g] = p.useState(""), [B, _] = p.useState(""), b = p.useRef(null);
        p.useImperativeHandle(t, () => ({
            getCalculatedWidth: () => {
                var j;
                return Xve({
                    ticks: b.current,
                    label: (j = e.labelRef) === null || j === void 0 ? void 0 : j.current,
                    labelGapWithTick: 5,
                    tickSize: e.tickSize,
                    tickMargin: e.tickMargin
                })
            }
        }));
        var y = p.useCallback(j => {
            if (j) {
                var k = j.getElementsByClassName("recharts-cartesian-axis-tick-value");
                b.current = k;
                var D = k[0];
                if (D) {
                    var O = window.getComputedStyle(D),
                        N = O.fontSize,
                        S = O.letterSpacing;
                    (N !== x || S !== B) && (g(N), _(S))
                }
            }
        }, [x, B]);
        return o || s != null && s <= 0 || i != null && i <= 0 ? null : p.createElement(wc, {
            zIndex: e.zIndex
        }, p.createElement(oc, {
            className: bn("recharts-cartesian-axis", a)
        }, p.createElement(oBe, {
            x: e.x,
            y: e.y,
            width: s,
            height: i,
            orientation: e.orientation,
            mirror: e.mirror,
            axisLine: r,
            otherSvgProps: Bo(e)
        }), p.createElement(mBe, {
            ref: y,
            axisType: d,
            events: m,
            fontSize: x,
            getTicksConfig: e,
            height: e.height,
            letterSpacing: B,
            mirror: e.mirror,
            orientation: e.orientation,
            padding: e.padding,
            stroke: e.stroke,
            tick: e.tick,
            tickFormatter: e.tickFormatter,
            tickLine: e.tickLine,
            tickMargin: e.tickMargin,
            tickSize: e.tickSize,
            tickTextProps: e.tickTextProps,
            ticks: u,
            unit: e.unit,
            width: e.width,
            x: e.x,
            y: e.y,
            axisId: h
        }), p.createElement(nge, {
            x: e.x,
            y: e.y,
            width: e.width,
            height: e.height,
            lowerWidth: e.width,
            upperWidth: e.width
        }, p.createElement(fge, {
            label: e.label,
            labelRef: e.labelRef
        }), e.children)))
    }),
    kE = p.forwardRef((e, t) => {
        var r = va(e, ac);
        return p.createElement(pBe, $d({}, r, {
            ref: t
        }))
    });
kE.displayName = "CartesianAxis";
var xBe = ["x1", "y1", "x2", "y2", "key"],
    gBe = ["offset"],
    vBe = ["xAxisId", "yAxisId"],
    BBe = ["xAxisId", "yAxisId"];

function aI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Ti(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? aI(Object(r), !0).forEach(function(s) {
            _Be(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : aI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function _Be(e, t, r) {
    return (t = yBe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function yBe(e) {
    var t = bBe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function bBe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Bd() {
    return Bd = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, Bd.apply(null, arguments)
}

function ey(e, t) {
    if (e == null) return {};
    var r, s, i = CBe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function CBe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var wBe = e => {
    var {
        fill: t
    } = e;
    if (!t || t === "none") return null;
    var {
        fillOpacity: r,
        x: s,
        y: i,
        width: a,
        height: o,
        ry: u
    } = e;
    return p.createElement("rect", {
        x: s,
        y: i,
        ry: u,
        width: a,
        height: o,
        stroke: "none",
        fill: t,
        fillOpacity: r,
        className: "recharts-cartesian-grid-bg"
    })
};

