function TH(e, t) {
    if (e) {
        var r = t ?? e.domain(),
            s = r.map(a => {
                var o;
                return (o = e(a)) !== null && o !== void 0 ? o : 0
            }),
            i = e.range();
        if (!(r.length === 0 || i.length < 2)) return a => {
            var o, u, d = qhe(s, a);
            if (d <= 0) return r[0];
            if (d >= r.length) return r[r.length - 1];
            var h = (o = s[d - 1]) !== null && o !== void 0 ? o : 0,
                m = (u = s[d]) !== null && u !== void 0 ? u : 0;
            return Math.abs(a - h) <= Math.abs(a - m) ? r[d - 1] : r[d]
        }
    }
}

function Khe(e) {
    if (e != null) return "invert" in e && typeof e.invert == "function" ? e.invert.bind(e) : TH(e, void 0)
}

function l5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function K_(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? l5(Object(r), !0).forEach(function(s) {
            Whe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : l5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function Whe(e, t, r) {
    return (t = Jhe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function Jhe(e) {
    var t = Vhe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Vhe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var XS = [0, "auto"],
    Us = {
        allowDataOverflow: !1,
        allowDecimals: !0,
        allowDuplicatedCategory: !0,
        angle: 0,
        dataKey: void 0,
        domain: void 0,
        height: 30,
        hide: !0,
        id: 0,
        includeHidden: !1,
        interval: "preserveEnd",
        minTickGap: 5,
        mirror: !1,
        name: void 0,
        orientation: "bottom",
        padding: {
            left: 0,
            right: 0
        },
        reversed: !1,
        scale: "auto",
        tick: !0,
        tickCount: 5,
        tickFormatter: void 0,
        ticks: void 0,
        type: "category",
        unit: void 0,
        niceTicks: "auto"
    },
    PH = (e, t) => e.cartesianAxis.xAxis[t],
    yc = (e, t) => {
        var r = PH(e, t);
        return r ?? Us
    },
    zs = {
        allowDataOverflow: !1,
        allowDecimals: !0,
        allowDuplicatedCategory: !0,
        angle: 0,
        dataKey: void 0,
        domain: XS,
        hide: !0,
        id: 0,
        includeHidden: !1,
        interval: "preserveEnd",
        minTickGap: 5,
        mirror: !1,
        name: void 0,
        orientation: "left",
        padding: {
            top: 0,
            bottom: 0
        },
        reversed: !1,
        scale: "auto",
        tick: !0,
        tickCount: 5,
        tickFormatter: void 0,
        ticks: void 0,
        type: "number",
        unit: void 0,
        niceTicks: "auto",
        width: Xx
    },
    MH = (e, t) => e.cartesianAxis.yAxis[t],
    bc = (e, t) => {
        var r = MH(e, t);
        return r ?? zs
    },
    Yhe = {
        domain: [0, "auto"],
        includeHidden: !1,
        reversed: !1,
        allowDataOverflow: !1,
        allowDuplicatedCategory: !1,
        dataKey: void 0,
        id: 0,
        name: "",
        range: [64, 64],
        scale: "auto",
        type: "number",
        unit: ""
    },
    aE = (e, t) => {
        var r = e.cartesianAxis.zAxis[t];
        return r ?? Yhe
    },
    Qi = (e, t, r) => {
        switch (t) {
            case "xAxis":
                return yc(e, r);
            case "yAxis":
                return bc(e, r);
            case "zAxis":
                return aE(e, r);
            case "angleAxis":
                return ON(e, r);
            case "radiusAxis":
                return AN(e, r);
            default:
                throw new Error("Unexpected axis type: ".concat(t))
        }
    },
    Xhe = (e, t, r) => {
        switch (t) {
            case "xAxis":
                return yc(e, r);
            case "yAxis":
                return bc(e, r);
            default:
                throw new Error("Unexpected axis type: ".concat(t))
        }
    },
    ag = (e, t, r) => {
        switch (t) {
            case "xAxis":
                return yc(e, r);
            case "yAxis":
                return bc(e, r);
            case "angleAxis":
                return ON(e, r);
            case "radiusAxis":
                return AN(e, r);
            default:
                throw new Error("Unexpected axis type: ".concat(t))
        }
    },
    LH = e => e.graphicalItems.cartesianItems.some(t => t.type === "bar") || e.graphicalItems.polarItems.some(t => t.type === "radialBar");

