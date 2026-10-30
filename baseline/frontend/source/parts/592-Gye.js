function Gye({
    result: e
}) {
    return n.jsxs("div", {
        className: "border border-[var(--rule)] bg-[var(--surface)] p-3.5",
        children: [n.jsxs("div", {
            className: "flex items-baseline justify-between gap-3 mb-2",
            children: [n.jsxs("div", {
                className: "flex items-baseline gap-2",
                children: [n.jsx("span", {
                    className: "text-[13px]",
                    children: e.label
                }), n.jsx("span", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    children: e.address
                })]
            }), n.jsxs("div", {
                className: "flex items-center gap-2 shrink-0",
                children: [e.ok ? n.jsx(he, {
                    tone: e.reached ? "ok" : "warn",
                    children: e.reached ? "可达" : "未抵达"
                }) : n.jsx(he, {
                    tone: "err",
                    children: "失败"
                }), n.jsx("span", {
                    className: "font-mono text-[10px] text-[var(--ink-3)]",
                    children: Hye(e.ranAtMs)
                })]
            })]
        }), e.error && n.jsx("div", {
            className: "text-[11px] text-[var(--err)] mb-2",
            children: e.error
        }), e.hops.length > 0 && n.jsx("ol", {
            className: "space-y-[1px]",
            children: e.hops.map(t => {
                const r = Uye(t);
                return n.jsxs("li", {
                    className: "flex items-baseline gap-2 font-mono text-[11px] leading-5",
                    children: [n.jsx("span", {
                        className: "w-6 shrink-0 text-right tabular-nums text-[var(--ink-3)]",
                        children: t.hop
                    }), n.jsxs("span", {
                        className: `flex-1 break-all ${t.timedOut?"text-[var(--ink-3)]":""}`,
                        children: [t.timedOut ? "* * *（无响应）" : t.hosts.join(", ") || "—", t.annotations.length > 0 && n.jsxs("span", {
                            className: "text-[var(--err)]",
                            children: [" ", t.annotations.join(" ")]
                        })]
                    }), n.jsx("span", {
                        className: "shrink-0 tabular-nums text-[var(--ink-3)]",
                        children: r == null ? "" : yu(r)
                    })]
                }, t.hop)
            })
        })]
    })
}

