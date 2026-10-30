function bme(e) {
    if (!(e == null || typeof e != "object")) {
        var t = "name" in e ? Bme(e.name) : void 0,
            r = "unit" in e ? _me(e.unit) : void 0,
            s = "dataKey" in e ? yme(e.dataKey) : void 0,
            i = "payload" in e ? e.payload : void 0,
            a = "color" in e ? f5(e.color) : void 0,
            o = "fill" in e ? f5(e.fill) : void 0;
        return {
            name: t,
            unit: r,
            dataKey: s,
            payload: i,
            color: a,
            fill: o
        }
    }
}

function Cme(e, t) {
    return e ?? t
}
var NU = (e, t, r, s, i, a, o) => {
        if (!(t == null || a == null)) {
            var {
                chartData: u,
                computedData: d,
                dataStartIndex: h,
                dataEndIndex: m
            } = r, x = [];
            return e.reduce((g, B) => {
                var _, {
                        dataDefinedOnItem: b,
                        settings: y
                    } = B,
                    j = Cme(b, u),
                    k = Array.isArray(j) ? Q$(j, h, m) : j,
                    D = (_ = y == null ? void 0 : y.dataKey) !== null && _ !== void 0 ? _ : s,
                    O = y == null ? void 0 : y.nameKey,
                    N;
                if (s && Array.isArray(k) && !Array.isArray(k[0]) && o === "axis" ? N = a$(k, s, i) : N = a(k, t, d, O), Array.isArray(N)) N.forEach(E => {
                    var M, A, z = bme(E),
                        G = z == null ? void 0 : z.name,
                        R = z == null ? void 0 : z.dataKey,
                        K = z == null ? void 0 : z.payload,
                        P = h5(h5({}, y), {}, {
                            name: G,
                            unit: z == null ? void 0 : z.unit,
                            color: (M = z == null ? void 0 : z.color) !== null && M !== void 0 ? M : y == null ? void 0 : y.color,
                            fill: (A = z == null ? void 0 : z.fill) !== null && A !== void 0 ? A : y == null ? void 0 : y.fill
                        });
                    g.push(oL({
                        tooltipEntrySettings: P,
                        dataKey: R,
                        payload: K,
                        value: ni(K, R),
                        name: G == null ? void 0 : String(G)
                    }))
                });
                else {
                    var S;
                    g.push(oL({
                        tooltipEntrySettings: y,
                        dataKey: D,
                        payload: N,
                        value: ni(N, D),
                        name: (S = ni(N, O)) !== null && S !== void 0 ? S : y == null ? void 0 : y.name
                    }))
                }
                return g
            }, x)
        }
    },
    pE = Ee([Js, LH, NN], AH),
    wme = Ee([e => e.graphicalItems.cartesianItems, e => e.graphicalItems.polarItems], (e, t) => [...e, ...t]),
    jme = Ee([ci, Hf], RH),
    Wd = Ee([wme, Js, jme], FH, {
        memoizeOptions: {
            resultEqualityCheck: Qy
        }
    }),
    Sme = Ee([Wd], e => e.filter(PN)),
    EU = Ee([Wd], UH, {
        memoizeOptions: {
            resultEqualityCheck: Qy
        }
    }),
    kme = Ee([Wd], e => e.some(t => !t.data)),
    Fd = Ee([EU, wo], GH),
    Nme = Ee([Sme, wo, Js], X8),
    xE = Ee([Fd, Js, Wd, wo, kme, EU], qH),
    DU = Ee([Js], oE),
    Eme = Ee([Js], e => e.allowDataOverflow),
    OU = Ee([DU, Eme], A8),
    Dme = Ee([Wd], e => e.filter(PN)),
    Ome = Ee([Nme, Dme, Ky, z8], WH),
    Ame = Ee([Ome, wo, ci, OU], JH),
    Tme = Ee([Wd], HH),
    Pme = Ee([Fd, Js, Tme, cE, ci, Zce], XH, {
        memoizeOptions: {
            resultEqualityCheck: Xy
        }
    }),
    Mme = Ee([QH, ci, Hf], Gf),
    Lme = Ee([Mme, ci], tU),
    Rme = Ee([ZH, ci, Hf], Gf),
    Ime = Ee([Rme, ci], rU),
    Fme = Ee([eU, ci, Hf], Gf),
    $me = Ee([Fme, ci], nU),
    Hme = Ee([Lme, $me, Ime], W_),
    Ume = Ee([Js, DU, OU, Ame, Pme, Hme, Yn, ci], sU),
    Nf = Ee([Js, Yn, Fd, xE, Ky, ci, Ume], iU),
    zme = Ee([Nf, Js, pE], aU),
    Gme = Ee([Js, Nf, zme, ci], lU),
    AU = e => {
        var t = ci(e),
            r = Hf(e),
            s = !1;
        return og(e, t, r, s)
    },
    TU = Ee([Js, AU], Wy),
    qme = Ee([Js, pE, Gme, TU], iE),
    PU = Ee([qme], MN),
    Kme = Ee([Yn, xE, Js, ci], fU),
    Wme = Ee([Yn, xE, Js, ci], uU),
    Jme = (e, t, r, s, i, a, o, u) => {
        if (t) {
            var {
                type: d
            } = t, h = gc(e, u);
            if (s) {
                var m = r === "scaleBand" && s.bandwidth ? s.bandwidth() / 2 : 2,
                    x = d === "category" && s.bandwidth ? s.bandwidth() / m : 0;
                return x = u === "angleAxis" && i != null && (i == null ? void 0 : i.length) >= 2 ? xl(i[0] - i[1]) * 2 * x : x, h && o ? o.map((g, B) => {
                    var _ = s.map(g);
                    return Jr(_) ? {
                        coordinate: _ + x,
                        value: g,
                        index: B,
                        offset: x
                    } : null
                }).filter(pa) : s.domain().map((g, B) => {
                    var _ = s.map(g);
                    return Jr(_) ? {
                        coordinate: _ + x,
                        value: a ? a[g] : g,
                        index: B,
                        offset: x
                    } : null
                }).filter(pa)
            }
        }
    },
    Cc = Ee([Yn, Js, pE, PU, AU, Kme, Wme, ci], Jme),
    gE = Ee([gU, vU, Zfe], (e, t, r) => BU(r.shared, e, t)),
    MU = e => e.tooltip.settings.trigger,
    vE = e => e.tooltip.settings.defaultIndex,
    ug = Ee([Kf, gE, MU, vE], wU),
    Ax = Ee([ug, Fd, kf, Nf], ix),
    LU = Ee([Cc, Ax], _U),
    Vme = Ee([ug], e => {
        if (e) return e.dataKey
    }),
    Yme = Ee([ug], e => {
        if (e) return e.graphicalItemId
    }),
    RU = Ee([Kf, gE, MU, vE], SU),
    Xme = Ee([vc, Bc, Yn, ji, Cc, vE, RU], jU),
    Qme = Ee([ug, Xme], (e, t) => e != null && e.coordinate ? e.coordinate : t),
    Zme = Ee([ug], e => {
        var t;
        return (t = e == null ? void 0 : e.active) !== null && t !== void 0 ? t : !1
    }),
    epe = Ee([RU, Ax, wo, kf, LU, kU, gE], NU),
    tpe = Ee([epe], e => {
        if (e != null) {
            var t = e.map(r => r.payload).filter(r => r != null);
            return Array.from(new Set(t))
        }
    });

function m5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function p5(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? m5(Object(r), !0).forEach(function(s) {
            rpe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : m5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function rpe(e, t, r) {
    return (t = npe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function npe(e) {
    var t = spe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function spe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var ipe = () => $t(Js),
    ape = () => {
        var e = ipe(),
            t = $t(Cc),
            r = $t(PU);
        return w_(!e || !r ? void 0 : p5(p5({}, e), {}, {
            scale: r
        }), t)
    };

function x5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function Gh(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? x5(Object(r), !0).forEach(function(s) {
            lpe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : x5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function lpe(e, t, r) {
    return (t = ope(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function ope(e) {
    var t = cpe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function cpe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var upe = (e, t, r, s) => {
        var i = t.find(a => a && a.index === r);
        if (i) {
            if (e === "horizontal") return {
                x: i.coordinate,
                y: s.relativeY
            };
            if (e === "vertical") return {
                x: s.relativeX,
                y: i.coordinate
            }
        }
        return {
            x: 0,
            y: 0
        }
    },
    dpe = (e, t, r, s) => {
        var i = t.find(h => h && h.index === r);
        if (i) {
            if (e === "centric") {
                var a = i.coordinate,
                    {
                        radius: o
                    } = s;
                return Gh(Gh(Gh({}, s), wi(s.cx, s.cy, o, a)), {}, {
                    angle: a,
                    radius: o
                })
            }
            var u = i.coordinate,
                {
                    angle: d
                } = s;
            return Gh(Gh(Gh({}, s), wi(s.cx, s.cy, u, d)), {}, {
                angle: d,
                radius: u
            })
        }
        return {
            angle: 0,
            clockWise: !1,
            cx: 0,
            cy: 0,
            endAngle: 0,
            innerRadius: 0,
            outerRadius: 0,
            radius: 0,
            startAngle: 0,
            x: 0,
            y: 0
        }
    };

function hpe(e, t) {
    var {
        relativeX: r,
        relativeY: s
    } = e;
    return r >= t.left && r <= t.left + t.width && s >= t.top && s <= t.top + t.height
}
var IU = (e, t, r, s, i) => {
        var a, o = (a = t == null ? void 0 : t.length) !== null && a !== void 0 ? a : 0;
        if (o <= 1 || e == null) return 0;
        if (s === "angleAxis" && i != null && Math.abs(Math.abs(i[1] - i[0]) - 360) <= 1e-6)
            for (var u = 0; u < o; u++) {
                var d, h, m, x, g, B = u > 0 ? (d = r[u - 1]) === null || d === void 0 ? void 0 : d.coordinate : (h = r[o - 1]) === null || h === void 0 ? void 0 : h.coordinate,
                    _ = (m = r[u]) === null || m === void 0 ? void 0 : m.coordinate,
                    b = u >= o - 1 ? (x = r[0]) === null || x === void 0 ? void 0 : x.coordinate : (g = r[u + 1]) === null || g === void 0 ? void 0 : g.coordinate,
                    y = void 0;
                if (!(B == null || _ == null || b == null))
                    if (xl(_ - B) !== xl(b - _)) {
                        var j = [];
                        if (xl(b - _) === xl(i[1] - i[0])) {
                            y = b;
                            var k = _ + i[1] - i[0];
                            j[0] = Math.min(k, (k + B) / 2), j[1] = Math.max(k, (k + B) / 2)
                        } else {
                            y = B;
                            var D = b + i[1] - i[0];
                            j[0] = Math.min(_, (D + _) / 2), j[1] = Math.max(_, (D + _) / 2)
                        }
                        var O = [Math.min(_, (y + _) / 2), Math.max(_, (y + _) / 2)];
                        if (e > O[0] && e <= O[1] || e >= j[0] && e <= j[1]) {
                            var N;
                            return (N = r[u]) === null || N === void 0 ? void 0 : N.index
                        }
                    } else {
                        var S = Math.min(B, b),
                            E = Math.max(B, b);
                        if (e > (S + _) / 2 && e <= (E + _) / 2) {
                            var M;
                            return (M = r[u]) === null || M === void 0 ? void 0 : M.index
                        }
                    }
            } else if (t)
                for (var A = 0; A < o; A++) {
                    var z = t[A];
                    if (z != null) {
                        var G = t[A + 1],
                            R = t[A - 1];
                        if (A === 0 && G != null && e <= (z.coordinate + G.coordinate) / 2 || A === o - 1 && R != null && e > (z.coordinate + R.coordinate) / 2 || A > 0 && A < o - 1 && R != null && G != null && e > (z.coordinate + R.coordinate) / 2 && e <= (z.coordinate + G.coordinate) / 2) return z.index
                    }
                }
        return -1
    },
    fpe = () => $t(NN),
    BE = (e, t) => t,
    FU = (e, t, r) => r,
    _E = (e, t, r, s) => s,
    mpe = Ee(Cc, e => ky(e, t => t.coordinate)),
    yE = Ee([Kf, BE, FU, _E], wU),
    bE = Ee([yE, Fd, kf, Nf], ix),
    ppe = (e, t, r) => {
        if (t != null) {
            var s = Kf(e);
            return t === "axis" ? r === "hover" ? s.axisInteraction.hover.dataKey : s.axisInteraction.click.dataKey : r === "hover" ? s.itemInteraction.hover.dataKey : s.itemInteraction.click.dataKey
        }
    },
    $U = Ee([Kf, BE, FU, _E], SU),
    V_ = Ee([vc, Bc, Yn, ji, Cc, _E, $U], jU),
    xpe = Ee([yE, V_], (e, t) => {
        var r;
        return (r = e.coordinate) !== null && r !== void 0 ? r : t
    }),
    HU = Ee([Cc, bE], _U),
    gpe = Ee([$U, bE, wo, kf, HU, kU, BE], NU),
    vpe = Ee([yE, bE], (e, t) => ({
        isActive: e.active && t != null,
        activeIndex: t
    })),
    Bpe = (e, t, r, s, i, a, o) => {
        if (!(!e || !r || !s || !i) && hpe(e, o)) {
            var u = dle(e, t),
                d = IU(u, a, i, r, s),
                h = upe(t, i, d, e);
            return {
                activeIndex: String(d),
                activeCoordinate: h
            }
        }
    },
    _pe = (e, t, r, s, i, a, o) => {
        if (!(!e || !s || !i || !a || !r)) {
            var u = Uce(e, r);
            if (u) {
                var d = hle(u, t),
                    h = IU(d, o, a, s, i),
                    m = dpe(t, a, h, u);
                return {
                    activeIndex: String(h),
                    activeCoordinate: m
                }
            }
        }
    },
    ype = (e, t, r, s, i, a, o, u) => {
        if (!(!e || !t || !s || !i || !a)) return t === "horizontal" || t === "vertical" ? Bpe(e, t, s, i, a, o, u) : _pe(e, t, r, s, i, a, o)
    },
    bpe = Ee(e => e.zIndex.zIndexMap, (e, t) => t, (e, t, r) => r, (e, t, r) => {
        if (t != null) {
            var s = e[t];
            if (s != null) return r ? s.panoramaElement : s.element
        }
    }),
    Cpe = Ee(e => e.zIndex.zIndexMap, e => {
        var t = Object.keys(e).map(s => parseInt(s, 10)).concat(Object.values(Ki)),
            r = Array.from(new Set(t));
        return r.sort((s, i) => s - i)
    }, {
        memoizeOptions: {
            resultEqualityCheck: hue
        }
    });

function g5(e, t) {
    var r = Object.keys(e);
    if (Object.getOwnPropertySymbols) {
        var s = Object.getOwnPropertySymbols(e);
        t && (s = s.filter(function(i) {
            return Object.getOwnPropertyDescriptor(e, i).enumerable
        })), r.push.apply(r, s)
    }
    return r
}

function v5(e) {
    for (var t = 1; t < arguments.length; t++) {
        var r = arguments[t] != null ? arguments[t] : {};
        t % 2 ? g5(Object(r), !0).forEach(function(s) {
            wpe(e, s, r[s])
        }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(r)) : g5(Object(r)).forEach(function(s) {
            Object.defineProperty(e, s, Object.getOwnPropertyDescriptor(r, s))
        })
    }
    return e
}

function wpe(e, t, r) {
    return (t = jpe(t)) in e ? Object.defineProperty(e, t, {
        value: r,
        enumerable: !0,
        configurable: !0,
        writable: !0
    }) : e[t] = r, e
}

function jpe(e) {
    var t = Spe(e, "string");
    return typeof t == "symbol" ? t : t + ""
}

function Spe(e, t) {
    if (typeof e != "object" || !e) return e;
    var r = e[Symbol.toPrimitive];
    if (r !== void 0) {
        var s = r.call(e, t);
        if (typeof s != "object") return s;
        throw new TypeError("@@toPrimitive must return a primitive value.")
    }
    return (t === "string" ? String : Number)(e)
}
var kpe = {},
    Npe = {
        zIndexMap: Object.values(Ki).reduce((e, t) => v5(v5({}, e), {}, {
            [t]: {
                element: void 0,
                panoramaElement: void 0,
                consumers: 0
            }
        }), kpe)
    },
    Epe = new Set(Object.values(Ki));

function Dpe(e) {
    return Epe.has(e)
}
var UU = Pi({
        name: "zIndex",
        initialState: Npe,
        reducers: {
            registerZIndexPortal: {
                reducer: (e, t) => {
                    var {
                        zIndex: r
                    } = t.payload;
                    e.zIndexMap[r] ? e.zIndexMap[r].consumers += 1 : e.zIndexMap[r] = {
                        consumers: 1,
                        element: void 0,
                        panoramaElement: void 0
                    }
                },
                prepare: Ln()
            },
            unregisterZIndexPortal: {
                reducer: (e, t) => {
                    var {
                        zIndex: r
                    } = t.payload;
                    e.zIndexMap[r] && (e.zIndexMap[r].consumers -= 1, e.zIndexMap[r].consumers <= 0 && !Dpe(r) && delete e.zIndexMap[r])
                },
                prepare: Ln()
            },
            registerZIndexPortalElement: {
                reducer: (e, t) => {
                    var {
                        zIndex: r,
                        element: s,
                        isPanorama: i
                    } = t.payload;
                    e.zIndexMap[r] ? i ? e.zIndexMap[r].panoramaElement = s : e.zIndexMap[r].element = s : e.zIndexMap[r] = {
                        consumers: 0,
                        element: i ? void 0 : s,
                        panoramaElement: i ? s : void 0
                    }
                },
                prepare: Ln()
            },
            unregisterZIndexPortalElement: {
                reducer: (e, t) => {
                    var {
                        zIndex: r
                    } = t.payload;
                    e.zIndexMap[r] && (t.payload.isPanorama ? e.zIndexMap[r].panoramaElement = void 0 : e.zIndexMap[r].element = void 0)
                },
                prepare: Ln()
            }
        }
    }),
    {
        registerZIndexPortal: Ope,
        unregisterZIndexPortal: Aw,
        registerZIndexPortalElement: Ape,
        unregisterZIndexPortalElement: Tpe
    } = UU.actions,
    Ppe = UU.reducer;

