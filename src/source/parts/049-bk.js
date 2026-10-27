function bk({
    className: e
}) {
    const {
        locale: t,
        setLocale: r
    } = B9();
    return n.jsx("button", {
        onClick: () => r(t === "zh" ? "en" : "zh"),
        className: e ?? "text-[12px] text-[var(--color-gray-3)] hover:text-[var(--color-gray-1)] transition-colors",
        title: t === "zh" ? "Switch to English" : "切换到中文",
        children: t === "zh" ? "EN" : "中文"
    })
}
const F = p.forwardRef(function({
        variant: t = "default",
        size: r = "md",
        className: s = "",
        ...i
    }, a) {
        const o = "inline-flex items-center gap-1.5 font-mono font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed border",
            u = r === "sm" ? "text-[11px] px-2 py-1" : "text-[12px] px-3 py-1.5",
            d = {
                default: "bg-[var(--surface)] border-[var(--rule)] text-[var(--ink)] hover:bg-[var(--rule-2)]",
                primary: "bg-[var(--ink)] border-[var(--ink)] text-[var(--bg)] hover:opacity-90",
                ghost: "bg-transparent border-transparent text-[var(--ink-2)] hover:bg-[var(--rule-2)]",
                danger: "bg-[var(--surface)] border-[var(--err)] text-[var(--err)] hover:bg-[var(--err-weak)]"
            } [t];
        return n.jsx("button", {
            ref: a,
            className: `${o} ${u} ${d} ${s}`,
            ...i
        })
    }),
    bt = p.forwardRef(function({
        label: t,
        className: r = "",
        onClick: s,
        ...i
    }, a) {
        return n.jsxs("label", {
            className: `inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer select-none ${r}`,
            onClick: s,
            children: [n.jsxs("span", {
                className: "relative",
                children: [n.jsx("input", {
                    ref: a,
                    type: "checkbox",
                    className: "peer sr-only",
                    ...i
                }), n.jsx("span", {
                    className: "block w-[14px] h-[14px] border rounded-[2px] border-[var(--rule)] bg-[var(--surface)] peer-checked:bg-[var(--ink)] peer-checked:border-[var(--ink)] transition-all"
                }), n.jsx("span", {
                    className: "absolute top-[2px] left-[4px] w-[4px] h-[7px] border-[1.5px] border-t-0 border-l-0 border-[var(--bg)] rotate-[40deg] hidden peer-checked:block"
                })]
            }), t]
        })
    }),
    iA = p.forwardRef(function({
        label: t,
        className: r = "",
        onClick: s,
        ...i
    }, a) {
        return n.jsxs("label", {
            className: `inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer select-none ${r}`,
            onClick: s,
            children: [n.jsxs("span", {
                className: "relative",
                children: [n.jsx("input", {
                    ref: a,
                    type: "radio",
                    className: "peer sr-only",
                    ...i
                }), n.jsx("span", {
                    className: "block w-[14px] h-[14px] border border-[var(--rule)] rounded-full bg-[var(--surface)] peer-checked:border-[var(--ink)] transition-all"
                }), n.jsx("span", {
                    className: "absolute top-[4px] left-[4px] w-[6px] h-[6px] bg-[var(--ink)] rounded-full hidden peer-checked:block"
                })]
            }), t]
        })
    }),
    bi = p.forwardRef(function({
        label: t,
        className: r = "",
        ...s
    }, i) {
        return n.jsxs("label", {
            className: `inline-flex items-center gap-2 text-[11px] font-mono text-[var(--ink-2)] cursor-pointer ${r}`,
            children: [n.jsxs("span", {
                className: "relative inline-block",
                children: [n.jsx("input", {
                    ref: i,
                    type: "checkbox",
                    className: "peer sr-only",
                    ...s
                }), n.jsx("span", {
                    className: "block w-7 h-4 rounded-full bg-[var(--rule)] peer-checked:bg-[var(--ink)] transition-colors"
                }), n.jsx("span", {
                    className: "absolute top-[1px] left-[1px] w-[14px] h-[14px] rounded-full bg-[var(--bg)] shadow-[var(--shadow-elev)] peer-checked:translate-x-3 transition-transform"
                })]
            }), t]
        })
    });

