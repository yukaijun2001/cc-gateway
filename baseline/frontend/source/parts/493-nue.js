function nue(e) {
    if (!e || typeof e != "object") throw Error(bl + "Object expected");
    var t, r, s, i = ["precision", 1, Ff, "rounding", 0, 8, "toExpNeg", -1 / 0, 0, "toExpPos", 0, 1 / 0];
    for (t = 0; t < i.length; t += 3)
        if ((s = e[r = i[t]]) !== void 0)
            if ($f(s) === s && s >= i[t + 1] && s <= i[t + 2]) this[r] = s;
            else throw Error(Sd + r + ": " + s);
    if ((s = e[r = "LN10"]) !== void 0)
        if (s == Math.LN10) this[r] = new this(s);
        else throw Error(Sd + r + ": " + s);
    return this
}
var SN = R8(tue);
Pa = new SN(1);
const Rr = SN;

function I8(e) {
    var t;
    return e === 0 ? t = 1 : t = Math.floor(new Rr(e).abs().log(10).toNumber()) + 1, t
}

function F8(e, t, r) {
    for (var s = new Rr(e), i = 0, a = []; s.lt(t) && i < 1e5;) a.push(s.toNumber()), s = s.add(r), i++;
    return a
}
var $8 = e => {
        var [t, r] = e, [s, i] = [t, r];
        return t > r && ([s, i] = [r, t]), [s, i]
    },
    kN = (e, t, r) => {
        if (e.lte(0)) return new Rr(0);
        var s = I8(e.toNumber()),
            i = new Rr(10).pow(s),
            a = e.div(i),
            o = s !== 1 ? .05 : .1,
            u = new Rr(Math.ceil(a.div(o).toNumber())).add(r).mul(o),
            d = u.mul(i);
        return t ? new Rr(d.toNumber()) : new Rr(Math.ceil(d.toNumber()))
    },
    H8 = (e, t, r) => {
        var s;
        if (e.lte(0)) return new Rr(0);
        var i = [1, 2, 2.5, 5],
            a = e.toNumber(),
            o = Math.floor(new Rr(a).abs().log(10).toNumber()),
            u = new Rr(10).pow(o),
            d = e.div(u).toNumber(),
            h = i.findIndex(B => B >= d - 1e-10);
        if (h === -1 && (u = u.mul(10), h = 0), h += r, h >= i.length) {
            var m = Math.floor(h / i.length);
            h %= i.length, u = u.mul(new Rr(10).pow(m))
        }
        var x = (s = i[h]) !== null && s !== void 0 ? s : 1,
            g = new Rr(x).mul(u);
        return t ? g : new Rr(Math.ceil(g.toNumber()))
    },
    sue = (e, t, r) => {
        var s = new Rr(1),
            i = new Rr(e);
        if (!i.isint() && r) {
            var a = Math.abs(e);
            a < 1 ? (s = new Rr(10).pow(I8(e) - 1), i = new Rr(Math.floor(i.div(s).toNumber())).mul(s)) : a > 1 && (i = new Rr(Math.floor(e)))
        } else e === 0 ? i = new Rr(Math.floor((t - 1) / 2)) : r || (i = new Rr(Math.floor(e)));
        for (var o = Math.floor((t - 1) / 2), u = [], d = 0; d < t; d++) u.push(i.add(new Rr(d - o).mul(s)).toNumber());
        return u
    },
    U8 = function(t, r, s, i) {
        var a = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : 0,
            o = arguments.length > 5 && arguments[5] !== void 0 ? arguments[5] : kN;
        if (!Number.isFinite((r - t) / (s - 1))) return {
            step: new Rr(0),
            tickMin: new Rr(0),
            tickMax: new Rr(0)
        };
        var u = o(new Rr(r).sub(t).div(s - 1), i, a),
            d;
        t <= 0 && r >= 0 ? d = new Rr(0) : (d = new Rr(t).add(r).div(2), d = d.sub(new Rr(d).mod(u)));
        var h = Math.ceil(d.sub(t).div(u).toNumber()),
            m = Math.ceil(new Rr(r).sub(d).div(u).toNumber()),
            x = h + m + 1;
        return x > s ? U8(t, r, s, i, a + 1, o) : (x < s && (m = r > 0 ? m + (s - x) : m, h = r > 0 ? h : h + (s - x)), {
            step: u,
            tickMin: d.sub(new Rr(h).mul(u)),
            tickMax: d.add(new Rr(m).mul(u))
        })
    },
    vR = function(t) {
        var [r, s] = t, i = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 6, a = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : !0, o = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "auto", u = Math.max(i, 2), [d, h] = $8([r, s]);
        if (d === -1 / 0 || h === 1 / 0) {
            var m = h === 1 / 0 ? [d, ...Array(i - 1).fill(1 / 0)] : [...Array(i - 1).fill(-1 / 0), h];
            return r > s ? m.reverse() : m
        }
        if (d === h) return sue(d, i, a);
        var x = o === "snap125" ? H8 : kN,
            {
                step: g,
                tickMin: B,
                tickMax: _
            } = U8(d, h, u, a, 0, x),
            b = F8(B, _.add(new Rr(.1).mul(g)), g);
        return r > s ? b.reverse() : b
    },
    BR = function(t, r) {
        var [s, i] = t, a = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : !0, o = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "auto", [u, d] = $8([s, i]);
        if (u === -1 / 0 || d === 1 / 0) return [s, i];
        if (u === d) return [u];
        var h = o === "snap125" ? H8 : kN,
            m = Math.max(r, 2),
            x = h(new Rr(d).sub(u).div(m - 1), a, 0),
            g = [...F8(new Rr(u), new Rr(d), x), d];
        return a === !1 && (g = g.map(B => Math.round(B))), s > i ? g.reverse() : g
    },
    iue = e => e.rootProps.barCategoryGap,
    Ky = e => e.rootProps.stackOffset,
    z8 = e => e.rootProps.reverseStackOrder,
    NN = e => e.options.chartName,
    EN = e => e.rootProps.syncId,
    G8 = e => e.rootProps.syncMethod,
    DN = e => e.options.eventEmitter,
    Ki = {
        grid: -100,
        barBackground: -50,
        area: 100,
        cursorRectangle: 200,
        bar: 300,
        line: 400,
        axis: 500,
        scatter: 600,
        activeBar: 1e3,
        cursorLine: 1100,
        activeDot: 1200,
        label: 2e3
    },
    Qu = {
        allowDecimals: !1,
        allowDataOverflow: !1,
        angleAxisId: 0,
        reversed: !1,
        scale: "auto",
        tick: !0,
        type: "auto"
    },
    eo = {
        allowDataOverflow: !1,
        allowDecimals: !1,
        allowDuplicatedCategory: !0,
        includeHidden: !1,
        radiusAxisId: 0,
        reversed: !1,
        scale: "auto",
        tick: !0,
        tickCount: 5,
        type: "auto"
    },
    Wy = (e, t) => {
        if (!(!e || !t)) return e != null && e.reversed ? [t[1], t[0]] : t
    };

function Jy(e, t, r) {
    if (r !== "auto") return r;
    if (e != null) return gc(e, t) ? "category" : "number"
}

function _R(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function M_(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? _R(Object(r), !0).forEach(function(s) {
            aue(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : _R(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function aue(e, t, r) {
    return (t = lue(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function lue(e) {
    var t = oue(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function oue(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var yR = {
        allowDataOverflow: Qu.allowDataOverflow,
        allowDecimals: Qu.allowDecimals,
        allowDuplicatedCategory: !1,
        dataKey: void 0,
        domain: void 0,
        id: Qu.angleAxisId,
        includeHidden: !1,
        name: void 0,
        reversed: Qu.reversed,
        scale: Qu.scale,
        tick: Qu.tick,
        tickCount: void 0,
        ticks: void 0,
        type: Qu.type,
        unit: void 0,
        niceTicks: "auto"
    },
    bR = {
        allowDataOverflow: eo.allowDataOverflow,
        allowDecimals: eo.allowDecimals,
        allowDuplicatedCategory: eo.allowDuplicatedCategory,
        dataKey: void 0,
        domain: void 0,
        id: eo.radiusAxisId,
        includeHidden: eo.includeHidden,
        name: void 0,
        reversed: eo.reversed,
        scale: eo.scale,
        tick: eo.tick,
        tickCount: eo.tickCount,
        ticks: void 0,
        type: eo.type,
        unit: void 0,
        niceTicks: "auto"
    },
    cue = (e, t) => {
        if (t != null) return e.polarAxis.angleAxis[t]
    },
    ON = Ee([cue, d8], (e, t) => {
        var r;
        if (e != null) return e;
        var s = (r = Jy(t, "angleAxis", yR.type)) !== null && r !== void 0 ? r : "category";
        return M_(M_({}, yR), {}, {
            type: s
        })
    }),
    uue = (e, t) => e.polarAxis.radiusAxis[t],
    AN = Ee([uue, d8], (e, t) => {
        var r;
        if (e != null) return e;
        var s = (r = Jy(t, "radiusAxis", bR.type)) !== null && r !== void 0 ? r : "category";
        return M_(M_({}, bR), {}, {
            type: s
        })
    }),
    Vy = e => e.polarOptions,
    TN = Ee([vc, Bc, ji], Rce),
    q8 = Ee([Vy, TN], (e, t) => {
        if (e != null) return ku(e.innerRadius, t, 0)
    }),
    K8 = Ee([Vy, TN], (e, t) => {
        if (e != null) return ku(e.outerRadius, t, t * .8)
    }),
    due = e => {
        if (e == null) return [0, 0];
        var {
            startAngle: t,
            endAngle: r
        } = e;
        return [t, r]
    },
    W8 = Ee([Vy], due);
Ee([ON, W8], Wy);
var J8 = Ee([TN, q8, K8], (e, t, r) => {
    if (!(e == null || t == null || r == null)) return [t, r]
});
Ee([AN, J8], Wy);
var V8 = Ee([Yn, Vy, q8, K8, vc, Bc], (e, t, r, s, i, a) => {
        if (!(e !== "centric" && e !== "radial" || t == null || r == null || s == null)) {
            var {
                cx: o,
                cy: u,
                startAngle: d,
                endAngle: h
            } = t;
            return {
                cx: ku(o, i, i / 2),
                cy: ku(u, a, a / 2),
                innerRadius: r,
                outerRadius: s,
                startAngle: d,
                endAngle: h,
                clockWise: !1
            }
        }
    }),
    oi = (e, t) => t,
    Yy = (e, t, r) => r;

function Y8(e) {
    return e == null ? void 0 : e.id
}

