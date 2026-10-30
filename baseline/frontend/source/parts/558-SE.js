function SE(e, t, r) {
    var {
        tick: s,
        ticks: i,
        viewBox: a,
        minTickGap: o,
        orientation: u,
        interval: d,
        tickFormatter: h,
        unit: m,
        angle: x
    } = e;
    if (!i || !i.length || !s) return [];
    if (Mt(d) || eg.isSsr) {
        var g;
        return (g = zve(i, Mt(d) ? d : 0)) !== null && g !== void 0 ? g : []
    }
    var B = [],
        _ = u === "top" || u === "bottom" ? "width" : "height",
        b = m && _ === "width" ? ax(m, {
            fontSize: t,
            letterSpacing: r
        }) : {
            width: 0,
            height: 0
        },
        y = (N, S) => {
            var E = typeof h == "function" ? h(N.value, S) : N.value;
            return _ === "width" ? Hve(ax(E, {
                fontSize: t,
                letterSpacing: r
            }), b, x) : ax(E, {
                fontSize: t,
                letterSpacing: r
            })[_]
        },
        j = i[0],
        k = i[1],
        D = i.length >= 2 && j != null && k != null ? xl(k.coordinate - j.coordinate) : 1,
        O = Uve(a, D, _);
    return d === "equidistantPreserveStart" ? Gve(D, O, y, i, o) : d === "equidistantPreserveEnd" ? qve(D, O, y, i, o) : (d === "preserveStart" || d === "preserveStartEnd" ? B = Yve(D, O, y, i, o, d === "preserveStartEnd") : B = Vve(D, O, y, i, o), B.filter(N => N.isShow))
}
var Xve = e => {
        var {
            ticks: t,
            label: r,
            labelGapWithTick: s = 5,
            tickSize: i = 0,
            tickMargin: a = 0
        } = e, o = 0;
        if (t) {
            Array.from(t).forEach(m => {
                if (m) {
                    var x = m.getBoundingClientRect();
                    x.width > o && (o = x.width)
                }
            });
            var u = r ? r.getBoundingClientRect().width : 0,
                d = i + a,
                h = o + d + u + (r ? s : 0);
            return Math.round(h)
        }
        return 0
    },
    Qve = {
        xAxis: {},
        yAxis: {}
    },
    fz = Pi({
        name: "renderedTicks",
        initialState: Qve,
        reducers: {
            setRenderedTicks: (e, t) => {
                var {
                    axisType: r,
                    axisId: s,
                    ticks: i
                } = t.payload;
                e[r][s] = i
            },
            removeRenderedTicks: (e, t) => {
                var {
                    axisType: r,
                    axisId: s
                } = t.payload;
                delete e[r][s]
            }
        }
    }),
    {
        setRenderedTicks: Zve,
        removeRenderedTicks: eBe
    } = fz.actions,
    tBe = fz.reducer,
    rBe = ["axisLine", "width", "height", "className", "hide", "ticks", "axisType", "axisId"];

function nBe(e, t) {
    if (e == null) return {};
    var r, s, i = sBe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function sBe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function $d() {
    return $d = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, $d.apply(null, arguments)
}

function iI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function ns(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? iI(Object(r), !0).forEach(function(s) {
            iBe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : iI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function iBe(e, t, r) {
    return (t = aBe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function aBe(e) {
    var t = lBe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function lBe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var ac = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    viewBox: {
        x: 0,
        y: 0,
        width: 0,
        height: 0
    },
    orientation: "bottom",
    ticks: [],
    stroke: "#666",
    tickLine: !0,
    axisLine: !0,
    tick: !0,
    mirror: !1,
    minTickGap: 5,
    tickSize: 6,
    tickMargin: 2,
    interval: "preserveEnd",
    zIndex: Ki.axis
};

