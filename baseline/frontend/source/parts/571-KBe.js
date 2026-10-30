function KBe(e) {
    var t = by(e),
        r = 3,
        s = 2;
    if (t != null) {
        var {
            r: i,
            strokeWidth: a
        } = t, o = Number(i), u = Number(a);
        return (Number.isNaN(o) || o < 0) && (o = r), (Number.isNaN(u) || u < 0) && (u = s), {
            r: o,
            strokeWidth: u
        }
    }
    return {
        r,
        strokeWidth: s
    }
}
var WBe = ["id"],
    JBe = ["type", "layout", "connectNulls", "needClip", "shape"],
    VBe = ["activeDot", "animateNewValues", "animationBegin", "animationDuration", "animationEasing", "connectNulls", "dot", "hide", "isAnimationActive", "label", "legendType", "xAxisId", "yAxisId", "id"];

function Mx() {
    return Mx = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, Mx.apply(null, arguments)
}

function lI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function ao(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? lI(Object(r), !0).forEach(function(s) {
            YBe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : lI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function YBe(e, t, r) {
    return (t = XBe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function XBe(e) {
    var t = QBe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function QBe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function NE(e, t) {
    if (e == null) return {};
    var r, s, i = ZBe(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function ZBe(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}
var e_e = e => {
        var {
            dataKey: t,
            name: r,
            stroke: s,
            legendType: i,
            hide: a
        } = e;
        return [{
            inactive: a,
            dataKey: t,
            type: i,
            color: s,
            value: t8(r, t),
            payload: e
        }]
    },
    t_e = p.memo(e => {
        var {
            dataKey: t,
            data: r,
            stroke: s,
            strokeWidth: i,
            fill: a,
            name: o,
            hide: u,
            unit: d,
            tooltipType: h,
            id: m
        } = e, x = {
            dataDefinedOnItem: r,
            getPosition: Rf,
            settings: {
                stroke: s,
                strokeWidth: i,
                fill: a,
                dataKey: t,
                nameKey: void 0,
                name: t8(o, t),
                hide: u,
                type: h,
                color: s,
                unit: d,
                graphicalItemId: m
            }
        };
        return p.createElement(Gge, {
            tooltipEntrySettings: x
        })
    }),
    bz = (e, t) => "".concat(t, "px ").concat(e, "px");

function r_e(e, t) {
    for (var r = e.length % 2 !== 0 ? [...e, 0] : e, s = [], i = 0; i < t; ++i) s.push(...r);
    return s
}
var n_e = (e, t, r) => {
    var s = r.reduce((g, B) => g + B, 0);
    if (!s) return bz(t, e);
    for (var i = Math.floor(e / s), a = e % s, o = [], u = 0, d = 0; u < r.length; d += (h = r[u]) !== null && h !== void 0 ? h : 0, ++u) {
        var h, m = r[u];
        if (m != null && d + m > a) {
            o = [...r.slice(0, u), a - d];
            break
        }
    }
    var x = o.length % 2 === 0 ? [0, t] : [t];
    return [...r_e(r, i), ...o, ...x].map(g => "".concat(g, "px")).join(", ")
};

