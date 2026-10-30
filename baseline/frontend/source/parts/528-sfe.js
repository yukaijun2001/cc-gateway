function sfe(e, t, r) {
    if (!r) return [];
    if (!r.length) return [];
    var s;
    if (typeof t == "number" && !cc(t)) s = t;
    else if (Array.isArray(t)) {
        var i = Co(t);
        i.length > 0 && (s = Math.max(...i))
    }
    return s == null ? [] : Co(r.flatMap(a => {
        var o = ni(e, a.dataKey),
            u, d;
        if (Array.isArray(o) ? [u, d] = o : u = d = o, !(!Jr(u) || !Jr(d))) return [s - u, s + d]
    }))
}
var Js = e => {
        var t = ci(e),
            r = Hf(e);
        return ag(e, t, r)
    },
    kf = Ee([Js], e => e == null ? void 0 : e.dataKey),
    ife = Ee([$H, tg, Js], X8),
    WH = (e, t, r, s) => {
        var i = {},
            a = t.reduce((o, u) => {
                if (u.stackId == null) return o;
                var d = o[u.stackId];
                return d == null && (d = []), d.push(u), o[u.stackId] = d, o
            }, i);
        return Object.fromEntries(Object.entries(a).map(o => {
            var [u, d] = o, h = s ? [...d].reverse() : d, m = h.map(Y8);
            return [u, {
                stackedData: lle(e, m, r),
                graphicalItems: h
            }]
        }))
    },
    afe = Ee([ife, $H, Ky, z8], WH),
    JH = (e, t, r, s) => {
        var {
            dataStartIndex: i,
            dataEndIndex: a
        } = t;
        if (s == null && r !== "zAxis") {
            var o = ule(e, i, a);
            if (!(o != null && o[0] === 0 && o[1] === 0)) return o
        }
    },
    lfe = Ee([Qi], e => e.allowDataOverflow),
    oE = e => {
        var t;
        if (e == null || !("domain" in e)) return XS;
        if (e.domain != null) return e.domain;
        if ("ticks" in e && e.ticks != null) {
            if (e.type === "number") {
                var r = Co(e.ticks);
                return [Math.min(...r), Math.max(...r)]
            }
            if (e.type === "category") return e.ticks.map(String)
        }
        return (t = e == null ? void 0 : e.domain) !== null && t !== void 0 ? t : XS
    },
    VH = Ee([Qi], oE),
    YH = Ee([VH, lfe], A8),
    ofe = Ee([afe, wo, oi, YH], JH, {
        memoizeOptions: {
            resultEqualityCheck: Xy
        }
    }),
    cE = e => e.errorBars,
    cfe = (e, t, r) => e.flatMap(s => t[s.id]).filter(Boolean).filter(s => KH(r, s)),
    W_ = function() {
        for (var t = arguments.length, r = new Array(t), s = 0; s < t; s++) r[s] = arguments[s];
        var i = r.filter(Boolean);
        if (i.length !== 0) {
            var a = i.flat(),
                o = Math.min(...a),
                u = Math.max(...a);
            return [o, u]
        }
    },
    XH = function(t, r, s, i, a) {
        var o = arguments.length > 5 && arguments[5] !== void 0 ? arguments[5] : [],
            u, d;
        if (s.length > 0 && s.forEach(h => {
                var m, x = h.data != null ? [...h.data] : o,
                    g = (m = i[h.id]) === null || m === void 0 ? void 0 : m.filter(B => KH(a, B));
                x.forEach(B => {
                    var _, b = ni(B, (_ = r.dataKey) !== null && _ !== void 0 ? _ : h.dataKey),
                        y = sfe(B, b, g);
                    if (y.length >= 2) {
                        var j = Math.min(...y),
                            k = Math.max(...y);
                        (u == null || j < u) && (u = j), (d == null || k > d) && (d = k)
                    }
                    var D = o5(b);
                    D != null && (u = u == null ? D[0] : Math.min(u, D[0]), d = d == null ? D[1] : Math.max(d, D[1]))
                })
            }), (r == null ? void 0 : r.dataKey) != null && s.length === 0 && t.forEach(h => {
                var m = o5(ni(h, r.dataKey));
                m != null && (u = u == null ? m[0] : Math.min(u, m[0]), d = d == null ? m[1] : Math.max(d, m[1]))
            }), Jr(u) && Jr(d)) return [u, d]
    },
    ufe = Ee([lE, Qi, Zhe, cE, oi, Qce], XH, {
        memoizeOptions: {
            resultEqualityCheck: Xy
        }
    });

function dfe(e) {
    var {
        value: t
    } = e;
    if (_o(t) || t instanceof Date) return t
}
var hfe = (e, t, r) => {
        var s = e.map(dfe).filter(i => i != null);
        return r && (t.dataKey == null || t.allowDuplicatedCategory && i$(s)) ? D8(0, e.length) : t.allowDuplicatedCategory ? s : Array.from(new Set(s))
    },
    QH = e => e.referenceElements.dots,
    Gf = (e, t, r) => e.filter(s => s.ifOverflow === "extendDomain").filter(s => t === "xAxis" ? s.xAxisId === r : s.yAxisId === r),
    ffe = Ee([QH, oi, Yy], Gf),
    ZH = e => e.referenceElements.areas,
    mfe = Ee([ZH, oi, Yy], Gf),
    eU = e => e.referenceElements.lines,
    pfe = Ee([eU, oi, Yy], Gf),
    tU = (e, t) => {
        if (e != null) {
            var r = Co(e.map(s => t === "xAxis" ? s.x : s.y));
            if (r.length !== 0) return [Math.min(...r), Math.max(...r)]
        }
    },
    xfe = Ee(ffe, oi, tU),
    rU = (e, t) => {
        if (e != null) {
            var r = Co(e.flatMap(s => [t === "xAxis" ? s.x1 : s.y1, t === "xAxis" ? s.x2 : s.y2]));
            if (r.length !== 0) return [Math.min(...r), Math.max(...r)]
        }
    },
    gfe = Ee([mfe, oi], rU);

function vfe(e) {
    var t;
    if (e.x != null) return Co([e.x]);
    var r = (t = e.segment) === null || t === void 0 ? void 0 : t.map(s => s.x);
    return r == null || r.length === 0 ? [] : Co(r)
}

function Bfe(e) {
    var t;
    if (e.y != null) return Co([e.y]);
    var r = (t = e.segment) === null || t === void 0 ? void 0 : t.map(s => s.y);
    return r == null || r.length === 0 ? [] : Co(r)
}
var nU = (e, t) => {
        if (e != null) {
            var r = e.flatMap(s => t === "xAxis" ? vfe(s) : Bfe(s));
            if (r.length !== 0) return [Math.min(...r), Math.max(...r)]
        }
    },
    _fe = Ee([pfe, oi], nU),
    yfe = Ee(xfe, _fe, gfe, (e, t, r) => W_(e, r, t)),
    sU = (e, t, r, s, i, a, o, u) => {
        if (r != null) return r;
        var d = o === "vertical" && u === "xAxis" || o === "horizontal" && u === "yAxis",
            h = d ? W_(s, a, i) : W_(a, i);
        return eue(t, h, e.allowDataOverflow)
    },
    bfe = Ee([Qi, VH, YH, ofe, ufe, yfe, Yn, oi], sU, {
        memoizeOptions: {
            resultEqualityCheck: Xy
        }
    }),
    Cfe = [0, 1],
    iU = (e, t, r, s, i, a, o) => {
        if (!((e == null || r == null || r.length === 0) && o === void 0)) {
            var {
                dataKey: u,
                type: d
            } = e, h = gc(t, a);
            if (h && u == null) {
                var m;
                return D8(0, (m = r == null ? void 0 : r.length) !== null && m !== void 0 ? m : 0)
            }
            return d === "category" ? hfe(s, e, h) : i === "expand" && !h ? Cfe : o
        }
    },
    uE = Ee([Qi, Yn, lE, lg, Ky, oi, bfe], iU),
    qf = Ee([Qi, LH, NN], AH),
    aU = (e, t, r) => {
        var {
            niceTicks: s
        } = t;
        if (s !== "none") {
            var i = oE(t),
                a = Array.isArray(i) && (i[0] === "auto" || i[1] === "auto");
            if ((s === "snap125" || s === "adaptive") && t != null && t.tickCount && po(e)) {
                if (a) return vR(e, t.tickCount, t.allowDecimals, s);
                if (t.type === "number") return BR(e, t.tickCount, t.allowDecimals, s)
            }
            if (s === "auto" && r === "linear" && t != null && t.tickCount) {
                if (a && po(e)) return vR(e, t.tickCount, t.allowDecimals, "adaptive");
                if (t.type === "number" && po(e)) return BR(e, t.tickCount, t.allowDecimals, "adaptive")
            }
        }
    },
    dE = Ee([uE, ag, qf], aU),
    lU = (e, t, r, s) => {
        if (s !== "angleAxis" && (e == null ? void 0 : e.type) === "number" && po(t) && Array.isArray(r) && r.length > 0) {
            var i, a, o = t[0],
                u = (i = r[0]) !== null && i !== void 0 ? i : 0,
                d = t[1],
                h = (a = r[r.length - 1]) !== null && a !== void 0 ? a : 0;
            return [Math.min(o, u), Math.max(d, h)]
        }
        return t
    },
    wfe = Ee([Qi, uE, dE, oi], lU),
    jfe = Ee(lg, Qi, (e, t) => {
        if (!(!t || t.type !== "number")) {
            var r = 1 / 0,
                s = Array.from(Co(e.map(x => x.value))).sort((x, g) => x - g),
                i = s[0],
                a = s[s.length - 1];
            if (i == null || a == null) return 1 / 0;
            var o = a - i;
            if (o === 0) return 1 / 0;
            for (var u = 0; u < s.length - 1; u++) {
                var d = s[u],
                    h = s[u + 1];
                if (!(d == null || h == null)) {
                    var m = h - d;
                    r = Math.min(r, m)
                }
            }
            return r / o
        }
    }),
    oU = Ee(jfe, Yn, iue, ji, (e, t, r, s, i) => i, (e, t, r, s, i) => {
        if (!Jr(e)) return 0;
        var a = t === "vertical" ? s.height : s.width;
        if (i === "gap") return e * a / 2;
        if (i === "no-gap") {
            var o = ku(r, e * a),
                u = e * a / 2;
            return u - o - (u - o) / a * o
        }
        return 0
    }),
    Sfe = (e, t, r) => {
        var s = yc(e, t);
        return s == null || typeof s.padding != "string" ? 0 : oU(e, "xAxis", t, r, s.padding)
    },
    kfe = (e, t, r) => {
        var s = bc(e, t);
        return s == null || typeof s.padding != "string" ? 0 : oU(e, "yAxis", t, r, s.padding)
    },
    Nfe = Ee(yc, Sfe, (e, t) => {
        var r, s;
        if (e == null) return {
            left: 0,
            right: 0
        };
        var {
            padding: i
        } = e;
        return typeof i == "string" ? {
            left: t,
            right: t
        } : {
            left: ((r = i.left) !== null && r !== void 0 ? r : 0) + t,
            right: ((s = i.right) !== null && s !== void 0 ? s : 0) + t
        }
    }),
    Efe = Ee(bc, kfe, (e, t) => {
        var r, s;
        if (e == null) return {
            top: 0,
            bottom: 0
        };
        var {
            padding: i
        } = e;
        return typeof i == "string" ? {
            top: t,
            bottom: t
        } : {
            top: ((r = i.top) !== null && r !== void 0 ? r : 0) + t,
            bottom: ((s = i.bottom) !== null && s !== void 0 ? s : 0) + t
        }
    }),
    Dfe = Ee([ji, Nfe, $y, Fy, (e, t, r) => r], (e, t, r, s, i) => {
        var {
            padding: a
        } = s;
        return i ? [a.left, r.width - a.right] : [e.left + t.left, e.left + e.width - t.right]
    }),
    Ofe = Ee([ji, Yn, Efe, $y, Fy, (e, t, r) => r], (e, t, r, s, i, a) => {
        var {
            padding: o
        } = i;
        return a ? [s.height - o.bottom, o.top] : t === "horizontal" ? [e.top + e.height - r.bottom, e.top + r.top] : [e.top + r.top, e.top + e.height - r.bottom]
    }),
    og = (e, t, r, s) => {
        var i;
        switch (t) {
            case "xAxis":
                return Dfe(e, r, s);
            case "yAxis":
                return Ofe(e, r, s);
            case "zAxis":
                return (i = aE(e, r)) === null || i === void 0 ? void 0 : i.range;
            case "angleAxis":
                return W8(e);
            case "radiusAxis":
                return J8(e, r);
            default:
                return
        }
    },
    cU = Ee([Qi, og], Wy),
    Afe = Ee([qf, wfe], fue),
    hE = Ee([Qi, qf, Afe, cU], iE),
    uU = (e, t, r, s) => {
        if (!(r == null || r.dataKey == null)) {
            var {
                type: i,
                scale: a
            } = r, o = gc(e, s);
            if (o && (i === "number" || a !== "auto")) return t.map(u => u.value)
        }
    },
    fE = Ee([Yn, lg, ag, oi], uU),
    ib = Ee([hE], MN);
Ee([hE], Khe);
Ee([hE, nfe], TH);
Ee([zf, cE, oi], cfe);

function dU(e, t) {
    return e.id < t.id ? -1 : e.id > t.id ? 1 : 0
}
var ab = (e, t) => t,
    lb = (e, t, r) => r,
    Tfe = Ee(Ry, ab, lb, (e, t, r) => e.filter(s => s.orientation === t).filter(s => s.mirror === r).sort(dU)),
    Pfe = Ee(Iy, ab, lb, (e, t, r) => e.filter(s => s.orientation === t).filter(s => s.mirror === r).sort(dU)),
    hU = (e, t) => ({
        width: e.width,
        height: t.height
    }),
    Mfe = (e, t) => {
        var r = typeof t.width == "number" ? t.width : Xx;
        return {
            width: r,
            height: e.height
        }
    },
    Lfe = Ee(ji, yc, hU),
    Rfe = (e, t, r) => {
        switch (t) {
            case "top":
                return e.top;
            case "bottom":
                return r - e.bottom;
            default:
                return 0
        }
    },
    Ife = (e, t, r) => {
        switch (t) {
            case "left":
                return e.left;
            case "right":
                return r - e.right;
            default:
                return 0
        }
    },
    Ffe = Ee(Bc, ji, Tfe, ab, lb, (e, t, r, s, i) => {
        var a = {},
            o;
        return r.forEach(u => {
            var d = hU(t, u);
            o == null && (o = Rfe(t, s, e));
            var h = s === "top" && !i || s === "bottom" && i;
            a[u.id] = o - Number(h) * d.height, o += (h ? -1 : 1) * d.height
        }), a
    }),
    $fe = Ee(vc, ji, Pfe, ab, lb, (e, t, r, s, i) => {
        var a = {},
            o;
        return r.forEach(u => {
            var d = Mfe(t, u);
            o == null && (o = Ife(t, s, e));
            var h = s === "left" && !i || s === "right" && i;
            a[u.id] = o - Number(h) * d.width, o += (h ? -1 : 1) * d.width
        }), a
    }),
    Hfe = (e, t) => {
        var r = yc(e, t);
        if (r != null) return Ffe(e, r.orientation, r.mirror)
    },
    Ufe = Ee([ji, yc, Hfe, (e, t) => t], (e, t, r, s) => {
        if (t != null) {
            var i = r == null ? void 0 : r[s];
            return i == null ? {
                x: e.left,
                y: 0
            } : {
                x: e.left,
                y: i
            }
        }
    }),
    zfe = (e, t) => {
        var r = bc(e, t);
        if (r != null) return $fe(e, r.orientation, r.mirror)
    },
    Gfe = Ee([ji, bc, zfe, (e, t) => t], (e, t, r, s) => {
        if (t != null) {
            var i = r == null ? void 0 : r[s];
            return i == null ? {
                x: 0,
                y: e.top
            } : {
                x: i,
                y: e.top
            }
        }
    }),
    qfe = Ee(ji, bc, (e, t) => {
        var r = typeof t.width == "number" ? t.width : Xx;
        return {
            width: r,
            height: e.height
        }
    }),
    fU = (e, t, r, s) => {
        if (r != null) {
            var {
                allowDuplicatedCategory: i,
                type: a,
                dataKey: o
            } = r, u = gc(e, s), d = t.map(m => m.value), h = d.filter(m => m != null);
            if (o && u && a === "category" && i && i$(h)) return d
        }
    },
    mE = Ee([Yn, lg, Qi, oi], fU),
    c5 = Ee([Yn, Xhe, qf, ib, mE, fE, og, dE, oi], (e, t, r, s, i, a, o, u, d) => {
        if (t != null) {
            var h = gc(e, d);
            return {
                angle: t.angle,
                interval: t.interval,
                minTickGap: t.minTickGap,
                orientation: t.orientation,
                tick: t.tick,
                tickCount: t.tickCount,
                tickFormatter: t.tickFormatter,
                ticks: t.ticks,
                type: t.type,
                unit: t.unit,
                axisType: d,
                categoricalDomain: a,
                duplicateDomain: i,
                isCategorical: h,
                niceTicks: u,
                range: o,
                realScaleType: r,
                scale: s
            }
        }
    }),
    Kfe = (e, t, r, s, i, a, o, u, d) => {
        if (!(t == null || s == null)) {
            var h = gc(e, d),
                {
                    type: m,
                    ticks: x,
                    tickCount: g
                } = t,
                B = r === "scaleBand" && typeof s.bandwidth == "function" ? s.bandwidth() / 2 : 2,
                _ = m === "category" && s.bandwidth ? s.bandwidth() / B : 0;
            _ = d === "angleAxis" && a != null && a.length >= 2 ? xl(a[0] - a[1]) * 2 * _ : _;
            var b = x || i;
            return b ? b.map((y, j) => {
                var k = o ? o.indexOf(y) : y,
                    D = s.map(k);
                return Jr(D) ? {
                    index: j,
                    coordinate: D + _,
                    value: y,
                    offset: _
                } : null
            }).filter(pa) : h && u ? u.map((y, j) => {
                var k = s.map(y);
                return Jr(k) ? {
                    coordinate: k + _,
                    value: y,
                    index: j,
                    offset: _
                } : null
            }).filter(pa) : s.ticks ? s.ticks(g).map((y, j) => {
                var k = s.map(y);
                return Jr(k) ? {
                    coordinate: k + _,
                    value: y,
                    index: j,
                    offset: _
                } : null
            }).filter(pa) : s.domain().map((y, j) => {
                var k = s.map(y);
                return Jr(k) ? {
                    coordinate: k + _,
                    value: o ? o[y] : y,
                    index: j,
                    offset: _
                } : null
            }).filter(pa)
        }
    },
    mU = Ee([Yn, ag, qf, ib, dE, og, mE, fE, oi], Kfe),
    Wfe = (e, t, r, s, i, a, o) => {
        if (!(t == null || r == null || s == null || s[0] === s[1])) {
            var u = gc(e, o),
                {
                    tickCount: d
                } = t,
                h = 0;
            return h = o === "angleAxis" && (s == null ? void 0 : s.length) >= 2 ? xl(s[0] - s[1]) * 2 * h : h, u && a ? a.map((m, x) => {
                var g = r.map(m);
                return Jr(g) ? {
                    coordinate: g + h,
                    value: m,
                    index: x,
                    offset: h
                } : null
            }).filter(pa) : r.ticks ? r.ticks(d).map((m, x) => {
                var g = r.map(m);
                return Jr(g) ? {
                    coordinate: g + h,
                    value: m,
                    index: x,
                    offset: h
                } : null
            }).filter(pa) : r.domain().map((m, x) => {
                var g = r.map(m);
                return Jr(g) ? {
                    coordinate: g + h,
                    value: i ? i[m] : m,
                    index: x,
                    offset: h
                } : null
            }).filter(pa)
        }
    },
    pU = Ee([Yn, ag, ib, og, mE, fE, oi], Wfe),
    xU = Ee(Qi, ib, (e, t) => {
        if (!(e == null || t == null)) return K_(K_({}, e), {}, {
            scale: t
        })
    }),
    Jfe = Ee([Qi, qf, uE, cU], iE),
    Vfe = Ee([Jfe], MN);
Ee((e, t, r) => aE(e, r), Vfe, (e, t) => {
    if (!(e == null || t == null)) return K_(K_({}, e), {}, {
        scale: t
    })
});
var Yfe = Ee([Yn, Ry, Iy], (e, t, r) => {
        switch (e) {
            case "horizontal":
                return t.some(s => s.reversed) ? "right-to-left" : "left-to-right";
            case "vertical":
                return r.some(s => s.reversed) ? "bottom-to-top" : "top-to-bottom";
            case "centric":
            case "radial":
                return "left-to-right";
            default:
                return
        }
    }),
    Xfe = (e, t, r) => {
        var s;
        return (s = e.renderedTicks[t]) === null || s === void 0 ? void 0 : s[r]
    };
Ee([Xfe], e => {
    if (!(!e || e.length === 0)) return t => {
        var r, s = 1 / 0,
            i = e[0];
        for (var a of e) {
            var o = Math.abs(a.coordinate - t);
            o < s && (s = o, i = a)
        }
        return (r = i) === null || r === void 0 ? void 0 : r.value
    }
});
var gU = e => e.options.defaultTooltipEventType,
    vU = e => e.options.validateTooltipEventTypes;

function BU(e, t, r) {
    if (e == null) return t;
    var s = e ? "axis" : "item";
    return r == null ? t : r.includes(s) ? s : t
}

function cg(e, t) {
    var r = gU(e),
        s = vU(e);
    return BU(t, r, s)
}

function Qfe(e) {
    return $t(t => cg(t, e))
}
var _U = (e, t) => {
        var r, s = Number(t);
        if (!(cc(s) || t == null)) return s >= 0 ? e == null || (r = e[s]) === null || r === void 0 ? void 0 : r.value : void 0
    },
    Zfe = e => e.tooltip.settings,
    gu = {
        active: !1,
        index: null,
        dataKey: void 0,
        graphicalItemId: void 0,
        coordinate: void 0
    },
    eme = {
        itemInteraction: {
            click: gu,
            hover: gu
        },
        axisInteraction: {
            click: gu,
            hover: gu
        },
        keyboardInteraction: gu,
        syncInteraction: {
            active: !1,
            index: null,
            dataKey: void 0,
            label: void 0,
            coordinate: void 0,
            sourceViewBox: void 0,
            graphicalItemId: void 0
        },
        tooltipItemPayloads: [],
        settings: {
            shared: void 0,
            trigger: "hover",
            axisId: 0,
            active: !1,
            defaultIndex: void 0
        }
    },
    yU = Pi({
        name: "tooltip",
        initialState: eme,
        reducers: {
            addTooltipEntrySettings: {
                reducer(e, t) {
                    e.tooltipItemPayloads.push(t.payload)
                },
                prepare: Ln()
            },
            replaceTooltipEntrySettings: {
                reducer(e, t) {
                    var {
                        prev: r,
                        next: s
                    } = t.payload, i = gl(e).tooltipItemPayloads.indexOf(r);
                    i > -1 && (e.tooltipItemPayloads[i] = s)
                },
                prepare: Ln()
            },
            removeTooltipEntrySettings: {
                reducer(e, t) {
                    var r = gl(e).tooltipItemPayloads.indexOf(t.payload);
                    r > -1 && e.tooltipItemPayloads.splice(r, 1)
                },
                prepare: Ln()
            },
            setTooltipSettingsState(e, t) {
                e.settings = t.payload
            },
            setActiveMouseOverItemIndex(e, t) {
                e.syncInteraction.active = !1, e.syncInteraction.sourceViewBox = void 0, e.keyboardInteraction.active = !1, e.itemInteraction.hover.active = !0, e.itemInteraction.hover.index = t.payload.activeIndex, e.itemInteraction.hover.dataKey = t.payload.activeDataKey, e.itemInteraction.hover.graphicalItemId = t.payload.activeGraphicalItemId, e.itemInteraction.hover.coordinate = t.payload.activeCoordinate
            },
            mouseLeaveChart(e) {
                e.itemInteraction.hover.active = !1, e.axisInteraction.hover.active = !1
            },
            mouseLeaveItem(e) {
                e.itemInteraction.hover.active = !1
            },
            setActiveClickItemIndex(e, t) {
                e.syncInteraction.active = !1, e.syncInteraction.sourceViewBox = void 0, e.itemInteraction.click.active = !0, e.keyboardInteraction.active = !1, e.itemInteraction.click.index = t.payload.activeIndex, e.itemInteraction.click.dataKey = t.payload.activeDataKey, e.itemInteraction.click.graphicalItemId = t.payload.activeGraphicalItemId, e.itemInteraction.click.coordinate = t.payload.activeCoordinate
            },
            setMouseOverAxisIndex(e, t) {
                e.syncInteraction.active = !1, e.syncInteraction.sourceViewBox = void 0, e.axisInteraction.hover.active = !0, e.keyboardInteraction.active = !1, e.axisInteraction.hover.index = t.payload.activeIndex, e.axisInteraction.hover.dataKey = t.payload.activeDataKey, e.axisInteraction.hover.coordinate = t.payload.activeCoordinate
            },
            setMouseClickAxisIndex(e, t) {
                e.syncInteraction.active = !1, e.syncInteraction.sourceViewBox = void 0, e.keyboardInteraction.active = !1, e.axisInteraction.click.active = !0, e.axisInteraction.click.index = t.payload.activeIndex, e.axisInteraction.click.dataKey = t.payload.activeDataKey, e.axisInteraction.click.coordinate = t.payload.activeCoordinate
            },
            setSyncInteraction(e, t) {
                e.syncInteraction = t.payload
            },
            setKeyboardInteraction(e, t) {
                e.keyboardInteraction.active = t.payload.active, e.keyboardInteraction.index = t.payload.activeIndex, e.keyboardInteraction.coordinate = t.payload.activeCoordinate
            }
        }
    }),
    {
        addTooltipEntrySettings: tme,
        replaceTooltipEntrySettings: rme,
        removeTooltipEntrySettings: nme,
        setTooltipSettingsState: sme,
        setActiveMouseOverItemIndex: ime,
        mouseLeaveItem: qbe,
        mouseLeaveChart: bU,
        setActiveClickItemIndex: Kbe,
        setMouseOverAxisIndex: CU,
        setMouseClickAxisIndex: ame,
        setSyncInteraction: Gp,
        setKeyboardInteraction: J_
    } = yU.actions,
    lme = yU.reducer;

function u5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function fB(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? u5(Object(r), !0).forEach(function(s) {
            ome(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : u5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function ome(e, t, r) {
    return (t = cme(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function cme(e) {
    var t = ume(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function ume(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function dme(e, t, r) {
    return t === "axis" ? r === "click" ? e.axisInteraction.click : e.axisInteraction.hover : r === "click" ? e.itemInteraction.click : e.itemInteraction.hover
}

function hme(e) {
    return e.index != null
}
var wU = (e, t, r, s) => {
    if (t == null) return gu;
    var i = dme(e, t, r);
    if (i == null) return gu;
    if (i.active) return i;
    if (e.keyboardInteraction.active) return e.keyboardInteraction;
    if (e.syncInteraction.active && e.syncInteraction.index != null) return e.syncInteraction;
    var a = e.settings.active === !0;
    if (hme(i)) {
        if (a) return fB(fB({}, i), {}, {
            active: !0
        })
    } else if (s != null) return {
        active: !0,
        coordinate: void 0,
        dataKey: void 0,
        index: s,
        graphicalItemId: void 0
    };
    return fB(fB({}, gu), {}, {
        coordinate: i.coordinate
    })
};

function fme(e) {
    if (typeof e == "number") return Number.isFinite(e) ? e : void 0;
    if (e instanceof Date) {
        var t = e.valueOf();
        return Number.isFinite(t) ? t : void 0
    }
    var r = Number(e);
    return Number.isFinite(r) ? r : void 0
}

function mme(e, t) {
    var r = fme(e),
        s = t[0],
        i = t[1];
    if (r === void 0) return !1;
    var a = Math.min(s, i),
        o = Math.max(s, i);
    return r >= a && r <= o
}

function pme(e, t, r) {
    if (r == null || t == null) return !0;
    var s = ni(e, t);
    return s == null || !po(r) ? !0 : mme(s, r)
}
var ix = (e, t, r, s) => {
        var i = e == null ? void 0 : e.index;
        if (i == null) return null;
        var a = Number(i);
        if (!Jr(a)) return i;
        var o = 0,
            u = 1 / 0;
        t.length > 0 && (u = t.length - 1);
        var d = Math.max(o, Math.min(a, u)),
            h = t[d];
        return h == null || pme(h, r, s) ? String(d) : null
    },
    jU = (e, t, r, s, i, a, o) => {
        if (a != null) {
            var u = o[0],
                d = u == null ? void 0 : u.getPosition(a);
            if (d != null) return d;
            var h = i == null ? void 0 : i[Number(a)];
            if (h) switch (r) {
                case "horizontal":
                    return {
                        x: h.coordinate, y: (s.top + t) / 2
                    };
                default:
                    return {
                        x: (s.left + e) / 2, y: h.coordinate
                    }
            }
        }
    },
    SU = (e, t, r, s) => {
        if (t === "axis") return e.tooltipItemPayloads;
        if (e.tooltipItemPayloads.length === 0) return [];
        var i;
        if (r === "hover" ? i = e.itemInteraction.hover.graphicalItemId : i = e.itemInteraction.click.graphicalItemId, e.syncInteraction.active && i == null) return e.tooltipItemPayloads;
        if (i == null && (s != null || e.keyboardInteraction.active)) {
            var a = e.tooltipItemPayloads[0];
            return a != null ? [a] : []
        }
        return e.tooltipItemPayloads.filter(o => {
            var u;
            return ((u = o.settings) === null || u === void 0 ? void 0 : u.graphicalItemId) === i
        })
    },
    kU = e => e.options.tooltipPayloadSearcher,
    Kf = e => e.tooltip;

function d5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function h5(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? d5(Object(r), !0).forEach(function(s) {
            xme(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : d5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function xme(e, t, r) {
    return (t = gme(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function gme(e) {
    var t = vme(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function vme(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}

function Bme(e) {
    if (typeof e == "string" || typeof e == "number") return e
}

function _me(e) {
    if (typeof e == "string" || typeof e == "number" || typeof e == "boolean") return e
}

function yme(e) {
    if (typeof e == "string" || typeof e == "number") return e;
    if (typeof e == "function") return t => e(t)
}

function f5(e) {
    if (typeof e == "string") return e
}

