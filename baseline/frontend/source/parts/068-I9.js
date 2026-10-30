function I9({
    series: e,
    xLabels: t,
    width: r = 800,
    height: s = 180,
    formatX: i,
    formatY: a,
    formatValue: o
}) {
    const [u, d] = p.useState(null), h = p.useMemo(() => {
        var re;
        const S = e.flatMap(ue => ue.points),
            E = ((re = e[0]) == null ? void 0 : re.points.length) ?? 0;
        if (E === 0 || S.length === 0) return null;
        const M = Math.max(0, ...S),
            A = Math.min(0, ...S),
            z = dA(M),
            G = A < 0 ? -dA(-A) : 0,
            R = z - G || 1,
            K = r - _v - cA,
            P = s - yv - uA,
            I = E > 1 ? K / (E - 1) : 0,
            $ = ue => _v + ue * I,
            Y = ue => yv + P - (ue - G) / R * P,
            V = Array.from({
                length: E
            }, (ue, ye) => $(ye)),
            W = e.map(ue => ({
                label: ue.label,
                color: ue.color,
                d: ue.points.map((ye, Me) => `${Me===0?"M":"L"}${V[Me].toFixed(1)},${Y(ye).toFixed(1)}`).join(" "),
                dots: ue.points.map((ye, Me) => ({
                    x: V[Me],
                    y: Y(ye),
                    v: ye
                }))
            })),
            X = L9(R),
            L = [];
        for (let ue = G; ue <= z + 1e-9 && (L.push({
                v: ue,
                y: yv + P - (ue - G) / R * P
            }), !(L.length > 8)); ue += X);
        const H = [];
        if (E > 0) {
            const ue = Math.min(6, E);
            for (let ye = 0; ye < ue; ye++) {
                const Me = Math.round(ye * (E - 1) / Math.max(1, ue - 1)),
                    Re = (t == null ? void 0 : t[Me]) ?? String(Me);
                H.push({
                    idx: Me,
                    label: i ? i(Re) : Re,
                    x: V[Me]
                })
            }
        }
        return {
            paths: W,
            yTicks: L,
            xTicks: H,
            xs: V,
            len: E,
            maxY: z,
            minY: G
        }
    }, [e, t, r, s, i]);
    if (!h) return null;
    const {
        paths: m,
        yTicks: x,
        xTicks: g,
        xs: B,
        len: _
    } = h;

    function b(S) {
        if (_ === 0) return;
        const M = S.currentTarget.getBoundingClientRect(),
            A = (S.clientX - M.left) / M.width * r;
        let z = 0,
            G = 1 / 0;
        for (let R = 0; R < B.length; R++) {
            const K = Math.abs(A - B[R]);
            K < G && (G = K, z = R)
        }
        d(z)
    }
    const y = u !== null ? B[u] : 0,
        j = y / r * 100,
        k = j > 65,
        D = u !== null ? t == null ? void 0 : t[u] : null,
        O = D != null ? i ? i(D) : D : null,
        N = (S, E) => `${S/E*100}%`;
    return n.jsxs("div", {
        className: "w-full h-full flex flex-col",
        children: [n.jsxs("div", {
            className: "relative w-full flex-1 min-h-0 overflow-hidden",
            style: {
                minHeight: s
            },
            children: [n.jsxs("svg", {
                viewBox: `0 0 ${r} ${s}`,
                preserveAspectRatio: "none",
                className: "block absolute inset-0 w-full h-full",
                onMouseMove: b,
                onMouseLeave: () => d(null),
                children: [x.map(S => n.jsx("line", {
                    x1: _v,
                    x2: r - cA,
                    y1: S.y,
                    y2: S.y,
                    stroke: "var(--rule-2)",
                    strokeWidth: .5,
                    vectorEffect: "non-scaling-stroke"
                }, S.y)), m.map(S => n.jsx("path", {
                    d: S.d,
                    stroke: S.color,
                    strokeWidth: 1.5,
                    fill: "none",
                    vectorEffect: "non-scaling-stroke"
                }, S.label)), u !== null && m.map(S => {
                    const E = S.dots[u];
                    return n.jsx("circle", {
                        cx: E.x,
                        cy: E.y,
                        r: 2.5,
                        fill: S.color,
                        vectorEffect: "non-scaling-stroke"
                    }, `dot-${S.label}`)
                }), u !== null && n.jsx("line", {
                    x1: y,
                    x2: y,
                    y1: yv,
                    y2: s - uA,
                    stroke: "var(--ink-3)",
                    strokeWidth: .75,
                    strokeDasharray: "2 2",
                    pointerEvents: "none",
                    vectorEffect: "non-scaling-stroke"
                })]
            }), x.map(S => n.jsx("div", {
                className: "pointer-events-none absolute text-right tabular-nums",
                style: {
                    top: `${S.y/s*100}%`,
                    left: 0,
                    width: _v - 6,
                    transform: "translateY(-50%)",
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    color: "var(--ink-3)",
                    fontVariantNumeric: "tabular-nums"
                },
                children: a ? a(S.v) : R9(S.v)
            }, `yl-${S.y}`)), g.map((S, E) => {
                const M = E === 0,
                    A = E === g.length - 1,
                    z = M ? {
                        left: 0,
                        transform: "none",
                        textAlign: "left"
                    } : A ? {
                        right: 0,
                        transform: "none",
                        textAlign: "right"
                    } : {
                        left: N(S.x, r),
                        transform: "translateX(-50%)",
                        textAlign: "center"
                    };
                return n.jsx("div", {
                    className: "pointer-events-none absolute tabular-nums",
                    style: {
                        ...z,
                        bottom: 4,
                        fontFamily: "var(--font-mono)",
                        fontSize: 10,
                        color: "var(--ink-3)",
                        whiteSpace: "nowrap",
                        fontVariantNumeric: "tabular-nums"
                    },
                    children: S.label
                }, `xl-${S.idx}`)
            }), u !== null && n.jsxs("div", {
                className: "pointer-events-none absolute top-2 z-10 min-w-[140px] rounded-[4px] border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-2 text-[11px] shadow-[var(--shadow-pop)]",
                style: k ? {
                    right: `${100-j}%`,
                    marginRight: 8
                } : {
                    left: `${j}%`,
                    marginLeft: 8
                },
                children: [O && n.jsx("div", {
                    className: "mb-1 text-[var(--ink-3)] font-mono",
                    children: O
                }), n.jsx("div", {
                    className: "space-y-0.5 font-mono tabular-nums",
                    children: m.map(S => {
                        const E = S.dots[u].v;
                        return n.jsxs("div", {
                            className: "flex items-center justify-between gap-3",
                            children: [n.jsxs("span", {
                                className: "inline-flex items-center gap-1 text-[var(--ink-2)]",
                                children: [n.jsx("span", {
                                    className: "inline-block w-3 h-[2px]",
                                    style: {
                                        background: S.color
                                    }
                                }), S.label]
                            }), n.jsx("span", {
                                children: o ? o(E, S.label) : E
                            })]
                        }, S.label)
                    })
                })]
            })]
        }), n.jsx("div", {
            className: "mt-2 font-mono text-[10px] text-[var(--ink-3)] flex flex-wrap gap-x-3 gap-y-1",
            children: e.map(S => n.jsxs("span", {
                className: "inline-flex items-center gap-1",
                children: [n.jsx("span", {
                    className: "inline-block w-3 h-[2px]",
                    style: {
                        background: S.color
                    }
                }), S.label]
            }, S.label))
        })]
    })
}

