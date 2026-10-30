function oL(e) {
    var {
        tooltipEntrySettings: t,
        dataKey: r,
        payload: s,
        value: i,
        name: a
    } = e;
    return af(af({}, t), {}, {
        dataKey: r,
        payload: s,
        value: i,
        name: a
    })
}

function t8(e, t) {
    if (e) return String(e);
    if (typeof t == "string") return t
}
var dle = (e, t) => {
        if (t === "horizontal") return e.relativeX;
        if (t === "vertical") return e.relativeY
    },
    hle = (e, t) => t === "centric" ? e.angle : e.radius,
    vc = e => e.layout.width,
    Bc = e => e.layout.height,
    fle = e => e.layout.scale,
    r8 = e => e.layout.margin,
    Ry = Ee(e => e.cartesianAxis.xAxis, e => Object.values(e)),
    Iy = Ee(e => e.cartesianAxis.yAxis, e => Object.values(e)),
    mle = "data-recharts-item-index",
    ple = "data-recharts-item-id",
    Xx = 60;

function cL(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function lB(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? cL(Object(r), !0).forEach(function(s) {
            xle(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : cL(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function xle(e, t, r) {
    return (t = gle(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function gle(e) {
    var t = vle(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function vle(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var Ble = e => e.brush.height;

function _le(e) {
    var t = Iy(e);
    return t.reduce((r, s) => {
        if (s.orientation === "left" && !s.mirror && !s.hide) {
            var i = typeof s.width == "number" ? s.width : Xx;
            return r + i
        }
        return r
    }, 0)
}

function yle(e) {
    var t = Iy(e);
    return t.reduce((r, s) => {
        if (s.orientation === "right" && !s.mirror && !s.hide) {
            var i = typeof s.width == "number" ? s.width : Xx;
            return r + i
        }
        return r
    }, 0)
}

function ble(e) {
    var t = Ry(e);
    return t.reduce((r, s) => s.orientation === "top" && !s.mirror && !s.hide ? r + s.height : r, 0)
}

function Cle(e) {
    var t = Ry(e);
    return t.reduce((r, s) => s.orientation === "bottom" && !s.mirror && !s.hide ? r + s.height : r, 0)
}
var ji = Ee([vc, Bc, r8, Ble, _le, yle, ble, Cle, b$, Xie], (e, t, r, s, i, a, o, u, d, h) => {
        var m = {
                left: (r.left || 0) + i,
                right: (r.right || 0) + a
            },
            x = {
                top: (r.top || 0) + o,
                bottom: (r.bottom || 0) + u
            },
            g = lB(lB({}, x), m),
            B = g.bottom;
        g.bottom += s, g = nle(g, d, h);
        var _ = e - g.left - g.right,
            b = t - g.top - g.bottom;
        return lB(lB({
            brushBottom: B
        }, g), {}, {
            width: Math.max(_, 0),
            height: Math.max(b, 0)
        })
    }),
    wle = Ee(ji, e => ({
        x: e.left,
        y: e.top,
        width: e.width,
        height: e.height
    })),
    n8 = Ee(vc, Bc, (e, t) => ({
        x: 0,
        y: 0,
        width: e,
        height: t
    })),
    jle = p.createContext(null),
    Ba = () => p.useContext(jle) != null,
    Fy = e => e.brush,
    $y = Ee([Fy, ji, r8], (e, t, r) => ({
        height: e.height,
        x: Mt(e.x) ? e.x : t.left,
        y: Mt(e.y) ? e.y : t.top + t.height + t.brushBottom - ((r == null ? void 0 : r.bottom) || 0),
        width: Mt(e.width) ? e.width : t.width
    })),
    cw = {},
    uw = {},
    dw = {},
    uL;

