function f4({
    slices: e,
    size: t = 200,
    strokeWidth: r = 22,
    centerLabel: s,
    centerValue: i,
    formatValue: a,
    layout: o = "horizontal"
}) {
    const [u, d] = p.useState(null), {
        segments: h,
        total: m
    } = p.useMemo(() => {
        const j = e.reduce((M, A) => M + Math.max(0, A.value), 0);
        if (j === 0) return {
            segments: [],
            total: 0
        };
        const k = (t - r) / 2,
            D = t / 2,
            O = t / 2,
            N = 2 * Math.PI * k;
        let S = 0;
        return {
            segments: e.map(M => {
                const A = Math.max(0, M.value) / j,
                    z = A * N,
                    G = {
                        ...M,
                        frac: A,
                        dashArray: `${z} ${N-z}`,
                        dashOffset: -S
                    };
                return S += z, G
            }),
            total: j,
            r: k,
            cx: D,
            cy: O,
            circ: N
        }
    }, [e, t, r]);
    if (m === 0 || h.length === 0) return n.jsx("div", {
        className: "flex items-center justify-center text-[12px] text-[var(--ink-3)] border border-[var(--rule)] rounded",
        style: {
            width: t,
            height: t
        },
        children: "暂无数据"
    });
    const x = (t - r) / 2,
        g = t / 2,
        B = t / 2,
        _ = o === "vertical",
        b = _ ? "flex flex-col items-center gap-4" : "flex items-center gap-5",
        y = _ ? "w-full space-y-1 text-[12px]" : "flex-1 min-w-0 space-y-1 text-[12px]";
    return n.jsxs("div", {
        className: b,
        style: _ ? void 0 : {
            minHeight: t
        },
        children: [n.jsxs("div", {
            className: "relative",
            style: {
                width: t,
                height: t
            },
            children: [n.jsxs("svg", {
                viewBox: `0 0 ${t} ${t}`,
                style: {
                    width: t,
                    height: t
                },
                children: [n.jsx("circle", {
                    cx: g,
                    cy: B,
                    r: x,
                    fill: "none",
                    stroke: "var(--rule-2)",
                    strokeWidth: r
                }), h.map((j, k) => n.jsx("circle", {
                    cx: g,
                    cy: B,
                    r: x,
                    fill: "none",
                    stroke: j.color,
                    strokeWidth: u === k ? r + 2 : r,
                    strokeDasharray: j.dashArray,
                    strokeDashoffset: j.dashOffset,
                    transform: `rotate(-90 ${g} ${B})`,
                    style: {
                        cursor: "pointer",
                        transition: "stroke-width 120ms ease"
                    },
                    onMouseEnter: () => d(k),
                    onMouseLeave: () => d(null)
                }, j.label))]
            }), (s || i) && n.jsxs("div", {
                className: "absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none",
                children: [s && n.jsx("div", {
                    className: "text-[10px] uppercase tracking-wider font-mono text-[var(--ink-3)]",
                    children: s
                }), i && n.jsx("div", {
                    className: "mt-0.5 text-[18px] font-medium tabular-nums text-[var(--ink)]",
                    children: i
                })]
            })]
        }), n.jsx("ul", {
            className: y,
            children: h.map((j, k) => {
                const D = u === k;
                return n.jsxs("li", {
                    onMouseEnter: () => d(k),
                    onMouseLeave: () => d(null),
                    className: `flex items-center gap-2 px-2 py-1 rounded cursor-default ${D?"bg-[var(--rule-2)]":""}`,
                    children: [n.jsx("span", {
                        className: "inline-block w-2.5 h-2.5 rounded-sm shrink-0",
                        style: {
                            background: j.color
                        }
                    }), n.jsx("span", {
                        className: "truncate flex-1 font-mono text-[11px] text-[var(--ink)]",
                        title: j.label,
                        children: j.label
                    }), n.jsx("span", {
                        className: "tabular-nums font-mono text-[11px] text-[var(--ink-2)]",
                        children: a ? a(j.value) : j.value
                    }), n.jsxs("span", {
                        className: "tabular-nums font-mono text-[10px] text-[var(--ink-3)] w-[38px] text-right",
                        children: [(j.frac * 100).toFixed(1), "%"]
                    })]
                }, j.label)
            })
        })]
    })
}

function fA(e) {
    if (typeof window > "u" || typeof document > "u") return;
    const t = e === "dark" || e === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", t)
}

function mA() {
    return typeof globalThis.localStorage > "u" ? "system" : globalThis.localStorage.getItem("cc.theme") || "system"
}
const F9 = dy(e => (typeof window < "u" && window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        mA() === "system" && fA("system")
    }), {
        theme: mA(),
        setTheme: t => {
            var r;
            (r = globalThis.localStorage) == null || r.setItem("cc.theme", t), fA(t), e({
                theme: t
            })
        }
    })),
    $9 = () => n.jsxs("svg", {
        width: "13",
        height: "13",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        children: [n.jsx("circle", {
            cx: "8",
            cy: "8",
            r: "3"
        }), n.jsx("line", {
            x1: "8",
            y1: "1",
            x2: "8",
            y2: "2.5"
        }), n.jsx("line", {
            x1: "8",
            y1: "13.5",
            x2: "8",
            y2: "15"
        }), n.jsx("line", {
            x1: "1",
            y1: "8",
            x2: "2.5",
            y2: "8"
        }), n.jsx("line", {
            x1: "13.5",
            y1: "8",
            x2: "15",
            y2: "8"
        }), n.jsx("line", {
            x1: "3.05",
            y1: "3.05",
            x2: "4.11",
            y2: "4.11"
        }), n.jsx("line", {
            x1: "11.89",
            y1: "11.89",
            x2: "12.95",
            y2: "12.95"
        }), n.jsx("line", {
            x1: "12.95",
            y1: "3.05",
            x2: "11.89",
            y2: "4.11"
        }), n.jsx("line", {
            x1: "4.11",
            y1: "11.89",
            x2: "3.05",
            y2: "12.95"
        })]
    }),
    H9 = () => n.jsx("svg", {
        width: "13",
        height: "13",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        children: n.jsx("path", {
            d: "M13.5 10.5A6 6 0 015.5 2.5a6 6 0 108 8z"
        })
    }),
    U9 = () => n.jsxs("svg", {
        width: "13",
        height: "13",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        children: [n.jsx("rect", {
            x: "1",
            y: "2",
            width: "14",
            height: "10",
            rx: "1.5"
        }), n.jsx("line", {
            x1: "5.5",
            y1: "14",
            x2: "10.5",
            y2: "14"
        }), n.jsx("line", {
            x1: "8",
            y1: "12",
            x2: "8",
            y2: "14"
        })]
    }),
    z9 = [{
        value: "light",
        icon: $9,
        label: "明亮"
    }, {
        value: "system",
        icon: U9,
        label: "跟随系统"
    }, {
        value: "dark",
        icon: H9,
        label: "暗色"
    }];

