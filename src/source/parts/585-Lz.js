function Lz(e) {
    e.persist();
    var {
        currentTarget: t
    } = e;
    return new Proxy(e, {
        get: (r, s) => {
            if (s === "currentTarget") return t;
            var i = Reflect.get(r, s);
            return typeof i == "function" ? i.bind(r) : i
        }
    })
}
var dl = $a("externalEvent"),
    Rz = Yx(),
    xB = new Map,
    Np = new Map,
    Hw = new Map;
Rz.startListening({
    actionCreator: dl,
    effect: (e, t) => {
        var {
            handler: r,
            reactEvent: s
        } = e.payload;
        if (r != null) {
            var i = s.type,
                a = Lz(s);
            Hw.set(i, {
                handler: r,
                reactEvent: a
            });
            var o = xB.get(i);
            o !== void 0 && (cancelAnimationFrame(o), xB.delete(i));
            var u = t.getState(),
                {
                    throttleDelay: d,
                    throttledEvents: h
                } = u.eventSettings,
                m = h,
                x = m === "all" || (m == null ? void 0 : m.includes(i)),
                g = Np.get(i);
            g !== void 0 && (typeof d != "number" || !x) && (clearTimeout(g), Np.delete(i));
            var B = () => {
                var y = Hw.get(i);
                try {
                    if (!y) return;
                    var {
                        handler: j,
                        reactEvent: k
                    } = y, D = t.getState(), O = {
                        activeCoordinate: Qme(D),
                        activeDataKey: Vme(D),
                        activeIndex: Ax(D),
                        activeLabel: LU(D),
                        activeTooltipIndex: Ax(D),
                        isTooltipActive: Zme(D)
                    };
                    j && j(O, k)
                } finally {
                    xB.delete(i), Np.delete(i), Hw.delete(i)
                }
            };
            if (!x) {
                B();
                return
            }
            if (d === "raf") {
                var _ = requestAnimationFrame(B);
                xB.set(i, _)
            } else if (typeof d == "number") {
                if (!Np.has(i)) {
                    B();
                    var b = setTimeout(B, d);
                    Np.set(i, b)
                }
            } else B()
        }
    }
});
var W_e = Ee([Kf], e => e.tooltipItemPayloads),
    J_e = Ee([W_e, (e, t) => t, (e, t, r) => r], (e, t, r) => {
        if (t != null) {
            var s = e.find(a => a.settings.graphicalItemId === r);
            if (s != null) {
                var {
                    getPosition: i
                } = s;
                if (i != null) return i(t)
            }
        }
    }),
    Iz = $a("touchMove"),
    Fz = Yx(),
    td = null,
    uu = null,
    xI = null,
    Ep = null;
Fz.startListening({
    actionCreator: Iz,
    effect: (e, t) => {
        var r = e.payload;
        if (!(r.touches == null || r.touches.length === 0)) {
            Ep = Lz(r);
            var s = t.getState(),
                {
                    throttleDelay: i,
                    throttledEvents: a
                } = s.eventSettings,
                o = a === "all" || a.includes("touchmove");
            td !== null && (cancelAnimationFrame(td), td = null), uu !== null && (typeof i != "number" || !o) && (clearTimeout(uu), uu = null), xI = Array.from(r.touches).map(d => DE({
                clientX: d.clientX,
                clientY: d.clientY,
                currentTarget: r.currentTarget
            }));
            var u = () => {
                if (Ep != null) {
                    var d = t.getState(),
                        h = cg(d, d.tooltip.settings.shared);
                    if (h === "axis") {
                        var m, x = (m = xI) === null || m === void 0 ? void 0 : m[0];
                        if (x == null) {
                            td = null, uu = null;
                            return
                        }
                        var g = EE(d, x);
                        (g == null ? void 0 : g.activeIndex) != null && t.dispatch(CU({
                            activeIndex: g.activeIndex,
                            activeDataKey: void 0,
                            activeCoordinate: g.activeCoordinate
                        }))
                    } else if (h === "item") {
                        var B, _ = Ep.touches[0];
                        if (document.elementFromPoint == null || _ == null) return;
                        var b = document.elementFromPoint(_.clientX, _.clientY);
                        if (!b || !b.getAttribute) return;
                        var y = b.getAttribute(mle),
                            j = (B = b.getAttribute(ple)) !== null && B !== void 0 ? B : void 0,
                            k = Wd(d).find(N => N.id === j);
                        if (y == null || k == null || j == null) return;
                        var {
                            dataKey: D
                        } = k, O = J_e(d, y, j);
                        t.dispatch(ime({
                            activeDataKey: D,
                            activeIndex: y,
                            activeCoordinate: O,
                            activeGraphicalItemId: j
                        }))
                    }
                    td = null, uu = null
                }
            };
            if (!o) {
                u();
                return
            }
            i === "raf" ? td = requestAnimationFrame(u) : typeof i == "number" && uu === null && (u(), Ep = null, uu = setTimeout(() => {
                Ep ? u() : (uu = null, td = null)
            }, i))
        }
    }
});
var $z = {
        throttleDelay: "raf",
        throttledEvents: ["mousemove", "touchmove", "pointermove", "scroll", "wheel"]
    },
    Hz = Pi({
        name: "eventSettings",
        initialState: $z,
        reducers: {
            setEventSettings: (e, t) => {
                t.payload.throttleDelay != null && (e.throttleDelay = t.payload.throttleDelay), t.payload.throttledEvents != null && (e.throttledEvents = t.payload.throttledEvents)
            }
        }
    }),
    {
        setEventSettings: V_e
    } = Hz.actions,
    Y_e = Hz.reducer,
    X_e = w$({
        brush: Pve,
        cartesianAxis: wve,
        chartData: Qpe,
        errorBars: TBe,
        eventSettings: Y_e,
        graphicalItems: tve,
        layout: Zae,
        legend: loe,
        options: Wpe,
        polarAxis: Cge,
        polarOptions: K_e,
        referenceElements: Ive,
        renderedTicks: tBe,
        rootProps: U_e,
        tooltip: lme,
        zIndex: Ppe
    }),
    Q_e = function(t) {
        var r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : "Chart";
        return wae({
            reducer: X_e,
            preloadedState: t,
            middleware: s => {
                var i;
                return s({
                    serializableCheck: !1,
                    immutableCheck: !["commonjs", "es6", "production"].includes((i = "es6") !== null && i !== void 0 ? i : "")
                }).concat([Ez.middleware, Dz.middleware, ob.middleware, Rz.middleware, Fz.middleware])
            },
            enhancers: s => {
                var i = s;
                return typeof s == "function" && (i = s()), i.concat(F$({
                    type: "raf"
                }))
            },
            devTools: {
                serialize: {
                    replacer: H_e
                },
                name: "recharts-".concat(r)
            }
        })
    };

