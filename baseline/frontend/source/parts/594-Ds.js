function Ds({
    title: e,
    hint: t,
    children: r
}) {
    return n.jsxs("section", {
        className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between gap-3 mb-2",
            children: [n.jsx("h3", {
                className: "font-mono text-[10px] uppercase tracking-wider text-[var(--ink-3)]",
                children: e
            }), t && n.jsx("span", {
                className: "text-[10px] text-[var(--ink-3)]",
                children: t
            })]
        }), r]
    })
}

function dg({
    children: e
}) {
    return n.jsx("div", {
        className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
        children: e
    })
}

function cb({
    children: e
}) {
    return n.jsx("p", {
        className: "text-[11px] text-[var(--ink-3)] leading-relaxed",
        children: e
    })
}
const ny = e => `${e.toFixed(0)}%`,
    sy = e => Ns(e),
    Lx = e => ms(e),
    iy = e => $l(e),
    go = e => ga(e),
    Rx = e => ga(e),
    Ix = e => Gs(e),
    Wye = e => `${ga(e)}ms`,
    Jye = e => Hd(e),
    Os = e => e;

function Vye({
    alerts: e
}) {
    return e.length === 0 ? null : n.jsx("div", {
        className: "space-y-1.5",
        children: e.map(t => n.jsx("div", {
            className: `border px-3 py-2 text-[12px] ${t.tone==="err"?"border-[var(--err)] text-[var(--err)]":"border-[var(--warn)] text-[var(--warn)]"} bg-[var(--surface)]`,
            children: t.text
        }, t.key))
    })
}

function Uw(e) {
    var t;
    return ((t = e == null ? void 0 : e.some) == null ? void 0 : t.avg10) ?? null
}

