function nt(e) {
    const {
        className: t,
        ...r
    } = e;
    return n.jsxs("div", {
        className: "relative inline-block w-full",
        children: [n.jsx("select", {
            ...r,
            className: `appearance-none w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 pr-7 font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow ${t??""}`
        }), n.jsx("svg", {
            "aria-hidden": !0,
            viewBox: "0 0 10 6",
            className: "pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 text-[var(--ink-2)]",
            children: n.jsx("path", {
                d: "M1 1l4 4 4-4",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "1.2",
                strokeLinecap: "round",
                strokeLinejoin: "round"
            })
        })]
    })
}

function _9(e) {
    return [e.label, e.hint ?? "", e.identity ?? "", e.parent ?? "", e.value].join(" ")
}

function y9(e, t) {
    const r = t.trim().toLowerCase();
    return r ? e.filter(s => _9(s).toLowerCase().includes(r)) : e
}

function b9(e, t, r) {
    if (!t) return r;
    const s = e.find(i => i.value === t);
    return s ? [s.label, s.identity, s.parent].filter(Boolean).join(" · ") : t
}

function aA(e) {
    return [e.identity, e.parent].filter(Boolean).join(" · ")
}

