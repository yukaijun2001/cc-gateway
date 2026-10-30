function qW() {
    const [e, t] = p.useState([]), r = ai();
    return p.useEffect(() => {
        Q("/subscription/pending").then(s => t(s.pending ?? [])).catch(() => t([]))
    }, []), e.length === 0 ? null : n.jsxs("div", {
        className: "border border-[var(--warn)] bg-[var(--surface)] rounded px-4 py-3 flex items-center gap-3 flex-wrap",
        children: [n.jsx(KB, {
            tone: "warn",
            children: "待支付"
        }), n.jsxs("div", {
            className: "flex-1 min-w-0",
            children: [n.jsxs("div", {
                className: "text-[12px] text-[var(--ink)]",
                children: ["你有 ", n.jsx("span", {
                    className: "font-mono tabular-nums",
                    children: e.length
                }), " 个待支付订单"]
            }), n.jsxs("div", {
                className: "text-[11px] font-mono text-[var(--ink-3)] mt-0.5 truncate",
                children: [e.slice(0, 3).map(s => `${s.plan_name} ¥${Number(s.amount).toFixed(2)}`).join(" · "), e.length > 3 && " …"]
            })]
        }), n.jsx("button", {
            onClick: () => {
                const s = e[0];
                r(`/checkout/${s.plan_id}?resume=${s.out_trade_no}`)
            },
            className: "px-3 py-1.5 text-[12px] font-mono uppercase tracking-[0.08em] border border-[var(--warn)] text-[var(--warn)] hover:bg-[var(--rule-2)] rounded-sm whitespace-nowrap",
            children: "继续支付 →"
        })]
    })
}

