function h4({
    series: e,
    labels: t,
    width: r = 600,
    height: s = 160
}) {
    const i = t.length,
        a = Array.from({
            length: i
        }, (m, x) => e.reduce((g, B) => g + B.values[x], 0)),
        o = Math.max(...a, 1),
        u = r / i - 2,
        [d, h] = p.useState(null);
    return n.jsxs("div", {
        className: "relative",
        children: [n.jsx("svg", {
            viewBox: `0 0 ${r} ${s}`,
            preserveAspectRatio: "none",
            className: "w-full",
            style: {
                height: s
            },
            children: t.map((m, x) => {
                let g = s - 4;
                const B = e.slice().reverse().map((_, b) => {
                    const y = _.values[x] / o * (s - 8);
                    return g -= y, n.jsx("rect", {
                        x: x * (u + 2),
                        y: g,
                        width: u,
                        height: y,
                        fill: _.color
                    }, b)
                });
                return n.jsxs("g", {
                    onMouseMove: _ => {
                        const y = _.currentTarget.ownerSVGElement.getBoundingClientRect();
                        h({
                            x: _.clientX - y.left,
                            y: _.clientY - y.top,
                            i: x
                        })
                    },
                    onMouseLeave: () => h(null),
                    children: [B, n.jsx("rect", {
                        x: x * (u + 2),
                        y: 0,
                        width: u + 2,
                        height: s,
                        fill: "transparent",
                        style: {
                            cursor: "crosshair"
                        }
                    })]
                }, x)
            })
        }), d && n.jsxs("div", {
            className: "absolute bg-[var(--ink)] text-[var(--bg)] font-mono text-[10px] px-2 py-1.5 rounded pointer-events-none z-50 shadow-[var(--shadow-pop)]",
            style: {
                left: d.x,
                top: d.y - 8,
                transform: "translate(-50%,-100%)"
            },
            children: [n.jsx("div", {
                className: "font-bold mb-1",
                children: t[d.i]
            }), e.map(m => n.jsxs("div", {
                children: [n.jsx("span", {
                    className: "inline-block w-2 h-2 rounded-full mr-1 align-middle",
                    style: {
                        background: m.color
                    }
                }), m.label, ": ", n.jsx("b", {
                    children: m.values[d.i]
                })]
            }, m.label)), n.jsxs("div", {
                className: "text-[var(--bg)]/60 mt-1",
                children: ["total: ", n.jsx("b", {
                    className: "text-[var(--bg)]",
                    children: a[d.i]
                })]
            })]
        }), n.jsx("div", {
            className: "mt-1 font-mono text-[10px] text-muted-foreground",
            children: e.map(m => n.jsxs("span", {
                className: "mr-3 inline-flex items-center gap-1",
                children: [n.jsx("span", {
                    className: "inline-block w-2.5 h-2.5",
                    style: {
                        background: m.color
                    }
                }), m.label]
            }, m.label))
        })]
    })
}
const jh = 44,
    lA = 12,
    Bv = 12,
    oA = 24;

function T9(e) {
    if (e <= 0) return 1;
    const t = Math.pow(10, Math.floor(Math.log10(e))),
        r = e / t;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * t
}

function P9(e) {
    if (e <= 0) return 1;
    const r = e / 5,
        s = Math.pow(10, Math.floor(Math.log10(r))),
        i = r / s;
    return (i <= 1 ? 1 : i <= 2 ? 2 : i <= 2.5 ? 2.5 : i <= 5 ? 5 : i <= 7.5 ? 7.5 : 10) * s
}

