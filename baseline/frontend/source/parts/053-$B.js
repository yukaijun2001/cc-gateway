function $B({
    value: e,
    options: t,
    onChange: r,
    emptyLabel: s = "全部",
    placeholder: i,
    searchPlaceholder: a = "搜索…",
    disabled: o = !1,
    className: u = "",
    "aria-label": d
}) {
    const h = p.useId(),
        m = p.useRef(null),
        x = p.useRef(null),
        [g, B] = p.useState(!1),
        [_, b] = p.useState(""),
        [y, j] = p.useState(0),
        k = p.useMemo(() => y9(t, _), [t, _]),
        D = p.useMemo(() => [{
            value: "",
            label: s
        }, ...k], [s, k]),
        O = b9(t, e, s);
    p.useEffect(() => {
        if (!g) return;
        const E = A => {
                var z;
                (z = m.current) != null && z.contains(A.target) || B(!1)
            },
            M = A => {
                A.key === "Escape" && B(!1)
            };
        return document.addEventListener("mousedown", E), document.addEventListener("keydown", M), () => {
            document.removeEventListener("mousedown", E), document.removeEventListener("keydown", M)
        }
    }, [g]), p.useEffect(() => {
        g && (b(""), j(0), queueMicrotask(() => {
            var E;
            return (E = x.current) == null ? void 0 : E.focus()
        }))
    }, [g]);

    function N(E) {
        r(E), B(!1)
    }

    function S(E) {
        j(M => D.length === 0 ? 0 : (M + E + D.length) % D.length)
    }
    return n.jsxs("div", {
        ref: m,
        className: `relative w-full ${u}`,
        children: [n.jsx("button", {
            type: "button",
            disabled: o,
            "aria-label": d,
            "aria-expanded": g,
            "aria-haspopup": "listbox",
            "aria-controls": h,
            onClick: () => {
                o || B(E => !E)
            },
            className: "appearance-none w-full border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 pr-7 text-left font-mono text-[12px] text-[var(--ink)] rounded focus:outline-none focus:border-[var(--ink)] focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--accent)_25%,transparent)] transition-shadow disabled:opacity-50 disabled:cursor-not-allowed",
            children: n.jsx("span", {
                className: `block truncate ${e?"text-[var(--ink)]":"text-[var(--ink-3)]"}`,
                children: i && !e && !g ? i : O
            })
        }), n.jsx("svg", {
            "aria-hidden": !0,
            viewBox: "0 0 10 6",
            className: "pointer-events-none absolute right-2 top-[13px] w-2.5 h-1.5 text-[var(--ink-2)]",
            children: n.jsx("path", {
                d: "M1 1l4 4 4-4",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "1.2",
                strokeLinecap: "round",
                strokeLinejoin: "round"
            })
        }), g && n.jsxs("div", {
            className: "absolute z-30 mt-1 w-full overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface)] shadow-[0_8px_24px_color-mix(in_oklch,var(--ink)_12%,transparent)]",
            children: [n.jsx("input", {
                ref: x,
                value: _,
                onChange: E => {
                    b(E.target.value), j(0)
                },
                onKeyDown: E => {
                    if (E.key === "ArrowDown") E.preventDefault(), S(1);
                    else if (E.key === "ArrowUp") E.preventDefault(), S(-1);
                    else if (E.key === "Enter") {
                        E.preventDefault();
                        const M = D[y];
                        M && N(M.value)
                    }
                },
                placeholder: a,
                "aria-label": a,
                className: "w-full border-b border-[var(--rule)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--ink)] outline-none"
            }), n.jsxs("ul", {
                id: h,
                role: "listbox",
                className: "max-h-56 overflow-y-auto py-1",
                children: [D.map((E, M) => {
                    const A = E.value === e,
                        z = M === y;
                    return n.jsx("li", {
                        children: n.jsxs("button", {
                            type: "button",
                            role: "option",
                            "aria-selected": A,
                            onMouseEnter: () => j(M),
                            onClick: () => N(E.value),
                            className: `flex w-full flex-col items-start px-2.5 py-1.5 text-left font-mono text-[12px] ${z?"bg-[var(--rule-2)]":""} ${A?"text-[var(--ink)] font-medium":"text-[var(--ink-2)]"}`,
                            children: [n.jsx("span", {
                                className: "truncate",
                                children: E.label
                            }), E.hint && n.jsx("span", {
                                className: "truncate text-[10px] text-[var(--ink-3)]",
                                children: E.hint
                            }), aA(E) && n.jsx("span", {
                                className: "truncate text-[10px] text-[var(--ink-3)]",
                                children: aA(E)
                            })]
                        })
                    }, `${E.value||"all"}:${E.label}`)
                }), k.length === 0 && t.length > 0 && n.jsx("li", {
                    className: "px-2.5 py-2 font-mono text-[12px] text-[var(--ink-3)]",
                    children: "没有匹配的供应商"
                })]
            })]
        })]
    })
}

function Ga({
    children: e,
    className: t = ""
}) {
    return n.jsx("div", {
        className: `flex flex-wrap gap-2 items-center p-2.5 bg-[var(--surface)] border border-[var(--rule)] rounded ${t}`,
        children: e
    })
}
const C9 = {
    ok: "bg-[var(--ok-weak)] text-[var(--ok)]",
    warn: "bg-[var(--warn-weak)] text-[var(--warn)]",
    err: "bg-[var(--err-weak)] text-[var(--err)]",
    info: "bg-[var(--info-weak)] text-[var(--info)]",
    mute: "bg-[var(--mute-bg)] text-[var(--ink-2)]",
    accent: "bg-[var(--accent-weak)] text-[var(--accent)]"
};

function he({
    tone: e = "mute",
    children: t
}) {
    return n.jsx("span", {
        className: `inline-block whitespace-nowrap px-2 py-[2px] rounded text-[10px] uppercase tracking-wider font-mono ${C9[e]}`,
        children: t
    })
}
const HB = [{
        key: "slate",
        label: "石板蓝",
        bg: "var(--g-slate-bg)",
        fg: "var(--g-slate-fg)",
        dot: "#5b6b80"
    }, {
        key: "azure",
        label: "海蓝",
        bg: "var(--g-azure-bg)",
        fg: "var(--g-azure-fg)",
        dot: "#3a7ab4"
    }, {
        key: "teal",
        label: "青碧",
        bg: "var(--g-teal-bg)",
        fg: "var(--g-teal-fg)",
        dot: "#2c8f87"
    }, {
        key: "sage",
        label: "苔绿",
        bg: "var(--g-sage-bg)",
        fg: "var(--g-sage-fg)",
        dot: "#3f9d7a"
    }, {
        key: "olive",
        label: "橄榄",
        bg: "var(--g-olive-bg)",
        fg: "var(--g-olive-fg)",
        dot: "#7e8f31"
    }, {
        key: "amber",
        label: "琥珀",
        bg: "var(--g-amber-bg)",
        fg: "var(--g-amber-fg)",
        dot: "#d97706"
    }, {
        key: "rust",
        label: "赭红",
        bg: "var(--g-rust-bg)",
        fg: "var(--g-rust-fg)",
        dot: "#b85622"
    }, {
        key: "rose",
        label: "玫红",
        bg: "var(--g-rose-bg)",
        fg: "var(--g-rose-fg)",
        dot: "#c44444"
    }, {
        key: "plum",
        label: "紫梅",
        bg: "var(--g-plum-bg)",
        fg: "var(--g-plum-fg)",
        dot: "#9244a8"
    }, {
        key: "indigo",
        label: "靛蓝",
        bg: "var(--g-indigo-bg)",
        fg: "var(--g-indigo-fg)",
        dot: "#5b60b8"
    }],
    ej = Object.fromEntries(HB.map(e => [e.key, e]));

function w9(e) {
    return typeof e == "string" && e in ej
}

function j9(e) {
    let t = 0;
    for (let r = 0; r < e.length; r++) t = t * 31 + e.charCodeAt(r) | 0;
    return HB[Math.abs(t) % HB.length]
}

function S9(e) {
    return w9(e.color) ? ej[e.color] : e.name && e.name.length > 0 ? j9(e.name) : ej.slate
}

