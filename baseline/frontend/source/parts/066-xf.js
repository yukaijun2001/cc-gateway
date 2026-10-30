function xf({
    series: e,
    xLabels: t,
    width: r = 800,
    height: s = 180,
    formatX: i,
    formatY: a,
    formatValue: o
}) {
    const [u, d] = p.useState(null), h = p.useMemo(() => {
        var X;
        const N = ((X = e[0]) == null ? void 0 : X.points.length) ?? 0;
        if (N === 0 || e.length === 0) return null;
        const S = Array.from({
                length: N
            }, (L, H) => e.reduce((re, ue) => re + (ue.points[H] ?? 0), 0)),
            E = T9(Math.max(0, ...S)),
            M = E || 1,
            A = r - jh - lA,
            z = s - Bv - oA,
            G = A / N,
            R = Math.max(1, G * .68),
            K = L => Bv + z - L / M * z,
            P = L => jh + G * L + G / 2,
            I = Array.from({
                length: N
            }, (L, H) => {
                let re = 0;
                const ue = e.map(Me => {
                        const Re = Me.points[H] ?? 0;
                        return re += Re, {
                            label: Me.label,
                            color: Me.color,
                            v: Re,
                            y: K(re),
                            h: Re / M * z
                        }
                    }),
                    ye = P(H);
                return {
                    i: H,
                    x: ye - R / 2,
                    barW: R,
                    center: ye,
                    segs: ue,
                    total: S[H]
                }
            }),
            $ = P9(M),
            Y = [];
        for (let L = 0; L <= E + 1e-9 && (Y.push({
                v: L,
                y: K(L)
            }), !(Y.length > 8)); L += $);
        const V = [],
            W = Math.min(6, N);
        for (let L = 0; L < W; L++) {
            const H = Math.round(L * (N - 1) / Math.max(1, W - 1)),
                re = (t == null ? void 0 : t[H]) ?? String(H);
            V.push({
                idx: H,
                label: i ? i(re) : re,
                x: P(H)
            })
        }
        return {
            columns: I,
            yTicks: Y,
            xTicks: V,
            len: N,
            slot: G
        }
    }, [e, t, r, s, i]);
    if (!h) return null;
    const {
        columns: m,
        yTicks: x,
        xTicks: g,
        len: B,
        slot: _
    } = h;

    function b(N) {
        if (B === 0) return;
        const S = N.currentTarget.getBoundingClientRect(),
            E = (N.clientX - S.left) / S.width * r,
            M = Math.floor((E - jh) / _);
        d(Math.max(0, Math.min(B - 1, M)))
    }
    const y = u !== null ? m[u] : null,
        j = y ? y.center / r * 100 : 0,
        k = j > 65,
        D = u !== null ? t == null ? void 0 : t[u] : null,
        O = D != null ? i ? i(D) : D : null;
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
                children: [x.map(N => n.jsx("line", {
                    x1: jh,
                    x2: r - lA,
                    y1: N.y,
                    y2: N.y,
                    stroke: "var(--rule-2)",
                    strokeWidth: .5,
                    vectorEffect: "non-scaling-stroke"
                }, N.y)), y && n.jsx("rect", {
                    x: jh + _ * y.i,
                    y: Bv,
                    width: _,
                    height: s - Bv - oA,
                    fill: "var(--ink-3)",
                    opacity: .08,
                    pointerEvents: "none"
                }), m.map(N => N.segs.map((S, E) => S.h > 0 ? n.jsx("rect", {
                    x: N.x,
                    y: S.y,
                    width: N.barW,
                    height: S.h,
                    fill: S.color
                }, `${N.i}-${E}`) : null))]
            }), x.map(N => n.jsx("div", {
                className: "pointer-events-none absolute text-right tabular-nums",
                style: {
                    top: `${N.y/s*100}%`,
                    left: 0,
                    width: jh - 6,
                    transform: "translateY(-50%)",
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    color: "var(--ink-3)",
                    fontVariantNumeric: "tabular-nums"
                },
                children: a ? a(N.v) : M9(N.v)
            }, `yl-${N.y}`)), g.map((N, S) => {
                const E = S === 0,
                    M = S === g.length - 1,
                    A = E ? {
                        left: 0,
                        transform: "none",
                        textAlign: "left"
                    } : M ? {
                        right: 0,
                        transform: "none",
                        textAlign: "right"
                    } : {
                        left: `${N.x/r*100}%`,
                        transform: "translateX(-50%)",
                        textAlign: "center"
                    };
                return n.jsx("div", {
                    className: "pointer-events-none absolute tabular-nums",
                    style: {
                        ...A,
                        bottom: 4,
                        fontFamily: "var(--font-mono)",
                        fontSize: 10,
                        color: "var(--ink-3)",
                        whiteSpace: "nowrap",
                        fontVariantNumeric: "tabular-nums"
                    },
                    children: N.label
                }, `xl-${N.idx}`)
            }), y && n.jsxs("div", {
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
                }), n.jsxs("div", {
                    className: "space-y-0.5 font-mono tabular-nums",
                    children: [y.segs.filter(N => N.v > 0).map(N => n.jsxs("div", {
                        className: "flex items-center justify-between gap-3",
                        children: [n.jsxs("span", {
                            className: "inline-flex items-center gap-1 text-[var(--ink-2)]",
                            children: [n.jsx("span", {
                                className: "inline-block w-2.5 h-2.5",
                                style: {
                                    background: N.color
                                }
                            }), N.label]
                        }), n.jsx("span", {
                            children: o ? o(N.v, N.label) : N.v
                        })]
                    }, N.label)), e.length > 1 && n.jsxs("div", {
                        className: "flex items-center justify-between gap-3 border-t border-[var(--rule)] mt-1 pt-1 text-[var(--ink-2)]",
                        children: [n.jsx("span", {
                            children: "合计"
                        }), n.jsx("span", {
                            children: o ? o(y.total, "合计") : y.total
                        })]
                    })]
                })]
            })]
        }), e.length > 1 && n.jsx("div", {
            className: "mt-2 font-mono text-[10px] text-[var(--ink-3)] flex flex-wrap gap-x-3 gap-y-1",
            children: e.map(N => n.jsxs("span", {
                className: "inline-flex items-center gap-1",
                children: [n.jsx("span", {
                    className: "inline-block w-2.5 h-2.5",
                    style: {
                        background: N.color
                    }
                }), N.label]
            }, N.label))
        })]
    })
}
const _v = 44,
    cA = 12,
    yv = 12,
    uA = 24;

function dA(e) {
    if (e <= 0) return 1;
    const t = Math.pow(10, Math.floor(Math.log10(e))),
        r = e / t;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * t
}

function L9(e) {
    if (e <= 0) return 1;
    const r = e / 5,
        s = Math.pow(10, Math.floor(Math.log10(r))),
        i = r / s;
    return (i <= 1 ? 1 : i <= 2 ? 2 : i <= 2.5 ? 2.5 : i <= 5 ? 5 : i <= 7.5 ? 7.5 : 10) * s
}

