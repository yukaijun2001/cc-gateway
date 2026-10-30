function f_e(e) {
    var t = va(e, Cz),
        r = Ba();
    return p.createElement(Yge, {
        id: t.id,
        type: "line"
    }, s => p.createElement(p.Fragment, null, p.createElement(qge, {
        legendPayload: e_e(t)
    }), p.createElement(t_e, {
        dataKey: t.dataKey,
        data: t.data,
        stroke: t.stroke,
        strokeWidth: t.strokeWidth,
        fill: t.fill,
        name: t.name,
        hide: t.hide,
        unit: t.unit,
        tooltipType: t.tooltipType,
        id: s
    }), p.createElement(nve, {
        type: "line",
        id: s,
        data: t.data,
        xAxisId: t.xAxisId,
        yAxisId: t.yAxisId,
        zAxisId: 0,
        dataKey: t.dataKey,
        hide: t.hide,
        isPanorama: r
    }), p.createElement(d_e, Mx({}, t, {
        id: s
    }))))
}
var wz = p.memo(f_e, qy);
wz.displayName = "Line";
var m_e = ["domain", "range"],
    p_e = ["domain", "range"];

function cI(e, t) {
    if (e == null) return {};
    var r, s, i = x_e(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function x_e(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

function uI(e, t) {
    return e === t ? !0 : Array.isArray(e) && e.length === 2 && Array.isArray(t) && t.length === 2 ? e[0] === t[0] && e[1] === t[1] : !1
}

function jz(e, t) {
    if (e === t) return !0;
    var {
        domain: r,
        range: s
    } = e, i = cI(e, m_e), {
        domain: a,
        range: o
    } = t, u = cI(t, p_e);
    return !uI(r, a) || !uI(s, o) ? !1 : qy(i, u)
}
var g_e = ["type"],
    v_e = ["dangerouslySetInnerHTML", "ticks", "scale"],
    B_e = ["id", "scale"];

function rk() {
    return rk = Object.assign ? Object.assign.bind() : function(e) {
        for (var t = 1; t < arguments.length; t++) {
            var r = arguments[t];
            for (var s in r)({}).hasOwnProperty.call(r, s) && (e[s] = r[s])
        }
        return e
    }, rk.apply(null, arguments)
}

function dI(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function hI(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? dI(Object(r), !0).forEach(function(s) {
            __e(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : dI(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function __e(e, t, r) {
    return (t = y_e(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function y_e(e) {
    var t = b_e(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function b_e(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function nk(e, t) {
    if (e == null) return {};
    var r, s, i = C_e(e, t);
    if (Object.getOwnPropertySymbols) {
        var a = Object.getOwnPropertySymbols(e);
        for (s = 0; s < a.length; s++) r = a[s], t.indexOf(r) === -1 && {}.propertyIsEnumerable.call(e, r) && (i[r] = e[r])
    }
    return i
}

function C_e(e, t) {
    if (e == null) return {};
    var r = {};
    for (var s in e)
        if ({}.hasOwnProperty.call(e, s)) {
            if (t.indexOf(s) !== -1) continue;
            r[s] = e[s]
        } return r
}

