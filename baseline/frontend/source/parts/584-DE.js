function DE(e) {
    var t = e.currentTarget.getBoundingClientRect(),
        r, s;
    if ($_e(e)) {
        var i = e.currentTarget.getBBox();
        r = i.width > 0 ? t.width / i.width : 1, s = i.height > 0 ? t.height / i.height : 1
    } else {
        var a = e.currentTarget;
        r = a.offsetWidth > 0 ? t.width / a.offsetWidth : 1, s = a.offsetHeight > 0 ? t.height / a.offsetHeight : 1
    }
    var o = (u, d) => ({
        relativeX: Math.round((u - t.left) / r),
        relativeY: Math.round((d - t.top) / s)
    });
    return "touches" in e ? Array.from(e.touches).map(u => o(u.clientX, u.clientY)) : o(e.clientX, e.clientY)
}
var Nz = $a("mouseClick"),
    Ez = Yx();
Ez.startListening({
    actionCreator: Nz,
    effect: (e, t) => {
        var r = e.payload,
            s = EE(t.getState(), DE(r));
        (s == null ? void 0 : s.activeIndex) != null && t.dispatch(ame({
            activeIndex: s.activeIndex,
            activeDataKey: void 0,
            activeCoordinate: s.activeCoordinate
        }))
    }
});
var ak = $a("mouseMove"),
    Dz = Yx(),
    Kh = null,
    Zu = null,
    $w = null;
Dz.startListening({
    actionCreator: ak,
    effect: (e, t) => {
        var r = e.payload,
            s = t.getState(),
            {
                throttleDelay: i,
                throttledEvents: a
            } = s.eventSettings,
            o = a === "all" || (a == null ? void 0 : a.includes("mousemove"));
        Kh !== null && (cancelAnimationFrame(Kh), Kh = null), Zu !== null && (typeof i != "number" || !o) && (clearTimeout(Zu), Zu = null), $w = DE(r);
        var u = () => {
            var d = t.getState(),
                h = cg(d, d.tooltip.settings.shared);
            if (!$w) {
                Kh = null, Zu = null;
                return
            }
            if (h === "axis") {
                var m = EE(d, $w);
                (m == null ? void 0 : m.activeIndex) != null ? t.dispatch(CU({
                    activeIndex: m.activeIndex,
                    activeDataKey: void 0,
                    activeCoordinate: m.activeCoordinate
                })) : t.dispatch(bU())
            }
            Kh = null, Zu = null
        };
        if (!o) {
            u();
            return
        }
        i === "raf" ? Kh = requestAnimationFrame(u) : typeof i == "number" && Zu === null && (Zu = setTimeout(u, i))
    }
});

function H_e(e, t) {
    return t instanceof HTMLElement ? "HTMLElement <".concat(t.tagName, ' class="').concat(t.className, '">') : t === window ? "global.window" : e === "children" && typeof t == "object" && t !== null ? "<<CHILDREN>>" : t
}
var pI = {
        accessibilityLayer: !0,
        barCategoryGap: "10%",
        barGap: 4,
        barSize: void 0,
        className: void 0,
        maxBarSize: void 0,
        stackOffset: "none",
        syncId: void 0,
        syncMethod: "index",
        baseValue: void 0,
        reverseStackOrder: !1
    },
    Oz = Pi({
        name: "rootProps",
        initialState: pI,
        reducers: {
            updateOptions: (e, t) => {
                var r;
                e.accessibilityLayer = t.payload.accessibilityLayer, e.barCategoryGap = t.payload.barCategoryGap, e.barGap = (r = t.payload.barGap) !== null && r !== void 0 ? r : pI.barGap, e.barSize = t.payload.barSize, e.maxBarSize = t.payload.maxBarSize, e.stackOffset = t.payload.stackOffset, e.syncId = t.payload.syncId, e.syncMethod = t.payload.syncMethod, e.className = t.payload.className, e.baseValue = t.payload.baseValue, e.reverseStackOrder = t.payload.reverseStackOrder
            }
        }
    }),
    U_e = Oz.reducer,
    {
        updateOptions: z_e
    } = Oz.actions,
    G_e = null,
    q_e = {
        updatePolarOptions: (e, t) => e === null ? t.payload : (e.startAngle = t.payload.startAngle, e.endAngle = t.payload.endAngle, e.cx = t.payload.cx, e.cy = t.payload.cy, e.innerRadius = t.payload.innerRadius, e.outerRadius = t.payload.outerRadius, e)
    },
    Az = Pi({
        name: "polarOptions",
        initialState: G_e,
        reducers: q_e
    }),
    {
        updatePolarOptions: mCe
    } = Az.actions,
    K_e = Az.reducer,
    Tz = $a("keyDown"),
    Pz = $a("focus"),
    Mz = $a("blur"),
    ob = Yx(),
    Wh = null,
    ed = null,
    pB = null;
ob.startListening({
    actionCreator: Tz,
    effect: (e, t) => {
        pB = e.payload, Wh !== null && (cancelAnimationFrame(Wh), Wh = null);
        var r = t.getState(),
            {
                throttleDelay: s,
                throttledEvents: i
            } = r.eventSettings,
            a = i === "all" || i.includes("keydown");
        ed !== null && (typeof s != "number" || !a) && (clearTimeout(ed), ed = null);
        var o = () => {
            try {
                var u = t.getState(),
                    d = u.rootProps.accessibilityLayer !== !1;
                if (!d) return;
                var {
                    keyboardInteraction: h
                } = u.tooltip, m = pB;
                if (m !== "ArrowRight" && m !== "ArrowLeft" && m !== "Enter") return;
                var x = ix(h, Fd(u), kf(u), Nf(u)),
                    g = x == null ? -1 : Number(x),
                    B = !Number.isFinite(g) || g < 0,
                    _ = Cc(u),
                    b = Fd(u),
                    y = cg(u, u.tooltip.settings.shared);
                if (m === "Enter") {
                    if (B) return;
                    var j = V_(u, y, "hover", String(h.index));
                    t.dispatch(J_({
                        active: !h.active,
                        activeIndex: h.index,
                        activeCoordinate: j
                    }));
                    return
                }
                var k = Yfe(u),
                    D = k === "left-to-right" ? 1 : -1,
                    O = m === "ArrowRight" ? 1 : -1,
                    N;
                if (B) {
                    var S = kf(u),
                        E = Nf(u),
                        M = O * D,
                        A = P => ({
                            active: !1,
                            index: String(P),
                            dataKey: void 0,
                            graphicalItemId: void 0,
                            coordinate: void 0
                        });
                    if (N = -1, M > 0) {
                        for (var z = 0; z < b.length; z++)
                            if (ix(A(z), b, S, E) != null) {
                                N = z;
                                break
                            }
                    } else
                        for (var G = b.length - 1; G >= 0; G--)
                            if (ix(A(G), b, S, E) != null) {
                                N = G;
                                break
                            } if (N < 0) return
                } else {
                    N = g + O * D;
                    var R = (_ == null ? void 0 : _.length) || b.length;
                    if (R === 0 || N >= R || N < 0) return
                }
                var K = V_(u, y, "hover", String(N));
                t.dispatch(J_({
                    active: !0,
                    activeIndex: N.toString(),
                    activeCoordinate: K
                }))
            } finally {
                Wh = null, ed = null
            }
        };
        if (!a) {
            o();
            return
        }
        s === "raf" ? Wh = requestAnimationFrame(o) : typeof s == "number" && ed === null && (o(), pB = null, ed = setTimeout(() => {
            pB ? o() : (ed = null, Wh = null)
        }, s))
    }
});
ob.startListening({
    actionCreator: Pz,
    effect: (e, t) => {
        var r = t.getState(),
            s = r.rootProps.accessibilityLayer !== !1;
        if (s) {
            var {
                keyboardInteraction: i
            } = r.tooltip;
            if (!i.active && i.index == null) {
                var a = "0",
                    o = cg(r, r.tooltip.settings.shared),
                    u = V_(r, o, "hover", String(a));
                t.dispatch(J_({
                    active: !0,
                    activeIndex: a,
                    activeCoordinate: u
                }))
            }
        }
    }
});
ob.startListening({
    actionCreator: Mz,
    effect: (e, t) => {
        var r = t.getState(),
            s = r.rootProps.accessibilityLayer !== !1;
        if (s) {
            var {
                keyboardInteraction: i
            } = r.tooltip;
            i.active && t.dispatch(J_({
                active: !1,
                activeIndex: i.index,
                activeCoordinate: i.coordinate
            }))
        }
    }
});

