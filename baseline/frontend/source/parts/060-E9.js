function E9({
    req: e
}) {
    const [t, r] = p.useState(e.initial ?? "");
    p.useEffect(() => {
        r(e.initial ?? "")
    }, [e.id, e.initial]), p.useEffect(() => {
        const o = u => {
            u.key === "Escape" ? (u.stopPropagation(), e.kind === "alert" ? rl(void 0) : e.kind === "confirm" ? rl(!1) : rl(null)) : u.key === "Enter" && e.kind !== "prompt" && (e.kind === "alert" ? rl(void 0) : rl(!0))
        };
        return window.addEventListener("keydown", o), () => window.removeEventListener("keydown", o)
    }, [e.id, e.kind]);

    function s(o) {
        o.key === "Enter" && (o.preventDefault(), rl(t))
    }

    function i() {
        e.kind === "alert" ? rl(void 0) : e.kind === "confirm" ? rl(!0) : rl(t)
    }

    function a() {
        e.kind === "alert" ? rl(void 0) : e.kind === "confirm" ? rl(!1) : rl(null)
    }
    return n.jsxs(n.Fragment, {
        children: [n.jsx("div", {
            className: "fixed inset-0 bg-[var(--scrim)] z-[90]",
            onClick: a
        }), n.jsx("div", {
            className: "fixed inset-0 z-[100] flex items-center justify-center pointer-events-none px-4",
            children: n.jsxs("div", {
                role: "dialog",
                "aria-modal": "true",
                className: "bg-[var(--surface)] border border-[var(--rule)] shadow-[var(--shadow-pop)] w-full max-w-md pointer-events-auto",
                children: [n.jsxs("div", {
                    className: "flex items-center border-b border-[var(--rule)] px-4 py-3",
                    children: [n.jsx("strong", {
                        className: "flex-1 font-serif font-normal text-[15px]",
                        children: e.title
                    }), n.jsx("button", {
                        onClick: a,
                        className: "text-[var(--ink-3)] hover:text-[var(--ink)] w-6 h-6 grid place-items-center",
                        "aria-label": "close",
                        children: "×"
                    })]
                }), n.jsxs("div", {
                    className: "px-4 py-4 text-[13px] text-[var(--ink)] leading-relaxed whitespace-pre-line",
                    children: [e.body, e.kind === "prompt" && n.jsx("div", {
                        className: "mt-3",
                        children: n.jsx(ge, {
                            autoFocus: !0,
                            value: t,
                            onChange: o => r(o.target.value),
                            onKeyDown: s,
                            className: "w-full"
                        })
                    })]
                }), n.jsxs("div", {
                    className: "border-t border-[var(--rule)] px-4 py-3 flex gap-2 justify-end",
                    children: [e.kind !== "alert" && n.jsx(F, {
                        variant: "ghost",
                        onClick: a,
                        children: e.cancelLabel
                    }), n.jsx(F, {
                        variant: e.danger ? "danger" : "primary",
                        onClick: i,
                        autoFocus: e.kind !== "prompt",
                        children: e.okLabel
                    })]
                })]
            })
        })]
    })
}

function D9() {
    const e = N9();
    if (e.length === 0) return null;
    const t = e[0];
    return n.jsx(E9, {
        req: t
    }, t.id)
}

