function as({
    data: e,
    seriesDefs: t,
    formatY: r,
    formatValue: s
}) {
    return n.jsx(zle, {
        width: "100%",
        height: 220,
        children: n.jsxs(Mye, {
            data: e,
            margin: {
                top: 8,
                right: 8,
                left: 0,
                bottom: 0
            },
            children: [n.jsx(pz, {
                stroke: "var(--rule)",
                vertical: !1
            }), n.jsx(Sz, {
                dataKey: "t",
                tickFormatter: i => Uz(i),
                tick: {
                    fill: "var(--ink-3)",
                    fontSize: 10
                },
                axisLine: {
                    stroke: "var(--rule)"
                },
                tickLine: {
                    stroke: "var(--rule)"
                },
                minTickGap: 32
            }), n.jsx(kz, {
                tickFormatter: r,
                tick: {
                    fill: "var(--ink-3)",
                    fontSize: 10
                },
                axisLine: {
                    stroke: "var(--rule)"
                },
                tickLine: {
                    stroke: "var(--rule)"
                },
                width: 48
            }), n.jsx(pxe, {
                content: i => Lye(i, t, s),
                cursor: {
                    stroke: "var(--rule)"
                }
            }), t.map(i => n.jsx(wz, {
                type: "monotone",
                dataKey: i.key,
                name: i.label,
                stroke: i.color,
                strokeWidth: 1.5,
                dot: !1,
                isAnimationActive: !1
            }, i.key))]
        })
    })
}
const Rye = 15e3,
    Iye = 3600 * 1e3,
    bI = ["var(--ok)", "var(--info)", "var(--warn)", "var(--err)", "var(--accent)", "var(--ink-2)"],
    Fye = {
        ok: "ok",
        degraded: "warn",
        down: "err"
    },
    $ye = {
        ok: "正常",
        degraded: "劣化",
        down: "不通"
    };

function Hye(e) {
    return new Date(e).toLocaleTimeString()
}

function yu(e) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(1)} ms`
}

function ok(e) {
    return e == null || !Number.isFinite(e) ? "—" : `${e.toFixed(0)}%`
}

function CI(e) {
    const t = Math.round(e / 6e4);
    return t >= 60 ? `${(t/60).toFixed(t%60===0?0:1)} 小时` : t >= 1 ? `${t} 分钟` : `${Math.round(e/1e3)} 秒`
}

function Uye(e) {
    return e.rttsMs.length > 0 ? Math.min(...e.rttsMs) : null
}
const zye = [{
    key: "target",
    header: "目标",
    render: e => n.jsxs("div", {
        className: "flex flex-col",
        children: [n.jsx("span", {
            className: "text-[12px]",
            children: e.label
        }), n.jsx("span", {
            className: "font-mono text-[10px] text-[var(--ink-3)]",
            children: e.address
        })]
    })
}, {
    key: "quality",
    header: "状态",
    render: e => n.jsx(he, {
        tone: Fye[e.quality],
        children: $ye[e.quality]
    })
}, {
    key: "loss",
    header: "丢包",
    render: e => n.jsxs("span", {
        className: `font-mono text-[11px] tabular-nums ${e.lossPercent>0?"text-[var(--err)]":""}`,
        children: [ok(e.lossPercent), n.jsxs("span", {
            className: "text-[var(--ink-3)]",
            children: [" (", e.packetsReceived, "/", e.packetsSent, ")"]
        })]
    }),
    className: "text-right"
}, {
    key: "avg",
    header: "平均 RTT",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: yu(e.rttAvgMs)
    }),
    className: "text-right"
}, {
    key: "minmax",
    header: "最小 / 最大",
    render: e => n.jsxs("span", {
        className: "font-mono text-[11px] tabular-nums text-[var(--ink-3)]",
        children: [yu(e.rttMinMs), " / ", yu(e.rttMaxMs)]
    }),
    className: "text-right"
}, {
    key: "jitter",
    header: "抖动",
    render: e => n.jsx("span", {
        className: "font-mono text-[11px] tabular-nums",
        children: yu(e.rttMdevMs)
    }),
    className: "text-right"
}];

