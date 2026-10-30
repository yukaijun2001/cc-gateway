function ixe() {
    var e = $t(EN),
        t = $t(DN),
        r = Ts(),
        s = $t(G8),
        i = $t(Cc),
        a = If(),
        o = Hy(),
        u = $t(d => d.rootProps.className);
    p.useEffect(() => {
        if (e == null) return Rf;
        var d = (h, m, x) => {
            if (t !== x && e === h) {
                if (m.payload.active === !1) {
                    r(Gp({
                        active: !1,
                        coordinate: void 0,
                        dataKey: void 0,
                        index: null,
                        label: void 0,
                        sourceViewBox: void 0,
                        graphicalItemId: void 0
                    }));
                    return
                }
                if (s === "index") {
                    var g;
                    if (o && m !== null && m !== void 0 && (g = m.payload) !== null && g !== void 0 && g.coordinate && m.payload.sourceViewBox) {
                        var B = m.payload.coordinate,
                            {
                                x: _,
                                y: b
                            } = B,
                            y = nxe(B, Zpe),
                            {
                                x: j,
                                y: k,
                                width: D,
                                height: O
                            } = m.payload.sourceViewBox,
                            N = qh(qh({}, y), {}, {
                                x: o.x + (D ? (_ - j) / D : 0) * o.width,
                                y: o.y + (O ? (b - k) / O : 0) * o.height
                            });
                        r(qh(qh({}, m), {}, {
                            payload: qh(qh({}, m.payload), {}, {
                                coordinate: N
                            })
                        }))
                    } else r(m);
                    return
                }
                if (i != null) {
                    var S;
                    if (typeof s == "function") {
                        var E = {
                                activeTooltipIndex: m.payload.index == null ? void 0 : Number(m.payload.index),
                                isTooltipActive: m.payload.active,
                                activeIndex: m.payload.index == null ? void 0 : Number(m.payload.index),
                                activeLabel: m.payload.label,
                                activeDataKey: m.payload.dataKey,
                                activeCoordinate: m.payload.coordinate
                            },
                            M = s(i, E);
                        S = i[M]
                    } else s === "value" && (S = i.find($ => String($.value) === m.payload.label));
                    var {
                        coordinate: A
                    } = m.payload;
                    if (A == null || o == null) {
                        r(Gp({
                            active: !1,
                            coordinate: void 0,
                            dataKey: void 0,
                            index: null,
                            label: void 0,
                            sourceViewBox: void 0,
                            graphicalItemId: void 0
                        }));
                        return
                    }
                    if (S == null) {
                        r(Gp({
                            active: !1,
                            coordinate: void 0,
                            dataKey: void 0,
                            index: null,
                            label: void 0,
                            sourceViewBox: m.payload.sourceViewBox,
                            graphicalItemId: void 0
                        }));
                        return
                    }
                    var {
                        x: z,
                        y: G
                    } = A, R = Math.min(z, o.x + o.width), K = Math.min(G, o.y + o.height), P = {
                        x: a === "horizontal" ? S.coordinate : R,
                        y: a === "horizontal" ? K : S.coordinate
                    }, I = Gp({
                        active: m.payload.active,
                        coordinate: P,
                        dataKey: m.payload.dataKey,
                        index: String(S.index),
                        label: m.payload.label,
                        sourceViewBox: m.payload.sourceViewBox,
                        graphicalItemId: m.payload.graphicalItemId
                    });
                    r(I)
                }
            }
        };
        return Tx.on(ZS, d), () => {
            Tx.off(ZS, d)
        }
    }, [u, r, t, e, s, i, a, o])
}

